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
import type { BestellPosition } from './types';

export interface PositionEingabe {
  /** Freier Text, wenn kein Artikel gewählt ist. */
  text: string;
  url: string | null;
  artikelId: string | null;
  anzahl: number;
}

export interface BestellungEingabe {
  anbieterId: string;
  zahlungsartId: string | null;
  /** JJJJ-MM-TT, vorgeschlagen wird heute. */
  bestelldatum: string;
  betrag: number | null;
  status: BestellStatus;
  notiz: string | null;
  positionen: PositionEingabe[];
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
    positionen.push({ text, url, artikelId: p.artikelId, anzahl: p.anzahl });
  }
  return { ...e, betrag: e.betrag === null ? null : Math.round(e.betrag * 100) / 100, notiz: e.notiz?.trim() || null, positionen };
}

async function schreibePositionen(db: ButlerDB, bestellungId: string, positionen: PositionEingabe[], t: string) {
  for (const alt of await db.bestellPositionen.where('bestellungId').equals(bestellungId).toArray()) {
    if (alt.geloeschtAm === null) await db.bestellPositionen.update(alt.id, { geloeschtAm: t, geaendertAm: t });
  }
  for (const [position, p] of positionen.entries()) {
    await db.bestellPositionen.add({ id: crypto.randomUUID(), erstelltAm: t, geaendertAm: t, geloeschtAm: null, bestellungId, artikelId: p.artikelId, text: p.text, url: p.url, anzahl: p.anzahl, position });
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
    bestellnummer: null,
    status: e.status,
    bezahlt: true,
    betrag: e.betrag,
    notiz: e.notiz,
    sichtbarkeit: 'gemeinsam',
    besitzerId: LOKALER_BENUTZER,
  };
  await db.transaction('rw', [db.bestellungen, db.bestellPositionen], async () => {
    await db.bestellungen.add(b);
    await schreibePositionen(db, b.id, e.positionen, t);
  });
  if (e.status === 'erhalten') await artikelErhalten(db, rubrikId, e.positionen);
  return b;
}

export async function aendereBestellung(db: ButlerDB, id: string, eingabe: BestellungEingabe): Promise<void> {
  const alt = await db.bestellungen.get(id);
  if (!alt || alt.geloeschtAm !== null) throw new Error('Die Bestellung gibt es nicht.');
  const e = pruefeBestellung(eingabe);
  if (!(await db.anbieter.get(e.anbieterId))) throw new Error('Den Anbieter gibt es nicht.');
  const t = jetzt();
  await db.transaction('rw', [db.bestellungen, db.bestellPositionen], async () => {
    await db.bestellungen.update(id, { anbieterId: e.anbieterId, zahlungsartId: e.zahlungsartId, bestelldatum: e.bestelldatum, betrag: e.betrag, status: e.status, notiz: e.notiz, geaendertAm: t });
    await schreibePositionen(db, id, e.positionen, t);
  });
  if (e.status === 'erhalten' && alt.status !== 'erhalten') await artikelErhalten(db, alt.rubrikId, e.positionen);
}

/** Erhaltene Ware gilt als vorhanden. Artikel, die nicht (mehr) in der Rubrik stehen, werden übersprungen. */
async function artikelErhalten(db: ButlerDB, rubrikId: string, positionen: readonly PositionEingabe[] | readonly BestellPosition[]) {
  for (const p of positionen) {
    if (!p.artikelId) continue;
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
  await db.bestellungen.update(id, { status: 'erhalten', geaendertAm: jetzt() });
  const pos = (await db.bestellPositionen.where('bestellungId').equals(id).toArray()).filter((p) => p.geloeschtAm === null);
  await artikelErhalten(db, b.rubrikId, pos);
}

export async function loescheBestellung(db: ButlerDB, id: string): Promise<void> {
  const t = jetzt();
  await db.bestellungen.update(id, { geloeschtAm: t, geaendertAm: t });
}
export async function stelleBestellungWiederHer(db: ButlerDB, id: string): Promise<void> {
  await db.bestellungen.update(id, { geloeschtAm: null, geaendertAm: jetzt() });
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
