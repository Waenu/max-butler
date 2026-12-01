<script lang="ts">
  import { onMount } from 'svelte';
  import { holeMeta, setzeMeta } from './lib/db';
  import { db } from './lib/instanz';
  import { ladeRubriken, legeRubrikAn, type VorlagenId } from './lib/rubriken';
  import { ersterStart, META } from './lib/seed';
  import type { Rubrik } from './lib/types';
  import Einstellungen, { type Theme } from './components/Einstellungen.svelte';
  import NeueRubrik from './components/NeueRubrik.svelte';
  import RubrikSeite from './components/RubrikSeite.svelte';
  import Start from './components/Start.svelte';
  import Willkommen from './components/Willkommen.svelte';

  let status = $state<'laedt' | 'fehler' | 'willkommen' | 'bereit'>('laedt');
  let fehlertext = $state('');
  let name = $state('');
  let theme = $state<Theme>('system');
  let akzent = $state('messing');
  let begruessung = $state(true);
  let rubriken = $state<Rubrik[]>([]);
  let offeneRubrik = $state<string | null>(null);
  let sheet = $state<null | 'einstellungen' | 'neueRubrik'>(null);

  const aktuelle = $derived(rubriken.find((r) => r.id === offeneRubrik) ?? null);

  function darstellungAnwenden() {
    const r = document.documentElement;
    if (theme === 'system') r.removeAttribute('data-theme');
    else r.setAttribute('data-theme', theme);
    r.setAttribute('data-accent', akzent);
  }

  async function laden() {
    try {
      await db.open();
      theme = (await holeMeta<Theme>(db, META.theme)) ?? 'system';
      akzent = (await holeMeta<string>(db, META.akzent)) ?? 'messing';
      begruessung = (await holeMeta<boolean>(db, META.begruessung)) ?? true;
      darstellungAnwenden();
      const gespeichert = await holeMeta<string>(db, META.name);
      if (!gespeichert) {
        status = 'willkommen';
        return;
      }
      name = gespeichert;
      await ersterStart(db);
      rubriken = await ladeRubriken(db);
      offeneRubrik = null;
      sheet = null;
      status = 'bereit';
    } catch (e) {
      fehlertext = e instanceof Error ? e.message : String(e);
      status = 'fehler';
    }
  }

  onMount(laden);

  async function willkommenFertig(n: string) {
    await ersterStart(db);
    await setzeMeta(db, META.name, n);
    name = n;
    rubriken = await ladeRubriken(db);
    status = 'bereit';
    // Bittet den Browser, die Daten dauerhaft zu behalten (Android räumt sonst bei Platzmangel auf).
    try {
      await navigator.storage?.persist?.();
    } catch {
      /* nicht kritisch */
    }
  }

  async function rubrikErstellen(n: string, vorlage: VorlagenId) {
    await legeRubrikAn(db, n, vorlage);
    rubriken = await ladeRubriken(db);
    sheet = null;
  }

  async function speichereTheme(t: Theme) {
    theme = t;
    darstellungAnwenden();
    await setzeMeta(db, META.theme, t);
  }
  async function speichereAkzent(a: string) {
    akzent = a;
    darstellungAnwenden();
    await setzeMeta(db, META.akzent, a);
  }
  async function speichereBegruessung(b: boolean) {
    begruessung = b;
    await setzeMeta(db, META.begruessung, b);
  }
  async function speichereName(n: string) {
    name = n;
    await setzeMeta(db, META.name, n);
  }
</script>

<div class="app">
  {#if status === 'laedt'}
    <p class="muted">Einen Moment bitte …</p>
  {:else if status === 'fehler'}
    <div class="platz">
      <p>Die lokale Datenbank konnte nicht geöffnet werden.</p>
      <p class="muted">Das passiert zum Beispiel in einem privaten Browserfenster oder wenn der Speicher gesperrt ist.</p>
      <p class="muted">{fehlertext}</p>
    </div>
  {:else if status === 'willkommen'}
    <Willkommen onFertig={willkommenFertig} />
  {:else if aktuelle}
    <RubrikSeite rubrik={aktuelle} onZurueck={() => (offeneRubrik = null)} />
  {:else}
    <Start
      {rubriken}
      {name}
      {begruessung}
      onOeffnen={(id) => (offeneRubrik = id)}
      onNeu={() => (sheet = 'neueRubrik')}
      onEinstellungen={() => (sheet = 'einstellungen')}
    />
  {/if}

  {#if sheet === 'neueRubrik'}
    <NeueRubrik onSchliessen={() => (sheet = null)} onErstellen={rubrikErstellen} />
  {:else if sheet === 'einstellungen'}
    <Einstellungen
      {name}
      {theme}
      {akzent}
      {begruessung}
      onName={speichereName}
      onTheme={speichereTheme}
      onAkzent={speichereAkzent}
      onBegruessung={speichereBegruessung}
      onEingespielt={laden}
      onSchliessen={() => (sheet = null)}
    />
  {/if}
</div>
