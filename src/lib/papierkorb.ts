import type { ButlerDB } from './db';
import { stelleAboWiederHer } from './abos';
import { stelleArtikelWiederHer } from './artikel';
import { stelleBestellungWiederHer } from './bestellungen';
import { stelleListeWiederHer } from './listen';
import { stelleRubrikWiederHer } from './rubriken';

/**
 * Papierkorb: was weich gelöscht wurde (`geloeschtAm` gesetzt), lässt sich zurückholen oder endgültig löschen.
 * «Endgültig» leert den Inhalt und lässt nur eine Marke (`endgueltig`) stehen. Würde die Zeile ganz verschwinden,
 * brächte der Abgleich sie von einem anderen Gerät sofort zurück.
 */
export type PapierkorbArt = 'artikel' | 'laeden' | 'rubriken' | 'abos' | 'bestellungen';
export const PAPIERKORB_ARTEN: readonly { art: PapierkorbArt; titel: string }[] = [
  { art: 'artikel', titel: 'Artikel' },
  { art: 'laeden', titel: 'Läden' },
  { art: 'rubriken', titel: 'Rubriken' },
  { art: 'abos', titel: 'Abos' },
  { art: 'bestellungen', titel: 'Bestellungen' },
];

export interface PapierkorbEintrag {
  art: PapierkorbArt;
  id: string;
  titel: string;
  /** Wo es stand (Rubrik, Laden), falls bekannt. */
  zusatz: string;
  geloeschtAm: string;
}

const jetzt = () => new Date().toISOString();

/** Alles im Papierkorb, die zuletzt gelöschten zuerst. */
export async function ladePapierkorb(db: ButlerDB): Promise<PapierkorbEintrag[]> {
  const rubriken = new Map((await db.rubriken.toArray()).map((r) => [r.id, r.name]));
  const listen = new Map((await db.listen.toArray()).map((l) => [l.id, l.name]));
  const aus: PapierkorbEintrag[] = [];
  const offen = <T extends { geloeschtAm: string | null; endgueltig?: boolean }>(x: T): x is T & { geloeschtAm: string } => x.geloeschtAm !== null && !x.endgueltig;
  for (const a of (await db.artikel.toArray()).filter(offen)) aus.push({ art: 'artikel', id: a.id, titel: a.name, zusatz: '', geloeschtAm: a.geloeschtAm });
  for (const l of (await db.listen.toArray()).filter(offen)) aus.push({ art: 'laeden', id: l.id, titel: l.name, zusatz: rubriken.get(l.rubrikId) ?? '', geloeschtAm: l.geloeschtAm });
  for (const r of (await db.rubriken.toArray()).filter(offen)) aus.push({ art: 'rubriken', id: r.id, titel: r.name, zusatz: '', geloeschtAm: r.geloeschtAm });
  for (const a of (await db.abos.toArray()).filter(offen)) aus.push({ art: 'abos', id: a.id, titel: a.name, zusatz: rubriken.get(a.rubrikId) ?? '', geloeschtAm: a.geloeschtAm });
  for (const b of (await db.bestellungen.toArray()).filter(offen)) aus.push({ art: 'bestellungen', id: b.id, titel: `Bestellung ${b.bestelldatum}${b.bestellnummer ? ' · ' + b.bestellnummer : ''}`, zusatz: listen.get(b.listeId) ?? '', geloeschtAm: b.geloeschtAm });
  return aus.sort((a, b) => b.geloeschtAm.localeCompare(a.geloeschtAm));
}

/** Holt einen Eintrag zurück. Wirft mit verständlichem Text, wenn der Name inzwischen vergeben ist. */
export async function stelleAusPapierkorbWiederHer(db: ButlerDB, art: PapierkorbArt, id: string): Promise<void> {
  if (art === 'artikel') return stelleArtikelWiederHer(db, id);
  if (art === 'rubriken') return stelleRubrikWiederHer(db, id);
  if (art === 'abos') return stelleAboWiederHer(db, id);
  if (art === 'bestellungen') return stelleBestellungWiederHer(db, id);
  // Läden: die Artikel, die beim Löschen mit verschwunden sind, tragen denselben Löschzeitpunkt.
  const l = await db.listen.get(id);
  if (!l || l.geloeschtAm === null) return;
  const zeilen = (await db.artikelRubriken.where('rubrikId').equals(l.rubrikId).toArray()).filter((z) => z.geloeschtAm === l.geloeschtAm).map((z) => z.id);
  await stelleListeWiederHer(db, id, zeilen);
}

/** Löscht einen Eintrag endgültig: Inhalt leeren, Marke setzen (siehe oben). */
export async function loescheEndgueltig(db: ButlerDB, art: PapierkorbArt, id: string): Promise<void> {
  const t = jetzt();
  const marke = { endgueltig: true, geaendertAm: t };
  if (art === 'artikel') {
    const a = await db.artikel.get(id);
    if (!a || a.geloeschtAm === null) return;
    for (const f of [...(a.fotoRef ? [a.fotoRef] : []), ...(a.weitereFotos ?? [])]) await db.fotos.delete(f);
    await db.artikel.update(id, { ...marke, name: '', nameNorm: '', notiz: null, barcodes: [], produktinfo: null, fotoRef: null, weitereFotos: undefined });
  } else if (art === 'laeden') {
    const l = await db.listen.get(id);
    if (!l || l.geloeschtAm === null) return;
    await db.listen.update(id, { ...marke, name: '', website: null });
  } else if (art === 'rubriken') {
    const r = await db.rubriken.get(id);
    if (!r || r.geloeschtAm === null) return;
    await db.rubriken.update(id, { ...marke, name: '' });
  } else if (art === 'abos') {
    const a = await db.abos.get(id);
    if (!a || a.geloeschtAm === null) return;
    await db.abos.update(id, { ...marke, name: '', notiz: null, website: null });
  } else {
    const b = await db.bestellungen.get(id);
    if (!b || b.geloeschtAm === null) return;
    await db.bestellungen.update(id, { ...marke, notiz: null, bestellnummer: null });
  }
}

/** Leert den Papierkorb ganz oder nur, was vor `vor` (ISO-Zeit) gelöscht wurde. Gibt die Zahl der Einträge zurück. */
export async function leerePapierkorb(db: ButlerDB, vor?: string): Promise<number> {
  const alle = (await ladePapierkorb(db)).filter((e) => !vor || e.geloeschtAm < vor);
  for (const e of alle) await loescheEndgueltig(db, e.art, e.id);
  return alle.length;
}

/** Löscht alles endgültig, was länger als `tage` Tage im Papierkorb liegt. 0 Tage: nie. */
export async function leereAlteEintraege(db: ButlerDB, tage: number, jetztMs: number = Date.now()): Promise<number> {
  if (!(tage > 0)) return 0;
  return leerePapierkorb(db, new Date(jetztMs - tage * 86400000).toISOString());
}

export const anzahlImPapierkorb = async (db: ButlerDB): Promise<number> => (await ladePapierkorb(db)).length;
