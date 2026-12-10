import { normalisiereWebsite } from './abosIcon';
import type { ButlerDB } from './db';
import { normalisiereName, suchSchluessel } from './normalisieren';
import type { Anbieter, Zahlungsart } from './types';

export const STANDARD_ANBIETER: readonly string[] = ['Amazon', 'Brack', 'Digitec', 'Galaxus', 'Temu'];
export const STANDARD_ZAHLUNGSARTEN: readonly string[] = ['Twint', 'Debit', 'Kreditkarte', 'Rechnung'];

const jetzt = () => new Date().toISOString();
/** Feste Ids für die Vorgaben, damit zwei Geräte beim Abgleich dieselben Zeilen meinen und nichts doppelt entsteht. */
const festeId = (art: string, name: string) => `${art}-${suchSchluessel(name)}`;

type Art = 'anbieter' | 'zahlungsarten';
type Eintrag = Anbieter | Zahlungsart;

/** Legt die Vorgaben an, die noch nicht da sind (auch weich gelöschte bleiben gelöscht). */
export async function stelleStandardSicher(db: ButlerDB): Promise<void> {
  const t = jetzt();
  for (const [art, namen, praefix] of [
    ['anbieter', STANDARD_ANBIETER, 'anbieter'],
    ['zahlungsarten', STANDARD_ZAHLUNGSARTEN, 'zahlungsart'],
  ] as const) {
    const tabelle = db.table<Eintrag, string>(art);
    for (const [position, name] of namen.entries()) {
      const id = festeId(praefix, name);
      if (!(await tabelle.get(id))) await tabelle.add({ id, erstelltAm: t, geaendertAm: t, geloeschtAm: null, name, position });
    }
  }
}

async function lade(db: ButlerDB, art: Art): Promise<Eintrag[]> {
  return (await db.table<Eintrag, string>(art).toArray()).filter((e) => e.geloeschtAm === null).sort((a, b) => a.position - b.position || a.name.localeCompare(b.name, 'de-CH'));
}
export const ladeAnbieter = (db: ButlerDB) => lade(db, 'anbieter') as Promise<Anbieter[]>;
export const ladeZahlungsarten = (db: ButlerDB) => lade(db, 'zahlungsarten') as Promise<Zahlungsart[]>;

async function legeAn(db: ButlerDB, art: Art, name: string): Promise<Eintrag> {
  const sauber = normalisiereName(name);
  if (!sauber) throw new Error('Bitte einen Namen eingeben.');
  const vorhanden = await lade(db, art);
  const gleich = vorhanden.find((e) => suchSchluessel(e.name) === suchSchluessel(sauber));
  if (gleich) return gleich;
  const t = jetzt();
  const e: Eintrag = {
    id: crypto.randomUUID(),
    erstelltAm: t,
    geaendertAm: t,
    geloeschtAm: null,
    name: sauber,
    position: vorhanden.reduce((m, x) => Math.max(m, x.position), -1) + 1,
  };
  await db.table<Eintrag, string>(art).add(e);
  return e;
}
/** Legt einen Anbieter an. Gibt es ihn schon (auch anders geschrieben), wird der vorhandene geliefert. */
export const legeAnbieterAn = (db: ButlerDB, name: string) => legeAn(db, 'anbieter', name) as Promise<Anbieter>;
export const legeZahlungsartAn = (db: ButlerDB, name: string) => legeAn(db, 'zahlungsarten', name) as Promise<Zahlungsart>;

/** Speichert die Adresse des Shops beim Anbieter (leer löscht sie). Unbrauchbares wirft einen Fehler. Gibt die bereinigte Adresse zurück. */
export async function setzeAnbieterWebsite(db: ButlerDB, id: string, eingabe: string | null | undefined): Promise<string | null> {
  const w = normalisiereWebsite(eingabe);
  const alt = await db.anbieter.get(id);
  if (!alt) throw new Error('Den Anbieter gibt es nicht.');
  if ((alt.website ?? null) !== w) await db.anbieter.update(id, { website: w, geaendertAm: new Date().toISOString() });
  return w;
}
