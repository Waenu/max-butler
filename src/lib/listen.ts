import { holeMeta, setzeMeta, type ButlerDB } from './db';
import { normalisiereName, suchSchluessel } from './normalisieren';
import { jetzt, LOKALER_BENUTZER, neueId } from './rubriken';
import type { BenutzerListe, Liste } from './types';

/** Reihenfolge der Läden: eigene (von Hand verschoben), alphabetisch oder nach Häufigkeit der Benutzung. */
export type Sortierung = 'handisch' | 'alphabet' | 'haeufigkeit';
export const STANDARD_SORTIERUNG: Sortierung = 'haeufigkeit';
export const SORTIERUNGEN: readonly Sortierung[] = ['handisch', 'alphabet', 'haeufigkeit'];
export const MAX_PINS = 3;

const sortKey = (rubrikId: string) => `laeden-sortierung:${rubrikId}`;

export async function ladeSortierung(db: ButlerDB, rubrikId: string): Promise<Sortierung> {
  const w = await holeMeta<string>(db, sortKey(rubrikId));
  return SORTIERUNGEN.find((x) => x === w) ?? STANDARD_SORTIERUNG;
}

export async function setzeSortierung(db: ButlerDB, rubrikId: string, s: Sortierung): Promise<void> {
  await setzeMeta(db, sortKey(rubrikId), s);
}

/** Der nächste Modus beim Tippen auf den Sortier-Knopf: eigene → A–Z → Häufigkeit → eigene. */
export function naechsteSortierung(s: Sortierung): Sortierung {
  return SORTIERUNGEN[(SORTIERUNGEN.indexOf(s) + 1) % SORTIERUNGEN.length] as Sortierung;
}

export interface GeordneteListe {
  liste: Liste;
  gepinnt: boolean;
}

const alphabetisch = (a: Liste, b: Liste) => a.name.localeCompare(b.name, 'de-CH');

/**
 * Listen (Läden, Reisen, Projekte) einer Rubrik. Angeheftete stehen oben, jede Gruppe für sich
 * nach dem gewählten Modus geordnet. «Häufigkeit» zählt die Einträge im Verlauf je Liste.
 */
export async function ladeListenGeordnet(
  db: ButlerDB,
  rubrikId: string,
  benutzerId: string = LOKALER_BENUTZER,
): Promise<{ listen: GeordneteListe[]; sortierung: Sortierung }> {
  const sortierung = await ladeSortierung(db, rubrikId);
  const listen = (await db.listen.where('rubrikId').equals(rubrikId).toArray()).filter((l) => l.geloeschtAm === null);
  const eigene = (await db.benutzerListen.toArray()).filter((b) => b.benutzerId === benutzerId && b.geloeschtAm === null);
  const pins = new Set(eigene.filter((b) => b.gepinnt).map((b) => b.listeId));
  const positionen = new Map(eigene.map((b) => [b.listeId, b.position]));
  const zaehler = new Map<string, number>();
  if (sortierung === 'haeufigkeit') {
    for (const v of await db.verlauf.toArray()) if (v.listeId) zaehler.set(v.listeId, (zaehler.get(v.listeId) ?? 0) + 1);
  }
  const vergleich = (a: Liste, b: Liste): number => {
    if (sortierung === 'haeufigkeit') return (zaehler.get(b.id) ?? 0) - (zaehler.get(a.id) ?? 0) || alphabetisch(a, b);
    if (sortierung === 'handisch') return (positionen.get(a.id) ?? 1e9) - (positionen.get(b.id) ?? 1e9) || alphabetisch(a, b);
    return alphabetisch(a, b);
  };
  const angeheftet = listen.filter((l) => pins.has(l.id)).sort(vergleich);
  const uebrige = listen.filter((l) => !pins.has(l.id)).sort(vergleich);
  return { listen: [...angeheftet.map((liste) => ({ liste, gepinnt: true })), ...uebrige.map((liste) => ({ liste, gepinnt: false }))], sortierung };
}

/** Listen (Läden, Reisen, Projekte) einer Rubrik in der Reihenfolge des Benutzers. */
export async function ladeListen(db: ButlerDB, rubrikId: string, benutzerId: string = LOKALER_BENUTZER): Promise<Liste[]> {
  return (await ladeListenGeordnet(db, rubrikId, benutzerId)).listen.map((x) => x.liste);
}

async function holeBenutzerListe(db: ButlerDB, benutzerId: string, listeId: string): Promise<BenutzerListe | undefined> {
  return db.benutzerListen.where('[benutzerId+listeId]').equals([benutzerId, listeId]).first();
}

/** Heftet eine Liste oben an oder löst sie. Höchstens drei je Rubrik. */
export async function pinneListe(db: ButlerDB, rubrikId: string, listeId: string, pin: boolean, benutzerId: string = LOKALER_BENUTZER): Promise<void> {
  const liste = await db.listen.get(listeId);
  if (!liste || liste.rubrikId !== rubrikId || liste.geloeschtAm !== null) throw new Error('Die Liste gibt es nicht.');
  if (pin) {
    const jetztGepinnt = (await ladeListenGeordnet(db, rubrikId, benutzerId)).listen.filter((x) => x.gepinnt);
    if (!jetztGepinnt.some((x) => x.liste.id === listeId) && jetztGepinnt.length >= MAX_PINS) throw new Error(`Es können höchstens ${MAX_PINS} oben angeheftet sein. Löse zuerst eine andere.`);
  }
  const t = jetzt();
  const alt = await holeBenutzerListe(db, benutzerId, listeId);
  if (alt) await db.benutzerListen.update(alt.id, { gepinnt: pin, geaendertAm: t });
  else await db.benutzerListen.add({ id: neueId(), erstelltAm: t, geaendertAm: t, geloeschtAm: null, benutzerId, listeId, gepinnt: pin, position: 1e6 });
}

/**
 * Speichert die von Hand verschobene Reihenfolge (alle Listen der Rubrik, in der angezeigten Reihenfolge)
 * und schaltet auf «eigene Reihenfolge». Sie gilt, bis der Sortier-Knopf einen anderen Modus wählt.
 */
export async function setzeListenReihenfolge(db: ButlerDB, rubrikId: string, ids: string[], benutzerId: string = LOKALER_BENUTZER): Promise<void> {
  const listen = (await db.listen.where('rubrikId').equals(rubrikId).toArray()).filter((l) => l.geloeschtAm === null);
  if (ids.length !== listen.length || new Set(ids).size !== ids.length || listen.some((l) => !ids.includes(l.id))) throw new Error('Die Reihenfolge passt nicht zu den Listen.');
  const t = jetzt();
  await db.transaction('rw', [db.benutzerListen, db.meta], async () => {
    for (const [position, listeId] of ids.entries()) {
      const alt = await holeBenutzerListe(db, benutzerId, listeId);
      if (alt) await db.benutzerListen.update(alt.id, { position, geaendertAm: t });
      else await db.benutzerListen.add({ id: neueId(), erstelltAm: t, geaendertAm: t, geloeschtAm: null, benutzerId, listeId, gepinnt: false, position });
    }
    await setzeSortierung(db, rubrikId, 'handisch');
  });
}

export async function legeListeAn(
  db: ButlerDB,
  rubrikId: string,
  name: string,
  optionen: { onlineHaendler?: boolean } = {},
  benutzerId: string = LOKALER_BENUTZER,
): Promise<Liste> {
  const sauber = normalisiereName(name);
  if (!sauber) throw new Error('Bitte einen Namen eingeben.');
  if (!(await db.rubriken.get(rubrikId))) throw new Error('Die Rubrik gibt es nicht.');
  const vorhandene = await ladeListen(db, rubrikId, benutzerId);
  if (vorhandene.some((l) => suchSchluessel(l.name) === suchSchluessel(sauber))) throw new Error('Das gibt es in dieser Rubrik schon.');
  const t = jetzt();
  const liste: Liste = {
    id: neueId(),
    erstelltAm: t,
    geaendertAm: t,
    geloeschtAm: null,
    rubrikId,
    name: sauber,
    onlineHaendler: optionen.onlineHaendler ?? false,
    bestandFuehren: false,
    bestandQuelleListeId: null,
  };
  const ids = new Set(vorhandene.map((l) => l.id));
  const eigene = (await db.benutzerListen.toArray()).filter((b) => b.benutzerId === benutzerId && ids.has(b.listeId));
  const position = eigene.reduce((m, b) => Math.max(m, b.position), -1) + 1;
  await db.transaction('rw', [db.listen, db.benutzerListen], async () => {
    await db.listen.add(liste);
    await db.benutzerListen.add({ id: neueId(), erstelltAm: t, geaendertAm: t, geloeschtAm: null, benutzerId, listeId: liste.id, gepinnt: false, position });
  });
  return liste;
}
