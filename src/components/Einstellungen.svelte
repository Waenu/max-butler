<script module lang="ts">
  export type Theme = 'system' | 'light' | 'dark';
</script>

<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { ladeKatalogStatistik, LEERE_STATISTIK } from '../lib/katalogStatistik';
  import { pruefeSicherung, spieleSicherungEin, type Sicherung } from '../lib/backup';
  import { anzeige, setzeAnzeige, setzeAnzeigeZurueck } from '../lib/anzeige.svelte';
  import { rundeSkala, SKALA_MIN_NOTIZ, SKALA_SCHRITT, skalaKey, STANDARD_ANZEIGE, type SkalaWort, type Stufe } from '../lib/anzeigeKern';
  import SchriftWahl from './SchriftWahl.svelte';
  import Icon from './Icon.svelte';
  import { zeigeToast } from '../lib/toast.svelte';
  import { EBENEN_KNOEPFE, schalteKnopf, uebertrage, verschiebeKnopf, type Ebene } from '../lib/knoepfe';
  import { bereinigeKnopfOrdnung, KNOPF_IDS, NOTIZ_MODI, type KnopfId, VORSCHAU_MODI, type Anzeige, type NotizModus, type VorschauModus } from '../lib/anzeigeKern';
  import { fotoStatistik, loescheAlleFotos } from '../lib/fotos';
  import { db } from '../lib/instanz';
  let katStat = $state({ ...LEERE_STATISTIK });
  onMount(() => { void ladeKatalogStatistik(db).then((s) => (katStat = s)).catch(() => {}); });
  import { FUNKTIONEN_SICHTBAR, HUB_SICHTBAR, TESTVERSION } from '../lib/variante';
  import { APP_VERSION } from '../lib/version';
  import { ladeLetzteSicherung, ladeSicherungHerunter } from '../lib/sicherungHinweis';
  import { hub } from '../lib/hub/hubStatus.svelte';
  import { abgleich } from '../lib/abgleich/status.svelte';
  import AbgleichPanel from './AbgleichPanel.svelte';
  import HubPanel from './HubPanel.svelte';
  import EinheitenPanel from './EinheitenPanel.svelte';
  import Farbmischer from './Farbmischer.svelte';
  import { eigeneFarbe, hslAlsHsv, leseEigeneFarbe } from '../lib/farben';
  import PapierkorbPanel from './PapierkorbPanel.svelte';
  import KachelEinstellungen from './KachelEinstellungen.svelte';
  import type { Rubrik } from '../lib/types';
  import WertKnopf from './WertKnopf.svelte';
  import ReiterLeiste from './ReiterLeiste.svelte';
  import Sheet from './Sheet.svelte';

  const AUS_EIN = [{ id: 'aus', text: 'Aus' }, { id: 'ein', text: 'Ein' }];
  const eiaus = (b: boolean) => (b ? 'ein' : 'aus');
  // Testversion: In jeder Stufe sind Kachelname, Laden und Notiz einzeln einstellbar. Das umrandete Wort zeigt, was − und + gerade ändern.
  let aktivWort = $state<SkalaWort>('kachel');
  const WOERTER_GR: { id: SkalaWort; text: string; basis: number; klasse: string }[] = [
    { id: 'kachel', text: 'Shoppen', basis: 1.45, klasse: 'probe-k' },
    { id: 'laeden', text: 'Migros', basis: 1, klasse: 'probe-l' },
    { id: 'notiz', text: 'Notiz', basis: 0.85, klasse: 'notiztext' },
  ];
  const stufeVonId = (id: 'normal' | 'gross' | 'sehrgross'): Stufe => (id === 'normal' ? 'Normal' : id === 'gross' ? 'Gross' : 'Sehrgross');
  const wert = (w: SkalaWort, id: 'normal' | 'gross' | 'sehrgross') => anzeige[skalaKey(w, stufeVonId(id))] as number;
  function stelleGroesse(id: 'normal' | 'gross' | 'sehrgross', richtung: -1 | 1) {
    onStufe(id);
    const neu = rundeSkala(wert(aktivWort, id) + richtung * SKALA_SCHRITT, aktivWort === 'notiz' ? SKALA_MIN_NOTIZ : undefined);
    void setzeAnzeige(db, skalaKey(aktivWort, stufeVonId(id)), neu as never);
  }
  const alleGroessenZurueck = () => {
    for (const st of ['Normal', 'Gross', 'Sehrgross'] as Stufe[]) for (const w of ['kachel', 'laeden', 'notiz'] as SkalaWort[]) void setzeAnzeige(db, skalaKey(w, st), STANDARD_ANZEIGE[skalaKey(w, st)] as never);
  };
  const GROESSEN = [
    { id: 'normal', text: 'klein', key: 'skalaNormal' },
    { id: 'gross', text: 'mittel', key: 'skalaGross' },
    { id: 'sehrgross', text: 'gross', key: 'skalaSehrgross' },
  ] as const;

  let {
    name,
    theme,
    akzent,
    begruessung,
    schriftStufe,
    onStufe,
    onName,
    onTheme,
    onAkzent,
    onAkzentVorschau,
    onBegruessung,
    onEingespielt,
    rubriken,
    zahlen,
    onRubrikAendern,
    onRubrikBearbeiten,
    onPapierkorbGeaendert,
    onSchliessen,
  }: {
    name: string;
    theme: Theme;
    akzent: string;
    begruessung: boolean;
    schriftStufe: 'normal' | 'gross' | 'sehrgross';
    onStufe: (s: 'normal' | 'gross' | 'sehrgross') => void;
    onName: (n: string) => void;
    onTheme: (t: Theme) => void;
    onAkzent: (a: string) => void;
    onAkzentVorschau: (a: string) => void;
    onBegruessung: (b: boolean) => void;
    onEingespielt: () => void;
    rubriken: Rubrik[];
    zahlen: Record<string, number>;
    onRubrikAendern: (id: string, aenderung: { name?: string; versteckt?: boolean; farbe?: string }) => Promise<void>;
    onRubrikBearbeiten: (id: string) => void;
    onPapierkorbGeaendert: () => void;
    onSchliessen: () => void;
  } = $props();

  const AKZENTE: [string, string, string][] = [
    ['messing', 'hsl(40 55% 38%)', 'Messing'],
    ['gruen', 'hsl(150 42% 36%)', 'Tannengrün'],
    ['blau', 'hsl(214 62% 44%)', 'Blau'],
    ['bordeaux', 'hsl(350 52% 40%)', 'Bordeaux'],
  ];

  // Akzent im Farbmischer: Start bei der jetzigen Akzentfarbe (Palette oder eigene Mischung).
  const akzentWert = $derived(
    leseEigeneFarbe(akzent) ??
      (() => {
        const m = AKZENTE.find(([id]) => id === akzent)?.[1].match(/hsl\((\d+) (\d+)% (\d+)%\)/);
        return m ? hslAlsHsv(Number(m[1]), Number(m[2]), Number(m[3])) : { h: 40, s: 70, v: 60 };
      })(),
  );
  type Reiter = 'allgemein' | 'darstellung' | 'laeden' | 'artikel' | 'einheiten' | 'knoepfe' | 'kacheln' | 'papierkorb' | 'abgleich' | 'hub';
  let reiter = $state<Reiter>(untrack(() => (hub.zeigeReiter ? 'hub' : abgleich.zeigeReiter ? 'abgleich' : 'allgemein')));
  abgleich.zeigeReiter = false;
  hub.zeigeReiter = false;
  const REITER: [Reiter, string][] = [
    ['allgemein', 'Allgemein'],
    ['darstellung', 'Darstellung'],
    ['laeden', 'Läden'],
    ['artikel', 'Artikel'],
    ['einheiten', 'Einheiten'],
    ['kacheln', 'Kacheln'],
    ['papierkorb', 'Papierkorb'],
    ['knoepfe', 'Knöpfe'],
    ['abgleich', 'Abgleich'],
    ['hub', 'Drive'],
  ].filter(([id]) => (!TESTVERSION || id !== 'abgleich') && (HUB_SICHTBAR || id !== 'hub') && (FUNKTIONEN_SICHTBAR || (id !== 'kacheln' && id !== 'papierkorb'))) as [Reiter, string][];
  type Schalter = { key: { [K in keyof Anzeige]: Anzeige[K] extends boolean ? K : never }[keyof Anzeige]; titel: string; text: string };
  const LAEDEN: Schalter[] = [
    { key: 'zaehler', titel: 'Zähler', text: 'Die Zahl der Artikel steht hinter jedem Laden.' },
    { key: 'ladenSumme', titel: 'Summe je Laden (Einkauf)', text: 'Die Summe der Preise der Artikel im Einkauf steht hinter jedem Laden, wenn Preise erfasst sind.' },
    { key: 'ladenSummeKorb', titel: 'Summe je Laden (Warenkorb)', text: 'Die Summe der Artikel im Warenkorb steht hinter jedem Laden.' },
  ];
  const ARTIKEL: Schalter[] = [
    { key: 'warenkorb', titel: 'Warenkorb', text: 'Ein Artikel wandert erst in den Warenkorb und an der Kasse mit einem Tipp auf «vorhanden». Aus: Abhaken setzt ihn direkt auf vorhanden.' },
    { key: 'ersterGross', titel: 'Erster Buchstabe gross', text: 'Der Name eines Artikels beginnt schon beim Tippen mit einem grossen Buchstaben. Das zweite Wort schreibst du, wie du willst. Beim Speichern ist der erste Buchstabe immer gross, auch mit ausgeschaltetem Schalter.' },
    { key: 'reiterAlle', titel: 'Reiter «Alle»', text: 'Ein zusätzlicher Reiter zeigt alles in einer Liste: was du brauchst und was du hast. Das Symbol links zeigt bei jedem Artikel, wo er steht.' },
    { key: 'gruppenZu', titel: 'Gruppen eingeklappt', text: 'Die Kategorien in einem Laden sind beim Öffnen eingeklappt.' },
    { key: 'menue', titel: 'Weitere Optionen', text: 'Hinter jedem Artikel steht ein ⋮ mit den Schnellaktionen.' },
    { key: 'sterne', titel: 'Prioritäten anzeigen', text: 'Die Sterne stehen in der Liste unter dem Namen.' },
    { key: 'preis', titel: 'Preis anzeigen', text: 'Der Preis steht in der Liste unter dem Namen.' },
    { key: 'summenzeile', titel: 'Gesamtsumme', text: 'Unter der Einkaufsliste steht die Summe, wenn Preise erfasst sind.' },
  ];
  // «Andere Zeit» bleibt offen, bis eine gültige Zahl gespeichert ist.
  let andereAuto = $state(false);
  const autoWahl = $derived(andereAuto || (anzeige.autoVerbergen !== 0 && anzeige.autoVerbergen !== 6 && anzeige.autoVerbergen !== 12) ? 'x' : String(anzeige.autoVerbergen));
  function waehleAuto(id: string) {
    andereAuto = id === 'x';
    if (id !== 'x') void setzeAnzeige(db, 'autoVerbergen', Number(id) as never);
  }
  const NOTIZ_TEXT: Record<NotizModus, string> = { aus: 'Aus', text: 'Text', icon: 'Symbol', laufschrift: 'Laufschrift' };
  const KNOEPFE: Schalter[] = [
    { key: 'knopfSucheUeberall', titel: 'Suche überall', text: 'Knopf zum Durchsuchen aller Artikel auf dem Startbildschirm.' },
    { key: 'knopfSchrift', titel: 'Schriftgrösse', text: 'Knopf «AAA» auf dem Startbildschirm.' },
    { key: 'knopfHome', titel: 'Start auf der Abos-Seite', text: 'Knopf mit dem Haus in der Kopfzeile der Abos. Für Läden und Listen steht er weiter unten bei «Knopfzeile».' },
    { key: 'wischen', titel: 'Wischen', text: 'In der Läden-Liste öffnet ein Wisch nach links den Laden, im Laden führt ein Wisch nach rechts zurück.' },
    { key: 'knopfDunkel', titel: 'Hell und Dunkel', text: 'Knopf für den Wechsel zwischen hellem und dunklem Modus auf dem Startbildschirm.' },
  ];
  const KNOPF_TEXT: Record<KnopfId, string> = { schrift: 'Schriftgrösse (AAA)', dunkel: 'Hell / Dunkel', suche: 'Suche überall', rechner: 'Preisrechner', spalten: 'Spalten 2 / 3', einstellungen: 'Einstellungen' };
  const KNOPF_ICON: Record<KnopfId, string> = { schrift: 'AAA', dunkel: '◐', suche: '🔍', rechner: '🖩', spalten: '▯▯▯', einstellungen: '⚙' };
  // Reihenfolge der Knöpfe: am Griff ziehen. Gewechselt wird, wenn der Finger die Mitte des Nachbarn erreicht.
  let ziehId = $state<KnopfId | null>(null);
  function ziehBeginn(e: PointerEvent, id: KnopfId) {
    ziehId = id;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function ziehBewegt(e: PointerEvent) {
    if (!ziehId) return;
    const zeilen = [...document.querySelectorAll<HTMLElement>('.knopfliste [data-knopf]')];
    const ziel = zeilen.find((el) => {
      const r = el.getBoundingClientRect();
      return e.clientY >= r.top && e.clientY <= r.bottom;
    });
    const zid = ziel?.dataset.knopf as KnopfId | undefined;
    if (!zid || zid === ziehId) return;
    const o = [...anzeige.knopfOrdnung];
    o.splice(o.indexOf(ziehId), 1);
    o.splice(o.indexOf(zid) + (anzeige.knopfOrdnung.indexOf(zid) > anzeige.knopfOrdnung.indexOf(ziehId) ? 1 : 0), 0, ziehId);
    anzeige.knopfOrdnung = bereinigeKnopfOrdnung(o);
  }
  function ziehEnde() {
    if (ziehId) void setzeAnzeige(db, 'knopfOrdnung', [...anzeige.knopfOrdnung]);
    ziehId = null;
  }
  function verschiebe(id: KnopfId, d: -1 | 1) {
    const o = [...anzeige.knopfOrdnung];
    const i = o.indexOf(id);
    const j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j]!, o[i]!];
    void setzeAnzeige(db, 'knopfOrdnung', o);
  }
  // Knopfzeilen der Ebenen Rubrik und Laden: ein- und ausschalten, verschieben.
  const EBENEN: { id: Ebene; titel: string; text: string; key: 'knoepfeRubrik' | 'knoepfeLaden' }[] = [
    { id: 'rubrik', titel: 'Knopfzeile in der Rubrik (Läden)', text: 'Die Seite mit den Läden einer Rubrik.', key: 'knoepfeRubrik' },
    { id: 'laden', titel: 'Knopfzeile im Laden (Artikel)', text: 'Die Seite mit den Artikeln eines Ladens.', key: 'knoepfeLaden' },
  ];
  const ebeneText = (e: Ebene, id: string) => EBENEN_KNOEPFE[e].find((k) => k.id === id)?.text ?? id;
  const ebeneIcon = (e: Ebene, id: string) => EBENEN_KNOEPFE[e].find((k) => k.id === id)?.icon ?? null;
  function speichereEbene(key: 'knoepfeRubrik' | 'knoepfeLaden', neu: { ordnung: string[]; aus: string[] }) {
    anzeige[key] = neu;
    void setzeAnzeige(db, key, { ordnung: [...neu.ordnung], aus: [...neu.aus] } as never);
  }
  function uebertrageAuf(von: (typeof EBENEN)[number]) {
    const ziel = EBENEN.find((x) => x.id !== von.id)!;
    speichereEbene(ziel.key, uebertrage(anzeige[von.key], anzeige[ziel.key], ziel.id));
    zeigeToast(`Reihenfolge und Auswahl in «${ziel.titel.replace('Knopfzeile ', '')}» übernommen`);
  }
  // Fotos: Platzbedarf anzeigen und alle löschen können.
  let fotoInfo = $state({ anzahl: 0, bytes: 0 });
  let fotosLoeschenFrage = $state(false);
  const groesse = (b: number) => (b < 1024 * 1024 ? `${Math.max(0, Math.round(b / 1024))} KB` : `${(b / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`);
  async function ladeFotoInfo() {
    fotoInfo = await fotoStatistik(db);
  }
  onMount(ladeFotoInfo);
  async function alleFotosLoeschen() {
    await loescheAlleFotos(db);
    fotosLoeschenFrage = false;
    await ladeFotoInfo();
    meldung = 'Alle Fotos wurden gelöscht.';
  }

  const VORSCHAU_TEXT: Record<VorschauModus, string> = { aus: 'Aus', laufschrift: 'Laufschrift', wechselnd: 'Wechselnd' };

  // Startwert bewusst nur einmal übernommen, danach gehört das Feld dem Benutzer.
  let neuerName = $state(untrack(() => name));
  let meldung = $state('');
  let letzteSicherung = $state<string | null>(ladeLetzteSicherung());
  const sicherungWann = $derived.by(() => {
    if (!letzteSicherung) return 'noch nie';
    const t = Math.floor((Date.now() - new Date(letzteSicherung).getTime()) / 86_400_000);
    return t <= 0 ? 'heute' : t === 1 ? 'vor 1 Tag' : `vor ${t} Tagen`;
  });
  let fehler = $state('');
  // $state.raw: kein Proxy. IndexedDB kann Proxy-Objekte nicht speichern (DataCloneError).
  let wartet = $state.raw<Sicherung | null>(null);

  async function herunterladen() {
    fehler = '';
    meldung = '';
    try {
      await ladeSicherungHerunter(db, APP_VERSION);
      letzteSicherung = ladeLetzteSicherung();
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

{#snippet schalterZeilen(liste: Schalter[])}
  {#each liste as z (z.key)}
    <WertKnopf titel={z.titel} text={z.text} optionen={AUS_EIN} wert={eiaus(anzeige[z.key])} onWahl={(id) => setzeAnzeige(db, z.key, id === 'ein')} />
  {/each}
{/snippet}

<Sheet titel="Einstellungen" {onSchliessen} speichert>
  <ReiterLeiste klasse="scroll">
    {#each REITER as [id, text] (id)}
      <button role="tab" aria-selected={reiter === id} onclick={(e) => { reiter = id; e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }}>{text}</button>
    {/each}
  </ReiterLeiste>

  {#if reiter === 'allgemein'}
    <label class="lbl" for="meinname">Dein Name</label>
    <input id="meinname" class="field" bind:value={neuerName} maxlength="40" onchange={() => neuerName.trim() && onName(neuerName.trim())} />

    <p class="lbl">Daten</p>
    <p class="muted" style="margin-top:0">Deine Daten liegen nur auf diesem Gerät. Lade jede Woche eine Sicherung herunter. Die Datei liegt im Ordner «Downloads» und übersteht ein Löschen der Browserdaten. <b id="sicherungwann">Letzte Sicherung: {sicherungWann}.</b></p>
    <button class="btn zweit" onclick={herunterladen}>Sicherung herunterladen</button>
    <label class="btn zweit" style="cursor:pointer">
      Aus Sicherung wiederherstellen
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
  {:else if reiter === 'darstellung'}
    <WertKnopf titel="Hell oder dunkel" optionen={[{ id: 'system', text: 'System' }, { id: 'light', text: 'Hell' }, { id: 'dark', text: 'Dunkel' }]} wert={theme} onWahl={(id) => onTheme(id as Theme)} />

    <p class="lbl">Akzentfarbe</p>
    <div class="swatches">
      {#each AKZENTE as [id, farbe, label] (id)}
        <button class="sw" style="background:{farbe}" aria-pressed={akzent === id} aria-label={label} onclick={() => onAkzent(id)}></button>
      {/each}
    </div>
    {#if FUNKTIONEN_SICHTBAR}
      <Farbmischer eigen={!!leseEigeneFarbe(akzent)} wert={akzentWert} onAendern={(c) => onAkzentVorschau(eigeneFarbe(c))} onFertig={(c) => onAkzent(eigeneFarbe(c))} />
      <button class="btn zweit" type="button" onclick={() => onAkzent('messing')}>Standard</button>
    {/if}

    {#if FUNKTIONEN_SICHTBAR}
      <WertKnopf titel="Zurück-Knopf von Android" text="Bleibt in der App: Zurück schliesst Fenster und geht eine Ebene hoch, erst zweimal Zurück auf dem Startbildschirm beendet die App. Beendet die App: Zurück verlässt die App sofort." optionen={[{ id: 'ein', text: 'Bleibt in der App' }, { id: 'aus', text: 'Beendet die App' }]} wert={anzeige.zurueckInApp ? 'ein' : 'aus'} onWahl={(id) => setzeAnzeige(db, 'zurueckInApp', id === 'ein')} />
      <WertKnopf titel="Rückgängig-Knopf" text="Nach dem Löschen und Abhaken erscheint ein kleiner runder Knopf (6 Sekunden), den du verschieben kannst. Aus: keine Hinweise und kein Rückgängig, nur Fehler bleiben sichtbar." optionen={AUS_EIN} wert={eiaus(anzeige.rueckgaengig)} onWahl={(id) => setzeAnzeige(db, 'rueckgaengig', id === 'ein')} />
      <p class="lbl">Kacheln</p>
      <WertKnopf titel="Spalten der Kacheln" optionen={[{ id: '2', text: '2 Spalten' }, { id: '3', text: '3 Spalten' }]} wert={String(anzeige.spalten)} onWahl={(id) => setzeAnzeige(db, 'spalten', id === '3' ? 3 : 2)} />
      <WertKnopf titel="Seiten mit Wischen" text="Der Startbildschirm hat Seiten mit je 3 Zeilen. Seitlich wischen oder auf die Punkte tippen. Verschieben geht innerhalb einer Seite." optionen={AUS_EIN} wert={eiaus(anzeige.seiten)} onWahl={(id) => setzeAnzeige(db, 'seiten', id === 'ein')} />
    {/if}

    <p class="lbl">Anzeige</p>
    <WertKnopf titel="Begrüssung mit Butler" text="Datum und Gruss auf dem Startbildschirm." optionen={AUS_EIN} wert={eiaus(begruessung)} onWahl={(id) => onBegruessung(id === 'ein')} />

    <p class="lbl">Schrift</p>
    <p class="muted" style="margin-top:0">Gilt für die ganze App auf diesem Gerät. Die Namen stehen in der gewählten Schrift.</p>
    <SchriftWahl titel="Kacheln (Rubriken)" wert={anzeige.schriftKachel} onWahl={(id) => setzeAnzeige(db, 'schriftKachel', id)} />
    <SchriftWahl titel="Läden" wert={anzeige.schriftLaeden} onWahl={(id) => setzeAnzeige(db, 'schriftLaeden', id)} />
    <SchriftWahl titel="Notiz" wert={anzeige.schriftNotiz} onWahl={(id) => setzeAnzeige(db, 'schriftNotiz', id)} />

    <p class="lbl">Schriftgrösse: klein, mittel, gross</p>
    <p class="muted" style="margin-top:0">Die drei Stufen des AAA-Knopfs oben: klein, mittel und gross. Tippe eine Stufe an, um sie anzusehen, dann stellst du sie mit − und + ein.{#if FUNKTIONEN_SICHTBAR}&nbsp;Tippe ein Wort an (Shoppen, Migros, Notiz): Das umrandete Wort ändern − und + in dieser Stufe.{/if}</p>
    {#if FUNKTIONEN_SICHTBAR}
      <div class="groesse">
        {#each GROESSEN as g (g.id)}
          <div class="zeile">
            <div class="wahl" class:an={schriftStufe === g.id} role="group" aria-label="Stufe {g.text}">
              <button type="button" class="stufe stufenknopf" aria-pressed={schriftStufe === g.id} onclick={() => onStufe(g.id)}>{g.text}</button>
              <span class="probe">
                {#each WOERTER_GR as w (w.id)}
                  <button type="button" class="pw {w.klasse}" class:aktiv={schriftStufe === g.id && aktivWort === w.id} aria-pressed={schriftStufe === g.id && aktivWort === w.id} aria-label="{w.text} in Stufe {g.text}" style="font-size:{w.basis * wert(w.id, g.id)}rem" onclick={() => { onStufe(g.id); aktivWort = w.id; }}>{w.text}</button>
                {/each}
              </span>
            </div>
            <div class="stepper">
              <button type="button" aria-label="Stufe {g.text} verkleinern" onclick={() => stelleGroesse(g.id, -1)}>−</button>
              <output aria-label="Stufe {g.text} in Prozent">{Math.round(wert(aktivWort, g.id) * 100)} %</output>
              <button type="button" aria-label="Stufe {g.text} vergrössern" onclick={() => stelleGroesse(g.id, 1)}>+</button>
            </div>
          </div>
        {/each}
      </div>
      <button class="btn zweit" type="button" onclick={alleGroessenZurueck}>Grössen zurücksetzen</button>
    {:else}
    <div class="groesse">
      {#each GROESSEN as g (g.id)}
        <div class="zeile">
          <button type="button" class="wahl" aria-pressed={schriftStufe === g.id} aria-label="Stufe {g.text}" onclick={() => onStufe(g.id)}>
            <span class="stufe">{g.text}</span>
            <!-- Probe in den gewählten Schriften und in genau der Grösse dieser Stufe -->
            <span class="probe">
              <span class="probe-k" style="font-size:{1.45 * anzeige[g.key]}rem">Shoppen</span>
              <span class="probe-l" style="font-size:{anzeige[g.key]}rem">Migros</span>
              <span class="notiztext" style="font-size:{0.85 * anzeige[g.key]}rem">Notiz</span>
            </span>
          </button>
          <div class="stepper">
            <button type="button" aria-label="Stufe {g.text} verkleinern" onclick={() => { onStufe(g.id); void setzeAnzeige(db, g.key, rundeSkala(anzeige[g.key] - SKALA_SCHRITT)); }}>−</button>
            <output aria-label="Stufe {g.text} in Prozent">{Math.round(anzeige[g.key] * 100)} %</output>
            <button type="button" aria-label="Stufe {g.text} vergrössern" onclick={() => { onStufe(g.id); void setzeAnzeige(db, g.key, rundeSkala(anzeige[g.key] + SKALA_SCHRITT)); }}>+</button>
          </div>
        </div>
      {/each}
    </div>
    <button class="btn zweit" type="button" onclick={() => { void setzeAnzeige(db, 'skalaNormal', STANDARD_ANZEIGE.skalaNormal); void setzeAnzeige(db, 'skalaGross', STANDARD_ANZEIGE.skalaGross); void setzeAnzeige(db, 'skalaSehrgross', STANDARD_ANZEIGE.skalaSehrgross); }}>Grössen zurücksetzen</button>
    {/if}

  {:else if reiter === 'laeden'}
    <p class="muted" style="margin-top:0">Die Schalter ändern nur die Anzeige, nie deine Daten.</p>
    <p class="muted" style="margin-top:0">Vorschauzeile: zeigt unter dem Namen, was in diesem Laden benötigt wird.</p>
    <WertKnopf titel="Vorschauzeile" optionen={VORSCHAU_MODI.map((m) => ({ id: m, text: VORSCHAU_TEXT[m] }))} wert={anzeige.vorschau} onWahl={(id) => setzeAnzeige(db, 'vorschau', id as VorschauModus)} />
    {@render schalterZeilen(LAEDEN)}
  {:else if reiter === 'artikel'}
    <p class="muted" style="margin-top:0">Die Schalter ändern nur die Anzeige, nie deine Daten.</p>
    {@render schalterZeilen(ARTIKEL)}
    <p class="muted" style="margin-top:8px">Notiz in der Liste. Symbol: ein kleiner Notizblock, ein Tipp darauf zeigt die Notiz. Laufschrift: der Text läuft unter dem Namen durch.</p>
    <WertKnopf titel="Notiz anzeigen" optionen={NOTIZ_MODI.map((m) => ({ id: m, text: NOTIZ_TEXT[m] }))} wert={anzeige.notiz} onWahl={(id) => setzeAnzeige(db, 'notiz', id as NotizModus)} />

    <p class="lbl">Sortiment</p>
    <p class="muted" style="margin-top:0">Verborgene Artikel sind nicht in der Liste und nicht gezählt. Die Suche findet sie, und mit «Auf die Liste setzen» sind sie wieder da. «Automatisch verbergen» betrifft Artikel im Sortiment, die so lange nicht benutzt wurden.</p>
    <WertKnopf titel="Automatisch verbergen" optionen={[{ id: '0', text: 'Aus' }, { id: '6', text: '6 Monate' }, { id: '12', text: '12 Monate' }, { id: 'x', text: 'Andere Zeit' }]} wert={autoWahl} onWahl={waehleAuto} />
    {#if autoWahl === 'x'}
      <label class="lbl2" for="automonate">Nach so vielen Monaten (1 bis 120)</label>
      <input id="automonate" class="field" type="number" min="1" max="120" step="1" value={anzeige.autoVerbergen && ![6, 12].includes(anzeige.autoVerbergen) ? anzeige.autoVerbergen : ''} placeholder="z.B. 18" onchange={(e) => { const n = Math.round(Number(e.currentTarget.value)); if (n >= 1 && n <= 120) void setzeAnzeige(db, 'autoVerbergen', n as never); }} />
    {/if}

    <p class="lbl">Fotos</p>
    <WertKnopf titel="Fotos bei Artikeln" text="Ein Artikel kann ein Foto haben (aufnehmen oder aus der Galerie). Fotos werden verkleinert, liegen nur auf diesem Gerät und sind nicht in der Sicherung." optionen={AUS_EIN} wert={eiaus(anzeige.fotos)} onWahl={(id) => setzeAnzeige(db, 'fotos', id === 'ein')} />
    <p class="muted">{fotoInfo.anzahl} {fotoInfo.anzahl === 1 ? 'Foto' : 'Fotos'}, zusammen {groesse(fotoInfo.bytes)}.</p>
    {#if fotoInfo.anzahl > 0}
      {#if !fotosLoeschenFrage}
        <button class="btn zweit" type="button" onclick={() => (fotosLoeschenFrage = true)}>Alle Fotos löschen …</button>
      {:else}
        <div class="warnbox" role="alert">
          Alle {fotoInfo.anzahl} Fotos löschen? Das lässt sich nicht rückgängig machen.
          <button class="btn danger" type="button" onclick={alleFotosLoeschen}>Ja, alle löschen</button>
          <button class="btn zweit" type="button" onclick={() => (fotosLoeschenFrage = false)}>Abbrechen</button>
        </div>
      {/if}
    {/if}
    {#if meldung}<p class="ok">{meldung}</p>{/if}
  {:else if reiter === 'kacheln'}
    <KachelEinstellungen {rubriken} {zahlen} onAendern={onRubrikAendern} onBearbeiten={onRubrikBearbeiten} />
  {:else if reiter === 'papierkorb'}
    <PapierkorbPanel onGeaendert={onPapierkorbGeaendert} />
  {:else if reiter === 'einheiten'}
    <EinheitenPanel />
  {:else if reiter === 'abgleich'}
    <AbgleichPanel />
  {:else if reiter === 'hub'}
    <HubPanel {onEingespielt} />
  {:else}
    {#if FUNKTIONEN_SICHTBAR}
      <p class="lbl" style="margin-top:0">Knopfzeile auf dem Startbildschirm</p>
      <p class="muted" style="margin-top:0">Wo die Knöpfe stehen und wie viele. Die Einstellungen sind immer dabei.</p>
      <WertKnopf titel="Lage der Knopfzeile" optionen={[{ id: 'oben', text: 'Oben' }, { id: 'unten', text: 'Unten' }]} wert={anzeige.knopfLage} onWahl={(id) => setzeAnzeige(db, 'knopfLage', id as 'oben' | 'unten')} />
      <WertKnopf titel="Reihen der Knopfzeile" optionen={[{ id: '1', text: '1 Reihe (4)' }, { id: '2', text: '2 Reihen (8)' }]} wert={String(anzeige.knopfReihen)} onWahl={(id) => setzeAnzeige(db, 'knopfReihen', id === '2' ? 2 : 1)} />
      <WertKnopf titel="Preisrechner auf dem Startbildschirm" text="Knopf mit dem Rechner in der Knopfzeile." optionen={AUS_EIN} wert={eiaus(anzeige.knopfStartRechner)} onWahl={(id) => setzeAnzeige(db, 'knopfStartRechner', id === 'ein')} />
      <WertKnopf titel="Spalten-Knopf auf dem Startbildschirm" text="Wechselt zwischen 2 und 3 Spalten. Das Symbol zeigt den nächsten Zustand." optionen={AUS_EIN} wert={eiaus(anzeige.knopfSpalten)} onWahl={(id) => setzeAnzeige(db, 'knopfSpalten', id === 'ein')} />
      <p class="lbl">Reihenfolge</p>
      <p class="muted" style="margin-top:0">Am Griff ≡ ziehen oder mit ▲ ▼ verschieben.</p>
      <div class="knopfliste">
        {#each anzeige.knopfOrdnung as id (id)}
          <div class="krow" data-knopf={id} class:zieht={ziehId === id}>
            <span class="griff" role="presentation" onpointerdown={(e) => ziehBeginn(e, id)} onpointermove={ziehBewegt} onpointerup={ziehEnde} onpointercancel={ziehEnde}>≡</span>
            <span class="kicon">{KNOPF_ICON[id]}</span>
            <span class="ktext">{KNOPF_TEXT[id]}</span>
            <button class="iconbtn" aria-label="{KNOPF_TEXT[id]} nach oben" onclick={() => verschiebe(id, -1)}>▲</button>
            <button class="iconbtn" aria-label="{KNOPF_TEXT[id]} nach unten" onclick={() => verschiebe(id, 1)}>▼</button>
          </div>
        {/each}
      </div>
      <p class="lbl">Weitere Knöpfe</p>
    {/if}
    {#if FUNKTIONEN_SICHTBAR}
      {#each EBENEN as eb (eb.id)}
        {@const cfg = anzeige[eb.key]}
        <p class="lbl" id="knopfebene-{eb.id}">{eb.titel}</p>
        <p class="muted" style="margin-top:0">{eb.text} Schalter = anzeigen. In der Leiste selbst: Knopf etwa 1 Sekunde halten und ziehen.</p>
        <div class="knopfliste">
          {#each cfg.ordnung as id (id)}
            {@const an = !cfg.aus.includes(id)}
            <div class="krow" data-ebeneknopf="{eb.id}:{id}">
              <span class="kicon">{#if ebeneIcon(eb.id, id)}<Icon name={ebeneIcon(eb.id, id) as string} size={20} />{:else}123{/if}</span>
              <span class="ktext">{ebeneText(eb.id, id)}</span>
              <button class="iconbtn" aria-label="{ebeneText(eb.id, id)} nach links" onclick={() => speichereEbene(eb.key, verschiebeKnopf(cfg, id, -1))}>◀</button>
              <button class="iconbtn" aria-label="{ebeneText(eb.id, id)} nach rechts" onclick={() => speichereEbene(eb.key, verschiebeKnopf(cfg, id, 1))}>▶</button>
              <button type="button" class="wertknopf" class:ein={an} role="switch" aria-checked={an} aria-label="{ebeneText(eb.id, id)} anzeigen" onclick={() => speichereEbene(eb.key, schalteKnopf(cfg, id))}>{an ? 'Ein' : 'Aus'}</button>
            </div>
          {/each}
        </div>
        {#if cfg.aus.includes('zurueck')}
          <p class="muted" id="zurueckhinweis-{eb.id}">Ohne «Zurück»-Knopf kommst du mit der Zurück-Taste von Android zurück.{anzeige.zurueckInApp ? '' : ' Der Schalter «Zurück-Knopf von Android: Bleibt in der App» ist aus, dann verlässt die Taste die App.'}</p>
          {#if !anzeige.zurueckInApp}<button class="btn zweit" type="button" onclick={() => setzeAnzeige(db, 'zurueckInApp', true)}>«Bleibt in der App» einschalten</button>{/if}
        {/if}
        <button class="btn zweit" type="button" onclick={() => uebertrageAuf(eb)}>Reihenfolge und Auswahl auf die andere Ebene übertragen</button>
      {/each}
    {/if}
    <p class="muted" style="margin-top:0">Welche Knöpfe in den Kopfzeilen stehen. Die Einstellungen selbst bleiben immer erreichbar.</p>
    {@render schalterZeilen(KNOEPFE)}
  {/if}

  {#if reiter !== 'allgemein' && reiter !== 'abgleich' && reiter !== 'hub' && reiter !== 'einheiten' && reiter !== 'kacheln' && reiter !== 'papierkorb'}
    <button class="btn zweit" type="button" onclick={() => setzeAnzeigeZurueck(db)}>Alles auf Standard zurücksetzen</button>
  {/if}
  {#if reiter === 'allgemein'}
    <p class="foot" id="katalogzahl">Strichcodes unbekannter Artikel: {katStat.gefunden} im Katalog gefunden, {katStat.nichtGefunden} nicht gefunden{katStat.nichtErreichbar ? `, ${katStat.nichtErreichbar} Katalog nicht erreichbar` : ''}.</p>
  {/if}
  <p class="foot">Max Butler {APP_VERSION}{TESTVERSION ? ' (Testversion)' : ''}</p>
</Sheet>
