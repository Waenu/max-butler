import { holeMeta, setzeMeta, type ButlerDB } from './db';
import { META } from './meta';
import { normalisiereName, suchSchluessel } from './normalisieren';
import { ALLE_FARBEN, jetzt, KACHEL_FARBEN, neueId } from './rubriken';
import type { Kategorie, Oberkategorie } from './types';

export { KACHEL_FARBEN };

export interface StandardKategorie {
  name: string;
  farbe: string;
}
export interface StandardOberkategorie {
  name: string;
  kategorien: StandardKategorie[];
}

export const OHNE_KATEGORIE = 'Ohne Kategorie';

/** Startauswahl, angelehnt an die gewohnte Einteilung. Alles ist später änderbar. */
export const STANDARD_KATEGORIEN: readonly StandardOberkategorie[] = [
  {
    name: 'Lebensmittel',
    kategorien: [
      { name: 'Backwaren, Teigwaren, Reis', farbe: '35' },
      { name: 'Dosen, Tuben & Eingemachtes', farbe: '20' },
      { name: 'Früchte & Gemüse', farbe: '130' },
      { name: 'Milchprodukte, Käse & Fleisch', farbe: '205' },
      { name: 'Salziges, Süsses, Gewürze', farbe: '320' },
      { name: 'Getränke (auch alkoholische)', farbe: '265' },
      { name: 'Tiefkühlprodukte', farbe: '185' },
    ],
  },
  {
    name: 'Haushalt & Pflege',
    kategorien: [
      { name: 'Haushaltartikel & Papeterie', farbe: '175' },
      { name: 'Kosmetik & Pflegeartikel', farbe: '340' },
      { name: 'Möbel, Einrichtung & Kleider', farbe: '250' },
    ],
  },
  {
    name: 'Garten & Baumarkt',
    kategorien: [
      { name: 'Autopflege, Farben & Chemie', farbe: '10' },
      { name: 'Garten & Outdoor', farbe: '100' },
      { name: 'Schrauben, Holz & Beschläge', farbe: '45' },
      { name: 'Werkzeuge, Elektro & Unterhaltungselektronik', farbe: '215' },
    ],
  },
  { name: 'Sonstiges', kategorien: [{ name: OHNE_KATEGORIE, farbe: '200' }] },
];

/** Legt die Startkategorien einmal an. Bestehende Installationen bekommen sie beim nächsten Start. */
export async function seedKategorien(db: ButlerDB): Promise<void> {
  if (await holeMeta(db, META.kategorien)) return;
  await db.transaction('rw', [db.oberkategorien, db.kategorien, db.meta], async () => {
    const t = jetzt();
    let positionO = 0;
    let positionK = 0;
    for (const o of STANDARD_KATEGORIEN) {
      const oberId = neueId();
      await db.oberkategorien.add({ id: oberId, erstelltAm: t, geaendertAm: t, geloeschtAm: null, name: o.name, position: positionO++ });
      for (const k of o.kategorien) {
        await db.kategorien.add({
          id: neueId(),
          erstelltAm: t,
          geaendertAm: t,
          geloeschtAm: null,
          farbe: k.farbe,
          oberkategorieId: oberId,
          name: k.name,
          position: positionK++,
        });
      }
    }
    await setzeMeta(db, META.kategorien, 1);
  });
}

export interface KategorieGruppe {
  ober: Oberkategorie;
  kategorien: Kategorie[];
}

export async function ladeKategorien(db: ButlerDB): Promise<{ ober: Oberkategorie[]; kategorien: Kategorie[] }> {
  // «Sonstiges» (Ohne Kategorie) steht immer ganz unten, auch wenn es in den Daten weiter vorne liegt.
  const ober = (await db.oberkategorien.toArray()).filter((o) => o.geloeschtAm === null).sort((a, b) => Number(a.name === 'Sonstiges') - Number(b.name === 'Sonstiges') || a.position - b.position);
  const kategorien = (await db.kategorien.toArray()).filter((k) => k.geloeschtAm === null).sort((a, b) => a.position - b.position);
  return { ober, kategorien };
}

/** Gruppiert die Kategorien unter ihren Oberkategorien. Kategorien ohne Oberkategorie kommen in eine eigene Gruppe am Ende. */
export function gruppiereKategorien(ober: Oberkategorie[], kategorien: Kategorie[]): KategorieGruppe[] {
  const gruppen: KategorieGruppe[] = ober.map((o) => ({ ober: o, kategorien: kategorien.filter((k) => k.oberkategorieId === o.id) }));
  const bekannt = new Set(ober.map((o) => o.id));
  const lose = kategorien.filter((k) => !k.oberkategorieId || !bekannt.has(k.oberkategorieId));
  if (lose.length) {
    const t = jetzt();
    gruppen.push({ ober: { id: 'ohne-oberkategorie', erstelltAm: t, geaendertAm: t, geloeschtAm: null, name: 'Weitere', position: 9999 }, kategorien: lose });
  }
  return gruppen.filter((g) => g.kategorien.length > 0);
}

const istFarbton = (f: string) => /^\d{1,3}$/.test(f) && Number(f) <= 360;
const geschuetzt = (k: Kategorie) => k.name === OHNE_KATEGORIE;

async function holeKategorie(db: ButlerDB, id: string): Promise<Kategorie> {
  const k = await db.kategorien.get(id);
  if (!k || k.geloeschtAm !== null) throw new Error('Die Kategorie gibt es nicht.');
  return k;
}

async function pruefeName(db: ButlerDB, name: string, ausser: string | null): Promise<string> {
  const sauber = normalisiereName(name);
  if (!sauber) throw new Error('Bitte einen Namen eingeben.');
  const schluessel = suchSchluessel(sauber);
  const alle = (await db.kategorien.toArray()).filter((k) => k.geloeschtAm === null && k.id !== ausser);
  if (alle.some((k) => suchSchluessel(k.name) === schluessel)) throw new Error('Eine Kategorie mit diesem Namen gibt es schon.');
  return sauber;
}

/** Legt eine Kategorie am Ende einer Oberkategorie an. */
export async function legeKategorieAn(db: ButlerDB, name: string, oberkategorieId: string, farbe: string): Promise<Kategorie> {
  const sauber = await pruefeName(db, name, null);
  if (!istFarbton(farbe)) throw new Error('Unbekannte Farbe.');
  const ober = await db.oberkategorien.get(oberkategorieId);
  if (!ober || ober.geloeschtAm !== null) throw new Error('Die Oberkategorie gibt es nicht.');
  const t = jetzt();
  const position = (await db.kategorien.toArray()).reduce((m, k) => Math.max(m, k.position), -1) + 1;
  const k: Kategorie = { id: neueId(), erstelltAm: t, geaendertAm: t, geloeschtAm: null, farbe: ober.farbe ?? farbe, oberkategorieId, name: sauber, position };
  await db.kategorien.add(k);
  return k;
}

/** Ändert Name, Farbe und/oder Oberkategorie. «Ohne Kategorie» ist fest, nur ihre Farbe ändert sich. */
export async function aendereKategorie(db: ButlerDB, id: string, a: { name?: string; farbe?: string; oberkategorieId?: string; zusatz?: string }): Promise<void> {
  const k = await holeKategorie(db, id);
  const neu: Partial<Kategorie> = { geaendertAm: jetzt() };
  if (a.name !== undefined && a.name !== k.name) {
    if (geschuetzt(k)) throw new Error('Diese Kategorie ist fest vorgegeben, nur die Farbe lässt sich ändern.');
    neu.name = await pruefeName(db, a.name, id);
  }
  if (a.farbe !== undefined) {
    if (!istFarbton(a.farbe)) throw new Error('Unbekannte Farbe.');
    neu.farbe = a.farbe;
  }
  if (a.zusatz !== undefined) neu.zusatz = a.zusatz.trim().slice(0, 30);
  if (a.oberkategorieId !== undefined && a.oberkategorieId !== k.oberkategorieId) {
    if (geschuetzt(k)) throw new Error('Diese Kategorie ist fest vorgegeben, nur die Farbe lässt sich ändern.');
    const ober = await db.oberkategorien.get(a.oberkategorieId);
    if (!ober || ober.geloeschtAm !== null) throw new Error('Die Oberkategorie gibt es nicht.');
    neu.oberkategorieId = a.oberkategorieId;
    neu.position = (await db.kategorien.toArray()).reduce((m, x) => Math.max(m, x.position), -1) + 1;
  }
  // Die Farbe gehört zur Gruppe: Hat die Oberkategorie eine Farbe, übernimmt die Kategorie sie (ihre eigene lässt sich dann nicht ändern).
  const endOber = await db.oberkategorien.get(neu.oberkategorieId ?? k.oberkategorieId ?? '');
  if (endOber && endOber.geloeschtAm === null && endOber.farbe !== undefined) neu.farbe = endOber.farbe;
  await db.kategorien.update(id, neu);
}

/** Ändert Name und/oder Farbe einer Oberkategorie. Die Farbe gilt sofort für alle Kategorien der Gruppe. */
export async function aendereOberkategorie(db: ButlerDB, id: string, a: { name?: string; farbe?: string | null }): Promise<void> {
  const o = await db.oberkategorien.get(id);
  if (!o || o.geloeschtAm !== null) throw new Error('Die Gruppe gibt es nicht.');
  const t = jetzt();
  const neu: Partial<Oberkategorie> = { geaendertAm: t };
  if (a.name !== undefined && a.name.trim() !== o.name) {
    const sauber = normalisiereName(a.name);
    if (!sauber) throw new Error('Bitte einen Namen eingeben.');
    const gleich = (await db.oberkategorien.toArray()).some((x) => x.id !== id && x.geloeschtAm === null && suchSchluessel(x.name) === suchSchluessel(sauber));
    if (gleich) throw new Error('Diese Gruppe gibt es schon.');
    neu.name = sauber;
  }
  if (a.farbe !== undefined) {
    if (a.farbe !== null && !istFarbton(a.farbe)) throw new Error('Unbekannte Farbe.');
    neu.farbe = a.farbe ?? undefined;
  }
  await db.transaction('rw', [db.oberkategorien, db.kategorien], async () => {
    await db.oberkategorien.update(id, neu);
    if (typeof a.farbe === 'string') {
      for (const k of await db.kategorien.where('oberkategorieId').equals(id).toArray()) {
        if (k.geloeschtAm === null) await db.kategorien.update(k.id, { farbe: a.farbe, geaendertAm: t });
      }
    }
  });
}

/** Wie viele Artikel eine Kategorie hat, für die Rückfrage vor dem Löschen. */
export async function zaehleKategorieArtikel(db: ButlerDB, id: string): Promise<number> {
  return (await db.artikel.toArray()).filter((a) => a.geloeschtAm === null && a.kategorieId === id).length;
}

/**
 * Löscht eine Kategorie (weich). Ihre Artikel wechseln nach «Ohne Kategorie».
 * Gibt die betroffenen Artikel zurück, damit «Rückgängig» sie wieder zuordnen kann.
 */
export async function loescheKategorie(db: ButlerDB, id: string): Promise<string[]> {
  const k = await holeKategorie(db, id);
  if (geschuetzt(k)) throw new Error('«Ohne Kategorie» lässt sich nicht löschen.');
  const ohne = (await db.kategorien.toArray()).find((x) => x.geloeschtAm === null && x.name === OHNE_KATEGORIE);
  if (!ohne) throw new Error('Die Kategorie «Ohne Kategorie» fehlt.');
  const t = jetzt();
  const betroffen = (await db.artikel.toArray()).filter((a) => a.geloeschtAm === null && a.kategorieId === id).map((a) => a.id);
  await db.transaction('rw', [db.kategorien, db.artikel], async () => {
    for (const aid of betroffen) await db.artikel.update(aid, { kategorieId: ohne.id, geaendertAm: t });
    await db.kategorien.update(id, { geloeschtAm: t, geaendertAm: t });
  });
  return betroffen;
}

export async function stelleKategorieWiederHer(db: ButlerDB, id: string, artikelIds: string[]): Promise<void> {
  const k = await db.kategorien.get(id);
  if (!k || k.geloeschtAm === null) return;
  const schluessel = suchSchluessel(k.name);
  if ((await db.kategorien.toArray()).some((x) => x.geloeschtAm === null && suchSchluessel(x.name) === schluessel)) throw new Error('Eine Kategorie mit diesem Namen gibt es inzwischen schon.');
  const t = jetzt();
  await db.transaction('rw', [db.kategorien, db.artikel], async () => {
    await db.kategorien.update(id, { geloeschtAm: null, geaendertAm: t });
    for (const aid of artikelIds) {
      const a = await db.artikel.get(aid);
      if (a && a.geloeschtAm === null) await db.artikel.update(aid, { kategorieId: id, geaendertAm: t });
    }
  });
}

/**
 * Setzt die Reihenfolge der Kategorien einer Oberkategorie. `ids` sind alle ihre Kategorien in neuer Reihenfolge.
 * Die vorhandenen Positionen werden neu verteilt, damit die anderen Gruppen unverändert bleiben.
 */
export async function setzeKategorienReihenfolge(db: ButlerDB, oberkategorieId: string, ids: string[]): Promise<void> {
  const gruppe = (await db.kategorien.toArray()).filter((k) => k.geloeschtAm === null && k.oberkategorieId === oberkategorieId);
  if (ids.length !== gruppe.length || new Set(ids).size !== ids.length || gruppe.some((k) => !ids.includes(k.id))) throw new Error('Die Reihenfolge passt nicht zur Gruppe.');
  const positionen = gruppe.map((k) => k.position).sort((a, b) => a - b);
  const t = jetzt();
  await db.transaction('rw', db.kategorien, async () => {
    for (const [i, id] of ids.entries()) await db.kategorien.update(id, { position: positionen[i] as number, geaendertAm: t });
  });
}

/** Die bekanntesten Artikel je Kategorie als Beispiele: Priorität, dann Häufigkeit im Verlauf, dann Alphabet. */
export async function ladeKategorieBeispiele(db: ButlerDB, anzahl = 3): Promise<Map<string, string[]>> {
  const haeufig = new Map<string, number>();
  for (const v of await db.verlauf.toArray()) haeufig.set(v.artikelId, (haeufig.get(v.artikelId) ?? 0) + 1);
  const proKategorie = new Map<string, { name: string; prio: number; h: number }[]>();
  for (const a of await db.artikel.toArray()) {
    if (a.geloeschtAm !== null) continue;
    const liste = proKategorie.get(a.kategorieId) ?? [];
    liste.push({ name: a.name, prio: a.prioritaet, h: haeufig.get(a.id) ?? 0 });
    proKategorie.set(a.kategorieId, liste);
  }
  const aus = new Map<string, string[]>();
  for (const [id, liste] of proKategorie) {
    liste.sort((x, y) => y.prio - x.prio || y.h - x.h || x.name.localeCompare(y.name, 'de-CH'));
    aus.set(id, liste.slice(0, anzahl).map((x) => x.name));
  }
  return aus;
}

const reihenfolgeKey = (listeId: string) => `liste-kategorien:${listeId}`;

/** Eigene Reihenfolge der Kategorien in einem Laden (leer: Standardreihenfolge). */
export async function ladeKategorieReihenfolge(db: ButlerDB, listeId: string): Promise<string[]> {
  const v = await holeMeta<unknown>(db, reihenfolgeKey(listeId));
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

/** Speichert die Reihenfolge der Kategorien für einen Laden (gilt nur dort). */
export async function setzeKategorieReihenfolge(db: ButlerDB, listeId: string, ids: string[]): Promise<void> {
  const liste = await db.listen.get(listeId);
  if (!liste || liste.geloeschtAm !== null) throw new Error('Die Liste gibt es nicht.');
  if (new Set(ids).size !== ids.length) throw new Error('Die Reihenfolge enthält doppelte Einträge.');
  await setzeMeta(db, reihenfolgeKey(listeId), ids);
}

/** Wendet die eigene Reihenfolge an: genannte Einträge zuerst in dieser Reihenfolge, die übrigen danach in Standardreihenfolge. */
export function wendeReihenfolgeAn<T extends { id: string }>(standard: readonly T[], reihenfolge: readonly string[]): T[] {
  const nachId = new Map(standard.map((x) => [x.id, x]));
  const zuerst = reihenfolge.map((id) => nachId.get(id)).filter((x): x is T => !!x);
  const benutzt = new Set(zuerst.map((x) => x.id));
  return [...zuerst, ...standard.filter((x) => !benutzt.has(x.id))];
}

/** Ersetzt in `voll` die Plätze der Einträge aus `teil` durch deren neue Reihenfolge (die übrigen bleiben stehen). */
export function ordneTeilmenge(voll: readonly string[], teil: readonly string[]): string[] {
  const menge = new Set(teil);
  let i = 0;
  return voll.map((id) => (menge.has(id) ? (teil[i++] as string) : id));
}

// ---------------------------------------------------------------- Auswahl: Vorschlag und zuletzt benutzt

const ZULETZT_KEY = 'mb-kategorie-zuletzt';
const ZULETZT_MAX = 5;

/** Die zuletzt gewählten Kategorien (nur dieses Gerät), die neuste zuerst. */
export function ladeZuletztKategorien(): string[] {
  try {
    const roh = JSON.parse(localStorage.getItem(ZULETZT_KEY) ?? '[]');
    return Array.isArray(roh) ? roh.filter((x): x is string => typeof x === 'string').slice(0, ZULETZT_MAX) : [];
  } catch {
    return [];
  }
}

export function merkeKategorie(id: string): void {
  try {
    const neu = [id, ...ladeZuletztKategorien().filter((x) => x !== id)].slice(0, ZULETZT_MAX);
    localStorage.setItem(ZULETZT_KEY, JSON.stringify(neu));
  } catch {
    /* nur eine Bequemlichkeit */
  }
}

const woerter = (text: string): string[] => suchSchluessel(text).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3);
/** Zwei Wörter passen, wenn eines mit dem anderen beginnt (Schraube / Schrauben). */
const passt = (a: string, b: string): boolean => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));

/**
 * Kategorien, in denen Artikel mit ähnlichem Namen liegen: je gemeinsames Wort ein Punkt, die häufigsten zuerst.
 * «ausserId» (zum Beispiel «Ohne Kategorie») wird nie vorgeschlagen.
 */
export function schlageKategorienVorAus(name: string, artikel: readonly { name: string; kategorieId: string }[], ausserId?: string, max = 3): string[] {
  const mein = woerter(name);
  if (mein.length === 0) return [];
  const punkte = new Map<string, number>();
  for (const a of artikel) {
    if (!a.kategorieId || a.kategorieId === ausserId) continue;
    const fremd = woerter(a.name);
    const gleich = mein.filter((w) => fremd.some((f) => passt(w, f))).length;
    if (gleich > 0) punkte.set(a.kategorieId, (punkte.get(a.kategorieId) ?? 0) + gleich);
  }
  return [...punkte.entries()].sort((x, y) => y[1] - x[1]).slice(0, max).map(([id]) => id);
}

export async function schlageKategorienVor(db: ButlerDB, name: string, ausserId?: string, max = 3): Promise<string[]> {
  const eigener = suchSchluessel(name);
  const artikel = (await db.artikel.toArray()).filter((a) => a.geloeschtAm === null && a.nameNorm !== eigener);
  return schlageKategorienVorAus(name, artikel, ausserId, max);
}

/** Name mit Zusatz für die Felder der Kategorie-Auswahl («Backwaren, Teigwaren, Reis etc.»). Ohne eigene Angabe steht «etc.» dahinter, ein leerer Zusatz zeigt nur den Namen. */
export function kategorieText(k: Pick<Kategorie, 'name' | 'zusatz'>): string {
  const z = k.zusatz === undefined ? 'etc.' : k.zusatz.trim();
  return z ? `${k.name} ${z}` : k.name;
}

/** Legt eine neue Gruppe (Oberkategorie) vor «Sonstiges» an. */
export async function legeOberkategorieAn(db: ButlerDB, name: string, farbe: string | null): Promise<Oberkategorie> {
  const sauber = normalisiereName(name);
  if (!sauber) throw new Error('Bitte einen Namen eingeben.');
  const alle = (await db.oberkategorien.toArray()).filter((o) => o.geloeschtAm === null);
  if (alle.some((o) => suchSchluessel(o.name) === suchSchluessel(sauber))) throw new Error('Diese Gruppe gibt es schon.');
  if (farbe !== null && !istFarbton(farbe)) throw new Error('Unbekannte Farbe.');
  const t = jetzt();
  // Ans Ende der eigenen Gruppen; «Sonstiges» steht ohnehin immer ganz unten.
  const position = alle.filter((o) => o.name !== 'Sonstiges').reduce((m, o) => Math.max(m, o.position), -1) + 1;
  const o: Oberkategorie = { id: neueId(), erstelltAm: t, geaendertAm: t, geloeschtAm: null, name: sauber, position, ...(farbe !== null ? { farbe } : {}) };
  await db.oberkategorien.add(o);
  return o;
}

/** Löscht eine leere Gruppe. Mit Kategorien darin geht es nicht: Erst verschieben oder löschen. */
export async function loescheOberkategorie(db: ButlerDB, id: string): Promise<void> {
  const o = await db.oberkategorien.get(id);
  if (!o || o.geloeschtAm !== null) throw new Error('Die Gruppe gibt es nicht.');
  if (o.name === 'Sonstiges') throw new Error('Diese Gruppe ist fest vorgegeben.');
  const drin = (await db.kategorien.where('oberkategorieId').equals(id).toArray()).filter((k) => k.geloeschtAm === null).length;
  if (drin > 0) throw new Error(`In der Gruppe stehen noch ${drin} ${drin === 1 ? 'Kategorie' : 'Kategorien'}. Verschiebe oder lösche sie zuerst.`);
  await db.oberkategorien.update(id, { geloeschtAm: jetzt(), geaendertAm: jetzt() });
}

/** Neue Reihenfolge der Gruppen (ohne «Sonstiges», das steht immer unten). */
export async function setzeOberReihenfolge(db: ButlerDB, ids: string[]): Promise<void> {
  const t = jetzt();
  await db.transaction('rw', db.oberkategorien, async () => {
    for (const [i, id] of ids.entries()) await db.oberkategorien.update(id, { position: i, geaendertAm: t });
  });
}

/** Gruppen ohne Farbe bekommen je eine eigene, gut unterscheidbare (bekannte Namen: Lebensmittel grün, Haushalt türkis, Garten blau, Reise orange, Sonstiges violett). Gibt die Zahl der gefärbten Gruppen zurück. */
export async function schlageGruppenfarbenVor(db: ButlerDB): Promise<number> {
  const ober = (await db.oberkategorien.toArray()).filter((o) => o.geloeschtAm === null);
  const benutzt = new Set(ober.map((o) => o.farbe).filter((f): f is string => !!f));
  const bevorzugt: [RegExp, string][] = [[/lebensmittel/i, '135'], [/haushalt/i, '175'], [/garten|bau|werkzeug/i, '205'], [/reise|freizeit/i, '25'], [/sonstig/i, '280']];
  let n = 0;
  for (const o of ober) {
    if (o.farbe) continue;
    let f = bevorzugt.find(([re]) => re.test(o.name))?.[1];
    if (!f || benutzt.has(f)) f = ALLE_FARBEN.find((x) => !benutzt.has(x.farbe))?.farbe ?? ALLE_FARBEN[n % ALLE_FARBEN.length]!.farbe;
    benutzt.add(f);
    await aendereOberkategorie(db, o.id, { farbe: f });
    n++;
  }
  return n;
}
