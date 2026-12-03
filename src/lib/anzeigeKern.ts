/**
 * Schalter der Kontrolltafel (Einstellungen). Sie ändern nur, was angezeigt wird, nie die Daten.
 * Alles ist standardmässig an, ausser der Vorschauzeile unter den Läden und den Fotos.
 */
import { istSchrift, STANDARD_SCHRIFT } from './schriften';

export type VorschauModus = 'aus' | 'laufschrift' | 'wechselnd';
export const VORSCHAU_MODI: readonly VorschauModus[] = ['aus', 'laufschrift', 'wechselnd'];

export type NotizModus = 'aus' | 'text' | 'icon' | 'laufschrift';
export const NOTIZ_MODI: readonly NotizModus[] = ['aus', 'text', 'icon', 'laufschrift'];

export interface Anzeige {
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
}

/** Grenzen und Schrittweite der Faktoren. */
export const SKALA_MIN = 0.7;
export const SKALA_MAX = 1.6;
export const SKALA_SCHRITT = 0.05;
export const SKALEN = ['skalaNormal', 'skalaGross', 'skalaSehrgross'] as const;

/** Hält einen Faktor in den Grenzen und auf 5-%-Schritten. */
export function rundeSkala(x: number): number {
  const gerundet = Math.round(x / SKALA_SCHRITT) * SKALA_SCHRITT;
  return Math.round(Math.min(SKALA_MAX, Math.max(SKALA_MIN, gerundet)) * 100) / 100;
}

export const STANDARD_ANZEIGE: Readonly<Anzeige> = {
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
  fotos: false,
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
};

/** Übernimmt gespeicherte Werte, ignoriert Unbekanntes und Ungültiges und füllt Fehlendes mit den Vorgaben. */
export function bereinigeAnzeige(roh: unknown): Anzeige {
  const aus: Anzeige = { ...STANDARD_ANZEIGE };
  if (!roh || typeof roh !== 'object') return aus;
  const quelle = roh as Record<string, unknown>;
  for (const key of Object.keys(STANDARD_ANZEIGE) as (keyof Anzeige)[]) {
    const wert = quelle[key];
    if (key === 'vorschau') {
      if (VORSCHAU_MODI.includes(wert as VorschauModus)) aus.vorschau = wert as VorschauModus;
    } else if (key === 'notiz') {
      // Früher ein Schalter (an/aus): an wird zu «text», damit sich nichts unerwartet ändert.
      if (NOTIZ_MODI.includes(wert as NotizModus)) aus.notiz = wert as NotizModus;
      else if (wert === true) aus.notiz = 'text';
      else if (wert === false) aus.notiz = 'aus';
    } else if (key === 'schriftKachel' || key === 'schriftLaeden' || key === 'schriftNotiz') {
      if (istSchrift(wert)) aus[key] = wert;
    } else if (key === 'skalaNormal' || key === 'skalaGross' || key === 'skalaSehrgross') {
      if (typeof wert === 'number' && Number.isFinite(wert)) aus[key] = rundeSkala(wert);
    } else if (typeof wert === 'boolean') {
      (aus as unknown as Record<string, boolean>)[key] = wert;
    }
  }
  return aus;
}
