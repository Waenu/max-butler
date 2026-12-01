<script module lang="ts">
  export type Theme = 'system' | 'light' | 'dark';
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { erstelleSicherung, pruefeSicherung, sicherungsDateiname, spieleSicherungEin, type Sicherung } from '../lib/backup';
  import { db } from '../lib/instanz';
  import { APP_VERSION } from '../lib/version';
  import Sheet from './Sheet.svelte';

  let {
    name,
    theme,
    akzent,
    begruessung,
    onName,
    onTheme,
    onAkzent,
    onBegruessung,
    onEingespielt,
    onSchliessen,
  }: {
    name: string;
    theme: Theme;
    akzent: string;
    begruessung: boolean;
    onName: (n: string) => void;
    onTheme: (t: Theme) => void;
    onAkzent: (a: string) => void;
    onBegruessung: (b: boolean) => void;
    onEingespielt: () => void;
    onSchliessen: () => void;
  } = $props();

  const AKZENTE: [string, string, string][] = [
    ['messing', 'hsl(40 55% 38%)', 'Messing'],
    ['gruen', 'hsl(150 42% 36%)', 'Tannengrün'],
    ['blau', 'hsl(214 62% 44%)', 'Blau'],
    ['bordeaux', 'hsl(350 52% 40%)', 'Bordeaux'],
  ];

  // Startwert bewusst nur einmal übernommen, danach gehört das Feld dem Benutzer.
  let neuerName = $state(untrack(() => name));
  let meldung = $state('');
  let fehler = $state('');
  // $state.raw: kein Proxy. IndexedDB kann Proxy-Objekte nicht speichern (DataCloneError).
  let wartet = $state.raw<Sicherung | null>(null);

  async function herunterladen() {
    fehler = '';
    meldung = '';
    try {
      const s = await erstelleSicherung(db, APP_VERSION);
      const blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = sicherungsDateiname();
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      meldung = 'Sicherung wurde heruntergeladen.';
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Die Sicherung ist fehlgeschlagen.';
    }
  }

  async function dateiGewaehlt(ev: Event) {
    fehler = '';
    meldung = '';
    wartet = null;
    const input = ev.currentTarget as HTMLInputElement;
    const datei = input.files?.[0];
    input.value = '';
    if (!datei) return;
    try {
      wartet = pruefeSicherung(JSON.parse(await datei.text()));
    } catch (e) {
      fehler = e instanceof SyntaxError ? 'Die Datei ist keine gültige Sicherung.' : e instanceof Error ? e.message : 'Die Datei konnte nicht gelesen werden.';
    }
  }

  async function einspielen() {
    if (!wartet) return;
    try {
      await spieleSicherungEin(db, wartet);
      wartet = null;
      onEingespielt();
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das Einspielen ist fehlgeschlagen.';
    }
  }

  const datumVon = (s: Sicherung) => (s.erstelltAm ? new Date(s.erstelltAm).toLocaleString('de-CH') : 'unbekanntem Datum');
</script>

<Sheet titel="Einstellungen" {onSchliessen}>
  <label class="lbl" for="meinname">Dein Name</label>
  <input id="meinname" class="field" bind:value={neuerName} maxlength="40" onchange={() => neuerName.trim() && onName(neuerName.trim())} />

  <p class="lbl">Darstellung</p>
  <div class="seg">
    <button aria-pressed={theme === 'system'} onclick={() => onTheme('system')}>System</button>
    <button aria-pressed={theme === 'light'} onclick={() => onTheme('light')}>Hell</button>
    <button aria-pressed={theme === 'dark'} onclick={() => onTheme('dark')}>Dunkel</button>
  </div>

  <p class="lbl">Akzentfarbe</p>
  <div class="swatches">
    {#each AKZENTE as [id, farbe, label] (id)}
      <button class="sw" style="background:{farbe}" aria-pressed={akzent === id} aria-label={label} onclick={() => onAkzent(id)}></button>
    {/each}
  </div>

  <p class="lbl">Anzeige</p>
  <div class="setrow">
    <span>Begrüssung mit Butler</span>
    <button class="tog" role="switch" aria-checked={begruessung} aria-label="Begrüssung" onclick={() => onBegruessung(!begruessung)}></button>
  </div>

  <p class="lbl">Daten</p>
  <p class="muted" style="margin-top:0">Deine Daten liegen nur auf diesem Gerät. Lade regelmässig eine Sicherung herunter.</p>
  <button class="btn zweit" onclick={herunterladen}>Sicherung herunterladen</button>
  <label class="btn zweit" style="cursor:pointer">
    Sicherung einspielen
    <input type="file" accept="application/json,.json" onchange={dateiGewaehlt} style="display:none" />
  </label>
  {#if wartet}
    <div class="warnbox" role="alert">
      Die Sicherung vom {datumVon(wartet)} (Version {wartet.version}) ersetzt alle Daten auf diesem Gerät.
      <button class="btn" onclick={einspielen}>Ja, ersetzen</button>
      <button class="btn zweit" onclick={() => (wartet = null)}>Abbrechen</button>
    </div>
  {/if}
  {#if meldung}<p class="ok">{meldung}</p>{/if}
  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}

  <p class="foot">Max Butler {APP_VERSION}</p>
</Sheet>
