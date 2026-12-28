import Dexie from 'dexie';
import type { ButlerDB } from './db';
import { ladeListenGeordnet } from './listen';
import { normalisiereName, suchSchluessel } from './normalisieren';
import { gesamtsumme } from './summe';
import { bestellAnzahl } from './einheiten';
import { berechneGrundpreis, type Grundpreis } from './preisrechner';
import type { Einheit } from './einheiten';
import { jetzt, LOKALER_BENUTZER, neueId } from './rubriken';
import type { SuchArtikel } from './suche';
import type { Anforderung, Artikel, ArtikelRubrik, ArtikelStatus, Liste, Rubrik, Verlauf } from './types';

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
  const proListe = await giltProListe(db, rubrikId);
  // Rubriken mit Status pro Liste: nur diese Liste ändern (Verlauf wird trotzdem geführt).
  if (listeId && (status === 'benoetigt' || status === 'vorhanden') && proListe && (await setzeListenStatusKern(db, rubrikId, artikelId, listeId, status))) {
    await db.verlauf.add({ ...basis(), artikelId, rubrikId, listeId, benutzerId, aktion: aktion ?? (status === 'benoetigt' ? 'benoetigt' : 'gekauft'), zeitpunkt: t, anzahl: zeile.anzahl });
    return;
  }
  await db.transaction('rw', [db.artikelRubriken, db.anforderungen, db.verlauf], async () => {
    await db.artikelRubriken.update(zeile.id, {
      status,
      geaendertAm: t,
      // Ein neuer Status macht einen verborgenen Artikel wieder sichtbar (Dexie entfernt das Feld bei undefined).
      verborgen: undefined,
      // Einkaufsrubrik: der Warenkorb gehört dem Laden, in dem der Artikel eingelegt wurde.
      korbListeId: status === 'imWarenkorb' && listeId && !proListe ? listeId : undefined,
      ...(status === 'vorhanden' ? { zuletztGekauftVon: benutzerId, zuletztGekauftAm: t } : {}),
    });
    const alte = (await db.anforderungen.where('artikelId').equals(artikelId).toArray()).filter((a) => a.rubrikId === rubrikId);
    if (status === 'benoetigt') {
      if (!alte.some((a) => a.benutzerId === benutzerId)) {
        await db.anforderungen.add({ ...basis(), artikelId, rubrikId, benutzerId, zeitpunkt: t });
      }
    } else if (status === 'imWarenkorb') {
      // Im Warenkorb wird er noch gebraucht: die Anforderung bleibt bestehen.
    } else {
      await db.anforderungen.bulkDelete(alte.map((a) => a.id));
    }
    await db.verlauf.add({
      ...basis(),
      artikelId,
      rubrikId,
      listeId,
      benutzerId,
      aktion: aktion ?? (status === 'benoetigt' ? 'benoetigt' : status === 'imWarenkorb' ? 'warenkorb' : status === 'vorhanden' ? 'gekauft' : 'bestellt'),
      zeitpunkt: t,
      anzahl: zeile.anzahl,
    });
  });
  await loescheRuht(db, artikelId, rubrikId);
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
  const alt = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, rubrikId]).first();
  if (alt && alt.geloeschtAm === null) throw new Error('Der Artikel ist in dieser Rubrik schon vorhanden.');
  const t = jetzt();
  await db.transaction('rw', [db.artikelRubriken, db.artikelListen, db.anforderungen, db.verlauf], async () => {
    if (alt) await db.artikelRubriken.update(alt.id, { geloeschtAm: null, geaendertAm: t, status: 'benoetigt', verborgen: undefined, anzahl, einheitId: artikel.standardEinheitId });
    else await db.artikelRubriken.add({ ...basis(), artikelId, rubrikId, status: 'benoetigt', anzahl, einheitId: artikel.standardEinheitId, zuletztGekauftVon: null, zuletztGekauftAm: null });
    for (const listeId of listenIds) await verbindeListe(db, artikelId, listeId);
    await db.anforderungen.add({ ...basis(), artikelId, rubrikId, benutzerId, zeitpunkt: t });
    await db.verlauf.add({ ...basis(), artikelId, rubrikId, listeId: listenIds[0] ?? null, benutzerId, aktion: 'benoetigt', zeitpunkt: t, anzahl });
  });
}

/** Ordnet einen Artikel einer weiteren Liste derselben Rubrik zu («Auch diesem Laden zuordnen?»). */
export async function ordneListeZu(db: ButlerDB, artikelId: string, rubrikId: string, listeId: string): Promise<void> {
  const liste = await db.listen.get(listeId);
  if (!liste || liste.rubrikId !== rubrikId || liste.geloeschtAm !== null) throw new Error('Ungültiger Laden oder ungültige Liste.');
  if (!(await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, rubrikId]).first())) throw new Error('Der Artikel gehört nicht zu dieser Rubrik.');
  await verbindeListe(db, artikelId, listeId);
}

/** Verbindet einen Artikel mit einer Liste; eine früher entfernte Verbindung wird wieder aufgenommen. */
async function verbindeListe(db: ButlerDB, artikelId: string, listeId: string): Promise<void> {
  const alt = await db.artikelListen.where('[artikelId+listeId]').equals([artikelId, listeId]).first();
  if (!alt) await db.artikelListen.add({ ...basis(), artikelId, listeId, preis: null, gang: null, bestand: null, mindestbestand: null, bestandGeprueftAm: null });
  else if (alt.geloeschtAm !== null) await db.artikelListen.update(alt.id, { geloeschtAm: null, geaendertAm: jetzt() });
}

export interface ListenEintrag {
  artikel: Artikel;
  zeile: ArtikelRubrik;
  /** Preis dieses Artikels in dieser Liste (CHF), falls erfasst. */
  preis: number | null;
  /** Packungsgrösse zum Preis (zum Beispiel 12 Stk), falls erfasst. */
  pack: { menge: number; einheitId: string | null } | null;
}

/** In Einkaufsrubriken (Symbol Einkaufswagen oder Tasche) gilt der Status für die ganze Rubrik, in allen anderen (Reisen, Rüstliste, Lager …) pro Liste. */
export async function giltProListe(db: ButlerDB, rubrikId: string): Promise<boolean> {
  const r = await db.rubriken.get(rubrikId);
  return !!r && r.symbol !== 'cart' && r.symbol !== 'bag';
}

/** Status, wie er in einer bestimmten Liste gilt: «benötigt» in der Rubrik, aber in dieser Liste erledigt = «vorhanden». */
const statusInListe = (zeile: ArtikelRubrik, v: { ruht?: boolean } | undefined, proListe: boolean): ArtikelStatus => (proListe && zeile.status === 'benoetigt' && v?.ruht ? 'vorhanden' : zeile.status);

/**
 * Setzt «benötigt» oder «vorhanden» nur für eine Liste (Rubriken mit Status pro Liste). Steht der Artikel in allen Listen auf erledigt,
 * wird er in der Rubrik «vorhanden». Gibt false zurück, wenn der Fall nicht passt (dann gilt der Status der ganzen Rubrik).
 */
export async function setzeListenStatusKern(db: ButlerDB, rubrikId: string, artikelId: string, listeId: string, status: 'benoetigt' | 'vorhanden'): Promise<boolean> {
  const zeile = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, rubrikId]).first();
  if (!zeile || zeile.geloeschtAm !== null || (zeile.status !== 'benoetigt' && zeile.status !== 'vorhanden')) return false;
  const listenIds = new Set((await db.listen.where('rubrikId').equals(rubrikId).toArray()).filter((l) => l.geloeschtAm === null).map((l) => l.id));
  const verb = (await db.artikelListen.where('artikelId').equals(artikelId).toArray()).filter((v) => v.geloeschtAm === null && listenIds.has(v.listeId));
  const diese = verb.find((v) => v.listeId === listeId);
  if (!diese) return false;
  const t = jetzt();
  await db.transaction('rw', [db.artikelRubriken, db.artikelListen, db.anforderungen], async () => {
    const ruht = async (v: { id: string; ruht?: boolean }, wert: boolean) => {
      if (!!v.ruht !== wert) await db.artikelListen.update(v.id, { ruht: wert ? true : undefined, geaendertAm: t });
    };
    if (status === 'vorhanden') {
      if (zeile.status === 'vorhanden') return;
      await ruht(diese, true);
      if (verb.every((v) => v.id === diese.id || v.ruht)) {
        await db.artikelRubriken.update(zeile.id, { status: 'vorhanden', geaendertAm: t });
        for (const v of verb) await ruht(v.id === diese.id ? { ...v, ruht: true } : v, false);
        const alte = (await db.anforderungen.where('artikelId').equals(artikelId).toArray()).filter((a) => a.rubrikId === rubrikId);
        await db.anforderungen.bulkDelete(alte.map((a) => a.id));
      }
    } else if (zeile.status === 'benoetigt') {
      await ruht(diese, false);
    } else {
      await db.artikelRubriken.update(zeile.id, { status: 'benoetigt', geaendertAm: t, verborgen: undefined });
      const alte = (await db.anforderungen.where('artikelId').equals(artikelId).toArray()).filter((a) => a.rubrikId === rubrikId);
      if (!alte.some((a) => a.benutzerId === LOKALER_BENUTZER)) await db.anforderungen.add({ ...basis(), artikelId, rubrikId, benutzerId: LOKALER_BENUTZER, zeitpunkt: t });
      for (const v of verb) await ruht(v, v.id !== diese.id);
    }
  });
  return true;
}

/** Nach einem Status für die ganze Rubrik gilt wieder für alle Listen dasselbe: «ruht» wird gelöscht. */
async function loescheRuht(db: ButlerDB, artikelId: string, rubrikId: string): Promise<void> {
  const listenIds = new Set((await db.listen.where('rubrikId').equals(rubrikId).toArray()).map((l) => l.id));
  const t = jetzt();
  for (const v of await db.artikelListen.where('artikelId').equals(artikelId).toArray()) {
    if (v.ruht && listenIds.has(v.listeId)) await db.artikelListen.update(v.id, { ruht: undefined, geaendertAm: t });
  }
}

/** Stellt einen Artikel auf die Liste («benötigt») dieser Liste, ohne unnötigen Verlaufseintrag. */
export async function stelleAufListe(db: ButlerDB, rubrikId: string, artikelId: string, listeId: string): Promise<void> {
  const zeile = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, rubrikId]).first();
  if (!zeile) return;
  if (zeile.status !== 'benoetigt' || (await giltProListe(db, rubrikId))) await setzeStatus(db, rubrikId, artikelId, 'benoetigt', LOKALER_BENUTZER, undefined, listeId);
}

/** Alle Artikel einer Liste mit ihrem Status in dieser Liste (in Rubriken mit Status pro Liste kann er von der Rubrik abweichen). */
export async function ladeListenInhalt(db: ButlerDB, rubrikId: string, listeId: string): Promise<ListenEintrag[]> {
  const verbindungen = (await db.artikelListen.where('listeId').equals(listeId).toArray()).filter((v) => v.geloeschtAm === null);
  const artikel = await db.artikel.bulkGet(verbindungen.map((v) => v.artikelId));
  const zeilen = new Map((await db.artikelRubriken.where('rubrikId').equals(rubrikId).toArray()).filter((z) => z.geloeschtAm === null).map((z) => [z.artikelId, z]));
  const pro = await giltProListe(db, rubrikId);
  const aus: ListenEintrag[] = [];
  artikel.forEach((a) => {
    const z0 = a ? zeilen.get(a.id) : undefined;
    if (a && a.geloeschtAm === null && z0) {
      const v = verbindungen.find((x) => x.artikelId === a.id);
      // «Ruht»: in dieser Liste erledigt. Warenkorb eines anderen Ladens: hier steht der Artikel im Sortiment.
      const fremderKorb = !pro && z0.status === 'imWarenkorb' && !!z0.korbListeId && z0.korbListeId !== listeId;
      const z = (pro && z0.status === 'benoetigt' && v?.ruht) || fremderKorb ? { ...z0, status: 'vorhanden' as ArtikelStatus } : z0;
      aus.push({ artikel: a, zeile: z, preis: v?.preis ?? null, pack: v?.packMenge ? { menge: v.packMenge, einheitId: v.packEinheitId ?? null } : null });
    }
  });
  return aus;
}

export interface ListenUebersicht {
  liste: Liste;
  gepinnt: boolean;
  anzahl: number;
  /** Alle Artikel im Einkauf dieses Ladens, alphabetisch (für die Vorschauzeile). */
  namen: string[];
  /** Summe der Preise × Anzahl der Artikel im Einkauf (nur mit Preis) und wie viele noch keinen Preis haben. */
  summe: number;
  ohnePreis: number;
  /** Artikel im Warenkorb dieses Ladens, deren Summe und wie viele noch keinen Preis haben. */
  korbAnzahl: number;
  korbSumme: number;
  korbOhnePreis: number;
  vorschau: string[];
}

/** Läden-Liste einer Rubrik mit Zähler (was auf der Liste steht) und Vorschau der ersten Namen. */
export async function ladeListenUebersicht(db: ButlerDB, rubrikId: string, benutzerId: string = LOKALER_BENUTZER): Promise<ListenUebersicht[]> {
  const geordnet = (await ladeListenGeordnet(db, rubrikId, benutzerId)).listen.filter((x) => !x.liste.verborgen);
  const listen = geordnet.map((x) => x.liste);
  const benoetigt = new Set(
    (await db.artikelRubriken.where('rubrikId').equals(rubrikId).toArray()).filter((z) => z.status === 'benoetigt' && z.geloeschtAm === null).map((z) => z.artikelId),
  );
  const korb = new Set(
    (await db.artikelRubriken.where('rubrikId').equals(rubrikId).toArray()).filter((z) => z.status === 'imWarenkorb' && z.geloeschtAm === null).map((z) => z.artikelId),
  );
  const alleVerbindungen = (await db.artikelListen.where('listeId').anyOf(listen.map((l) => l.id)).toArray()).filter((v) => v.geloeschtAm === null);
  const pro = await giltProListe(db, rubrikId);
  const verbindungen = alleVerbindungen.filter((v) => benoetigt.has(v.artikelId) && !(pro && v.ruht));
  const korbLaden = new Map((await db.artikelRubriken.where('rubrikId').equals(rubrikId).toArray()).filter((z) => z.geloeschtAm === null && z.korbListeId).map((z) => [z.artikelId, z.korbListeId]));
  const korbVerbindungen = alleVerbindungen.filter((v) => korb.has(v.artikelId) && (!korbLaden.has(v.artikelId) || korbLaden.get(v.artikelId) === v.listeId));
  const ids = [...new Set(verbindungen.map((v) => v.artikelId))];
  // Bei Gewicht, Volumen und Länge gilt der Preis für die ganze Menge («500 g» ist eine Packung).
  const einheit = new Map((await db.einheiten.toArray()).map((e) => [e.id, e.name]));
  const mengen = new Map((await db.artikelRubriken.where('rubrikId').equals(rubrikId).toArray()).filter((z) => z.geloeschtAm === null).map((z) => [z.artikelId, bestellAnzahl(z.anzahl, einheit.get(z.einheitId ?? ''))]));
  const namen = new Map((await db.artikel.bulkGet(ids)).filter((a): a is Artikel => !!a && a.geloeschtAm === null).map((a) => [a.id, a.name]));
  return geordnet.map(({ liste, gepinnt }) => {
    const eigene = [...new Set(verbindungen.filter((v) => v.listeId === liste.id && namen.has(v.artikelId)).map((v) => v.artikelId))];
    const sortiert = eigene.map((id) => namen.get(id) as string).sort((a, b) => a.localeCompare(b, 'de-CH'));
    const pos = gesamtsumme(
      verbindungen.filter((v) => v.listeId === liste.id && namen.has(v.artikelId)).map((v) => ({ preis: v.preis, anzahl: mengen.get(v.artikelId) ?? 1 })),
    );
    const eigeneKorb = korbVerbindungen.filter((v) => v.listeId === liste.id);
    const kPos = gesamtsumme(eigeneKorb.map((v) => ({ preis: v.preis, anzahl: mengen.get(v.artikelId) ?? 1 })));
    return { liste, gepinnt, anzahl: eigene.length, namen: sortiert, summe: pos.summe, ohnePreis: pos.ohnePreis, korbAnzahl: eigeneKorb.length, korbSumme: kPos.summe, korbOhnePreis: kPos.ohnePreis, vorschau: sortiert.slice(0, 3) };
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
    .map((a) => ({ id: a.id, name: a.name, notiz: a.notiz, kategorieId: a.kategorieId, haeufigkeit: haeufig.get(a.id) ?? 0, zuletzt: zuletzt.get(a.id) ?? 0 }));
}

export interface Vorkommen {
  rubrik: Rubrik;
  zeile: ArtikelRubrik;
  listen: Liste[];
  /** Preis (CHF) des Artikels je Liste, falls erfasst. */
  preise: Record<string, number | null>;
  /** Packungsgrösse je Liste, falls erfasst. */
  packs: Record<string, { menge: number; einheitId: string | null } | null>;
}

export interface PreisVergleich {
  /** Läden mit dem günstigsten Preis. Leer, wenn es nichts zu vergleichen gibt. */
  guenstig: Set<string>;
  /** Grundpreis je Laden, wo die Packungsgrösse bekannt ist. */
  grundpreise: Map<string, Grundpreis>;
}

/**
 * Vergleicht die Preise eines Artikels in seinen Läden.
 * Ist die Packungsgrösse bekannt (12 Stk für 13.00), zählt der Preis pro Stück, pro 100 g oder pro 100 ml, und nur
 * Läden der gleichen Art werden verglichen (Stück mit Stück). Läden ohne Packungsangabe werden nur untereinander
 * nach dem Preis verglichen, nie gemischt. Es braucht mindestens zwei vergleichbare Preise, die nicht alle gleich sind.
 */
export function vergleichePreise(vorkommen: readonly Vorkommen[], einheiten: ReadonlyMap<string, Einheit>): PreisVergleich {
  const grundpreise = new Map<string, Grundpreis>();
  const gruppen = new Map<string, [string, number][]>();
  const ohnePackung: [string, number][] = [];
  for (const v of vorkommen) {
    for (const l of v.listen) {
      const preis = v.preise[l.id];
      if (typeof preis !== 'number' || !Number.isFinite(preis)) continue;
      const pack = v.packs[l.id];
      const einheit = pack?.einheitId ? einheiten.get(pack.einheitId) : undefined;
      const g = pack && einheit ? berechneGrundpreis(preis, pack.menge, einheit) : null;
      if (g) {
        grundpreise.set(l.id, g);
        gruppen.set(g.schluessel, [...(gruppen.get(g.schluessel) ?? []), [l.id, g.wert]]);
      } else ohnePackung.push([l.id, preis]);
    }
  }
  const kandidaten = [...gruppen.values()].sort((x, y) => y.length - x.length)[0];
  const wahl = kandidaten && kandidaten.length >= 2 ? kandidaten : ohnePackung.length >= 2 ? ohnePackung : null;
  if (!wahl) return { guenstig: new Set(), grundpreise };
  const werte = wahl.map(([, w]) => w);
  const min = Math.min(...werte);
  const max = Math.max(...werte);
  const gleich = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  if (gleich(min, max)) return { guenstig: new Set(), grundpreise };
  return { guenstig: new Set(wahl.filter(([, w]) => gleich(w, min)).map(([id]) => id)), grundpreise };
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
      preise: Object.fromEntries(verbindungen.map((v) => [v.listeId, v.preis])),
      packs: Object.fromEntries(verbindungen.map((v) => [v.listeId, v.packMenge ? { menge: v.packMenge, einheitId: v.packEinheitId ?? null } : null])),
    }))
    .sort((a, b) => a.rubrik.position - b.rubrik.position);
}

/** Verbirgt einen Artikel im Sortiment einer Rubrik oder zeigt ihn wieder. Nur im Sortiment (Status «vorhanden») lässt er sich verbergen. */
export async function setzeVerborgen(db: ButlerDB, rubrikId: string, artikelId: string, verborgen: boolean): Promise<void> {
  const zeile = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, rubrikId]).first();
  if (!zeile || zeile.geloeschtAm !== null) throw new Error('Der Artikel gehört nicht zu dieser Rubrik.');
  if (verborgen && zeile.status !== 'vorhanden') throw new Error('Verbergen geht nur im Sortiment.');
  if (!!zeile.verborgen === verborgen) return;
  await db.artikelRubriken.update(zeile.id, { verborgen: verborgen ? true : undefined, geaendertAm: jetzt() });
}

/** Anzahl verborgener Artikel je Rubrik. */
export async function zaehleVerborgenProRubrik(db: ButlerDB): Promise<Record<string, number>> {
  const aus: Record<string, number> = {};
  for (const z of await db.artikelRubriken.toArray()) if (z.verborgen && z.geloeschtAm === null) aus[z.rubrikId] = (aus[z.rubrikId] ?? 0) + 1;
  return aus;
}

/**
 * Verbirgt alle Artikel im Sortiment, die seit `monate` Monaten nicht mehr benutzt wurden (letzter Kauf oder letzte Änderung).
 * `monate` 0 oder weniger heisst aus. Gibt die Zahl der neu verborgenen Artikel zurück.
 */
export async function verbirgeAlteArtikel(db: ButlerDB, monate: number, jetztZeit: Date = new Date()): Promise<number> {
  if (!(monate > 0)) return 0;
  const grenze = new Date(jetztZeit);
  grenze.setMonth(grenze.getMonth() - monate);
  const g = grenze.toISOString();
  let n = 0;
  const zeilen = (await db.artikelRubriken.toArray()).filter((z) => z.geloeschtAm === null && z.status === 'vorhanden' && !z.verborgen);
  for (const z of zeilen) {
    const zuletzt = [z.zuletztGekauftAm, z.geaendertAm].filter((x): x is string => !!x).sort().pop() ?? '';
    if (zuletzt && zuletzt < g) {
      await db.artikelRubriken.update(z.id, { verborgen: true, geaendertAm: jetzt() });
      n++;
    }
  }
  return n;
}

/** Status je Artikel in einer Rubrik. */
export async function ladeRubrikZeilen(db: ButlerDB, rubrikId: string): Promise<Map<string, ArtikelRubrik>> {
  return new Map((await db.artikelRubriken.where('rubrikId').equals(rubrikId).toArray()).filter((z) => z.geloeschtAm === null).map((z) => [z.artikelId, z]));
}

export interface ArtikelAenderung {
  name: string;
  kategorieId: string;
  prioritaet: number;
  notiz: string;
  /** Menge in der Rubrik, aus der der Artikel geöffnet wurde. */
  anzahl: number;
  einheitId: string | null;
  /** Alle Rubriken mit den gewählten Listen; eine Rubrik ohne Listen heisst: Artikel dort entfernen. */
  ziele: Ziel[];
}

/**
 * Speichert Name, Kategorie, Priorität, Notiz, Menge und die Zuordnung zu Läden und Rubriken.
 * Prüft alles vor dem Schreiben. Mindestens ein Laden bleibt Pflicht. Der Status bleibt unverändert,
 * ausser in einer Rubrik, die neu dazukommt (dort steht der Artikel auf «benötigt»).
 */
export async function speichereArtikel(db: ButlerDB, artikelId: string, mengeRubrikId: string, p: ArtikelAenderung, benutzerId: string = LOKALER_BENUTZER): Promise<void> {
  const artikel = await db.artikel.get(artikelId);
  if (!artikel || artikel.geloeschtAm !== null) throw new Error('Den Artikel gibt es nicht.');
  const name = normalisiereName(p.name);
  if (!name) throw new Error('Bitte einen Namen eingeben.');
  if (!(p.anzahl > 0)) throw new Error('Die Anzahl muss grösser als 0 sein.');
  if (!p.kategorieId || !(await db.kategorien.get(p.kategorieId))) throw new Error('Bitte eine Kategorie wählen.');
  if (!Number.isInteger(p.prioritaet) || p.prioritaet < 0 || p.prioritaet > 5) throw new Error('Die Priorität geht von 0 bis 5 Sternen.');
  const schluessel = suchSchluessel(name);
  const gleicher = await db.artikel.where('nameNorm').equals(schluessel).filter((a) => a.geloeschtAm === null && a.id !== artikelId).first();
  if (gleicher) throw new Error('Diesen Artikel gibt es schon.');
  if (new Set(p.ziele.map((z) => z.rubrikId)).size !== p.ziele.length) throw new Error('Ungültiger Laden oder ungültige Liste.');
  if (!p.ziele.some((z) => z.listenIds.length > 0)) throw new Error('Mindestens ein Laden oder eine Liste ist nötig.');
  const listenProRubrik = new Map<string, Liste[]>();
  for (const z of p.ziele) {
    const rubrik = await db.rubriken.get(z.rubrikId);
    if (!rubrik || rubrik.geloeschtAm !== null) throw new Error('Die Rubrik gibt es nicht.');
    const listen = (await db.listen.where('rubrikId').equals(z.rubrikId).toArray()).filter((l) => l.geloeschtAm === null);
    if (z.listenIds.some((id) => !listen.some((l) => l.id === id))) throw new Error('Ungültiger Laden oder ungültige Liste.');
    listenProRubrik.set(z.rubrikId, listen);
  }
  const t = jetzt();
  await db.transaction('rw', [db.artikel, db.artikelRubriken, db.artikelListen, db.anforderungen, db.verlauf], async () => {
    await db.artikel.update(artikelId, {
      name,
      nameNorm: schluessel,
      kategorieId: p.kategorieId,
      prioritaet: p.prioritaet as Artikel['prioritaet'],
      notiz: p.notiz.trim() || null,
      geaendertAm: t,
    });
    for (const z of p.ziele) {
      for (const liste of listenProRubrik.get(z.rubrikId) ?? []) {
        const alt = await db.artikelListen.where('[artikelId+listeId]').equals([artikelId, liste.id]).first();
        const will = z.listenIds.includes(liste.id);
        if (will) await verbindeListe(db, artikelId, liste.id);
        else if (alt && alt.geloeschtAm === null) await db.artikelListen.update(alt.id, { geloeschtAm: t, geaendertAm: t });
      }
      const zeile = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, z.rubrikId]).first();
      const live = !!zeile && zeile.geloeschtAm === null;
      if (z.listenIds.length > 0) {
        if (!zeile) {
          await db.artikelRubriken.add({ ...basis(), artikelId, rubrikId: z.rubrikId, status: 'benoetigt', anzahl: p.anzahl, einheitId: p.einheitId, zuletztGekauftVon: null, zuletztGekauftAm: null });
        } else if (!live) {
          await db.artikelRubriken.update(zeile.id, { geloeschtAm: null, geaendertAm: t, status: 'benoetigt', verborgen: undefined, anzahl: p.anzahl, einheitId: p.einheitId });
        } else if (z.rubrikId === mengeRubrikId) {
          await db.artikelRubriken.update(zeile.id, { anzahl: p.anzahl, einheitId: p.einheitId, geaendertAm: t });
        }
        if (!live) {
          await db.anforderungen.add({ ...basis(), artikelId, rubrikId: z.rubrikId, benutzerId, zeitpunkt: t });
          await db.verlauf.add({ ...basis(), artikelId, rubrikId: z.rubrikId, listeId: z.listenIds[0] ?? null, benutzerId, aktion: 'benoetigt', zeitpunkt: t, anzahl: p.anzahl });
        }
      } else if (live && zeile) {
        await db.artikelRubriken.update(zeile.id, { geloeschtAm: t, geaendertAm: t });
      }
    }
  });
}

/** Löscht einen Artikel weich (er verschwindet überall, bleibt aber in der Datenbank und lässt sich zurückholen). */
export async function loescheArtikel(db: ButlerDB, artikelId: string): Promise<void> {
  const a = await db.artikel.get(artikelId);
  if (!a || a.geloeschtAm !== null) throw new Error('Den Artikel gibt es nicht.');
  const t = jetzt();
  await db.artikel.update(artikelId, { geloeschtAm: t, geaendertAm: t });
}

export async function stelleArtikelWiederHer(db: ButlerDB, artikelId: string): Promise<void> {
  const a = await db.artikel.get(artikelId);
  if (!a || a.geloeschtAm === null) return;
  if (await db.artikel.where('nameNorm').equals(a.nameNorm).filter((x) => x.geloeschtAm === null).first()) throw new Error('Einen Artikel mit diesem Namen gibt es inzwischen schon.');
  await db.artikel.update(artikelId, { geloeschtAm: null, geaendertAm: jetzt() });
}

/**
 * Setzt den Preis (CHF) eines Artikels in einem Laden. `null` löscht ihn (und die Packungsgrösse).
 * `pack` ist die Menge in einer Packung (zum Beispiel 12 Stk) und dient dem Vergleich pro Stück, pro 100 g oder pro 100 ml.
 */
export async function setzePreis(
  db: ButlerDB,
  artikelId: string,
  listeId: string,
  preis: number | null,
  pack: { menge: number; einheitId: string | null } | null = null,
): Promise<void> {
  if (preis !== null && (!Number.isFinite(preis) || preis < 0 || preis > 1e6)) throw new Error('Der Preis ist ungültig.');
  if (pack) {
    if (!(pack.menge > 0) || !Number.isFinite(pack.menge) || pack.menge > 1e6) throw new Error('Die Menge in der Packung ist ungültig.');
    if (!pack.einheitId || !(await db.einheiten.get(pack.einheitId))) throw new Error('Bitte die Einheit der Packung wählen.');
    if (preis === null) throw new Error('Für die Packungsgrösse braucht es einen Preis.');
  }
  const v = await db.artikelListen.where('[artikelId+listeId]').equals([artikelId, listeId]).first();
  if (!v || v.geloeschtAm !== null) throw new Error('Der Artikel gehört nicht zu diesem Laden.');
  await db.artikelListen.update(v.id, {
    preis: preis === null ? null : Math.round(preis * 100) / 100,
    packMenge: preis === null || !pack ? null : pack.menge,
    packEinheitId: preis === null || !pack ? null : pack.einheitId,
    geaendertAm: jetzt(),
  });
}

/** Der Artikel als vollständige Änderung, so wie er jetzt gespeichert ist. */
async function aktuelleAenderung(db: ButlerDB, artikelId: string, rubrikId: string): Promise<ArtikelAenderung> {
  const a = await db.artikel.get(artikelId);
  const zeile = (await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, rubrikId]).first()) ?? null;
  if (!a || a.geloeschtAm !== null) throw new Error('Den Artikel gibt es nicht.');
  if (!zeile || zeile.geloeschtAm !== null) throw new Error('Der Artikel gehört nicht zu dieser Rubrik.');
  const vorkommen = await ladeVorkommen(db, artikelId);
  return {
    name: a.name,
    kategorieId: a.kategorieId,
    prioritaet: a.prioritaet,
    notiz: a.notiz ?? '',
    anzahl: zeile.anzahl,
    einheitId: zeile.einheitId,
    ziele: vorkommen.map((v) => ({ rubrikId: v.rubrik.id, listenIds: v.listen.map((l) => l.id) })),
  };
}

/**
 * Ändert einzelne Felder eines Artikels (Schnellmenü) und gibt eine Funktion zurück, die den vorherigen Stand wiederherstellt.
 * Es gelten dieselben Prüfungen wie beim Speichern des ganzen Artikels.
 */
export async function aendereArtikelFeld(
  db: ButlerDB,
  artikelId: string,
  rubrikId: string,
  teil: Partial<ArtikelAenderung>,
): Promise<() => Promise<void>> {
  const vorher = await aktuelleAenderung(db, artikelId, rubrikId);
  await speichereArtikel(db, artikelId, rubrikId, { ...vorher, ...teil });
  return () => speichereArtikel(db, artikelId, rubrikId, vorher);
}

/**
 * Setzt mehrere Artikel einer Rubrik auf einen Status (zum Beispiel «zur Kasse»: alle im Warenkorb sind vorhanden).
 * Gibt eine Funktion zurück, die jeden Artikel auf seinen vorherigen Status zurücksetzt.
 */
export async function setzeStatusMehrere(
  db: ButlerDB,
  rubrikId: string,
  artikelIds: string[],
  status: ArtikelStatus,
  benutzerId: string = LOKALER_BENUTZER,
  listeId: string | null = null,
): Promise<() => Promise<void>> {
  const vorher = new Map<string, ArtikelStatus>();
  for (const id of artikelIds) {
    const z = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([id, rubrikId]).first();
    if (!z || z.geloeschtAm !== null) throw new Error('Der Artikel gehört nicht zu dieser Rubrik.');
    vorher.set(id, z.status);
  }
  for (const id of artikelIds) await setzeStatus(db, rubrikId, id, status, benutzerId, undefined, listeId);
  return async () => {
    for (const [id, alt] of vorher) await setzeStatus(db, rubrikId, id, alt, benutzerId, 'rueckgaengig', listeId);
  };
}

export interface LadenLeeren {
  /** Alle benötigten Artikel dieser Liste: sie gehen zurück ins Sortiment. */
  artikelIds: string[];
  /** Davon stehen so viele auch in einem anderen Laden dieser Rubrik und verschwinden dort ebenfalls (nur bei Rubriken mit Einkaufswagen). */
  auchAnderswo: number;
  /** Rubrik mit Status pro Liste (Reisen, Rüstliste, Lager …): nur diese Liste wird geleert. */
  proListe: boolean;
}

/**
 * Plant «Laden leeren». Einkaufswagen-Rubrik (Shoppen): wie in rShopping verschwinden die Artikel in allen Läden der Rubrik.
 * Alle anderen Rubriken: nur in dieser Liste, die anderen Listen bleiben unberührt. Andere Rubriken ändern sich nie.
 */
export async function planeLadenLeeren(db: ButlerDB, rubrikId: string, listeId: string): Promise<LadenLeeren> {
  const inhalt = await ladeListenInhalt(db, rubrikId, listeId);
  const proListe = await giltProListe(db, rubrikId);
  const laeden = new Set((await db.listen.where('rubrikId').equals(rubrikId).toArray()).filter((l) => l.geloeschtAm === null).map((l) => l.id));
  const artikelIds: string[] = [];
  let auchAnderswo = 0;
  for (const e of inhalt) {
    if (e.zeile.status !== 'benoetigt') continue;
    artikelIds.push(e.artikel.id);
    if (proListe) continue;
    const verb = (await db.artikelListen.where('artikelId').equals(e.artikel.id).toArray()).filter((v) => v.geloeschtAm === null && laeden.has(v.listeId) && v.listeId !== listeId);
    if (verb.length > 0) auchAnderswo++;
  }
  return { artikelIds, auchAnderswo, proListe };
}

/**
 * Nimmt die geplanten Artikel von der Liste: Status wieder «vorhanden» (Sortiment). Es ist kein Einkauf:
 * «zuletzt gekauft» und der Verlauf bleiben unberührt. Gibt «Rückgängig» zurück.
 */
export async function leereLaden(db: ButlerDB, rubrikId: string, listeId: string, artikelIds: string[]): Promise<() => Promise<void>> {
  if (await giltProListe(db, rubrikId)) {
    const getan: string[] = [];
    for (const id of artikelIds) if (await setzeListenStatusKern(db, rubrikId, id, listeId, 'vorhanden')) getan.push(id);
    return async () => {
      for (const id of getan) await setzeListenStatusKern(db, rubrikId, id, listeId, 'benoetigt');
    };
  }
  const t = jetzt();
  const vorher: { zeile: ArtikelRubrik; anf: Anforderung[] }[] = [];
  await db.transaction('rw', [db.artikelRubriken, db.anforderungen], async () => {
    for (const id of artikelIds) {
      const zeile = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([id, rubrikId]).first();
      if (!zeile || zeile.status !== 'benoetigt') continue;
      const anf = (await db.anforderungen.where('artikelId').equals(id).toArray()).filter((a) => a.rubrikId === rubrikId);
      vorher.push({ zeile, anf });
      await db.artikelRubriken.update(zeile.id, { status: 'vorhanden', geaendertAm: t, verborgen: undefined });
      await db.anforderungen.bulkDelete(anf.map((a) => a.id));
    }
  });
  return async () => {
    const t2 = jetzt();
    await db.transaction('rw', [db.artikelRubriken, db.anforderungen], async () => {
      for (const v of vorher) {
        await db.artikelRubriken.put({ ...v.zeile, geaendertAm: t2 });
        await db.anforderungen.bulkPut(v.anf);
      }
    });
  };
}
