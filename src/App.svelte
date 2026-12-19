<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { leereAlteEintraege } from './lib/papierkorb';
  import { wendeEigenenAkzentAn } from './lib/farben';
  import { aktiviereZurueck } from './lib/zurueck';
  import { verbirgeAlteArtikel, zaehleBenoetigtProRubrik } from './lib/artikel';
  import { anzeige, ladeAnzeige, setzeAnzeige } from './lib/anzeige.svelte';
  import { thema } from './lib/thema.svelte';
  import { schriftVariablen } from './lib/schriften';
  import { holeMeta, setzeMeta } from './lib/db';
  import { starteAbgleich } from './lib/abgleich/status.svelte';
  import { zaehleAbosProRubrik, zaehleOffeneAbos } from './lib/abos';
  import { waehleSpruch } from './lib/begruessung';
  import { migriereEinheiten } from './lib/einheitenVerwaltung';
  import { db } from './lib/instanz';
  import { FARBEN_SICHTBAR, FUNKTIONEN_SICHTBAR, HUB_SICHTBAR, TESTVERSION } from './lib/variante';
  import { starteHub } from './lib/hub/hubStatus.svelte';
  import { aendereRubrik, belegteFarben, ladeRubriken, legeRubrikAn, loescheRubrik, setzeReihenfolge, stelleRubrikWiederHer, zaehleRubrikInhalt, type VorlagenId } from './lib/rubriken';
  import { ersterStart, META } from './lib/seed';
  import { zeigeFehlerToast, zeigeToast } from './lib/toast.svelte';
  import type { Liste, Rubrik } from './lib/types';
  import Einstellungen, { type Theme } from './components/Einstellungen.svelte';
  import NeuerArtikel from './components/NeuerArtikel.svelte';
  import GlobalSuche from './components/GlobalSuche.svelte';
  import ScanBlatt from './components/ScanBlatt.svelte';
  import { ladeArtikelPerCode } from './lib/strichcode';
  import ListeSeite from './components/ListeSeite.svelte';
  import RubrikBearbeiten from './components/RubrikBearbeiten.svelte';
  import NeueRubrik from './components/NeueRubrik.svelte';
  import Preisrechner from './components/Preisrechner.svelte';
  import AbosSeite from './components/AbosSeite.svelte';
  import RubrikSeite from './components/RubrikSeite.svelte';
  import Start from './components/Start.svelte';
  import Toast from './components/Toast.svelte';
  import Willkommen from './components/Willkommen.svelte';

  type Ansicht = { typ: 'start' } | { typ: 'rubrik'; rubrikId: string } | { typ: 'liste'; rubrikId: string; liste: Liste; fokusArtikelId?: string | null };

  let status = $state<'laedt' | 'fehler' | 'willkommen' | 'bereit'>('laedt');
  let fehlertext = $state('');
  let name = $state('');
  let theme = $state<Theme>('system');
  let akzent = $state('messing');
  let begruessung = $state(true);
  type Schrift = 'normal' | 'gross' | 'sehrgross';
  const SCHRIFTEN: { id: Schrift; text: string }[] = [
    { id: 'normal', text: 'klein' },
    { id: 'gross', text: 'mittel' },
    { id: 'sehrgross', text: 'gross' },
  ];
  let schrift = $state<Schrift>('normal');
  let systemDunkel = $state(false);
  const dunkel = $derived(theme === 'dark' || (theme === 'system' && systemDunkel));
  let rubriken = $state.raw<Rubrik[]>([]);
  let zahlen = $state.raw<Record<string, number>>({});
  let abosOffen = $state.raw<Record<string, number>>({});
  let ansicht = $state<Ansicht>({ typ: 'start' });
  let spruch = $state('');
  let sheet = $state<null | 'einstellungen' | 'neueRubrik' | 'suche' | 'rechner' | 'scan'>(null);
  let suchStart = $state('');
  let suchRubrik = $state<string | null>(null);
  let neuerScanCode = $state<string | null>(null);
  let bearbeite = $state.raw<null | { rubrik: Rubrik; inhalt: { listen: number; artikel: number } }>(null);
  let neuerName = $state<string | null>(null);
  let neuerVorlage = $state<string | null>(null);
  let neuLadung = $state(0);

  const aktuelleRubrik = $derived.by(() => {
    const a = ansicht;
    if (a.typ === 'start') return null;
    return rubriken.find((r) => r.id === a.rubrikId) ?? null;
  });

  function darstellungAnwenden() {
    const r = document.documentElement;
    if (theme === 'system') r.removeAttribute('data-theme');
    else r.setAttribute('data-theme', theme);
    r.setAttribute('data-accent', wendeEigenenAkzentAn(r, akzent) ? 'eigen' : akzent);
    if (schrift === 'normal') r.removeAttribute('data-schrift');
    else r.setAttribute('data-schrift', schrift);
    systemDunkel = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  }

  async function ladeZahlen() {
    // Bei Abos zählt die Kachel die Abos selbst, nicht die offenen Zahlungen. Die offenen stehen zusätzlich dabei.
    zahlen = { ...(await zaehleBenoetigtProRubrik(db)), ...(await zaehleAbosProRubrik(db)) };
    abosOffen = await zaehleOffeneAbos(db);
  }

  async function laden() {
    try {
      await db.open();
      theme = (await holeMeta<Theme>(db, META.theme)) ?? 'system';
      akzent = (await holeMeta<string>(db, META.akzent)) ?? 'messing';
      begruessung = (await holeMeta<boolean>(db, META.begruessung)) ?? true;
      schrift = (await holeMeta<Schrift>(db, META.schrift)) ?? 'normal';
      darstellungAnwenden();
      await ladeAnzeige(db);
      if (FUNKTIONEN_SICHTBAR) await leereAlteEintraege(db, anzeige.papierkorbTage);
      // Begrüssung: bei jedem Start ein anderer Spruch als beim letzten Mal (nur auf diesem Gerät gemerkt).
      spruch = waehleSpruch((await holeMeta<string>(db, 'begruessung-letzter')) ?? null);
      await setzeMeta(db, 'begruessung-letzter', spruch);
      const gespeichert = await holeMeta<string>(db, META.name);
      if (!gespeichert) {
        status = 'willkommen';
        return;
      }
      name = gespeichert;
      await ersterStart(db);
      await migriereEinheiten(db);
      rubriken = await ladeRubriken(db);
      await ladeZahlen();
      ansicht = { typ: 'start' };
      sheet = null;
      status = 'bereit';
    } catch (e) {
      fehlertext = e instanceof Error ? e.message : String(e);
      status = 'fehler';
    }
  }

  onMount(laden);

  // Lage der Knopfzeile je Ebene (Start, Rubrik, Laden): am Wurzelelement vermerkt, damit die Knöpfe in Rubrik, Laden und Abos unten stehen können.
  $effect(() => {
    const lage = ansicht.typ === 'start' ? anzeige.knopfLage : ansicht.typ === 'liste' ? anzeige.lageLaden : anzeige.lageRubrik;
    if (FUNKTIONEN_SICHTBAR && lage === 'unten') document.documentElement.setAttribute('data-knopflage', 'unten');
    else document.documentElement.removeAttribute('data-knopflage');
  });

  // Beim Wechsel der Ansicht oben beginnen. Sonst bleibt die Scrollposition der vorigen Seite stehen, und der erste Laden steckt unter der Kopfzeile.
  $effect(() => {
    const a = ansicht;
    void (a.typ === 'start' ? '' : a.rubrikId);
    void (a.typ === 'liste' ? a.liste.id : '');
    if (a.typ === 'liste' && a.fokusArtikelId) return;
    requestAnimationFrame(() => window.scrollTo(0, 0));
  });

  // Zurück-Knopf von Android: zuerst offene Fenster schliessen, dann eine Ebene hoch, auf dem Startbildschirm doppelt zum Beenden.
  function zurueckSchritt(): boolean {
    if (document.querySelector('.scrim')) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      return true;
    }
    const lupe = document.querySelector<HTMLButtonElement>('.filterzeile') && document.querySelector<HTMLButtonElement>('button[aria-label="In dieser Liste suchen"]');
    if (lupe) {
      lupe.click();
      return true;
    }
    if (ansicht.typ === 'liste' && aktuelleRubrik) {
      zurRubrik(aktuelleRubrik.id);
      return true;
    }
    if (ansicht.typ === 'rubrik') {
      zumStart();
      return true;
    }
    return false;
  }
  $effect(() => (FUNKTIONEN_SICHTBAR && anzeige.zurueckInApp ? aktiviereZurueck(zurueckSchritt, () => zeigeToast('Nochmals zurück zum Beenden')) : undefined));

  // Abgleich mit GitHub (nur wenn eingerichtet). Holt er etwas, werden Rubriken und Zahlen neu gelesen, ohne die Ansicht zu wechseln.
  $effect(() => {
    // Die Testversion gleicht nie ab: Sie darf die echten Daten auf GitHub nicht anfassen.
    if (status !== 'bereit' || TESTVERSION) return;
    return untrack(() => starteAbgleich(db, () => {
      void (async () => {
        rubriken = await ladeRubriken(db);
        await ladeZahlen();
      })();
    }));
  });

  // Automatisch verbergen: Artikel im Sortiment, die lange nicht benutzt wurden (Einstellung Artikel). Läuft beim Start und bei einer Änderung der Einstellung.
  $effect(() => {
    if (status !== 'bereit') return;
    const monate = anzeige.autoVerbergen;
    if (!monate) return;
    void verbirgeAlteArtikel(db, monate).then((n) => {
      if (n > 0) {
        zeigeToast(`${n} ${n === 1 ? 'Artikel' : 'Artikel'} im Sortiment verborgen (seit ${monate} Monaten nicht benutzt)`);
        neuLadung++;
        void ladeZahlen();
      }
    });
  });

  // Backup im Drive (Hub): läuft erst, wenn Adresse und Schlüssel eingetragen sind.
  $effect(() => {
    if (status !== 'bereit' || !HUB_SICHTBAR) return;
    return untrack(() => starteHub(db));
  });

  async function willkommenFertig(n: string) {
    await ersterStart(db);
    await setzeMeta(db, META.name, n);
    name = n;
    rubriken = await ladeRubriken(db);
    await ladeZahlen();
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

  async function rubrikBearbeiten(id: string) {
    const rubrik = rubriken.find((r) => r.id === id);
    if (!rubrik) return;
    bearbeite = { rubrik, inhalt: await zaehleRubrikInhalt(db, id) };
  }
  async function reihenfolgeAendern(ids: string[]) {
    // Versteckte Rubriken stehen nicht auf dem Startbildschirm, behalten aber ihren Platz (hinten).
    await setzeReihenfolge(db, [...ids, ...rubriken.filter((r) => !ids.includes(r.id)).map((r) => r.id)]);
    rubriken = await ladeRubriken(db);
  }
  async function rubrikSpeichern(name: string, farbe: string, woerter: { benoetigt: string; warenkorb: string; vorhanden: string; bestellungen: string } | null) {
    if (!bearbeite) return;
    await aendereRubrik(db, bearbeite.rubrik.id, { name, farbe, ...(woerter ? { bezeichnungBenoetigt: woerter.benoetigt, bezeichnungWarenkorb: woerter.warenkorb, bezeichnungVorhanden: woerter.vorhanden, bezeichnungBestellungen: woerter.bestellungen } : {}) });
    rubriken = await ladeRubriken(db);
    bearbeite = null;
  }
  async function rubrikLoeschen() {
    if (!bearbeite) return;
    const { id, name } = bearbeite.rubrik;
    await loescheRubrik(db, id);
    rubriken = await ladeRubriken(db);
    bearbeite = null;
    zeigeToast(`«${name}» gelöscht`, async () => {
      try {
        await stelleRubrikWiederHer(db, id);
      } catch (e) {
        zeigeFehlerToast(e instanceof Error ? e.message : 'Wiederherstellen hat nicht geklappt.');
      }
      rubriken = await ladeRubriken(db);
      await ladeZahlen();
    });
  }

  function zumStart() {
    ansicht = { typ: 'start' };
    void ladeZahlen();
  }
  const zurRubrik = (rubrikId: string) => {
    ansicht = { typ: 'rubrik', rubrikId };
  };
  /** Aus der Suche zum Fundort springen: in die Liste, sonst in die Rubrik. */
  function zumFundort(rubrikId: string, liste: Liste | null, artikelId: string | null = null) {
    sheet = null;
    ansicht = liste ? { typ: 'liste', rubrikId, liste, fokusArtikelId: artikelId } : { typ: 'rubrik', rubrikId };
  }

  async function speichereTheme(t: Theme) {
    theme = t;
    darstellungAnwenden();
    await setzeMeta(db, META.theme, t);
  }
  function vorschauAkzent(a: string) {
    akzent = a;
    darstellungAnwenden();
  }
  async function speichereAkzent(a: string) {
    akzent = a;
    darstellungAnwenden();
    await setzeMeta(db, META.akzent, a);
  }
  // Ob dunkel dargestellt wird, brauchen die Farbfunktionen (Textfarbe auf den Kacheln).
  $effect(() => {
    thema.dunkel = dunkel;
  });
  // Schriften und Grössen aus den Einstellungen auf die ganze App anwenden.
  $effect(() => {
    const r = document.documentElement;
    for (const [k, v] of Object.entries(schriftVariablen(anzeige.schriftKachel, anzeige.schriftLaeden, anzeige.schriftNotiz))) r.style.setProperty(k, v);
    const faktor = schrift === 'normal' ? anzeige.skalaNormal : schrift === 'gross' ? anzeige.skalaGross : anzeige.skalaSehrgross;
    r.style.setProperty('--skala', String(faktor));
    if (FUNKTIONEN_SICHTBAR) {
      const st = schrift === 'normal' ? 'Normal' : schrift === 'gross' ? 'Gross' : 'Sehrgross';
      r.style.setProperty('--skala-l', String(anzeige[`skalaLaeden${st}`]));
      r.style.setProperty('--skala-n', String(anzeige[`skalaNotiz${st}`]));
    }
  });
  async function schriftSetzen(id: Schrift) {
    schrift = id;
    darstellungAnwenden();
    await setzeMeta(db, META.schrift, id);
  }
  async function schriftWeiter() {
    const i = SCHRIFTEN.findIndex((s) => s.id === schrift);
    const n = SCHRIFTEN[(i + 1) % SCHRIFTEN.length]!;
    schrift = n.id;
    darstellungAnwenden();
    await setzeMeta(db, META.schrift, n.id);
    zeigeToast(`Schrift: ${n.text}`);
  }
  async function dunkelUmschalten() {
    await speichereTheme(dunkel ? 'light' : 'dark');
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
  {:else if ansicht.typ === 'liste' && aktuelleRubrik}
    {#key neuLadung}<ListeSeite rubrik={aktuelleRubrik} liste={ansicht.liste} fokusArtikelId={ansicht.fokusArtikelId ?? null} onZurueck={() => zurRubrik(aktuelleRubrik.id)} onHome={zumStart} onRechner={() => (sheet = 'rechner')}  onEinstellungen={() => (sheet = 'einstellungen')}  onSucheUeberall={(t) => {
          suchStart = t;
          suchRubrik = null;
          sheet = 'suche';
        }} />{/key}
  {:else if ansicht.typ === 'rubrik' && aktuelleRubrik}
    {#if aktuelleRubrik.typ === 'abos'}
      {#key neuLadung}<AbosSeite rubrik={aktuelleRubrik} onZurueck={zumStart} onHome={zumStart} onRechner={() => (sheet = 'rechner')} onAenderung={ladeZahlen} />{/key}
    {:else}
    {#key neuLadung}<RubrikSeite rubrik={aktuelleRubrik} onZurueck={zumStart} onOeffne={(l) => (ansicht = { typ: 'liste', rubrikId: l.rubrikId, liste: l })} onSuche={() => {
        suchStart = '';
        suchRubrik = aktuelleRubrik.id;
        sheet = 'suche';
      }} onHome={zumStart} onRechner={() => (sheet = 'rechner')}  onEinstellungen={() => (sheet = 'einstellungen')} />{/key}
    {/if}
  {:else}
    <Start
      {rubriken}
      {zahlen}
      {abosOffen}
      {name}
      {begruessung}
      onOeffnen={zurRubrik}
      {spruch}
      onNeu={() => (sheet = 'neueRubrik')}
      onBearbeiten={rubrikBearbeiten}
      onReihenfolge={reihenfolgeAendern}
      onSuche={() => {
        suchStart = '';
        suchRubrik = null;
        sheet = 'suche';
      }}
      onScan={() => (sheet = 'scan')}
      onEinstellungen={() => (sheet = 'einstellungen')}
      {dunkel}
      onDunkel={dunkelUmschalten}
      onSchrift={schriftWeiter}
      onRechner={() => (sheet = 'rechner')}
      onSpalten={() => void setzeAnzeige(db, 'spalten', anzeige.spalten === 2 ? 3 : 2)}
      schriftStufe={SCHRIFTEN.find((s) => s.id === schrift)?.text ?? 'klein'}
    />
  {/if}

  {#if sheet === 'scan'}
    <ScanBlatt
      onSchliessen={() => (sheet = null)}
      onCode={async (code) => {
        // Bekannter Code: die Suche zeigt, wo der Artikel steht. Unbekannt: «Neuer Artikel» mit dem Code (Katalog, Läden wählen).
        const a = await ladeArtikelPerCode(db, code);
        if (a) {
          suchStart = a.name;
          suchRubrik = null;
          sheet = 'suche';
        } else {
          sheet = null;
          neuerScanCode = code;
          neuerName = '';
        }
      }}
    />
  {:else if sheet === 'suche'}
    <GlobalSuche
      start={suchStart}
      rubrikId={suchRubrik ?? undefined}
      onSchliessen={() => {
        sheet = null;
        suchStart = '';
        suchRubrik = null;
      }}
      onOeffne={zumFundort}
      onNeu={(n) => {
        sheet = null;
        neuerName = n;
      }}
      onVariante={(id) => {
        sheet = null;
        neuerVorlage = id;
        neuerName = '';
      }}
    />
  {:else if sheet === 'rechner'}
    <Preisrechner onSchliessen={() => (sheet = null)} />
  {:else if sheet === 'neueRubrik'}
    <NeueRubrik onSchliessen={() => (sheet = null)} onErstellen={rubrikErstellen} />
  {:else if sheet === 'einstellungen'}
    <Einstellungen
      onNeueRubrik={() => (sheet = 'neueRubrik')}
      {name}
      {theme}
      {akzent}
      {begruessung}
      schriftStufe={schrift}
      onStufe={schriftSetzen}
      onName={speichereName}
      onTheme={speichereTheme}
      onAkzent={speichereAkzent}
      onAkzentVorschau={vorschauAkzent}
      onBegruessung={speichereBegruessung}
      onEingespielt={laden}
      {rubriken}
      {zahlen}
      onRubrikAendern={async (id, aenderung) => {
        await aendereRubrik(db, id, aenderung);
        rubriken = await ladeRubriken(db);
      }}
      onRubrikBearbeiten={rubrikBearbeiten}
      onPapierkorbGeaendert={async () => {
        rubriken = await ladeRubriken(db);
        await ladeZahlen();
        neuLadung++;
      }}
      onSchliessen={() => (sheet = null)}
    />
  {/if}

  {#if bearbeite}
    <RubrikBearbeiten rubrik={bearbeite.rubrik} inhalt={bearbeite.inhalt} belegt={FARBEN_SICHTBAR ? belegteFarben(rubriken, bearbeite.rubrik.id) : new Map()} onSchliessen={() => (bearbeite = null)} onSpeichern={rubrikSpeichern} onLoeschen={rubrikLoeschen} />
  {/if}

  {#if neuerName !== null}
    <NeuerArtikel
      vorgabe={{ rubrikId: aktuelleRubrik?.id ?? '' }}
      name={neuerName}
      vorlageId={neuerVorlage ?? undefined}
      scanCode={neuerScanCode}
      onSchliessen={() => {
        neuerName = null;
        neuerVorlage = null;
        neuerScanCode = null;
      }}
      onFertig={async (ziel) => {
        neuerName = null;
        neuerVorlage = null;
        neuerScanCode = null;
        await ladeZahlen();
        neuLadung++;
        if (ziel) ansicht = { typ: 'liste', rubrikId: ziel.rubrikId, liste: ziel.liste };
      }}
    />
  {/if}

  <Toast />
  {#if TESTVERSION}<div class="testband" aria-hidden="true">TESTVERSION</div>{/if}
</div>
