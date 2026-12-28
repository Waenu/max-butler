import { suchSchluessel } from './normalisieren';
import type { BestellStatus, Bestellung } from './types';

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

// ---------------------------------------------------------------------------
// Online-Bestellungen: eintragen, ändern, als erhalten abhaken
// ---------------------------------------------------------------------------
import type { ButlerDB } from './db';
import { setzeStatus } from './artikel';
import { LOKALER_BENUTZER } from './rubriken';
import type { ArtikelStatus, BestellPosition } from './types';

export interface PositionEingabe {
  /** Freier Text, wenn kein Artikel gewählt ist. */
  text: string;
  url: string | null;
  artikelId: string | null;
  anzahl: number;
  einzelpreis?: number | null;
  packung?: string | null;
}

/** Summe der Zeilen (Anzahl mal Einzelpreis) plus Versand, auf Rappen gerundet. Null, wenn nirgends ein Preis steht. */
export function rechneTotal(positionen: readonly { anzahl: number; einzelpreis?: number | null }[], versand: number | null, gratis: boolean): number | null {
  let rappen = 0;
  let hatPreis = false;
  for (const p of positionen) {
    if (p.einzelpreis == null || !Number.isFinite(p.einzelpreis) || !Number.isFinite(p.anzahl)) continue;
    hatPreis = true;
    rappen += Math.round(p.einzelpreis * p.anzahl * 100);
  }
  if (!gratis && versand != null && Number.isFinite(versand)) {
    hatPreis = true;
    rappen += Math.round(versand * 100);
  }
  return hatPreis ? rappen / 100 : null;
}

export interface BestellungEingabe {
  anbieterId: string;
  zahlungsartId: string | null;
  /** JJJJ-MM-TT, vorgeschlagen wird heute. */
  bestelldatum: string;
  betrag: number | null;
  status: BestellStatus;
  notiz: string | null;
  bestellnummer?: string | null;
  versand?: number | null;
  gratisVersand?: boolean;
  bezahlt?: boolean;
  /** Datum der Zahlung, nur wenn bezahlt. */
  bezahltAm?: string | null;
  /** Datum des Erhalts, nur wenn erhalten. */
  erhaltenAm?: string | null;
  positionen: PositionEingabe[];
  /** Nur beim Anlegen: Artikel, die gerade in der Kasse liegen. Die bestellten davon verlassen sie. */
  ausKasse?: string[];
}

export interface BestellungMitPositionen {
  bestellung: Bestellung;
  positionen: BestellPosition[];
}

const jetzt = () => new Date().toISOString();

/** Macht aus einer Eingabe eine brauchbare Adresse: «temu.com/x» wird «https://temu.com/x». Leer bleibt leer, Unsinn wirft einen Fehler. */
export function normalisiereUrl(eingabe: string | null | undefined): string | null {
  const t = (eingabe ?? '').trim();
  if (!t) return null;
  const mitSchema = /^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `https://${t}`;
  let u: URL;
  try {
    u = new URL(mitSchema);
  } catch {
    throw new Error(`Die Adresse «${t}» ist ungültig.`);
  }
  if ((u.protocol !== 'https:' && u.protocol !== 'http:') || !u.hostname.includes('.')) throw new Error(`Die Adresse «${t}» ist ungültig.`);
  return u.toString();
}

function pruefeBestellung(e: BestellungEingabe): BestellungEingabe & { positionen: PositionEingabe[] } {
  if (!e.anbieterId) throw new Error('Bitte einen Anbieter wählen.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.bestelldatum) || Number.isNaN(new Date(e.bestelldatum + 'T12:00:00').getTime())) throw new Error('Das Datum ist ungültig.');
  if (e.betrag !== null && (!Number.isFinite(e.betrag) || e.betrag < 0)) throw new Error('Der Betrag ist ungültig.');
  const positionen: PositionEingabe[] = [];
  for (const p of e.positionen) {
    const text = p.text.trim();
    const url = normalisiereUrl(p.url);
    if (!text && !url && !p.artikelId) continue;
    if (!Number.isFinite(p.anzahl) || p.anzahl <= 0) throw new Error('Die Anzahl ist ungültig.');
    if (p.einzelpreis != null && (!Number.isFinite(p.einzelpreis) || p.einzelpreis < 0)) throw new Error('Der Preis ist ungültig.');
    positionen.push({ text, url, artikelId: p.artikelId, anzahl: p.anzahl, einzelpreis: p.einzelpreis ?? null, packung: p.packung?.trim() || null });
  }
  if (e.versand != null && (!Number.isFinite(e.versand) || e.versand < 0)) throw new Error('Die Versandkosten sind ungültig.');
  const tag = (d: string | null | undefined, was: string) => {
    if (!d) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(new Date(d + 'T12:00:00').getTime())) throw new Error(`Das Datum «${was}» ist ungültig.`);
    return d;
  };
  const bezahlt = e.bezahlt ?? true;
  const gratis = e.gratisVersand ?? false;
  return {
    ...e,
    betrag: e.betrag === null ? null : Math.round(e.betrag * 100) / 100,
    notiz: e.notiz?.trim() || null,
    bestellnummer: e.bestellnummer?.trim() || null,
    versand: gratis ? null : e.versand ?? null,
    gratisVersand: gratis,
    bezahlt,
    bezahltAm: bezahlt ? tag(e.bezahltAm, 'Bezahlt') : null,
    erhaltenAm: e.status === 'erhalten' ? tag(e.erhaltenAm, 'Erhalten') : null,
    positionen,
  };
}

async function schreibePositionen(db: ButlerDB, bestellungId: string, positionen: PositionEingabe[], t: string) {
  for (const alt of await db.bestellPositionen.where('bestellungId').equals(bestellungId).toArray()) {
    if (alt.geloeschtAm === null) await db.bestellPositionen.update(alt.id, { geloeschtAm: t, geaendertAm: t });
  }
  for (const [position, p] of positionen.entries()) {
    await db.bestellPositionen.add({ id: crypto.randomUUID(), erstelltAm: t, geaendertAm: t, geloeschtAm: null, bestellungId, artikelId: p.artikelId, text: p.text, url: p.url, anzahl: p.anzahl, einzelpreis: p.einzelpreis ?? null, packung: p.packung ?? null, position });
  }
}

export async function legeBestellungAn(db: ButlerDB, rubrikId: string, listeId: string, eingabe: BestellungEingabe): Promise<Bestellung> {
  const e = pruefeBestellung(eingabe);
  if (!(await db.anbieter.get(e.anbieterId))) throw new Error('Den Anbieter gibt es nicht.');
  const t = jetzt();
  const b: Bestellung = {
    id: crypto.randomUUID(),
    erstelltAm: t,
    geaendertAm: t,
    geloeschtAm: null,
    rubrikId,
    listeId,
    anbieterId: e.anbieterId,
    zahlungsartId: e.zahlungsartId,
    bestelldatum: e.bestelldatum,
    bestellnummer: e.bestellnummer ?? null,
    status: e.status,
    bezahlt: e.bezahlt ?? true,
    bezahltAm: e.bezahltAm ?? null,
    erhaltenAm: e.erhaltenAm ?? null,
    versand: e.versand ?? null,
    gratisVersand: e.gratisVersand ?? false,
    betrag: e.betrag,
    notiz: e.notiz,
    sichtbarkeit: 'gemeinsam',
    besitzerId: LOKALER_BENUTZER,
  };
  const ausKasse = (eingabe.ausKasse ?? []).filter((id) => e.positionen.some((p) => p.artikelId === id));
  if (ausKasse.length) b.ausKasse = ausKasse;
  await db.transaction('rw', [db.bestellungen, db.bestellPositionen], async () => {
    await db.bestellungen.add(b);
    await schreibePositionen(db, b.id, e.positionen, t);
  });
  await uebernehmePreise(db, listeId, e.positionen);
  if (e.status === 'erhalten') await artikelErhalten(db, rubrikId, e.positionen);
  else await verschiebeArtikel(db, rubrikId, listeId, ausKasse, 'imWarenkorb', 'vorhanden');
  return b;
}

export async function aendereBestellung(db: ButlerDB, id: string, eingabe: BestellungEingabe): Promise<void> {
  const alt = await db.bestellungen.get(id);
  if (!alt || alt.geloeschtAm !== null) throw new Error('Die Bestellung gibt es nicht.');
  const e = pruefeBestellung(eingabe);
  if (!(await db.anbieter.get(e.anbieterId))) throw new Error('Den Anbieter gibt es nicht.');
  const t = jetzt();
  await db.transaction('rw', [db.bestellungen, db.bestellPositionen], async () => {
    await db.bestellungen.update(id, { anbieterId: e.anbieterId, zahlungsartId: e.zahlungsartId, bestelldatum: e.bestelldatum, betrag: e.betrag, status: e.status, notiz: e.notiz, bestellnummer: e.bestellnummer ?? null, bezahlt: e.bezahlt ?? alt.bezahlt, bezahltAm: e.bezahltAm ?? null, erhaltenAm: e.erhaltenAm ?? null, versand: e.versand ?? null, gratisVersand: e.gratisVersand ?? false, geaendertAm: t });
    await schreibePositionen(db, id, e.positionen, t);
  });
  await uebernehmePreise(db, alt.listeId, e.positionen);
  // Aus der Bestellung entfernte Artikel aus der Kasse gehen dorthin zurück.
  const weg = (alt.ausKasse ?? []).filter((a) => !e.positionen.some((p) => p.artikelId === a));
  if (weg.length && e.status !== 'erhalten') {
    await db.bestellungen.update(id, { ausKasse: (alt.ausKasse ?? []).filter((a) => !weg.includes(a)) });
    await verschiebeArtikel(db, alt.rubrikId, alt.listeId, weg, 'vorhanden', 'imWarenkorb');
  }
  if (e.status === 'erhalten' && alt.status !== 'erhalten') await artikelErhalten(db, alt.rubrikId, e.positionen, alt);
}

/** Der Einzelpreis einer Bestellung wird zum Preis des Artikels in diesem Laden (Packungsangabe bleibt, wie sie ist). */
async function uebernehmePreise(db: ButlerDB, listeId: string, positionen: readonly PositionEingabe[]) {
  for (const p of positionen) {
    if (!p.artikelId || p.einzelpreis == null) continue;
    const v = await db.artikelListen.where('[artikelId+listeId]').equals([p.artikelId, listeId]).first();
    if (v && v.geloeschtAm === null) await db.artikelListen.update(v.id, { preis: Math.round(p.einzelpreis * 100) / 100, geaendertAm: jetzt() });
  }
}

/** Setzt die Artikel um, die noch im Status `von` sind. Was du inzwischen selbst verschoben hast, bleibt. */
async function verschiebeArtikel(db: ButlerDB, rubrikId: string, listeId: string, ids: readonly string[], von: ArtikelStatus, nach: ArtikelStatus) {
  for (const id of ids) {
    const z = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([id, rubrikId]).first();
    if (!z || z.geloeschtAm !== null || z.status !== von) continue;
    await setzeStatus(db, rubrikId, id, nach, LOKALER_BENUTZER, nach === 'vorhanden' ? 'bestellt' : 'rueckgaengig', listeId);
  }
}

/** Artikel einer Rubrik, die bestellt und noch nicht da sind, mit dem Datum der letzten Bestellung. */
export async function ladeUnterwegs(db: ButlerDB, rubrikId: string): Promise<Map<string, string>> {
  const offen = (await db.bestellungen.toArray()).filter((b) => b.rubrikId === rubrikId && b.geloeschtAm === null && b.status !== 'erhalten');
  offen.sort((a, b) => b.bestelldatum.localeCompare(a.bestelldatum));
  const alle = offen.length ? (await db.bestellPositionen.toArray()).filter((p) => p.geloeschtAm === null) : [];
  const aus = new Map<string, string>();
  for (const b of offen) for (const p of alle) if (p.bestellungId === b.id && p.artikelId && !aus.has(p.artikelId)) aus.set(p.artikelId, b.bestelldatum);
  return aus;
}

/** Hast du den Artikel nach dem Bestellen wieder auf die Liste oder in die Kasse gesetzt? Dann bleibt er dort. */
async function wiederGebraucht(db: ButlerDB, rubrikId: string, artikelId: string, b: Bestellung): Promise<boolean> {
  if (b.ausKasse?.includes(artikelId)) {
    const z = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, rubrikId]).first();
    if (z && z.status !== 'vorhanden') return true;
  }
  return (await db.verlauf.where('artikelId').equals(artikelId).toArray()).some((v) => v.rubrikId === rubrikId && v.aktion === 'benoetigt' && v.zeitpunkt > b.erstelltAm);
}

/** Erhaltene Ware gilt als vorhanden. Artikel, die nicht (mehr) in der Rubrik stehen, werden übersprungen. */
async function artikelErhalten(db: ButlerDB, rubrikId: string, positionen: readonly PositionEingabe[] | readonly BestellPosition[], bestellt?: Bestellung) {
  for (const p of positionen) {
    if (!p.artikelId) continue;
    if (bestellt && (await wiederGebraucht(db, rubrikId, p.artikelId, bestellt))) continue;
    try {
      await setzeStatus(db, rubrikId, p.artikelId, 'vorhanden', LOKALER_BENUTZER, 'gekauft');
    } catch {
      /* der Artikel gehört nicht (mehr) zu dieser Rubrik */
    }
  }
}

/** Hakt eine Bestellung als erhalten ab, die Artikel darin werden «vorhanden». */
export async function markiereBestellungErhalten(db: ButlerDB, id: string): Promise<void> {
  const b = await db.bestellungen.get(id);
  if (!b || b.geloeschtAm !== null) throw new Error('Die Bestellung gibt es nicht.');
  if (b.status === 'erhalten') return;
  await db.bestellungen.update(id, { status: 'erhalten', erhaltenAm: new Date().toLocaleDateString('sv-SE'), geaendertAm: jetzt() });
  const pos = (await db.bestellPositionen.where('bestellungId').equals(id).toArray()).filter((p) => p.geloeschtAm === null);
  await artikelErhalten(db, b.rubrikId, pos, b);
}

/** Hakt eine Bestellung als bezahlt ab (mit Datum, heute wenn keines genannt wird). */
export async function markiereBestellungBezahlt(db: ButlerDB, id: string, datum?: string): Promise<void> {
  const b = await db.bestellungen.get(id);
  if (!b || b.geloeschtAm !== null) throw new Error('Die Bestellung gibt es nicht.');
  await db.bestellungen.update(id, { bezahlt: true, bezahltAm: datum ?? new Date().toLocaleDateString('sv-SE'), geaendertAm: jetzt() });
}

export async function setzeBestellnummer(db: ButlerDB, id: string, nummer: string): Promise<void> {
  const b = await db.bestellungen.get(id);
  if (!b || b.geloeschtAm !== null) throw new Error('Die Bestellung gibt es nicht.');
  await db.bestellungen.update(id, { bestellnummer: nummer.trim() || null, geaendertAm: jetzt() });
}

export async function loescheBestellung(db: ButlerDB, id: string): Promise<void> {
  const t = jetzt();
  const b = await db.bestellungen.get(id);
  await db.bestellungen.update(id, { geloeschtAm: t, geaendertAm: t });
  if (b?.ausKasse && b.status !== 'erhalten') await verschiebeArtikel(db, b.rubrikId, b.listeId, b.ausKasse, 'vorhanden', 'imWarenkorb');
}
export async function stelleBestellungWiederHer(db: ButlerDB, id: string): Promise<void> {
  await db.bestellungen.update(id, { geloeschtAm: null, geaendertAm: jetzt() });
  const b = await db.bestellungen.get(id);
  if (b?.ausKasse && b.status !== 'erhalten') await verschiebeArtikel(db, b.rubrikId, b.listeId, b.ausKasse, 'imWarenkorb', 'vorhanden');
}

/** Alle Bestellungen eines Ladens mit ihren Positionen, neueste zuerst. */
export async function ladeBestellungen(db: ButlerDB, listeId: string): Promise<BestellungMitPositionen[]> {
  const bs = (await db.bestellungen.toArray()).filter((b) => b.listeId === listeId && b.geloeschtAm === null);
  bs.sort((a, b) => (a.bestelldatum === b.bestelldatum ? b.erstelltAm.localeCompare(a.erstelltAm) : b.bestelldatum.localeCompare(a.bestelldatum)));
  const alle = (await db.bestellPositionen.toArray()).filter((p) => p.geloeschtAm === null);
  return bs.map((bestellung) => ({ bestellung, positionen: alle.filter((p) => p.bestellungId === bestellung.id).sort((a, b) => (a.position ?? 0) - (b.position ?? 0)) }));
}

/** Wie viele Bestellungen noch nicht erhalten sind (rot), je Laden. */
export async function zaehleNichtErhalten(db: ButlerDB): Promise<Record<string, number>> {
  const aus: Record<string, number> = {};
  for (const b of await db.bestellungen.toArray()) if (b.geloeschtAm === null && b.status !== 'erhalten') aus[b.listeId] = (aus[b.listeId] ?? 0) + 1;
  return aus;
}

/** Die letzte Bestellung, in der dieser Artikel vorkommt (für die Anzeige im Artikel), samt Anbietername. */
export async function ladeBestellungZuArtikel(db: ButlerDB, artikelId: string) {
  // Verknüpft über die Artikel-Nummer, sonst über den gleichen Namen (Bestellungen, die mit freiem Text erfasst wurden).
  const artikel = await db.artikel.get(artikelId);
  const pos = (await db.bestellPositionen.toArray()).filter(
    (p) => p.geloeschtAm === null && (p.artikelId === artikelId || (!p.artikelId && !!artikel && !!p.text && suchSchluessel(p.text) === artikel.nameNorm)),
  );
  let best: { bestellung: Bestellung; position: BestellPosition; anbieterName: string | null; anbieterWebsite: string | null } | null = null;
  for (const p of pos) {
    const b = await db.bestellungen.get(p.bestellungId);
    if (!b || b.geloeschtAm !== null) continue;
    if (best && best.bestellung.bestelldatum + best.bestellung.erstelltAm >= b.bestelldatum + b.erstelltAm) continue;
    const a = b.anbieterId ? await db.anbieter.get(b.anbieterId) : undefined;
    best = { bestellung: b, position: p, anbieterName: a?.name ?? null, anbieterWebsite: a?.website ?? null };
  }
  return best;
}

/** Eine Bestellung mit ihren Positionen, oder null, wenn es sie nicht (mehr) gibt. */
export async function ladeBestellungMitPositionen(db: ButlerDB, id: string): Promise<BestellungMitPositionen | null> {
  const bestellung = await db.bestellungen.get(id);
  if (!bestellung || bestellung.geloeschtAm !== null) return null;
  const positionen = (await db.bestellPositionen.where('bestellungId').equals(id).toArray()).filter((p) => p.geloeschtAm === null).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  return { bestellung, positionen };
}
