export type EinheitArt = 'gewicht' | 'volumen' | 'laenge' | 'stueck' | 'sonstige';

export interface Einheit {
  name: string;
  art: EinheitArt;
  /** Menge in der Basiseinheit der Art je 1 dieser Einheit (g, ml, m, Stk). */
  faktor: number;
}

/** Vorschläge. Eigene Einheiten legt der Benutzer selbst an. «Stk» steht zuoberst, dann Volumen, Länge, Gewicht (siehe `STANDARD_REIHENFOLGE`). */
export const STANDARD_EINHEITEN: readonly Einheit[] = [
  { name: 'g', art: 'gewicht', faktor: 1 },
  { name: 'kg', art: 'gewicht', faktor: 1000 },
  { name: 'ml', art: 'volumen', faktor: 1 },
  { name: 'cl', art: 'volumen', faktor: 10 },
  { name: 'dl', art: 'volumen', faktor: 100 },
  { name: 'l', art: 'volumen', faktor: 1000 },
  { name: 'm', art: 'laenge', faktor: 1 },
  { name: 'Stk', art: 'stueck', faktor: 1 },
];

/** Bezugsmenge des Grundpreises (pro 100 g, pro 100 ml, pro m, pro Stk). */
export const GRUNDPREIS_BASIS: Record<EinheitArt, number> = {
  gewicht: 100,
  volumen: 100,
  laenge: 1,
  stueck: 1,
  sonstige: 1,
};

export function einheitNachName(
  name: string,
  liste: readonly Einheit[] = STANDARD_EINHEITEN,
): Einheit | undefined {
  const n = name.trim().toLowerCase();
  return liste.find((e) => e.name.toLowerCase() === n);
}

/** Stückzahl für eine Bestellung: Bei Gewicht, Volumen und Länge ist die Menge keine Anzahl («500 g» ist eine Packung), dann gilt 1. */
export function bestellAnzahl(anzahl: number | null | undefined, einheit: string | null | undefined): number {
  const n = (einheit ?? '').trim().toLowerCase();
  const art = ['mm', 'cm'].includes(n) ? 'laenge' : einheitNachName(n)?.art;
  return art === 'gewicht' || art === 'volumen' || art === 'laenge' ? 1 : (anzahl ?? 1);
}
