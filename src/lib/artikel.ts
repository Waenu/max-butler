import Dexie from 'dexie';
import type { ButlerDB } from './db';
import { ladeListen } from './listen';
import { normalisiereName, suchSchluessel } from './normalisieren';
import { jetzt, LOKALER_BENUTZER, neueId } from './rubriken';
import type { SuchArtikel } from './suche';
import type { Artikel, ArtikelRubrik, ArtikelStatus, Liste, Rubrik, Verlauf } from './types';

const basis = () => {
  const t = jetzt();
  return { id: neueId(), erstelltAm: t, geaendertAm: t, geloeschtAm: null } as const;
};

export interface NeuerArtikel {
  name: string;
  anzahl: number;
  einheitId: string | null;
  kategorieId: string;
  rubrikId: string;
  listenIds: string[];
  besitzerId?: string;
}

export interface Ziel {
  rubrikId: string;
  listenIds: string[];
}

export interface NeuerArtikelUeberall extends Omit<NeuerArtikel, 'rubrikId' | 'listenIds'> {
  ziele: Ziel[];
}

/**
 * Legt einen Artikel an. Pflicht: Name, Anzahl grösser 0, Kategorie, mindestens eine Liste der Rubrik.
 * Der Artikel steht danach in dieser Rubrik auf «benötigt» (Einkauf).
 */
export async function legeArtikelAn(db: ButlerDB, p: NeuerArtikel): Promise<Artikel> {
  const { rubrikId, listenIds, ...rest } = p;
  return legeArtikelUeberallAn(db, { ...rest, ziele: [{ rubrikId, listenIds }] });
}

/**
 * Legt einen Artikel einmal (global) an und ordnet ihn in mehreren Rubriken zu, je mit Status «benötigt».
 * Beispiel: «Milch» in der Migros (Shoppen) und in Adelboden (Reisen).
 */
export async function legeArtikelUeberallAn(db: ButlerDB, p: NeuerArtikelUeberall): Promise<Artikel> {
  const name = normalisiereName(p.name);
  if (!name) throw new Error('Bitte einen Namen eingeben.');
  if (!(p.anzahl > 0)) throw new Error('Die Anzahl muss grösser als 0 sein.');
  if (!p.kategorieId || !(await db.kategorien.get(p.kategorieId))) throw new Error('Bitte eine Kategorie wählen.');
  const ziele = p.ziele.filter((z) => z.listenIds.length > 0);
  if (ziele.length === 0) throw new Error('Mindestens ein Laden oder eine Liste ist nötig.');
  if (new Set(ziele.map((z) => z.rubrikId)).size !== ziele.length) throw new Error('Ungültiger Laden oder ungültige Liste.');
  for (const z of ziele) {
    const listen = await db.listen.bulkGet(z.listenIds);
    if (listen.some((l) => !l || l.rubrikId !== z.rubrikId || l.geloeschtAm !== null)) throw new Error('Ungültiger Laden oder ungültige Liste.');
  }
  const schluessel = suchSchluessel(name);
  if (await db.artikel.where('nameNorm').equals(schluessel).filter((a) => a.geloeschtAm === null).first()) {
    throw new Error('Diesen Artikel gibt es schon.');
  }
  const besitzerId = p.besitzerId ?? LOKALER_BENUTZER;
  const t = jetzt();
  const artikel: Artikel = {
    ...basis(),
    name,
    nameNorm: schluessel,
    prioritaet: 0,
    notiz: null,
    kategorieId: p.kategorieId,
    standardEinheitId: p.einheitId,
    barcodes: [],
    produktinfo: null,
    fotoRef: null,
    sichtbarkeit: 'gemeinsam',
    besitzerId,
  };
  await db.transaction('rw', [db.artikel, db.artikelRubriken, db.artikelListen, db.anforderungen, db.verlauf], async () => {
    await db.artikel.add(artikel);
    for (const { rubrikId, listenIds } of ziele) {
      await db.artikelRubriken.add({ ...basis(), artikelId: artikel.id, rubrikId, status: 'benoetigt', anzahl: p.anzahl, einheitId: p.einheitId, zuletztGekauftVon: null, zuletztGekauftAm: null });
      for (const listeId of listenIds) {
        await db.artikelListen.add({ ...basis(), artikelId: artikel.id, listeId, preis: null, gang: null, bestand: null, mindestbestand: null, bestandGeprueftAm: null });
      }
      await db.anforderungen.add({ ...basis(), artikelId: artikel.id, rubrikId, benutzerId: besitzerId, zeitpunkt: t });
      await db.verlauf.add({ ...basis(), artikelId: artikel.id, rubrikId, listeId: listenIds[0] ?? null, benutzerId: besitzerId, aktion: 'benoetigt', zeitpunkt: t, anzahl: p.anzahl });
    }
  });
  return artikel;
}

/**
 * Setzt den Status eines Artikels in einer Rubrik. Der Status gilt für die ganze Rubrik:
 * abgehakt ist der Artikel in allen Läden weg, die Zuordnung zu den Läden bleibt.
 */
export async function setzeStatus(
  db: ButlerDB,
  rubrikId: string,
  artikelId: string,
  status: ArtikelStatus,
  benutzerId: string = LOKALER_BENUTZER,
  aktion?: Verlauf['aktion'],
  listeId: string | null = null,
): Promise<void> {
  const zeile = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, rubrikId]).first();
  if (!zeile) throw new Error('Der Artikel gehört nicht zu dieser Rubrik.');
  const t = jetzt();
  await db.transaction('rw', [db.artikelRubriken, db.anforderungen, db.verlauf], async () => {
    await db.artikelRubriken.update(zeile.id, {
      status,
      geaendertAm: t,
      ...(status === 'vorhanden' ? { zuletztGekauftVon: benutzerId, zuletztGekauftAm: t } : {}),
    });
    const alte = (await db.anforderungen.where('artikelId').equals(artikelId).toArray()).filter((a) => a.rubrikId === rubrikId);
    if (status === 'benoetigt') {
      if (!alte.some((a) => a.benutzerId === benutzerId)) {
        await db.anforderungen.add({ ...basis(), artikelId, rubrikId, benutzerId, zeitpunkt: t });
      }
    } else {
      await db.anforderungen.bulkDelete(alte.map((a) => a.id));
    }
    await db.verlauf.add({
      ...basis(),
      artikelId,
      rubrikId,
      listeId,
      benutzerId,
      aktion: aktion ?? (status === 'benoetigt' ? 'benoetigt' : status === 'vorhanden' ? 'gekauft' : 'bestellt'),
      zeitpunkt: t,
      anzahl: zeile.anzahl,
    });
  });
}

/** Nimmt einen bestehenden Artikel in eine Rubrik auf (z.B. Zahnpasta aus Reisen jetzt auch im Einkauf). */
export async function fuegeZuRubrikHinzu(
  db: ButlerDB,
  artikelId: string,
  rubrikId: string,
  listenIds: string[],
  anzahl = 1,
  benutzerId: string = LOKALER_BENUTZER,
): Promise<void> {
  if (listenIds.length === 0) throw new Error('Mindestens ein Laden oder eine Liste ist nötig.');
  const artikel = await db.artikel.get(artikelId);
  if (!artikel || artikel.geloeschtAm !== null) throw new Error('Den Artikel gibt es nicht.');
  const listen = await db.listen.bulkGet(listenIds);
  if (listen.some((l) => !l || l.rubrikId !== rubrikId || l.geloeschtAm !== null)) throw new Error('Ungültiger Laden oder ungültige Liste.');
  if (await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, rubrikId]).first()) throw new Error('Der Artikel ist in dieser Rubrik schon vorhanden.');
  const t = jetzt();
  await db.transaction('rw', [db.artikelRubriken, db.artikelListen, db.anforderungen, db.verlauf], async () => {
    await db.artikelRubriken.add({ ...basis(), artikelId, rubrikId, status: 'benoetigt', anzahl, einheitId: artikel.standardEinheitId, zuletztGekauftVon: null, zuletztGekauftAm: null });
    for (const listeId of listenIds) {
      await db.artikelListen.add({ ...basis(), artikelId, listeId, preis: null, gang: null, bestand: null, mindestbestand: null, bestandGeprueftAm: null });
    }
    await db.anforderungen.add({ ...basis(), artikelId, rubrikId, benutzerId, zeitpunkt: t });
    await db.verlauf.add({ ...basis(), artikelId, rubrikId, listeId: listenIds[0] ?? null, benutzerId, aktion: 'benoetigt', zeitpunkt: t, anzahl });
  });
}

/** Ordnet einen Artikel einer weiteren Liste derselben Rubrik zu («Auch diesem Laden zuordnen?»). */
export async function ordneListeZu(db: ButlerDB, artikelId: string, rubrikId: string, listeId: string): Promise<void> {
  const liste = await db.listen.get(listeId);
  if (!liste || liste.rubrikId !== rubrikId || liste.geloeschtAm !== null) throw new Error('Ungültiger Laden oder ungültige Liste.');
  if (!(await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, rubrikId]).first())) throw new Error('Der Artikel gehört nicht zu dieser Rubrik.');
  if (await db.artikelListen.where('[artikelId+listeId]').equals([artikelId, listeId]).first()) return;
  await db.artikelListen.add({ ...basis(), artikelId, listeId, preis: null, gang: null, bestand: null, mindestbestand: null, bestandGeprueftAm: null });
}

export interface ListenEintrag {
  artikel: Artikel;
  zeile: ArtikelRubrik;
}

/** Alle Artikel einer Liste mit ihrem Status in der Rubrik. */
export async function ladeListenInhalt(db: ButlerDB, rubrikId: string, listeId: string): Promise<ListenEintrag[]> {
  const verbindungen = (await db.artikelListen.where('listeId').equals(listeId).toArray()).filter((v) => v.geloeschtAm === null);
  const artikel = await db.artikel.bulkGet(verbindungen.map((v) => v.artikelId));
  const zeilen = new Map((await db.artikelRubriken.where('rubrikId').equals(rubrikId).toArray()).filter((z) => z.geloeschtAm === null).map((z) => [z.artikelId, z]));
  const aus: ListenEintrag[] = [];
  artikel.forEach((a) => {
    const z = a ? zeilen.get(a.id) : undefined;
    if (a && a.geloeschtAm === null && z) aus.push({ artikel: a, zeile: z });
  });
  return aus;
}

export interface ListenUebersicht {
  liste: Liste;
  anzahl: number;
  vorschau: string[];
}

/** Läden-Liste einer Rubrik mit Zähler (was auf der Liste steht) und Vorschau der ersten Namen. */
export async function ladeListenUebersicht(db: ButlerDB, rubrikId: string, benutzerId: string = LOKALER_BENUTZER): Promise<ListenUebersicht[]> {
  const listen = await ladeListen(db, rubrikId, benutzerId);
  const benoetigt = new Set(
    (await db.artikelRubriken.where('rubrikId').equals(rubrikId).toArray()).filter((z) => z.status === 'benoetigt' && z.geloeschtAm === null).map((z) => z.artikelId),
  );
  const verbindungen = (await db.artikelListen.where('listeId').anyOf(listen.map((l) => l.id)).toArray()).filter((v) => v.geloeschtAm === null && benoetigt.has(v.artikelId));
  const ids = [...new Set(verbindungen.map((v) => v.artikelId))];
  const namen = new Map((await db.artikel.bulkGet(ids)).filter((a): a is Artikel => !!a && a.geloeschtAm === null).map((a) => [a.id, a.name]));
  return listen.map((liste) => {
    const eigene = [...new Set(verbindungen.filter((v) => v.listeId === liste.id && namen.has(v.artikelId)).map((v) => v.artikelId))];
    const sortiert = eigene.map((id) => namen.get(id) as string).sort((a, b) => a.localeCompare(b, 'de-CH'));
    return { liste, anzahl: eigene.length, vorschau: sortiert.slice(0, 3) };
  });
}

/** Anzahl der Artikel auf der Liste («benötigt») je Rubrik, für die Kacheln am Start. */
export async function zaehleBenoetigtProRubrik(db: ButlerDB): Promise<Record<string, number>> {
  const aus: Record<string, number> = {};
  for (const z of await db.artikelRubriken.toArray()) {
    if (z.status === 'benoetigt' && z.geloeschtAm === null) aus[z.rubrikId] = (aus[z.rubrikId] ?? 0) + 1;
  }
  return aus;
}

export interface SuchEintrag extends SuchArtikel {
  kategorieId: string;
}

/** Alle Artikel für die Sofort-Suche, mit Häufigkeit und letzter Benutzung aus dem Verlauf. */
export async function ladeSuchArtikel(db: ButlerDB): Promise<SuchEintrag[]> {
  const haeufig = new Map<string, number>();
  const zuletzt = new Map<string, number>();
  for (const v of await db.verlauf.toArray()) {
    haeufig.set(v.artikelId, (haeufig.get(v.artikelId) ?? 0) + 1);
    zuletzt.set(v.artikelId, Math.max(zuletzt.get(v.artikelId) ?? 0, Date.parse(v.zeitpunkt) || 0));
  }
  return (await db.artikel.toArray())
    .filter((a) => a.geloeschtAm === null)
    .map((a) => ({ id: a.id, name: a.name, kategorieId: a.kategorieId, haeufigkeit: haeufig.get(a.id) ?? 0, zuletzt: zuletzt.get(a.id) ?? 0 }));
}

export interface Vorkommen {
  rubrik: Rubrik;
  zeile: ArtikelRubrik;
  listen: Liste[];
}

/** Wo steht ein Artikel überall? Je Rubrik mit Status und den Listen (Läden), in denen er vorkommt. */
export async function ladeVorkommen(db: ButlerDB, artikelId: string): Promise<Vorkommen[]> {
  const zeilen = (await db.artikelRubriken.where('[artikelId+rubrikId]').between([artikelId, Dexie.minKey], [artikelId, Dexie.maxKey]).toArray()).filter((z) => z.geloeschtAm === null);
  const verbindungen = (await db.artikelListen.where('[artikelId+listeId]').between([artikelId, Dexie.minKey], [artikelId, Dexie.maxKey]).toArray()).filter((v) => v.geloeschtAm === null);
  const listen = (await db.listen.bulkGet(verbindungen.map((v) => v.listeId))).filter((l): l is Liste => !!l && l.geloeschtAm === null);
  const rubriken = (await db.rubriken.bulkGet(zeilen.map((z) => z.rubrikId))).filter((r): r is Rubrik => !!r && r.geloeschtAm === null);
  return rubriken
    .map((rubrik) => ({
      rubrik,
      zeile: zeilen.find((z) => z.rubrikId === rubrik.id) as ArtikelRubrik,
      listen: listen.filter((l) => l.rubrikId === rubrik.id).sort((a, b) => a.name.localeCompare(b.name, 'de-CH')),
    }))
    .sort((a, b) => a.rubrik.position - b.rubrik.position);
}

/** Status je Artikel in einer Rubrik. */
export async function ladeRubrikZeilen(db: ButlerDB, rubrikId: string): Promise<Map<string, ArtikelRubrik>> {
  return new Map((await db.artikelRubriken.where('rubrikId').equals(rubrikId).toArray()).filter((z) => z.geloeschtAm === null).map((z) => [z.artikelId, z]));
}
