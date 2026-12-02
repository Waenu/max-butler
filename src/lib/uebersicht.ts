import { faelligkeitIm } from './abos';
import type { Abo } from './types';

interface Zahlung {
  bestelldatum: string;
  betrag: number | null;
  zahlungsartId?: string | null;
  geloeschtAm: string | null;
}

export interface MonatsZeile {
  zahlungsartId: string | null;
  bestellungen: number;
  abos: number;
  /** Summe in CHF (bestellungen plus abos). */
  summe: number;
}

export interface Monatsuebersicht {
  monat: string;
  zeilen: MonatsZeile[];
  total: number;
  /** Bestellungen dieses Monats ohne Betrag (fehlen in der Summe). */
  ohneBetrag: number;
}

const rappen = (x: number) => Math.round(x * 100);

/** Alle Monate (JJJJ-MM), in denen es eine Bestellung gibt, neuester zuerst, dazu der aktuelle Monat. */
export function monateMitDaten(bestellungen: readonly Pick<Zahlung, 'bestelldatum' | 'geloeschtAm'>[], aktuell: string): string[] {
  const m = new Set<string>([aktuell]);
  for (const b of bestellungen) if (b.geloeschtAm === null) m.add(b.bestelldatum.slice(0, 7));
  return [...m].sort().reverse();
}

/**
 * Was in diesem Monat bezahlt wurde, nach Zahlungsart. Bestellungen zählen mit ihrem Datum, Abos in dem Monat,
 * in dem sie fällig sind (jährliche nur in ihrem Monat). So lässt sich die Summe mit der Rechnung der Karte vergleichen.
 */
export function monatsuebersicht(bestellungen: readonly Zahlung[], abos: readonly Abo[], monat: string): Monatsuebersicht {
  const [j, m] = [Number(monat.slice(0, 4)), Number(monat.slice(5, 7))];
  const je = new Map<string | null, { b: number; a: number }>();
  const eintrag = (id: string | null) => {
    let e = je.get(id);
    if (!e) je.set(id, (e = { b: 0, a: 0 }));
    return e;
  };
  let ohneBetrag = 0;
  for (const b of bestellungen) {
    if (b.geloeschtAm !== null || b.bestelldatum.slice(0, 7) !== monat) continue;
    if (b.betrag === null) {
      ohneBetrag++;
      eintrag(b.zahlungsartId ?? null);
    } else eintrag(b.zahlungsartId ?? null).b += rappen(b.betrag);
  }
  for (const a of abos) {
    if (a.geloeschtAm !== null || !faelligkeitIm(a, j, m)) continue;
    eintrag(a.zahlungsartId).a += rappen(a.betrag);
  }
  const zeilen: MonatsZeile[] = [...je.entries()].map(([zahlungsartId, v]) => ({ zahlungsartId, bestellungen: v.b / 100, abos: v.a / 100, summe: (v.b + v.a) / 100 }));
  zeilen.sort((x, y) => y.summe - x.summe);
  return { monat, zeilen, total: zeilen.reduce((s, z) => s + rappen(z.summe), 0) / 100, ohneBetrag };
}

/** Für die Abgleichs-Anzeige: Differenz zwischen Rechnung und eigener Summe, gerundet auf Rappen. */
export const differenz = (rechnung: number, summe: number): number => (rappen(rechnung) - rappen(summe)) / 100;
