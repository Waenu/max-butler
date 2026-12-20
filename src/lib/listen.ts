import { holeMeta, setzeMeta, type ButlerDB } from './db';
import { normalisiereWebsite } from './abosIcon';
import { normalisiereName, suchSchluessel } from './normalisieren';
import { istBekannteFarbe, jetzt, LOKALER_BENUTZER, neueId } from './rubriken';
import type { ArtikelRubrik, BenutzerListe, Bestellung, Liste } from './types';

/** Reihenfolge der Läden: eigene (von Hand verschoben), alphabetisch oder nach Häufigkeit der Benutzung. */
export type Sortierung = 'handisch' | 'alphabet' | 'haeufigkeit';
export const STANDARD_SORTIERUNG: Sortierung = 'haeufigkeit';
export const SORTIERUNGEN: readonly Sortierung[] = ['handisch', 'alphabet', 'haeufigkeit'];
export const MAX_PINS = 3;

/** Meta-Schlüssel, wann ein Laden zuletzt geöffnet wurde (nur auf diesem Gerät). */
export const ZULETZT_PRAEFIX = 'laden-zuletzt:';
export async function merkeLadenGeoeffnet(db: ButlerDB, listeId: string): Promise<void> {
  await setzeMeta(db, ZULETZT_PRAEFIX + listeId, new Date().toISOString());
}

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
  optionen: { onlineHaendler?: boolean; website?: string | null } = {},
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
    website: normalisiereWebsite(optionen.website),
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

async function holeListe(db: ButlerDB, id: string): Promise<Liste> {
  const l = await db.listen.get(id);
  if (!l || l.geloeschtAm !== null) throw new Error('Die Liste gibt es nicht.');
  return l;
}

/** Ändert Name, Farbe und/oder Website einer Liste. Der Name bleibt in der Rubrik eindeutig. */
export async function aendereListe(db: ButlerDB, id: string, a: { name?: string; farbe?: string | null; website?: string | null }): Promise<void> {
  const l = await holeListe(db, id);
  const neu: Partial<Liste> = { geaendertAm: jetzt() };
  if (a.name !== undefined) {
    const sauber = normalisiereName(a.name);
    if (!sauber) throw new Error('Bitte einen Namen eingeben.');
    const key = suchSchluessel(sauber);
    const andere = (await db.listen.where('rubrikId').equals(l.rubrikId).toArray()).filter((x) => x.geloeschtAm === null && x.id !== id);
    if (andere.some((x) => suchSchluessel(x.name) === key)) throw new Error('Das gibt es in dieser Rubrik schon.');
    neu.name = sauber;
  }
  if (a.farbe !== undefined) {
    if (a.farbe !== null && !istBekannteFarbe(a.farbe)) throw new Error('Unbekannte Farbe.');
    neu.farbe = a.farbe;
  }
  if (a.website !== undefined) neu.website = normalisiereWebsite(a.website);
  await db.listen.update(id, neu);
}

/** Artikel in einer Liste und davon die, die in der Rubrik in keiner anderen Liste stehen (sie würden mit der Liste verschwinden). */
export async function zaehleListeInhalt(db: ButlerDB, listeId: string): Promise<{ artikel: number; nurHier: number }> {
  const l = await holeListe(db, listeId);
  const nurHier = await artikelNurInListe(db, l);
  const artikel = (await db.artikelListen.where('listeId').equals(listeId).toArray()).filter((v) => v.geloeschtAm === null).length;
  return { artikel, nurHier: nurHier.length };
}

/** Zeilen (Artikel in der Rubrik), die nur durch diese Liste in der Rubrik stehen. */
async function artikelNurInListe(db: ButlerDB, l: Liste): Promise<string[]> {
  const meine = (await db.artikelListen.where('listeId').equals(l.id).toArray()).filter((v) => v.geloeschtAm === null);
  const andereListen = new Set((await db.listen.where('rubrikId').equals(l.rubrikId).toArray()).filter((x) => x.geloeschtAm === null && x.id !== l.id).map((x) => x.id));
  const aus: string[] = [];
  for (const v of meine) {
    const verbindungen = (await db.artikelListen.where('artikelId').equals(v.artikelId).toArray()).filter((x) => x.geloeschtAm === null && andereListen.has(x.listeId));
    if (verbindungen.length === 0) aus.push(v.artikelId);
  }
  return aus;
}

/**
 * Löscht eine Liste (weich). Artikel, die in der Rubrik nur in dieser Liste standen, verschwinden aus der Rubrik,
 * bleiben aber als Artikel (und in anderen Rubriken) erhalten. Die Rückgabe dient «Rückgängig».
 */
export async function loescheListe(db: ButlerDB, listeId: string): Promise<{ rubrikZeilenIds: string[] }> {
  const l = await holeListe(db, listeId);
  const nurHier = await artikelNurInListe(db, l);
  const t = jetzt();
  const zeilenIds: string[] = [];
  await db.transaction('rw', [db.listen, db.artikelRubriken], async () => {
    for (const artikelId of nurHier) {
      const z = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, l.rubrikId]).first();
      if (z && z.geloeschtAm === null) {
        await db.artikelRubriken.update(z.id, { geloeschtAm: t, geaendertAm: t });
        zeilenIds.push(z.id);
      }
    }
    await db.listen.update(listeId, { geloeschtAm: t, geaendertAm: t });
  });
  return { rubrikZeilenIds: zeilenIds };
}

export async function stelleListeWiederHer(db: ButlerDB, listeId: string, rubrikZeilenIds: string[]): Promise<void> {
  const l = await db.listen.get(listeId);
  if (!l || l.geloeschtAm === null) return;
  const key = suchSchluessel(l.name);
  const andere = (await db.listen.where('rubrikId').equals(l.rubrikId).toArray()).filter((x) => x.geloeschtAm === null);
  if (andere.some((x) => suchSchluessel(x.name) === key)) throw new Error('Eine Liste mit diesem Namen gibt es inzwischen schon.');
  const t = jetzt();
  await db.transaction('rw', [db.listen, db.artikelRubriken], async () => {
    await db.listen.update(listeId, { geloeschtAm: null, geaendertAm: t });
    for (const id of rubrikZeilenIds) await db.artikelRubriken.update(id, { geloeschtAm: null, geaendertAm: t });
  });
}

/** Was «Rückgängig» braucht, um eine verschobene Liste wieder an ihren alten Platz zu setzen. */
export interface VerschiebeSpur {
  listeId: string;
  alt: Liste;
  benutzerListen: BenutzerListe[];
  /** Zeilen (Artikel in einer Rubrik) vor dem Verschieben, soweit sie schon existierten. */
  zeilen: ArtikelRubrik[];
  /** Zeilen, die das Verschieben neu angelegt hat. */
  neueZeilenIds: string[];
  bestellungen: Bestellung[];
}

/**
 * Verschiebt eine Liste in eine andere Rubrik (nicht von oder nach «Abos»).
 * Die Artikel der Liste bekommen in der Zielrubrik eine Zeile mit demselben Status, derselben Anzahl und Einheit.
 * Hat der Artikel dort schon eine Zeile (über eine andere Liste), bleibt sie unverändert. In der alten Rubrik verschwinden nur die Artikel,
 * die dort in keiner anderen Liste stehen. Preise, Läden und Bestellungen ziehen mit. Die Liste landet unten und nicht angeheftet.
 */
export async function verschiebeListe(db: ButlerDB, listeId: string, zielRubrikId: string): Promise<VerschiebeSpur> {
  const l = await holeListe(db, listeId);
  const quelle = await db.rubriken.get(l.rubrikId);
  const ziel = await db.rubriken.get(zielRubrikId);
  if (!ziel || ziel.geloeschtAm !== null) throw new Error('Die Zielrubrik gibt es nicht.');
  if (ziel.id === l.rubrikId) throw new Error('Die Liste steht schon in dieser Rubrik.');
  if (ziel.typ === 'abos' || quelle?.typ === 'abos') throw new Error('Von oder nach «Abos» lässt sich nichts verschieben.');
  const key = suchSchluessel(l.name);
  const zielListen = (await db.listen.where('rubrikId').equals(ziel.id).toArray()).filter((x) => x.geloeschtAm === null);
  if (zielListen.some((x) => suchSchluessel(x.name) === key)) throw new Error(`In «${ziel.name}» gibt es schon «${l.name}».`);

  const nurHier = new Set(await artikelNurInListe(db, l));
  const artikelIds = (await db.artikelListen.where('listeId').equals(l.id).toArray()).filter((v) => v.geloeschtAm === null).map((v) => v.artikelId);
  const t = jetzt();
  const spur: VerschiebeSpur = { listeId: l.id, alt: { ...l }, benutzerListen: [], zeilen: [], neueZeilenIds: [], bestellungen: [] };

  await db.transaction('rw', [db.listen, db.artikelRubriken, db.benutzerListen, db.bestellungen], async () => {
    for (const artikelId of new Set(artikelIds)) {
      const von = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, l.rubrikId]).first();
      const nach = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, ziel.id]).first();
      const vonAktiv = von && von.geloeschtAm === null ? von : null;
      if (!nach) {
        const neu: ArtikelRubrik = {
          id: neueId(), erstelltAm: t, geaendertAm: t, geloeschtAm: null, artikelId, rubrikId: ziel.id,
          status: vonAktiv?.status ?? 'benoetigt', anzahl: vonAktiv?.anzahl ?? 1, einheitId: vonAktiv?.einheitId ?? null,
          zuletztGekauftVon: vonAktiv?.zuletztGekauftVon ?? null, zuletztGekauftAm: vonAktiv?.zuletztGekauftAm ?? null,
        };
        await db.artikelRubriken.add(neu);
        spur.neueZeilenIds.push(neu.id);
      } else if (nach.geloeschtAm !== null) {
        spur.zeilen.push({ ...nach });
        await db.artikelRubriken.update(nach.id, {
          geloeschtAm: null, geaendertAm: t, status: vonAktiv?.status ?? 'benoetigt', anzahl: vonAktiv?.anzahl ?? 1, einheitId: vonAktiv?.einheitId ?? null,
        });
      }
      if (nurHier.has(artikelId) && vonAktiv) {
        spur.zeilen.push({ ...vonAktiv });
        await db.artikelRubriken.update(vonAktiv.id, { geloeschtAm: t, geaendertAm: t });
      }
    }
    for (const b of (await db.bestellungen.toArray()).filter((x) => x.listeId === l.id)) {
      spur.bestellungen.push({ ...b });
      await db.bestellungen.update(b.id, { rubrikId: ziel.id, geaendertAm: t });
    }
    const meine = (await db.benutzerListen.toArray()).filter((b) => b.listeId === l.id);
    const zielIds = new Set(zielListen.map((x) => x.id));
    const alleZiel = (await db.benutzerListen.toArray()).filter((b) => zielIds.has(b.listeId));
    for (const b of meine) {
      spur.benutzerListen.push({ ...b });
      const position = alleZiel.filter((x) => x.benutzerId === b.benutzerId).reduce((m, x) => Math.max(m, x.position), -1) + 1;
      await db.benutzerListen.update(b.id, { gepinnt: false, position, geaendertAm: t });
    }
    await db.listen.update(l.id, { rubrikId: ziel.id, geaendertAm: t });
  });
  return spur;
}

/** Macht ein Verschieben rückgängig. */
export async function verschiebeListeZurueck(db: ButlerDB, spur: VerschiebeSpur): Promise<void> {
  const t = jetzt();
  await db.transaction('rw', [db.listen, db.artikelRubriken, db.benutzerListen, db.bestellungen], async () => {
    for (const id of spur.neueZeilenIds) await db.artikelRubriken.update(id, { geloeschtAm: t, geaendertAm: t });
    for (const z of spur.zeilen) await db.artikelRubriken.put({ ...z, geaendertAm: t });
    for (const b of spur.bestellungen) await db.bestellungen.put({ ...b, geaendertAm: t });
    for (const b of spur.benutzerListen) await db.benutzerListen.put({ ...b, geaendertAm: t });
    await db.listen.put({ ...spur.alt, geaendertAm: t });
  });
}

/** Blendet einen Laden in der Liste der Rubrik aus oder wieder ein. Die Artikel bleiben, die Suche findet sie weiter. */
export async function setzeListeVerborgen(db: ButlerDB, listeId: string, verborgen: boolean): Promise<void> {
  const l = await db.listen.get(listeId);
  if (!l || l.geloeschtAm !== null) throw new Error('Den Laden gibt es nicht.');
  await db.listen.update(listeId, { verborgen: verborgen ? true : undefined, geaendertAm: new Date().toISOString() });
}

/** Die ausgeblendeten Läden (Listen) einer Rubrik, alphabetisch. */
export async function ladeVerborgeneListen(db: ButlerDB, rubrikId: string): Promise<Liste[]> {
  return (await db.listen.where('rubrikId').equals(rubrikId).toArray()).filter((l) => l.geloeschtAm === null && l.verborgen).sort(alphabetisch);
}
