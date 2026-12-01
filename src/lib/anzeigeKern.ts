/**
 * Schalter der Kontrolltafel (Einstellungen). Sie ändern nur, was angezeigt wird, nie die Daten.
 * Alles ist standardmässig an, ausser der Vorschauzeile unter den Läden und den Fotos.
 */
export type VorschauModus = 'aus' | 'laufschrift' | 'wechselnd';
export const VORSCHAU_MODI: readonly VorschauModus[] = ['aus', 'laufschrift', 'wechselnd'];

export interface Anzeige {
  /** Vorschauzeile unter dem Laden-Namen mit dem, was benötigt wird. */
  vorschau: VorschauModus;
  /** Zahl der Artikel hinter jedem Laden. */
  zaehler: boolean;
  /** Summe in CHF hinter jedem Laden. */
  ladenSumme: boolean;
  /** ⋮-Schnellmenü hinter jedem Artikel. */
  menue: boolean;
  /** Prioritätssterne in der Liste. */
  sterne: boolean;
  /** Preis in der Liste. */
  preis: boolean;
  /** Notiz in der Liste. */
  notiz: boolean;
  /** Summenzeile unter der Einkaufsliste. */
  summenzeile: boolean;
  /** Gruppen (Kategorien) in der Artikelliste sind beim Öffnen eingeklappt. */
  gruppenZu: boolean;
  /** Mittlerer Status «Im Warenkorb» mit eigenem Reiter und «Zur Kasse». */
  warenkorb: boolean;
  /** Artikel können ein Foto haben (benötigt Platz auf dem Gerät). */
  fotos: boolean;
  knopfSortieren: boolean;
  knopfListenSuche: boolean;
  knopfSucheUeberall: boolean;
  knopfSchrift: boolean;
  knopfDunkel: boolean;
}

export const STANDARD_ANZEIGE: Readonly<Anzeige> = {
  vorschau: 'aus',
  zaehler: true,
  ladenSumme: false,
  menue: true,
  sterne: true,
  preis: true,
  notiz: true,
  summenzeile: true,
  gruppenZu: true,
  warenkorb: true,
  fotos: false,
  knopfSortieren: true,
  knopfListenSuche: true,
  knopfSucheUeberall: true,
  knopfSchrift: true,
  knopfDunkel: true,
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
    } else if (typeof wert === 'boolean') {
      (aus as unknown as Record<string, boolean>)[key] = wert;
    }
  }
  return aus;
}
