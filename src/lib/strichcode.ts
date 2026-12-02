import type { ButlerDB } from './db';
import { fuegeZuRubrikHinzu, ordneListeZu, setzeStatus, aendereArtikelFeld } from './artikel';
import { LOKALER_BENUTZER } from './rubriken';
import type { Artikel } from './types';

/** Macht aus einer Eingabe oder einem Scan eine brauchbare Nummer: Leerzeichen und Striche weg, sonst unverändert. Leer, wenn nichts übrig bleibt. */
export function normalisiereCode(eingabe: string): string {
  return eingabe.trim().replace(/[\s-]+/g, '');
}

/** Stimmt die Prüfziffer eines EAN-8, UPC-A (12) oder EAN-13 (13)? Für getippte Nummern, damit sich Zahlendreher zeigen. */
export function istGueltigerEan(code: string): boolean {
  if (!/^\d+$/.test(code) || ![8, 12, 13].includes(code.length)) return false;
  const ziffern = [...code].map(Number);
  const pruef = ziffern.pop()!;
  // Von rechts nach links wechseln die Gewichte 3 und 1, beginnend mit 3.
  const summe = ziffern.reverse().reduce((s, z, i) => s + z * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (summe % 10)) % 10 === pruef;
}

/** Der Artikel, dem diese Nummer gehört, oder null. */
export async function ladeArtikelPerCode(db: ButlerDB, code: string): Promise<Artikel | null> {
  const c = normalisiereCode(code);
  if (!c) return null;
  return (await db.artikel.toArray()).find((a) => a.geloeschtAm === null && (a.barcodes ?? []).includes(c)) ?? null;
}

/** Ordnet eine Nummer einem Artikel zu. Gehört sie schon einem anderen, wechselt sie zu diesem. */
export async function ordneCodeZu(db: ButlerDB, artikelId: string, code: string): Promise<void> {
  const c = normalisiereCode(code);
  if (!c) throw new Error('Die Nummer ist leer.');
  const t = new Date().toISOString();
  await db.transaction('rw', db.artikel, async () => {
    for (const a of await db.artikel.toArray()) {
      if (a.id !== artikelId && a.geloeschtAm === null && (a.barcodes ?? []).includes(c)) {
        await db.artikel.update(a.id, { barcodes: a.barcodes.filter((x) => x !== c), geaendertAm: t });
      }
    }
    const ziel = await db.artikel.get(artikelId);
    if (!ziel || ziel.geloeschtAm !== null) throw new Error('Den Artikel gibt es nicht.');
    if (!(ziel.barcodes ?? []).includes(c)) await db.artikel.update(artikelId, { barcodes: [...(ziel.barcodes ?? []), c], geaendertAm: t });
  });
}

/** Die zuletzt verwendete Kategorie (die des zuletzt angelegten Artikels), als Vorschlag für neue Artikel. */
export async function letzteKategorie(db: ButlerDB): Promise<string | null> {
  const alle = (await db.artikel.toArray()).filter((a) => a.geloeschtAm === null);
  alle.sort((a, b) => b.erstelltAm.localeCompare(a.erstelltAm));
  return alle[0]?.kategorieId ?? null;
}

/**
 * Setzt einen bekannten Artikel in diesem Laden auf die Liste («Einkauf») mit Anzahl und Einheit.
 * Er wird der Rubrik und dem Laden zugeordnet, falls nötig, und steht danach auf «benötigt».
 */
export async function setzeArtikelAufListe(
  db: ButlerDB,
  artikelId: string,
  rubrikId: string,
  listeId: string,
  anzahl: number,
  einheitId: string | null,
): Promise<void> {
  if (!(anzahl > 0)) throw new Error('Die Anzahl muss grösser als 0 sein.');
  const zeile = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, rubrikId]).first();
  if (!zeile || zeile.geloeschtAm !== null) {
    await fuegeZuRubrikHinzu(db, artikelId, rubrikId, [listeId], anzahl);
  } else {
    await ordneListeZu(db, artikelId, rubrikId, listeId);
    if (zeile.status !== 'benoetigt') await setzeStatus(db, rubrikId, artikelId, 'benoetigt', LOKALER_BENUTZER, undefined, listeId);
  }
  await aendereArtikelFeld(db, artikelId, rubrikId, { anzahl, einheitId });
}

/** Formate, auf die der Scanner hört. UPC-A/E fehlen absichtlich: Der EAN-13-Leser liest sie als 13 Ziffern mit führender 0, der UPC-Leser verwechselt bei EAN-13 die Ziffern. */
export const SCAN_FORMATE: readonly string[] = ['ean_13', 'ean_8', 'code_128', 'code_39', 'qr_code'];

/** Darf eine Lesung zählen? Zahlenformate (EAN/UPC) nur mit stimmender Prüfziffer, so fallen Fehllesungen auf. */
export function akzeptiereLesung(format: string | undefined, code: string): boolean {
  const c = normalisiereCode(code);
  if (!c) return false;
  if (format === 'ean_13' || format === 'ean_8' || format === 'upc_a') return istGueltigerEan(c);
  // UPC-E (8 Ziffern, verkürzt) hat eine andere Prüfregel: nicht prüfen, aber auch nicht gesucht (siehe SCAN_FORMATE).
  return true;
}

/** Eine Nummer gilt erst, wenn sie in zwei aufeinanderfolgenden Bildern gleich gelesen wurde. Einzelne Fehllesungen gehen so nicht durch. */
export class Lesefilter {
  private letzter: string | null = null;
  constructor(private readonly noetig = 2) {}
  private n = 0;
  /** Meldet die Nummer, sobald sie oft genug gleich gelesen wurde, sonst null. */
  push(code: string | null): string | null {
    if (!code) {
      this.letzter = null;
      this.n = 0;
      return null;
    }
    if (code === this.letzter) this.n++;
    else {
      this.letzter = code;
      this.n = 1;
    }
    return this.n >= this.noetig ? code : null;
  }
}
