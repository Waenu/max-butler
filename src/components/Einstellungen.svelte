<script module lang="ts">
  export type Theme = 'system' | 'light' | 'dark';
</script>

<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { ladeKatalogStatistik, LEERE_STATISTIK } from '../lib/katalogStatistik';
  import { pruefeSicherung, spieleSicherungEin, type Sicherung } from '../lib/backup';
  import { ersetzeAnzeige, anzeige, setzeAnzeige, setzeAnzeigeZurueck } from '../lib/anzeige.svelte';
  import { rundeSkala, SKALA_MIN_NOTIZ, SKALA_SCHRITT, skalaKey, STANDARD_ANZEIGE, type SkalaWort, type Stufe, type TastenRueckmeldung } from '../lib/anzeigeKern';
  import SchriftWahl from './SchriftWahl.svelte';
  import Icon from './Icon.svelte';
  import { EBENEN_KNOEPFE, MAX_EBENE, schalteKnopf, type Ebene } from '../lib/knoepfe';
  import { NOTIZ_MODI, ordneEinstellungsReiter, startPlaetze, startMax, type KnopfId, VORSCHAU_MODI, type Anzeige, type NotizModus, type VorschauModus } from '../lib/anzeigeKern';
  import { fotoStatistik, loescheAlleFotos } from '../lib/fotos';
  import { db } from '../lib/instanz';
  let katStat = $state({ ...LEERE_STATISTIK });
  onMount(() => { void ladeKatalogStatistik(db).then((s) => (katStat = s)).catch(() => {}); });
  import { FUNKTIONEN_SICHTBAR, HUB_SICHTBAR, TESTVERSION } from '../lib/variante';
  import { APP_VERSION } from '../lib/version';
  import CsvExport from './CsvExport.svelte';
  import CsvImport from './CsvImport.svelte';
  import { ladeLetzteSicherung, ladeSicherungHerunter } from '../lib/sicherungHinweis';
  import { hub } from '../lib/hub/hubStatus.svelte';
  import { abgleich } from '../lib/abgleich/status.svelte';
  import AbgleichPanel from './AbgleichPanel.svelte';
  import HubPanel from './HubPanel.svelte';
  import EinheitenPanel from './EinheitenPanel.svelte';
  import KategorienPanel from './KategorienPanel.svelte';
  import LaedenVerwalten from './LaedenVerwalten.svelte';
  import Farbmischer from './Farbmischer.svelte';
  import { eigeneFarbe, hslAlsHsv, hsvZuRgb, leseEigeneFarbe } from '../lib/farben';
  import { ladeEigenenStandard, merkeEigenenStandard, type EigenerStandard } from '../lib/eigenerStandard';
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
    onNeueRubrik,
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
    onNeueRubrik: () => void;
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

  // Vier eigene Akzentplätze: ein Tipp wählt den Platz als Akzentfarbe, der Farbmischer ändert den gewählten Platz.
  const cssAkzent = (a: string): string => {
    const preset = AKZENTE.find(([id]) => id === a)?.[1];
    if (preset) return preset;
    const h = leseEigeneFarbe(a);
    if (!h) return 'hsl(40 55% 38%)';
    const [r, g, b] = hsvZuRgb(h);
    return `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`;
  };
  const akzentHsv = (a: string) => {
    const m = AKZENTE.find(([id]) => id === a)?.[1].match(/hsl\((\d+) (\d+)% (\d+)%\)/);
    return leseEigeneFarbe(a) ?? (m ? hslAlsHsv(Number(m[1]), Number(m[2]), Number(m[3])) : { h: 40, s: 70, v: 60 });
  };
  let platz = $state(untrack(() => Math.max(0, anzeige.akzentFarben.indexOf(akzent))));
  const akzentWert = $derived(akzentHsv(anzeige.akzentFarben[platz] ?? akzent));
  function waehlePlatz(i: number) {
    platz = i;
    onAkzent(anzeige.akzentFarben[i]!);
  }
  function speicherePlatz(farbe: string) {
    const neu = [...anzeige.akzentFarben];
    neu[platz] = farbe;
    void setzeAnzeige(db, 'akzentFarben', neu);
    onAkzent(farbe);
  }
  const platzStandard = () => speicherePlatz(AKZENTE[platz]![0]);

  // Zurücksetzen und eigener Standard (nur hier, in «Allgemein»).
  let standard = $state<EigenerStandard | null>(null);
  let resetFrage = $state<null | 'eigen' | 'werk'>(null);
  let resetMeldung = $state('');
  void ladeEigenenStandard(db).then((x) => (standard = x));
  async function standardMerken() {
    await merkeEigenenStandard(db, { theme, akzent, schrift: schriftStufe, anzeige: $state.snapshot(anzeige) });
    standard = await ladeEigenenStandard(db);
    resetMeldung = 'Deine jetzigen Einstellungen sind dein Standard.';
  }
  async function aufEigenenStandard() {
    if (!standard) return;
    await ersetzeAnzeige(db, standard.anzeige);
    onTheme(standard.theme as Theme);
    onAkzent(standard.akzent);
    onStufe(standard.schrift as 'normal' | 'gross' | 'sehrgross');
    platz = Math.max(0, anzeige.akzentFarben.indexOf(standard.akzent));
    resetFrage = null;
    resetMeldung = 'Auf deinen Standard zurückgesetzt.';
  }
  async function aufWerk() {
    await setzeAnzeigeZurueck(db);
    onTheme('system');
    onAkzent('messing');
    onStufe('normal');
    platz = 0;
    resetFrage = null;
    resetMeldung = 'Auf die Werkseinstellung zurückgesetzt.';
  }
  type Reiter = 'allgemein' | 'darstellung' | 'laeden' | 'artikel' | 'einheiten' | 'knoepfe' | 'kacheln' | 'papierkorb' | 'daten';
  let reiter = $state<Reiter | null>(untrack(() => (hub.zeigeReiter || abgleich.zeigeReiter ? 'daten' : anzeige.einstellungenAufbau === 'kacheln' ? null : 'allgemein')));
  abgleich.zeigeReiter = false;
  hub.zeigeReiter = false;
  const REITER: [Reiter, string][] = [
    ['allgemein', 'Allgemein'],
    ['darstellung', 'Darstellung'],
    ['laeden', 'Läden'],
    ['artikel', 'Artikel'],
    ['einheiten', 'Einheiten & Kategorien'],
    ['kacheln', 'Kacheln'],
    ['papierkorb', 'Papierkorb'],
    ['knoepfe', 'Knöpfe'],
    ['daten', 'Daten & Sicherung'],
  ].filter(([id]) => (FUNKTIONEN_SICHTBAR || (id !== 'kacheln' && id !== 'papierkorb'))) as [Reiter, string][];
  // Reiter in eigener Reihenfolge; Halten (0,6 s) und Ziehen verschiebt einen Reiter.
  const reiterGeordnet = $derived.by(() => {
    const ids = ordneEinstellungsReiter(anzeige.einstellungsReiter);
    return ids.map((id) => REITER.find(([x]) => x === id)).filter((x): x is [Reiter, string] => !!x);
  });
  let gehobenReiter = $state<string | null>(null);
  let reiterZiel = $state<string | null>(null);
  let reiterSchwebe = $state({ x: 0, y: 0, w: 0, h: 0 });
  let reiterTimer: ReturnType<typeof setTimeout> | undefined;
  let reiterKlickSchlucken = false;
  let reiterStart = { x: 0, y: 0 };
  let reiterGriff = { x: 0, y: 0 };
  let reiterAuto: ReturnType<typeof setInterval> | undefined;
  const reiterSperre = (e: TouchEvent) => {
    if (gehobenReiter && e.cancelable) e.preventDefault();
  };
  function reiterBeginn(e: PointerEvent, id: string) {
    reiterKlickSchlucken = false;
    reiterStart = { x: e.clientX, y: e.clientY };
    clearTimeout(reiterTimer);
    window.addEventListener('touchmove', reiterSperre, { passive: false });
    const el = e.currentTarget as HTMLElement;
    reiterTimer = setTimeout(() => {
      const r = el.getBoundingClientRect();
      reiterGriff = { x: reiterStart.x - r.left, y: reiterStart.y - r.top };
      reiterSchwebe = { x: r.left, y: r.top, w: r.width, h: r.height };
      gehobenReiter = id;
      reiterKlickSchlucken = true;
      navigator.vibrate?.(30);
      window.addEventListener('pointermove', reiterBewegen);
      window.addEventListener('pointerup', reiterEnde);
      window.addEventListener('pointercancel', reiterEnde);
    }, 1000);
  }
  function reiterVorLang(e: PointerEvent) {
    if (gehobenReiter) return;
    if (Math.abs(e.clientX - reiterStart.x) > 10 || Math.abs(e.clientY - reiterStart.y) > 10) {
      clearTimeout(reiterTimer);
      window.removeEventListener('touchmove', reiterSperre);
    }
  }
  /** Losgelassen oder abgebrochen, bevor der Reiter angehoben wurde: nichts anheben. */
  function reiterAbbruch() {
    if (gehobenReiter) return;
    clearTimeout(reiterTimer);
    window.removeEventListener('touchmove', reiterSperre);
  }
  function reiterBewegen(e: PointerEvent) {
    if (!gehobenReiter) return;
    reiterSchwebe = { ...reiterSchwebe, x: e.clientX - reiterGriff.x, y: e.clientY - reiterGriff.y };
    let ziel: string | null = null;
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      const t = (el as HTMLElement).closest?.('[data-reiter]') as HTMLElement | null;
      if (t && t.dataset.reiter !== gehobenReiter) {
        ziel = t.dataset.reiter!;
        break;
      }
    }
    reiterZiel = ziel;
    // Am Rand schiebt sich die Leiste weiter.
    const leiste = document.querySelector<HTMLElement>('.sheet .tabs');
    clearInterval(reiterAuto);
    if (leiste) {
      const r = leiste.getBoundingClientRect();
      const richtung = e.clientX < r.left + 40 ? -1 : e.clientX > r.right - 40 ? 1 : 0;
      if (richtung) reiterAuto = setInterval(() => leiste.scrollBy({ left: richtung * 14 }), 30);
    }
  }
  const BEREICH_ICONS: Record<string, string> = { allgemein: 'zahnrad', darstellung: 'sun', kacheln: 'spalten3', laeden: 'cart', artikel: 'tag', einheiten: 'liste', knoepfe: 'sliders', papierkorb: 'trash', daten: 'kalender' };
  async function schiebeReiter(i: number, richtung: -1 | 1) {
    const ids = reiterGeordnet.map(([id]) => id as string);
    const j = i + richtung;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    await setzeAnzeige(db, 'einstellungsReiter', ids);
  }
  async function reiterEnde() {
    window.removeEventListener('pointermove', reiterBewegen);
    window.removeEventListener('pointerup', reiterEnde);
    window.removeEventListener('pointercancel', reiterEnde);
    window.removeEventListener('touchmove', reiterSperre);
    clearTimeout(reiterTimer);
    clearInterval(reiterAuto);
    const id = gehobenReiter;
    const ziel = reiterZiel;
    gehobenReiter = null;
    reiterZiel = null;
    setTimeout(() => (reiterKlickSchlucken = false), 50);
    if (!id || !ziel) return;
    const ids = ordneEinstellungsReiter(anzeige.einstellungsReiter).filter((x) => x !== id);
    ids.splice(ids.indexOf(ziel), 0, id);
    await setzeAnzeige(db, 'einstellungsReiter', ids);
  }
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
  /** Knöpfe der Knopfzeile am Startbildschirm: Name, Symbol und der Schalter in den Einstellungen. */
  const STARTKNOEPFE: Record<KnopfId, { text: string; icon: string | null; key: string }> = {
    schrift: { text: 'Schriftgrösse (AAA)', icon: null, key: 'knopfSchrift' },
    dunkel: { text: 'Hell / Dunkel', icon: 'moon', key: 'knopfDunkel' },
    suche: { text: 'Suche überall', icon: 'search', key: 'knopfSucheUeberall' },
    scan: { text: 'Strichcode scannen', icon: 'scan', key: 'knopfScan' },
    rechner: { text: 'Preisrechner', icon: 'calc', key: 'knopfStartRechner' },
    spalten: { text: 'Spalten 2 / 3', icon: 'spalten3', key: 'knopfSpalten' },
    einstellungen: { text: 'Einstellungen (immer dabei)', icon: 'sliders', key: 'einstellungen' },
  };
  const KNOEPFE: Schalter[] = [
    { key: 'knopfHome', titel: 'Start auf der Abos-Seite', text: 'Knopf mit dem Haus in der Kopfzeile der Abos. Für Läden und Listen steht er weiter unten bei «Knopfzeile».' },
    { key: 'wischen', titel: 'Wischen', text: 'In der Läden-Liste öffnet ein Wisch nach links den Laden, im Laden führt ein Wisch nach rechts zurück.' },
  ];
  // Knopfzeilen der Ebenen Rubrik und Laden: ein- und ausschalten, verschieben.
  const EBENEN: { id: Ebene; titel: string; text: string; key: 'knoepfeRubrik' | 'knoepfeLaden' }[] = [
    { id: 'rubrik', titel: 'Knopfzeile in der Rubrik (Läden)', text: 'Die Knopfzeile auf der Seite mit den Läden einer Rubrik.', key: 'knoepfeRubrik' },
    { id: 'laden', titel: 'Knopfzeile im Laden (Artikel)', text: 'Die Knopfzeile auf der Seite mit den Artikeln eines Ladens.', key: 'knoepfeLaden' },
  ];
  const ebeneText = (e: Ebene, id: string) => EBENEN_KNOEPFE[e].find((k) => k.id === id)?.text ?? id;
  const ebeneIcon = (e: Ebene, id: string) => EBENEN_KNOEPFE[e].find((k) => k.id === id)?.icon ?? null;
  function speichereEbene(key: 'knoepfeRubrik' | 'knoepfeLaden', neu: { ordnung: string[]; aus: string[] }) {
    anzeige[key] = neu;
    void setzeAnzeige(db, key, { ordnung: [...neu.ordnung], aus: [...neu.aus] } as never);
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
  let csvOffen = $state<null | 'export' | 'import'>(null);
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
  {#if anzeige.einstellungenAufbau === 'menue'}
  <ReiterLeiste klasse="scroll">
    {#each reiterGeordnet as [id, text] (id)}
      <button role="tab" aria-selected={reiter === id} onclick={(e) => { reiter = id; e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }}>{text}</button>
    {/each}
  </ReiterLeiste>
  {:else if reiter !== null}
    <button id="alleBereiche" type="button" class="btn zweit" style="margin-top:0" onclick={() => (reiter = null)}>‹ Alle Bereiche</button>
  {/if}

  {#if reiter === null}
    <p class="muted" style="margin-top:0">Tippe einen Bereich an. Zum Verschieben eine Kachel etwa 1 Sekunde halten und ziehen.</p>
    <div class="bereiche" id="bereichkacheln">
      {#each reiterGeordnet as [id, text] (id)}
        <button
          type="button"
          class="bereich"
          data-reiter={id}
          class:reiterhoch={gehobenReiter === id}
          class:reiterziel={reiterZiel === id}
          style={gehobenReiter === id ? `position:fixed;left:${reiterSchwebe.x}px;top:${reiterSchwebe.y}px;width:${reiterSchwebe.w}px;height:${reiterSchwebe.h}px;margin:0;z-index:80;pointer-events:none;` : ''}
          onpointerdown={(e) => reiterBeginn(e, id)}
          onpointermove={reiterVorLang}
          onpointerup={reiterAbbruch}
          onpointercancel={reiterAbbruch}
          onpointerleave={reiterAbbruch}
          oncontextmenu={(e) => e.preventDefault()}
          onclick={() => { if (reiterKlickSchlucken) return; reiter = id; }}
        >
          <Icon name={BEREICH_ICONS[id] ?? 'sliders'} size={34} />
          <span>{text}</span>
        </button>
      {/each}
    </div>
  {:else if reiter === 'allgemein'}
    <label class="lbl" for="meinname">Dein Name</label>
    <input id="meinname" class="field" bind:value={neuerName} maxlength="40" onchange={() => neuerName.trim() && onName(neuerName.trim())} />

    <WertKnopf titel="Tasten-Rückmeldung" text="Beim Antippen von Knöpfen und Zeilen. Der Ton folgt der Medienlautstärke. Gilt nur für dieses Gerät." optionen={[{ id: 'aus', text: 'Aus' }, { id: 'vibration', text: 'Vibration' }, { id: 'ton', text: 'Ton' }, { id: 'beides', text: 'Vibration + Ton' }]} wert={anzeige.tastenRueckmeldung} onWahl={(id) => setzeAnzeige(db, 'tastenRueckmeldung', id as TastenRueckmeldung)} />

    <p class="lbl">Standard und Zurücksetzen</p>
    <p class="muted" style="margin-top:0">Dein Standard umfasst Hell/Dunkel, Akzentfarbe, Schriftgrösse und alle Einstellungen der Anzeige, Kacheln-Symbole und Knöpfe. Deine Daten (Artikel, Rubriken, Läden) sind nie betroffen.</p>
    <button id="standardmerken" class="btn zweit" type="button" onclick={standardMerken}>Meine Einstellungen als Standard merken</button>
    {#if standard}<p class="muted" style="margin:4px 0 0">Gemerkt am {new Date(standard.gespeichertAm).toLocaleDateString('de-CH')}.</p>{/if}
    {#if resetFrage === 'eigen'}
      <div class="warnbox" role="alert">Alle Einstellungen gehen auf deinen gemerkten Standard zurück.
        <button class="btn" type="button" onclick={aufEigenenStandard}>Ja, zurücksetzen</button>
        <button class="btn zweit" type="button" onclick={() => (resetFrage = null)}>Abbrechen</button>
      </div>
    {:else if resetFrage === 'werk'}
      <div class="warnbox" role="alert">Alle Einstellungen gehen auf die Werkseinstellung zurück (dein gemerkter Standard bleibt gespeichert).
        <button class="btn" type="button" onclick={aufWerk}>Ja, zurücksetzen</button>
        <button class="btn zweit" type="button" onclick={() => (resetFrage = null)}>Abbrechen</button>
      </div>
    {:else}
      <button id="aufstandard" class="btn zweit" type="button" disabled={!standard} onclick={() => (resetFrage = 'eigen')}>Auf meinen Standard zurücksetzen</button>
      <button id="aufwerk" class="btn zweit" type="button" onclick={() => (resetFrage = 'werk')}>Auf Werkseinstellung zurücksetzen</button>
    {/if}
    {#if resetMeldung}<p class="ok">{resetMeldung}</p>{/if}
  {:else if reiter === 'darstellung'}
    <WertKnopf titel="Aufbau der Einstellungen" text="Menü: oben eine Reiterleiste. Kacheln: ein Bildschirm mit allen Bereichen, Tippen öffnet einen Bereich." optionen={[{ id: 'menue', text: 'Menü' }, { id: 'kacheln', text: 'Kacheln' }]} wert={anzeige.einstellungenAufbau} onWahl={(id) => setzeAnzeige(db, 'einstellungenAufbau', id as 'menue' | 'kacheln')} />
    <p class="lbl">Reihenfolge der Einstellungen</p>
    <div id="reihenfolgeliste" class="rfliste">
      {#each reiterGeordnet as [id, text], i (id)}
        <div class="rfzeile">
          <span class="rftext">{text}</span>
          <button type="button" class="kpknopf" aria-label="{text} nach oben" disabled={i === 0} onclick={() => schiebeReiter(i, -1)}>▲</button>
          <button type="button" class="kpknopf" aria-label="{text} nach unten" disabled={i === reiterGeordnet.length - 1} onclick={() => schiebeReiter(i, 1)}>▼</button>
        </div>
      {/each}
    </div>

    <WertKnopf titel="Hell oder dunkel" optionen={[{ id: 'system', text: 'System' }, { id: 'light', text: 'Hell' }, { id: 'dark', text: 'Dunkel' }]} wert={theme} onWahl={(id) => onTheme(id as Theme)} />

    <p class="lbl">Akzentfarbe</p>
    <p class="muted" style="margin-top:0">Vier Plätze: Tipp wählt die Farbe, der Mischer darunter ändert den gewählten Platz.</p>
    <div class="swatches">
      {#each anzeige.akzentFarben as farbe, i (i)}
        <button class="sw" style="background:{cssAkzent(farbe)}" aria-pressed={platz === i} aria-label="Akzentfarbe {i + 1}" onclick={() => waehlePlatz(i)}></button>
      {/each}
    </div>
    {#if FUNKTIONEN_SICHTBAR}
      <Farbmischer eigen={!!leseEigeneFarbe(anzeige.akzentFarben[platz])} wert={akzentWert} onAendern={(c) => onAkzentVorschau(eigeneFarbe(c))} onFertig={(c) => speicherePlatz(eigeneFarbe(c))} />
      <button class="btn zweit" type="button" onclick={platzStandard}>Platz {platz + 1} auf Vorgabe</button>
    {/if}

    {#if FUNKTIONEN_SICHTBAR}
      <WertKnopf titel="Zurück-Knopf von Android" text="Bleibt in der App: Zurück schliesst Fenster und geht eine Ebene hoch, erst zweimal Zurück auf dem Startbildschirm beendet die App. Beendet die App: Zurück verlässt die App sofort." optionen={[{ id: 'ein', text: 'Bleibt in der App' }, { id: 'aus', text: 'Beendet die App' }]} wert={anzeige.zurueckInApp ? 'ein' : 'aus'} onWahl={(id) => setzeAnzeige(db, 'zurueckInApp', id === 'ein')} />
      <WertKnopf titel="Rückgängig-Knopf" text="Nach dem Löschen und Abhaken erscheint ein kleiner runder Knopf (6 Sekunden), den du verschieben kannst. Aus: keine Hinweise und kein Rückgängig, nur Fehler bleiben sichtbar." optionen={AUS_EIN} wert={eiaus(anzeige.rueckgaengig)} onWahl={(id) => setzeAnzeige(db, 'rueckgaengig', id === 'ein')} />
      <p class="lbl">Kacheln</p>
      <WertKnopf titel="Spalten der Kacheln" optionen={[{ id: '2', text: '2 Spalten' }, { id: '3', text: '3 Spalten' }]} wert={String(anzeige.spalten)} onWahl={(id) => setzeAnzeige(db, 'spalten', id === '3' ? 3 : 2)} />
      <WertKnopf titel="Farbe der Symbole" text="Automatisch wählt für jede Kachel das besser lesbare Symbol. Weiss oder Schwarz gilt für alle Kacheln." optionen={[{ id: 'auto', text: 'Automatisch' }, { id: 'weiss', text: 'Weiss' }, { id: 'schwarz', text: 'Schwarz' }]} wert={anzeige.kachelSymbol} onWahl={(id) => setzeAnzeige(db, 'kachelSymbol', id as 'auto' | 'weiss' | 'schwarz')} />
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
    <h3 class="dabschnitt">Läden verwalten</h3>
    <LaedenVerwalten />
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
    <button id="neuekachel" class="btn" type="button" onclick={onNeueRubrik}>Neue Kachel hinzufügen</button>
    <KachelEinstellungen {rubriken} {zahlen} onAendern={onRubrikAendern} onBearbeiten={onRubrikBearbeiten} />
  {:else if reiter === 'papierkorb'}
    <PapierkorbPanel onGeaendert={onPapierkorbGeaendert} />
  {:else if reiter === 'einheiten'}
    <h3 class="dabschnitt">Einheiten</h3>
    <EinheitenPanel />
    <h3 class="dabschnitt">Kategorien</h3>
    <KategorienPanel />
  {:else if reiter === 'daten'}
    <p class="muted" style="margin-top:0">Hier steht alles zu Sicherung, Abgleich und Austausch deiner Daten. Deine Daten liegen auf diesem Gerät: sichere sie regelmässig.</p>
    {#if HUB_SICHTBAR}
      <h3 class="dabschnitt">1. Backup im Drive</h3>
      <HubPanel {onEingespielt} />
    {/if}
    {#if !TESTVERSION}
      <h3 class="dabschnitt">2. Abgleich mit GitHub</h3>
      <AbgleichPanel />
    {/if}
    <h3 class="dabschnitt">3. Sicherung als Datei</h3>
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
    <h3 class="dabschnitt">4. Excel (CSV)</h3>
    <p class="muted" style="margin-top:0">Artikel mit Kategorie, Rubriken, Läden, Status, Anzahl und Preisen als Tabelle: exportieren, in Excel bearbeiten und wieder importieren. Vor dem Import siehst du eine Vorschau.</p>
    <button id="csvexport" class="btn export" onclick={() => (csvOffen = 'export')}>Artikel als CSV exportieren</button>
    <button id="csvimport" class="btn zweit" onclick={() => (csvOffen = 'import')}>Artikel aus CSV importieren</button>

  {:else}
    {#if FUNKTIONEN_SICHTBAR}
      <h3 class="dabschnitt">Knopfzeile auf der Startseite</h3>
      <p class="muted" style="margin-top:0">Die Knöpfe auf der Startseite (Schrift, Hell/Dunkel, Suche, Einstellungen …). Die Knopfzeilen in der Rubrik und im Laden stellst du weiter unten getrennt ein. Die Einstellungen sind auf der Startseite immer dabei.</p>
      <WertKnopf titel="Lage der Knopfzeile auf der Startseite" optionen={[{ id: 'oben', text: 'Oben' }, { id: 'unten', text: 'Unten' }]} wert={anzeige.knopfLage} onWahl={(id) => setzeAnzeige(db, 'knopfLage', id as 'oben' | 'unten')} />
      <p class="muted">Bis zu 8 Knöpfe, 4 pro Reihe. Die zweite Reihe erscheint von selbst, sobald ein Knopf dort steht. Alle oben oder alle unten. Schalter = anzeigen. Verschieben: in der Knopfzeile selbst den Knopf etwa 1 Sekunde halten und ziehen.</p>
      {@const maxStart = startMax(anzeige)}
      {@const belegtStart = anzeige.knopfOrdnung.filter((x) => x === 'einstellungen' || !!anzeige[STARTKNOEPFE[x].key as 'knopfSchrift']).length}
      {@const vollStart = belegtStart >= maxStart}
      <p class="muted" id="startbelegung" style="margin-top:0">Startseite: {belegtStart} von {maxStart} Plätzen belegt.{vollStart ? ' Die Zeile ist voll: Schalte zuerst einen Knopf aus, dann lässt sich ein anderer einschalten.' : ''}</p>
      <div class="knopfliste" id="knopfebene-start">
        {#each anzeige.knopfOrdnung as id (id)}
          {@const k = STARTKNOEPFE[id]}
          {@const an = id === 'einstellungen' ? true : !!anzeige[k.key as 'knopfSchrift']}
          {@const keinPlatz = an && !startPlaetze(anzeige).includes(id)}
          <div class="krow" data-startknopf-zeile={id}>
            <span class="kicon">{#if k.icon}<Icon name={k.icon} size={20} />{:else}AAA{/if}</span>
            <span class="ktext">{k.text}{#if keinPlatz}<small class="keinplatz" style="display:block;color:var(--warn)">kein Platz in der Zeile</small>{/if}</span>
            <button type="button" class="wertknopf" class:ein={an} role="switch" aria-checked={an} disabled={id === 'einstellungen' || (!an && vollStart)} aria-label="{k.text} anzeigen" onclick={() => id !== 'einstellungen' && (an || !vollStart) && setzeAnzeige(db, k.key as 'knopfSchrift', !an)}>{an ? 'Ein' : 'Aus'}</button>
          </div>
        {/each}
      </div>
    {/if}
    {#if FUNKTIONEN_SICHTBAR}
      {#each EBENEN as eb (eb.id)}
        {@const cfg = anzeige[eb.key]}
        {@const belegtE = cfg.ordnung.filter((x) => !cfg.aus.includes(x)).length}
        {@const vollE = belegtE >= MAX_EBENE}
        <h3 class="dabschnitt" id="knopfebene-{eb.id}">{eb.titel}</h3>
        <p class="muted" style="margin-top:0">{eb.text} Hier nur ein- und ausschalten. Verschieben: in der Leiste selbst den Knopf etwa 1 Sekunde halten und ziehen.</p>
        <WertKnopf titel={eb.id === 'rubrik' ? 'Lage der Knopfzeile in der Rubrik' : 'Lage der Knopfzeile im Laden'} optionen={[{ id: 'oben', text: 'Oben' }, { id: 'unten', text: 'Unten' }]} wert={eb.id === 'rubrik' ? anzeige.lageRubrik : anzeige.lageLaden} onWahl={(id) => setzeAnzeige(db, eb.id === 'rubrik' ? 'lageRubrik' : 'lageLaden', id as 'oben' | 'unten')} />
        <p class="muted" id="belegung-{eb.id}">{eb.id === 'rubrik' ? 'Rubrik' : 'Laden'}: {belegtE} von {MAX_EBENE} Plätzen belegt.{vollE ? ' Die Leiste ist voll: Schalte zuerst einen Knopf aus.' : ''}</p>
        <div class="knopfliste">
          {#each cfg.ordnung as id (id)}
            {@const an = !cfg.aus.includes(id)}
            <div class="krow" data-ebeneknopf="{eb.id}:{id}">
              <span class="kicon">{#if ebeneIcon(eb.id, id)}<Icon name={ebeneIcon(eb.id, id) as string} size={20} />{:else}123{/if}</span>
              <span class="ktext">{ebeneText(eb.id, id)}</span>
              <button type="button" class="wertknopf" class:ein={an} role="switch" aria-checked={an} disabled={!an && vollE} aria-label="{ebeneText(eb.id, id)} anzeigen" onclick={() => (an || !vollE) && speichereEbene(eb.key, schalteKnopf(cfg, id))}>{an ? 'Ein' : 'Aus'}</button>
            </div>
          {/each}
        </div>
        {#if cfg.aus.includes('zurueck')}
          <p class="muted" id="zurueckhinweis-{eb.id}">Ohne «Zurück»-Knopf kommst du mit der Zurück-Taste von Android zurück.{anzeige.zurueckInApp ? '' : ' Der Schalter «Zurück-Knopf von Android: Bleibt in der App» ist aus, dann verlässt die Taste die App.'}</p>
          {#if !anzeige.zurueckInApp}<button class="btn zweit" type="button" onclick={() => setzeAnzeige(db, 'zurueckInApp', true)}>«Bleibt in der App» einschalten</button>{/if}
        {/if}
      {/each}
    {/if}
    <p class="muted" style="margin-top:0">Welche Knöpfe in den Kopfzeilen stehen. Die Einstellungen selbst bleiben immer erreichbar.</p>
    {@render schalterZeilen(KNOEPFE)}
  {/if}

  {#if reiter === 'allgemein'}
    <p class="foot" id="katalogzahl">Strichcodes unbekannter Artikel: {katStat.gefunden} im Katalog gefunden, {katStat.nichtGefunden} nicht gefunden{katStat.nichtErreichbar ? `, ${katStat.nichtErreichbar} Katalog nicht erreichbar` : ''}.</p>
  {/if}
  <p class="foot">Max Butler {APP_VERSION}{TESTVERSION ? ' (Testversion)' : ''}</p>
</Sheet>

{#if csvOffen === 'export'}
  <CsvExport onSchliessen={() => (csvOffen = null)} />
{:else if csvOffen === 'import'}
  <CsvImport onSchliessen={() => (csvOffen = null)} />
{/if}
