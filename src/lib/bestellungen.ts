import type { Bestellung } from './types';

type BestellungKern = Pick<Bestellung, 'status' | 'bezahlt' | 'sichtbarkeit' | 'besitzerId' | 'geloeschtAm'>;

/**
 * Annahme (Konzept 11a): Eine Bestellung ist «offen», solange sie nicht erhalten
 * ODER nicht bezahlt ist. Das ist eine Annahme laut Konzept.
 */
export function istOffen(b: BestellungKern): boolean {
  return b.geloeschtAm === null && (b.status !== 'erhalten' || !b.bezahlt);
}

/** Private Bestellungen (z.B. Geschenke) sieht nur der Besitzer. */
export function sichtbarFuer(b: BestellungKern, benutzerId: string): boolean {
  return b.sichtbarkeit === 'gemeinsam' || b.besitzerId === benutzerId;
}

/** Zähler für den Hauptbildschirm. Zählt Bestellungen, nicht Artikel. */
export function zaehleOffene(
  bestellungen: readonly BestellungKern[],
  benutzerId: string,
): { offen: number; nichtErhalten: number; nichtBezahlt: number } {
  let offen = 0;
  let nichtErhalten = 0;
  let nichtBezahlt = 0;
  for (const b of bestellungen) {
    if (b.geloeschtAm !== null || !sichtbarFuer(b, benutzerId)) continue;
    if (b.status !== 'erhalten') nichtErhalten++;
    if (!b.bezahlt) nichtBezahlt++;
    if (istOffen(b)) offen++;
  }
  return { offen, nichtErhalten, nichtBezahlt };
}
