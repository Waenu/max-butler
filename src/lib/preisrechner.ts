import { GRUNDPREIS_BASIS, type Einheit } from './einheiten';
import { parseZahl } from './zahlen';

export interface Zeile {
  menge: string | number;
  einheit: Einheit;
  preis: string | number;
  bezeichnung?: string;
}

export interface Ergebnis {
  /** Index der Eingabezeile (0-basiert). */
  zeile: number;
  bezeichnung?: string;
  grundpreis: number;
  grundpreisGerundet: number;
  rang: number;
  guenstigste: boolean;
  /** Nur bei der günstigsten: wie viel günstiger als die teuerste (in Prozent), sonst null. */
  ersparnisProzent: number | null;
  /** Nur bei den übrigen: wie viel teurer als die günstigste (in Prozent), sonst null. */
  mehrpreisProzent: number | null;
}

export type Vergleich =
  | { ok: true; basis: string; ergebnisse: Ergebnis[]; rangliste: Ergebnis[] }
  | { ok: false; fehler: string };

export function basisBezeichnung(e: Einheit): string {
  switch (e.art) {
    case 'gewicht':
      return 'pro 100 g';
    case 'volumen':
      return 'pro 100 ml';
    case 'laenge':
      return 'pro m';
    case 'stueck':
      return 'pro Stk';
    default:
      return `pro ${e.name}`;
  }
}

const gleich = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(a, b);

/**
 * Grundpreis-Vergleich. Beispiel: 500 g für 7.50 und 650 g für 8.10
 * ergibt 1.50 und 1.25 pro 100 g; die zweite Zeile ist die günstigste.
 */
export function vergleiche(zeilen: readonly Zeile[]): Vergleich {
  const erste = zeilen[0];
  if (!erste) return { ok: false, fehler: 'Keine Zeilen zum Vergleichen.' };

  const werte: { gp: number; zeile: number }[] = [];
  for (let i = 0; i < zeilen.length; i++) {
    const z = zeilen[i]!;
    const nr = i + 1;
    const e = z.einheit;
    if (
      e.art !== erste.einheit.art ||
      (e.art === 'sonstige' && e.name.toLowerCase() !== erste.einheit.name.toLowerCase())
    ) {
      return {
        ok: false,
        fehler: `Zeile ${nr}: «${e.name}» ist nicht vergleichbar mit «${erste.einheit.name}».`,
      };
    }
    if (!(e.faktor > 0)) return { ok: false, fehler: `Zeile ${nr}: Einheit ohne gültigen Faktor.` };
    const menge = parseZahl(z.menge);
    if (menge === null || menge <= 0) return { ok: false, fehler: `Zeile ${nr}: Menge ungültig.` };
    const preis = parseZahl(z.preis);
    if (preis === null || preis <= 0) return { ok: false, fehler: `Zeile ${nr}: Preis ungültig.` };
    werte.push({ gp: (preis / (menge * e.faktor)) * GRUNDPREIS_BASIS[e.art], zeile: i });
  }

  const sortiert = [...werte].sort((a, b) => a.gp - b.gp || a.zeile - b.zeile);
  const min = sortiert[0]!.gp;
  const max = sortiert[sortiert.length - 1]!.gp;
  const alleGleich = gleich(min, max);

  const rangVon = new Map<number, number>();
  sortiert.forEach((w, idx) => {
    const vorher = sortiert[idx - 1];
    rangVon.set(
      w.zeile,
      vorher && gleich(vorher.gp, w.gp) ? rangVon.get(vorher.zeile)! : idx + 1,
    );
  });

  const ergebnisse: Ergebnis[] = werte.map((w) => {
    const rang = rangVon.get(w.zeile)!;
    const guenstigste = rang === 1;
    const z = zeilen[w.zeile]!;
    return {
      zeile: w.zeile,
      ...(z.bezeichnung !== undefined ? { bezeichnung: z.bezeichnung } : {}),
      grundpreis: w.gp,
      grundpreisGerundet: Math.round(w.gp * 100) / 100,
      rang,
      guenstigste,
      ersparnisProzent: guenstigste && !alleGleich ? ((max - min) / max) * 100 : null,
      mehrpreisProzent: !guenstigste ? ((w.gp - min) / min) * 100 : null,
    };
  });

  const rangliste = sortiert.map((w) => ergebnisse[w.zeile]!);
  return { ok: true, basis: basisBezeichnung(erste.einheit), ergebnisse, rangliste };
}

export interface Grundpreis {
  /** Preis pro Basismenge (100 g, 100 ml, 1 m, 1 Stk). */
  wert: number;
  /** Was verglichen werden darf: gleiche Art, bei «sonstige» auch der gleiche Name. */
  schluessel: string;
  /** Zum Beispiel «pro 100 g». */
  basis: string;
}

/** Grundpreis aus Preis, Menge der Packung und deren Einheit. Ungültige Angaben ergeben null. */
export function berechneGrundpreis(preis: number, menge: number, einheit: Einheit): Grundpreis | null {
  if (!(preis >= 0) || !(menge > 0) || !(einheit.faktor > 0)) return null;
  return {
    wert: (preis / (menge * einheit.faktor)) * GRUNDPREIS_BASIS[einheit.art],
    schluessel: einheit.art === 'sonstige' ? `sonstige:${einheit.name.toLowerCase()}` : einheit.art,
    basis: basisBezeichnung(einheit),
  };
}
