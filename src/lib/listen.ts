import type { ButlerDB } from './db';
import { normalisiereName, suchSchluessel } from './normalisieren';
import { jetzt, LOKALER_BENUTZER, neueId } from './rubriken';
import type { Liste } from './types';

/** Listen (Läden, Reisen, Projekte) einer Rubrik, in der persönlichen Reihenfolge des Benutzers. */
export async function ladeListen(db: ButlerDB, rubrikId: string, benutzerId: string = LOKALER_BENUTZER): Promise<Liste[]> {
  const listen = (await db.listen.where('rubrikId').equals(rubrikId).toArray()).filter((l) => l.geloeschtAm === null);
  const positionen = new Map(
    (await db.benutzerListen.toArray()).filter((b) => b.benutzerId === benutzerId && b.geloeschtAm === null).map((b) => [b.listeId, b.position]),
  );
  return listen.sort((a, b) => (positionen.get(a.id) ?? 1e9) - (positionen.get(b.id) ?? 1e9) || a.name.localeCompare(b.name, 'de-CH'));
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
