/**
 * Schalter der Kontrolltafel (Einstellungen). Sie ändern nur, was angezeigt wird, nie die Daten.
 * Alles ist standardmässig an, ausser der Vorschauzeile unter den Läden und den Fotos.
 */
import { istSchrift, STANDARD_SCHRIFT } from './schriften';
import { bereinigeEbene, standardEbene, type KnopfEbene } from './knoepfe';
import { bereinigePlaetze, ordnePlaetze, type Plaetze } from './plaetze';

export type VorschauModus = 'aus' | 'laufschrift' | 'wechselnd';
export const VORSCHAU_MODI: readonly VorschauModus[] = ['aus', 'laufschrift', 'wechselnd'];

export type NotizModus = 'aus' | 'text' | 'icon' | 'laufschrift';
export const NOTIZ_MODI: readonly NotizModus[] = ['aus', 'text', 'icon', 'laufschrift'];

export type KnopfLage = 'oben' | 'unten';
/** Die vier Plätze der Akzentfarbe: zuerst die Vorgaben, jeder Platz lässt sich mit dem Farbmischer überschreiben (Format «Farbton:Sättigung:Helligkeit»). */
export const AKZENT_VORGABEN = ['messing', 'gruen', 'blau', 'bordeaux'] as const;
const AKZENT_FORM = /^(\d{1,3}):(\d{1,3}):(\d{1,3})(?::([wd]))?$/;
export const istAkzent = (x: unknown): x is string => typeof x === 'string' && ((AKZENT_VORGABEN as readonly string[]).includes(x) || AKZENT_FORM.test(x));
/** Die Reiter der Einstellungen in der Standardreihenfolge (Kacheln steht weit vorn). */
export const EINSTELLUNGS_REITER = ['allgemein', 'darstellung', 'kacheln', 'laeden', 'artikel', 'einheiten', 'knoepfe', 'papierkorb', 'daten'] as const;
/** Eigene Reihenfolge der Reiter: bekannte Namen in der gespeicherten Reihenfolge, fehlende hinten in der Standardreihenfolge. */
export function ordneEinstellungsReiter(roh: unknown): string[] {
  const aus: string[] = [];
  if (Array.isArray(roh)) for (const x of roh) if (typeof x === 'string' && (EINSTELLUNGS_REITER as readonly string[]).includes(x) && !aus.includes(x)) aus.push(x);
  for (const x of EINSTELLUNGS_REITER) if (!aus.includes(x)) aus.push(x);
  return aus;
}
export type EinstellungenAufbau = 'menue' | 'kacheln';
export type SymbolFarbe = 'auto' | 'weiss' | 'schwarz';
export const SYMBOL_FARBEN: readonly SymbolFarbe[] = ['auto', 'weiss', 'schwarz'];
export type KnopfId = 'schrift' | 'dunkel' | 'suche' | 'scan' | 'rechner' | 'spalten' | 'einstellungen';
/** Reihenfolge der Knöpfe auf dem Startbildschirm, wenn nichts gewählt ist. */
export const KNOPF_IDS: readonly KnopfId[] = ['schrift', 'dunkel', 'suche', 'scan', 'rechner', 'spalten', 'einstellungen'];

/** Gültige Reihenfolge: bekannte Knöpfe, jeder einmal; Fehlende hängen hinten an (in Vorgabereihenfolge). */
export function bereinigeKnopfOrdnung(roh: unknown): KnopfId[] {
  const aus: KnopfId[] = [];
  if (Array.isArray(roh)) for (const x of roh) if (KNOPF_IDS.includes(x as KnopfId) && !aus.includes(x as KnopfId)) aus.push(x as KnopfId);
  for (const id of KNOPF_IDS) if (!aus.includes(id)) aus.push(id);
  return aus;
}

/** Wie viele Knöpfe die Knopfzeile am Start fasst: höchstens 8, 4 pro Reihe. Die zweite Reihe erscheint von selbst, sobald ein Knopf dort steht. */
export const START_PRO_REIHE = 4;
export const START_MAX = 8;
export const startMax = (_a?: { knopfReihen?: 1 | 2; knopfLage?: KnopfLage }): number => START_MAX;

/** Die Plätze der Knopfzeile am Start: `startMax` Plätze, Knöpfe auf ihrer gewählten Stelle, Lücken als null. «Einstellungen» hat immer einen Platz. */
export function startPlaetze(a: Pick<Anzeige, 'knopfOrdnung' | 'knopfReihen' | 'knopfSchrift' | 'knopfDunkel' | 'knopfSucheUeberall' | 'knopfStartRechner' | 'knopfSpalten'> & { knopfScan?: boolean; knopfLage?: KnopfLage; knopfPlaetze?: Plaetze }): Plaetze {
  const an: Record<KnopfId, boolean> = { schrift: a.knopfSchrift, dunkel: a.knopfDunkel, suche: a.knopfSucheUeberall, scan: a.knopfScan ?? false, rechner: a.knopfStartRechner, spalten: a.knopfSpalten, einstellungen: true };
  return ordnePlaetze(a.knopfPlaetze, (id) => an[id as KnopfId] ?? false, a.knopfOrdnung, startMax(a), ['einstellungen']);
}

/**
 * Welche Knöpfe auf dem Startbildschirm stehen, in welcher Reihenfolge: nur die eingeschalteten, höchstens 8 (zwei Reihen zu je 4).
 * Die Einstellungen sind immer dabei (sonst gäbe es keinen Weg dorthin); passt nicht alles, entfallen die letzten der anderen.
 */
export function startKnoepfe(a: Pick<Anzeige, 'knopfOrdnung' | 'knopfReihen' | 'knopfSchrift' | 'knopfDunkel' | 'knopfSucheUeberall' | 'knopfStartRechner' | 'knopfSpalten'> & { knopfScan?: boolean; knopfLage?: KnopfLage }): KnopfId[] {
  const an: Record<KnopfId, boolean> = { schrift: a.knopfSchrift, dunkel: a.knopfDunkel, suche: a.knopfSucheUeberall, scan: a.knopfScan ?? false, rechner: a.knopfStartRechner, spalten: a.knopfSpalten, einstellungen: true };
  const max = startMax(a);
  const andere = a.knopfOrdnung.filter((k) => an[k] && k !== 'einstellungen').slice(0, max - 1);
  return a.knopfOrdnung.filter((k) => k === 'einstellungen' || andere.includes(k));
}

export const TASTEN_RUECKMELDUNGEN = ['aus', 'vibration', 'ton', 'beides'] as const;
export type TastenRueckmeldung = (typeof TASTEN_RUECKMELDUNGEN)[number];

export interface Anzeige {
  /** Knopfzeile des Startbildschirms: oben (in der Kopfzeile) oder unten am Bildschirmrand. */
  knopfLage: KnopfLage;
  /** Lage der Knopfzeile auf der Rubrik-Seite (Läden). Ohne eigene Wahl gilt die Lage des Startbildschirms. */
  lageRubrik: KnopfLage;
  /** Lage der Knopfzeile auf der Laden-Seite (Artikel). Ohne eigene Wahl gilt die Lage des Startbildschirms. */
  lageLaden: KnopfLage;
  /** Eine Reihe (4 Knöpfe) oder zwei Reihen (8 Knöpfe). */
  knopfReihen: 1 | 2;
  /** Reihenfolge der Knöpfe auf dem Startbildschirm (für neu eingeschaltete Knöpfe). */
  knopfOrdnung: KnopfId[];
  /** Feste Plätze der Knöpfe auf dem Startbildschirm (null = leerer Platz); leer: der Reihe nach. */
  knopfPlaetze: Plaetze;
  /** Knopfzeile der Rubrik-Seite (Läden): Reihenfolge und ausgeschaltete Knöpfe. */
  knoepfeRubrik: KnopfEbene;
  /** Knopfzeile der Laden-Seite (Artikelliste). */
  knoepfeLaden: KnopfEbene;
  /** Knopf «Preisrechner» auf dem Startbildschirm. */
  knopfStartRechner: boolean;
  /** Knopf «Spalten» (2 oder 3) auf dem Startbildschirm. */
  knopfSpalten: boolean;
  /** Knopf «Strichcode scannen» auf dem Startbildschirm. */
  knopfScan: boolean;
  /** Startbildschirm in Seiten (3 Zeilen), seitlich wischen, Punkte zeigen die Seite. */
  seiten: boolean;
  /** Rückgängig-Knopf (rund, verschiebbar) nach dem Löschen und ähnlichen Aktionen; ausgeschaltet gibt es weder Knopf noch Hinweise. */
  rueckgaengig: boolean;
  /** Android-Zurück bleibt in der App (true) oder verlässt sie wie bisher (false). */
  zurueckInApp: boolean;
  /** Rückmeldung beim Antippen. */
  tastenRueckmeldung: TastenRueckmeldung;
  /** Nach wie vielen Tagen der Papierkorb sich selbst leert (0: nie). */
  papierkorbTage: 0 | 7 | 30 | 90;
  /** Spalten der Kacheln auf dem Startbildschirm. */
  spalten: 2 | 3;
  /** Farbe der Symbole auf den Kacheln: je Kachel nach Kontrast, oder immer weiss oder schwarz. */
  kachelSymbol: SymbolFarbe;
  /** Reihenfolge der Reiter in den Einstellungen (nur dieses Gerät). */
  einstellungsReiter: string[];
  /** Menü (Reiterleiste oben) oder Kacheln (ein Bildschirm mit allen Bereichen). */
  einstellungenAufbau: EinstellungenAufbau;
  /** Die vier Akzentfarben-Plätze (Vorgabe oder eigene Mischung). */
  akzentFarben: string[];
  /** Vorschauzeile unter dem Laden-Namen mit dem, was benötigt wird. */
  vorschau: VorschauModus;
  /** Zahl der Artikel hinter jedem Laden. */
  zaehler: boolean;
  /** Summe in CHF hinter jedem Laden. */
  ladenSumme: boolean;
  /** Summe der Artikel im Warenkorb hinter jedem Laden. */
  ladenSummeKorb: boolean;
  /** ⋮-Schnellmenü hinter jedem Artikel. */
  menue: boolean;
  /** Prioritätssterne in der Liste. */
  sterne: boolean;
  /** Preis in der Liste. */
  preis: boolean;
  /** Notiz in der Liste: nicht zeigen, als Text, als kleines Notizblock-Symbol oder als Laufschrift. */
  notiz: NotizModus;
  /** Summenzeile unter der Einkaufsliste. */
  summenzeile: boolean;
  /** Gruppen (Kategorien) in der Artikelliste sind beim Öffnen eingeklappt. */
  gruppenZu: boolean;
  /** Mittlerer Status «Im Warenkorb» mit eigenem Reiter und «Zur Kasse». */
  warenkorb: boolean;
  /** Der Name eines Artikels beginnt schon beim Tippen mit einem grossen Buchstaben (beim Speichern geschieht es immer). */
  ersterGross: boolean;
  /** Zusätzlicher Reiter «Alle»: zeigt alle Zustände zusammen in einer Liste. */
  reiterAlle: boolean;
  /** Artikel können ein Foto haben (benötigt Platz auf dem Gerät). */
  fotos: boolean;
  /** Artikel im Sortiment nach so vielen Monaten ohne Benutzung automatisch verbergen. 0 = aus. */
  autoVerbergen: number;
  knopfSortieren: boolean;
  knopfListenSuche: boolean;
  knopfSucheUeberall: boolean;
  knopfSchrift: boolean;
  knopfDunkel: boolean;
  /** Knopf «Start» in den Kopfzeilen der Läden und Listen. */
  knopfHome: boolean;
  /** Knopf «Preisrechner» in den Kopfzeilen. */
  knopfRechner: boolean;
  /** Wischen: in der Läden-Liste nach links öffnet den Laden, im Laden nach rechts führt zurück. */
  wischen: boolean;
  /** Schrift der Rubriknamen (Kacheln und Titelzeile der Rubrik). */
  schriftKachel: string;
  /** Schrift der Ladennamen (Ladenliste und Titelzeile des Ladens). */
  schriftLaeden: string;
  /** Schrift der Notizen. */
  schriftNotiz: string;
  /** Schriftgrösse (Faktor) der drei Stufen des AAA-Knopfs. */
  skalaNormal: number;
  skalaGross: number;
  skalaSehrgross: number;
  /** Testversion: Grösse der Ladennamen und Artikel je Stufe (klein, mittel, gross). */
  skalaLaedenNormal: number;
  skalaLaedenGross: number;
  skalaLaedenSehrgross: number;
  /** Testversion: Grösse der Notizen und Zusatzzeilen je Stufe. */
  skalaNotizNormal: number;
  skalaNotizGross: number;
  skalaNotizSehrgross: number;
}

/** Grenzen und Schrittweite der Faktoren. */
export const SKALA_MIN = 0.7;
export const SKALA_MAX = 1.6;
export const SKALA_SCHRITT = 0.05;
/** Die Notiz bleibt lesbar: nie unter 85 %. */
export const SKALA_MIN_NOTIZ = 0.85;
export type Stufe = 'Normal' | 'Gross' | 'Sehrgross';
export type SkalaWort = 'kachel' | 'laeden' | 'notiz';
/** Name des Anzeige-Felds für Stufe und Wort (Kachelname, Laden, Notiz). */
export const skalaKey = (wort: SkalaWort, stufe: Stufe): keyof Anzeige => (wort === 'kachel' ? `skala${stufe}` : wort === 'laeden' ? `skalaLaeden${stufe}` : `skalaNotiz${stufe}`) as keyof Anzeige;

/** Hält einen Faktor in den Grenzen und auf 5-%-Schritten. */
export function rundeSkala(x: number, min = SKALA_MIN): number {
  const gerundet = Math.round(x / SKALA_SCHRITT) * SKALA_SCHRITT;
  return Math.round(Math.min(SKALA_MAX, Math.max(min, gerundet)) * 100) / 100;
}

export const STANDARD_ANZEIGE: Readonly<Anzeige> = {
  knopfLage: 'oben',
  lageRubrik: 'oben',
  lageLaden: 'oben',
  knopfReihen: 1,
  knopfOrdnung: [...KNOPF_IDS],
  knopfPlaetze: [],
  knopfStartRechner: false,
  knopfSpalten: false,
  knopfScan: false,
  seiten: true,
  rueckgaengig: true,
  zurueckInApp: true,
  tastenRueckmeldung: 'aus',
  papierkorbTage: 30,
  spalten: 2,
  kachelSymbol: 'auto',
  einstellungsReiter: [...EINSTELLUNGS_REITER],
  einstellungenAufbau: 'menue',
  akzentFarben: [...AKZENT_VORGABEN],
  vorschau: 'aus',
  zaehler: true,
  ladenSumme: false,
  ladenSummeKorb: false,
  menue: true,
  sterne: true,
  preis: true,
  notiz: 'icon',
  summenzeile: true,
  gruppenZu: true,
  warenkorb: true,
  reiterAlle: false,
  ersterGross: true,
  fotos: true,
  knoepfeRubrik: standardEbene('rubrik'),
  knoepfeLaden: standardEbene('laden'),
  autoVerbergen: 0,
  knopfSortieren: true,
  knopfListenSuche: true,
  knopfSucheUeberall: true,
  knopfSchrift: true,
  knopfDunkel: true,
  knopfHome: true,
  knopfRechner: true,
  wischen: true,
  schriftKachel: STANDARD_SCHRIFT,
  schriftLaeden: STANDARD_SCHRIFT,
  schriftNotiz: STANDARD_SCHRIFT,
  skalaNormal: 0.9,
  skalaGross: 1,
  skalaSehrgross: 1.1,
  skalaLaedenNormal: 0.9,
  skalaLaedenGross: 1,
  skalaLaedenSehrgross: 1.1,
  skalaNotizNormal: 0.9,
  skalaNotizGross: 1,
  skalaNotizSehrgross: 1.1,
};

/** Übernimmt gespeicherte Werte, ignoriert Unbekanntes und Ungültiges und füllt Fehlendes mit den Vorgaben. */
export function bereinigeAnzeige(roh: unknown): Anzeige {
  const aus: Anzeige = { ...STANDARD_ANZEIGE };
  if (!roh || typeof roh !== 'object') return aus;
  const quelle = roh as Record<string, unknown>;
  for (const key of Object.keys(STANDARD_ANZEIGE) as (keyof Anzeige)[]) {
    const wert = quelle[key];
    if (key === 'knopfLage') {
      if (wert === 'oben' || wert === 'unten') aus.knopfLage = wert;
    } else if (key === 'lageRubrik' || key === 'lageLaden') {
      // Ohne eigene Wahl gilt die bisherige Lage (früher eine für alle Ebenen).
      if (wert === 'oben' || wert === 'unten') aus[key] = wert;
      else if (quelle.knopfLage === 'unten') aus[key] = 'unten';
    } else if (key === 'knopfReihen') {
      if (wert === 1 || wert === 2) aus.knopfReihen = wert;
    } else if (key === 'papierkorbTage') {
      if (wert === 0 || wert === 7 || wert === 30 || wert === 90) aus.papierkorbTage = wert;
    } else if (key === 'knopfPlaetze') {
      aus.knopfPlaetze = bereinigePlaetze(wert, KNOPF_IDS, 12) ?? [];
    } else if (key === 'knoepfeRubrik' || key === 'knoepfeLaden') {
      // Ohne gespeicherte Wahl gelten die bisherigen Schalter (Start, Sortieren, Suche, Rechner) als Vorgabe.
      const alt: string[] = [];
      if (quelle.knopfHome === false) alt.push('home');
      if (quelle.knopfSortieren === false) alt.push('sortieren');
      if (quelle.knopfRechner === false) alt.push('rechner');
      if (key === 'knoepfeRubrik' && quelle.knopfSucheUeberall === false) alt.push('suche');
      if (key === 'knoepfeLaden' && quelle.knopfListenSuche === false) alt.push('listensuche');
      aus[key] = bereinigeEbene(wert, key === 'knoepfeRubrik' ? 'rubrik' : 'laden', alt);
    } else if (key === 'autoVerbergen') {
      if (typeof wert === 'number' && Number.isInteger(wert) && wert >= 0 && wert <= 120) aus.autoVerbergen = wert;
    } else if (key === 'einstellungenAufbau') {
      if (wert === 'menue' || wert === 'kacheln') aus.einstellungenAufbau = wert;
    } else if (key === 'tastenRueckmeldung') {
      if (TASTEN_RUECKMELDUNGEN.includes(wert as TastenRueckmeldung)) aus.tastenRueckmeldung = wert as TastenRueckmeldung;
    } else if (key === 'einstellungsReiter') {
      aus.einstellungsReiter = ordneEinstellungsReiter(wert);
    } else if (key === 'akzentFarben') {
      if (Array.isArray(wert) && wert.length === 4 && wert.every(istAkzent)) aus.akzentFarben = [...wert];
    } else if (key === 'kachelSymbol') {
      if (SYMBOL_FARBEN.includes(wert as SymbolFarbe)) aus.kachelSymbol = wert as SymbolFarbe;
    } else if (key === 'spalten') {
      if (wert === 2 || wert === 3) aus.spalten = wert;
    } else if (key === 'knopfOrdnung') {
      aus.knopfOrdnung = bereinigeKnopfOrdnung(wert);
    } else if (key === 'vorschau') {
      if (VORSCHAU_MODI.includes(wert as VorschauModus)) aus.vorschau = wert as VorschauModus;
    } else if (key === 'notiz') {
      // Früher ein Schalter (an/aus): an wird zu «text», damit sich nichts unerwartet ändert.
      if (NOTIZ_MODI.includes(wert as NotizModus)) aus.notiz = wert as NotizModus;
      else if (wert === true) aus.notiz = 'text';
      else if (wert === false) aus.notiz = 'aus';
    } else if (key === 'schriftKachel' || key === 'schriftLaeden' || key === 'schriftNotiz') {
      if (istSchrift(wert)) aus[key] = wert;
    } else if (key.startsWith('skala')) {
      // Neue Werte (Läden, Notiz) fehlen in älteren Einstellungen: dort gilt die bisherige Grösse der Stufe.
      const stufe = key.replace(/^skala(Laeden|Notiz)?/, '') as Stufe;
      const alt = quelle[`skala${stufe}`];
      const w = typeof wert === 'number' ? wert : typeof alt === 'number' ? alt : undefined;
      if (typeof w === 'number' && Number.isFinite(w)) (aus as unknown as Record<string, number>)[key] = rundeSkala(w, key.startsWith('skalaNotiz') ? SKALA_MIN_NOTIZ : SKALA_MIN);
    } else if (typeof wert === 'boolean') {
      (aus as unknown as Record<string, boolean>)[key] = wert;
    }
  }
  return aus;
}
