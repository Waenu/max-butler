import { faelligkeitIm, proMonat } from './abos';
import type { Abo, BestellStatus } from './types';

interface Zahlung {
  bestelldatum: string;
  betrag: number | null;
  zahlungsartId?: string | null;
  status?: BestellStatus;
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
  /** Noch nicht eingetroffene Bestellungen dieses Monats: nicht in den Summen. */
  unterwegs: { anzahl: number; betrag: number };
}

const rappen = (x: number) => Math.round(x * 100);

/** Alle Monate (JJJJ-MM), in denen es eine Bestellung gibt, neuester zuerst, dazu der aktuelle Monat. */
export function monateMitDaten(bestellungen: readonly Pick<Zahlung, 'bestelldatum' | 'geloeschtAm'>[], aktuell: string, abos: readonly Pick<Abo, 'erstelltAm'>[] = []): string[] {
  // Auch Monate, in denen es nur Abos gab.
  const m = new Set<string>([aktuell, ...(abos.length ? abosMonate(abos, aktuell) : [])]);
  for (const b of bestellungen) if (b.geloeschtAm === null) m.add(b.bestelldatum.slice(0, 7));
  return [...m].sort().reverse();
}

/** Ein Abo zählt ab dem Monat, in dem es erfasst wurde, und bis zum Monat vor seiner Löschung. */
const aboGilt = (a: Abo, monat: string) => a.erstelltAm.slice(0, 7) <= monat && (a.geloeschtAm === null || a.geloeschtAm.slice(0, 7) > monat);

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
  let unterwegsAnzahl = 0;
  let unterwegsRappen = 0;
  for (const b of bestellungen) {
    if (b.geloeschtAm !== null || b.bestelldatum.slice(0, 7) !== monat) continue;
    if (b.status === 'bestellt') {
      // Erst zählen, wenn die Ware da ist. Die Zahlungsart bekommt trotzdem eine Zeile, damit der Posten sichtbar ist.
      unterwegsAnzahl++;
      unterwegsRappen += rappen(b.betrag ?? 0);
      eintrag(b.zahlungsartId ?? null);
    } else if (b.betrag === null) {
      ohneBetrag++;
      eintrag(b.zahlungsartId ?? null);
    } else eintrag(b.zahlungsartId ?? null).b += rappen(b.betrag);
  }
  for (const a of abos) {
    if (!aboGilt(a, monat) || !faelligkeitIm(a, j, m)) continue;
    eintrag(a.zahlungsartId).a += rappen(a.betrag);
  }
  const zeilen: MonatsZeile[] = [...je.entries()].map(([zahlungsartId, v]) => ({ zahlungsartId, bestellungen: v.b / 100, abos: v.a / 100, summe: (v.b + v.a) / 100 }));
  zeilen.sort((x, y) => y.summe - x.summe);
  return { monat, zeilen, total: zeilen.reduce((s, z) => s + rappen(z.summe), 0) / 100, ohneBetrag, unterwegs: { anzahl: unterwegsAnzahl, betrag: unterwegsRappen / 100 } };
}

export interface MonatsPosten {
  typ: 'bestellung' | 'abo';
  id: string;
  /** JJJJ-MM-TT: Bestelldatum oder Fälligkeit. */
  datum: string;
  /** CHF, oder null, wenn bei der Bestellung noch kein Betrag steht. */
  betrag: number | null;
  zahlungsartId: string | null;
  /** Bestellt, aber noch nicht eingetroffen: zählt nicht mit. */
  unterwegs: boolean;
}

/** Die Einzelposten hinter den Summen von `monatsuebersicht`, nach Datum. */
export function monatsposten(bestellungen: readonly (Zahlung & { id: string })[], abos: readonly Abo[], monat: string): MonatsPosten[] {
  const [j, m] = [Number(monat.slice(0, 4)), Number(monat.slice(5, 7))];
  const aus: MonatsPosten[] = [];
  for (const b of bestellungen) {
    if (b.geloeschtAm !== null || b.bestelldatum.slice(0, 7) !== monat) continue;
    aus.push({ typ: 'bestellung', id: b.id, datum: b.bestelldatum.slice(0, 10), betrag: b.betrag, zahlungsartId: b.zahlungsartId ?? null, unterwegs: b.status === 'bestellt' });
  }
  for (const a of abos) {
    const datum = aboGilt(a, monat) ? faelligkeitIm(a, j, m) : null;
    if (datum) aus.push({ typ: 'abo', id: a.id, datum, betrag: a.betrag, zahlungsartId: a.zahlungsartId, unterwegs: false });
  }
  return aus.sort((x, y) => x.datum.localeCompare(y.datum));
}

/** Für die Abgleichs-Anzeige: Differenz zwischen Rechnung und eigener Summe, gerundet auf Rappen. */
export const differenz = (rechnung: number, summe: number): number => (rappen(rechnung) - rappen(summe)) / 100;

export interface MonatsAbo {
  abo: Abo;
  /** Kosten dieses Abos pro Monat (jährliche Abos: ein Zwölftel). */
  betrag: number;
}

/**
 * Alle Abos per Ende eines Monats mit ihren Kosten pro Monat. Jährliche Abos zählen pro rata (ein Zwölftel), egal wann bezahlt wird.
 * Ein Abo zählt ab dem Monat, in dem es angelegt wurde, und bis zu dem Monat vor seiner Löschung.
 * Das ist eine eigene Rechnung: Sie hat nichts mit der Abrechnung der Karte zu tun (siehe `monatsuebersicht`).
 */
export function abosPerMonatsende(abos: readonly Abo[], monat: string): { zeilen: MonatsAbo[]; total: number } {
  const zeilen = abos
    .filter((a) => aboGilt(a, monat))
    .map((abo) => ({ abo, betrag: Math.round(proMonat(abo) * 100) / 100 }))
    .sort((x, y) => y.betrag - x.betrag || x.abo.name.localeCompare(y.abo.name, 'de-CH'));
  const total = Math.round(abos.filter((a) => zeilen.some((z) => z.abo.id === a.id)).reduce((s, a) => s + proMonat(a) * 100, 0)) / 100;
  return { zeilen, total };
}

/** Monate (JJJJ-MM) von der Anlage des ersten Abos bis zum aktuellen Monat, neuester zuerst. */
export function abosMonate(abos: readonly Pick<Abo, 'erstelltAm'>[], aktuell: string): string[] {
  const erster = abos.reduce((m, a) => (a.erstelltAm.slice(0, 7) < m ? a.erstelltAm.slice(0, 7) : m), aktuell);
  const aus: string[] = [];
  let [j, mo] = [Number(erster.slice(0, 4)), Number(erster.slice(5, 7))];
  const [bj, bm] = [Number(aktuell.slice(0, 4)), Number(aktuell.slice(5, 7))];
  while (j < bj || (j === bj && mo <= bm)) {
    aus.push(`${j}-${String(mo).padStart(2, '0')}`);
    mo === 12 ? ((mo = 1), j++) : mo++;
  }
  return aus.reverse();
}
