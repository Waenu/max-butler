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
      strom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    } catch (e) {
      status = (e as DOMException)?.name === 'NotAllowedError' ? 'verweigert' : 'keineKamera';
      return;
    }
    if (!Klasse) {
      status = 'kannNichtLesen';
      stopp();
      return;
    }
    if (video) {
      video.srcObject = strom;
      await video.play().catch(() => {});
    }
    const unterstuetzt = await Klasse.getSupportedFormats().catch(() => FORMATE);
    const detektor = new Klasse({ formats: FORMATE.filter((f) => unterstuetzt.includes(f)) });
    status = 'laeuft';
    timer = setInterval(async () => {
      if (erledigt || !video || video.readyState < 2) return;
      try {
        const r = await detektor.detect(video);
        // Nur Lesungen mit stimmender Prüfziffer zählen, und erst wenn zwei Bilder hintereinander dieselbe Nummer ergeben.
        const gut = r.find((x) => akzeptiereLesung(x.format, x.rawValue));
        const code = gut ? normalisiereCode(gut.rawValue) : null;
        if (code) gelesen = code;
        const fertig = filter.push(code);
        if (fertig) gefunden(fertig);
      } catch {
        /* einzelne Bilder dürfen scheitern */
      }
    }, 250);
  });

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
    <video bind:this={video} playsinline muted aria-label="Kamerabild"></video>
    {#if status === 'laeuft'}<div class="scanlinie" aria-hidden="true"></div>{/if}
  </div>
  <p class="muted scanstatus" role="status">
    {#if status === 'startet'}Kamera wird gestartet …
    {:else if status === 'laeuft'}Halte den Strichcode ruhig ins Bild, bis die Nummer unten steht. Vergleiche sie mit der Nummer auf der Packung.
    {:else if status === 'verweigert'}Der Zugriff auf die Kamera ist gesperrt. Erlaube ihn in den Einstellungen von Chrome für diese Seite, oder tippe die Nummer unten ein.
    {:else if status === 'keineKamera'}Keine Kamera gefunden. Tippe die Nummer unten ein.
    {:else}Dieser Browser kann Strichcodes nicht lesen. Tippe die Nummer unten ein.{/if}
  </p>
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
