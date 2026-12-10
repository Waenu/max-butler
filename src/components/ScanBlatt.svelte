<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { akzeptiereLesung, istGueltigerEan, Lesefilter, normalisiereCode, SCAN_FORMATE } from '../lib/strichcode';
  import Sheet from './Sheet.svelte';

  // Strichcode oder QR-Code mit der Kamera lesen. Die Erkennung macht der Browser selbst (Chrome auf Android).
  // Darunter lässt sich die Nummer auch von Hand eintippen, falls die Kamera nicht geht oder der Code nicht lesbar ist.
  let { onCode, onSchliessen }: { onCode: (code: string) => void; onSchliessen: () => void } = $props();

  type Detektor = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string; format?: string }[]> };
  type DetektorKlasse = (new (o: { formats: string[] }) => Detektor) & { getSupportedFormats: () => Promise<string[]> };
  const Klasse = (window as unknown as { BarcodeDetector?: DetektorKlasse }).BarcodeDetector;

  // Zweite Erkennung mit ZXing (dieselbe Bibliothek wie in vielen Scanner-Apps). Sie liest oft schwierige Codes, die der Browser übersieht,
  // und läuft auch dort, wo der Browser gar keinen Detektor hat. Wird erst beim Scannen nachgeladen.
  type Zx = typeof import('@zxing/library');
  let zx: Zx | null = null;
  let zxLeser: { decode: (b: unknown) => { getText: () => string; getBarcodeFormat: () => number } } | null = null;
  let zxLeinwand: HTMLCanvasElement | null = null;
  async function zxStarten() {
    try {
      zx = await import('@zxing/library');
      const hints = new Map<unknown, unknown>();
      hints.set(zx.DecodeHintType.POSSIBLE_FORMATS, [zx.BarcodeFormat.EAN_13, zx.BarcodeFormat.EAN_8, zx.BarcodeFormat.UPC_A, zx.BarcodeFormat.CODE_128, zx.BarcodeFormat.CODE_39, zx.BarcodeFormat.QR_CODE]);
      hints.set(zx.DecodeHintType.TRY_HARDER, true);
      const l = new zx.MultiFormatReader();
      l.setHints(hints as never);
      zxLeser = l as never;
    } catch {
      zx = null;
    }
  }
  function zxLesen(v: HTMLVideoElement): { rawValue: string; format: string } | null {
    if (!zx || !zxLeser || !v.videoWidth) return null;
    const breite = Math.min(1280, v.videoWidth);
    const hoehe = Math.round((v.videoHeight * breite) / v.videoWidth);
    zxLeinwand ??= document.createElement('canvas');
    zxLeinwand.width = breite;
    zxLeinwand.height = hoehe;
    zxLeinwand.getContext('2d', { willReadFrequently: true })?.drawImage(v, 0, 0, breite, hoehe);
    try {
      const quelle = new zx.HTMLCanvasElementLuminanceSource(zxLeinwand);
      const r = zxLeser.decode(new zx.BinaryBitmap(new zx.HybridBinarizer(quelle)));
      return { rawValue: r.getText(), format: String(zx.BarcodeFormat[r.getBarcodeFormat()] ?? '').toLowerCase() };
    } catch {
      return null; // nichts gefunden: normal bei den meisten Bildern
    }
  }

  let video: HTMLVideoElement | undefined = $state();
  let status = $state<'startet' | 'laeuft' | 'verweigert' | 'keineKamera' | 'kannNichtLesen'>('startet');
  let eingabe = $state('');
  let fehler = $state('');
  let strom: MediaStream | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  let erledigt = false;

  const FORMATE = [...SCAN_FORMATE];
  const filter = new Lesefilter(2);
  let gelesen = $state('');

  function gefunden(code: string) {
    if (erledigt) return;
    const c = normalisiereCode(code);
    if (!c) return;
    erledigt = true;
    navigator.vibrate?.(40);
    onCode(c);
  }

  onMount(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      status = 'keineKamera';
      return;
    }
    try {
      strom = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
        audio: false,
      });
      await feinstellen();
      infoLesen();
    } catch (e) {
      status = (e as DOMException)?.name === 'NotAllowedError' ? 'verweigert' : 'keineKamera';
      return;
    }
    await zxStarten();
    if (!Klasse && !zx) {
      status = 'kannNichtLesen';
      stopp();
      return;
    }
    if (video) {
      video.srcObject = strom;
      await video.play().catch(() => {});
    }
    const unterstuetzt = Klasse ? await Klasse.getSupportedFormats().catch(() => FORMATE) : [];
    const detektor = Klasse ? new Klasse({ formats: FORMATE.filter((f) => unterstuetzt.includes(f)) }) : null;
    status = 'laeuft';
    let beschaeftigt = false;
    timer = setInterval(async () => {
      if (erledigt || beschaeftigt || !video || video.readyState < 2) return;
      beschaeftigt = true;
      try {
        const r = detektor ? await detektor.detect(video) : [];
        if (!r.some((x) => akzeptiereLesung(x.format, x.rawValue))) {
          const z = zxLesen(video);
          if (z) r.push(z);
        }
        // Nur Lesungen mit stimmender Prüfziffer zählen, und erst wenn zwei Bilder hintereinander dieselbe Nummer ergeben.
        const gut = r.find((x) => akzeptiereLesung(x.format, x.rawValue));
        const code = gut ? normalisiereCode(gut.rawValue) : null;
        if (code) gelesen = code;
        const fertig = filter.push(code);
        if (fertig) gefunden(fertig);
      } catch {
        /* einzelne Bilder dürfen scheitern */
      } finally {
        beschaeftigt = false;
      }
    }, 200);
  });

  let zoomBereich = $state<{ min: number; max: number } | null>(null);
  let zoomWert = $state(0);
  let kameraInfo = $state('');
  async function zoomSetzen(w: number) {
    zoomWert = w;
    try {
      await spur()?.applyConstraints({ advanced: [{ zoom: w }] } as unknown as MediaTrackConstraints);
    } catch {
      /* Gerät kann es nicht */
    }
  }
  function infoLesen() {
    const s = spur();
    if (!s) return;
    const f = (s.getCapabilities?.() ?? {}) as Faehigkeiten & { torch?: boolean };
    const e = s.getSettings?.() ?? {};
    zoomBereich = f.zoom && f.zoom.max > f.zoom.min ? f.zoom : null;
    kameraInfo = `${s.label || 'Kamera'} · ${e.width ?? '?'}×${e.height ?? '?'} · Fokus: ${f.focusMode?.join('/') ?? 'nicht steuerbar'} · Zoom: ${f.zoom ? f.zoom.min + '–' + f.zoom.max : 'nein'}`;
  }
  type Faehigkeiten = { focusMode?: string[]; zoom?: { min: number; max: number } };
  const spur = () => strom?.getVideoTracks()[0] ?? null;
  /** Dauerhafter Autofokus und etwas Zoom (Abstand zum Code wird grösser, der Fokus kommt besser nach). Nicht jedes Gerät kann das. */
  async function feinstellen() {
    const s = spur();
    if (!s) return;
    try {
      const f = (s.getCapabilities?.() ?? {}) as Faehigkeiten;
      const adv: Record<string, unknown> = {};
      if (f.focusMode?.includes('continuous')) adv.focusMode = 'continuous';
      if (f.zoom) adv.zoom = zoomWert = Math.max(f.zoom.min, zoomWert || f.zoom.min);
      if (Object.keys(adv).length) await s.applyConstraints({ advanced: [adv] } as unknown as MediaTrackConstraints);
    } catch {
      /* Gerät kann es nicht: Standard bleibt */
    }
  }
  /** Tipp aufs Bild: Fokus neu anstossen. */
  async function neuFokussieren() {
    const s = spur();
    if (!s) return;
    try {
      const f = (s.getCapabilities?.() ?? {}) as Faehigkeiten;
      if (f.focusMode?.includes('single-shot')) {
        await s.applyConstraints({ advanced: [{ focusMode: 'single-shot' }] } as unknown as MediaTrackConstraints);
        setTimeout(() => void feinstellen(), 1200);
      } else await feinstellen();
    } catch {
      /* ignorieren */
    }
  }

  function stopp() {
    clearInterval(timer);
    strom?.getTracks().forEach((t) => t.stop());
    strom = null;
  }
  onDestroy(stopp);

  function tippen(e: SubmitEvent) {
    e.preventDefault();
    fehler = '';
    const c = normalisiereCode(eingabe);
    if (!/^\d{6,14}$/.test(c)) {
      fehler = 'Bitte nur die Ziffern unter dem Strichcode eintippen (6 bis 14).';
      return;
    }
    if ([8, 12, 13].includes(c.length) && !istGueltigerEan(c)) {
      fehler = 'Die Prüfziffer stimmt nicht. Bitte die Nummer nochmals prüfen.';
      return;
    }
    gefunden(c);
  }
</script>

<Sheet titel="Strichcode scannen" {onSchliessen}>
  <div class="scanrahmen" class:aus={status !== 'laeuft' && status !== 'startet'}>
    <!-- svelte-ignore a11y_media_has_caption -->
    <video bind:this={video} playsinline muted aria-label="Kamerabild" onclick={neuFokussieren}></video>
    {#if status === 'laeuft'}<div class="scanlinie" aria-hidden="true"></div>{/if}
  </div>
  <p class="muted scanstatus" role="status">
    {#if status === 'startet'}Kamera wird gestartet …
    {:else if status === 'laeuft'}Halte den Strichcode ruhig ins Bild, etwa eine Handbreit entfernt. Ist er unscharf, tippe aufs Bild, dann fokussiert die Kamera neu. Die Nummer erscheint unten. Vergleiche sie mit der Nummer auf der Packung.
    {:else if status === 'verweigert'}Der Zugriff auf die Kamera ist gesperrt. Erlaube ihn in den Einstellungen von Chrome für diese Seite, oder tippe die Nummer unten ein.
    {:else if status === 'keineKamera'}Keine Kamera gefunden. Tippe die Nummer unten ein.
    {:else}Dieser Browser kann Strichcodes nicht lesen. Tippe die Nummer unten ein.{/if}
  </p>
  {#if zoomBereich && status === 'laeuft'}
    <label class="lbl2" for="scanzoom">Zoom</label>
    <input id="scanzoom" type="range" min={zoomBereich.min} max={zoomBereich.max} step="0.1" value={zoomWert || zoomBereich.min} oninput={(e) => zoomSetzen(Number(e.currentTarget.value))} />
  {/if}
  {#if kameraInfo}<p class="muted" id="kamerainfo"><small>{kameraInfo}</small></p>{/if}
  {#if gelesen}<p class="muted" id="gelesen" role="status">Gelesen: <b>{gelesen}</b></p>{/if}
  <form class="form" onsubmit={tippen}>
    <label class="lbl2" for="codefeld">Oder Nummer eintippen</label>
    <div class="neuzeile">
      <input id="codefeld" class="field" inputmode="numeric" placeholder="z.B. 7610200123456" bind:value={eingabe} autocomplete="off" />
      <button class="btn" type="submit" disabled={!eingabe.trim()}>Suchen</button>
    </div>
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
  </form>
</Sheet>
