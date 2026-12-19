import { holeMeta, setzeMeta, type ButlerDB } from './db';
import { normalisiereName, suchSchluessel } from './normalisieren';
import type { EinheitRecord } from './types';

/** Standardreihenfolge: «Stk» zuoberst, dann Volumen, Länge, Gewicht, danach die übrigen. («keine» steht in den Listen immer ganz oben.) */
export const STANDARD_REIHENFOLGE: readonly string[] = ['Stk', 'ml', 'cl', 'dl', 'l', 'm', 'g', 'kg', 'Dose', 'Packung', 'Tafel', 'Tube'];

/** Position einer Einheit in der Standardreihenfolge, unbekannte kommen danach. */
export const standardPosition = (name: string): number => {
  const i = STANDARD_REIHENFOLGE.findIndex((n) => n.toLowerCase() === name.trim().toLowerCase());
  return i === -1 ? STANDARD_REIHENFOLGE.length : i;
};

export type EinheitenSortierung = 'eigene' | 'alphabet' | 'haeufigkeit';
export const EINHEITEN_SORTIERUNGEN: readonly EinheitenSortierung[] = ['alphabet', 'haeufigkeit', 'eigene'];
const SORT_KEY = 'einheiten-sortierung';
const jetzt = () => new Date().toISOString();

export async function ladeEinheitenSortierung(db: ButlerDB): Promise<EinheitenSortierung> {
  const w = await holeMeta<string>(db, SORT_KEY);
  return w === 'alphabet' || w === 'haeufigkeit' || w === 'eigene' ? w : 'eigene';
}
export const setzeEinheitenSortierung = (db: ButlerDB, s: EinheitenSortierung) => setzeMeta(db, SORT_KEY, s);

/** Wie oft eine Einheit gebraucht wird: bei Mengen von Artikeln und bei Packungsgrössen. */
export async function zaehleEinheitenGebrauch(db: ButlerDB): Promise<Map<string, number>> {
  const m = new Map<string, number>();
  const plus = (id: string | null | undefined) => id && m.set(id, (m.get(id) ?? 0) + 1);
  for (const z of await db.artikelRubriken.toArray()) if (z.geloeschtAm === null) plus(z.einheitId);
  for (const v of await db.artikelListen.toArray()) if (v.geloeschtAm === null) plus(v.packEinheitId);
  return m;
}

const alphabet = (a: EinheitRecord, b: EinheitRecord) => a.name.localeCompare(b.name, 'de-CH');
const eigene = (a: EinheitRecord, b: EinheitRecord) => (a.position ?? standardPosition(a.name)) - (b.position ?? standardPosition(b.name)) || alphabet(a, b);

/** Einheiten für Auswahllisten und die Verwaltung. «keine» ist keine Einheit und steht in den Listen immer zuoberst. */
export async function ladeEinheitenSortiert(db: ButlerDB, modus?: EinheitenSortierung): Promise<EinheitRecord[]> {
  const m = modus ?? (await ladeEinheitenSortierung(db));
  const alle = (await db.einheiten.toArray()).filter((e) => e.geloeschtAm === null);
  if (m === 'alphabet') return alle.sort(alphabet);
  if (m === 'haeufigkeit') {
    const n = await zaehleEinheitenGebrauch(db);
    return alle.sort((a, b) => (n.get(b.id) ?? 0) - (n.get(a.id) ?? 0) || eigene(a, b));
  }
  return alle.sort(eigene);
}

/** Messbare Einheiten (g, ml, m, Stk …) lassen sich umbenennen und ordnen, aber nicht löschen: Preisvergleiche rechnen mit ihnen. */
export const istLoeschbar = (e: Pick<EinheitRecord, 'art'>): boolean => e.art === 'sonstige';

export async function legeEinheitAn(db: ButlerDB, name: string): Promise<EinheitRecord> {
  const sauber = normalisiereName(name);
  if (!sauber) throw new Error('Bitte einen Namen eingeben.');
  const vorhanden = await ladeEinheitenSortiert(db, 'eigene');
  const gleich = vorhanden.find((e) => suchSchluessel(e.name) === suchSchluessel(sauber));
  if (gleich) throw new Error('Diese Einheit gibt es schon.');
  const t = jetzt();
  const rec: EinheitRecord = {
    id: crypto.randomUUID(),
    erstelltAm: t,
    geaendertAm: t,
    geloeschtAm: null,
    name: sauber,
    art: 'sonstige',
    faktor: 1,
    position: vorhanden.reduce((m, e) => Math.max(m, e.position ?? standardPosition(e.name)), -1) + 1,
  };
  await db.einheiten.add(rec);
  return rec;
}

/** Benennt um. Die Schreibweise bleibt, wie sie eingegeben wird («Mtr», «l» und «L» sind verschieden). */
export async function benenneEinheitUm(db: ButlerDB, id: string, name: string): Promise<void> {
  const sauber = name.trim().replace(/\s+/g, ' ');
  if (!sauber) throw new Error('Bitte einen Namen eingeben.');
  const e = await db.einheiten.get(id);
  if (!e || e.geloeschtAm !== null) throw new Error('Die Einheit gibt es nicht.');
  if (e.name === sauber) return;
  if ((await ladeEinheitenSortiert(db, 'eigene')).some((x) => x.id !== id && x.name.toLowerCase() === sauber.toLowerCase())) throw new Error('Diese Einheit gibt es schon.');
  await db.einheiten.update(id, { name: sauber, geaendertAm: jetzt() });
}

/** Löscht eine eigene Einheit (weich). Artikel, die sie brauchen, wechseln zu «keine». Gibt die Zahl der betroffenen Artikel zurück. */
export async function loescheEinheit(db: ButlerDB, id: string): Promise<number> {
  const e = await db.einheiten.get(id);
  if (!e || e.geloeschtAm !== null) throw new Error('Die Einheit gibt es nicht.');
  if (!istLoeschbar(e)) throw new Error('Diese Einheit braucht der Preisvergleich. Sie lässt sich umbenennen, aber nicht löschen.');
  const t = jetzt();
  let n = 0;
  await db.transaction('rw', [db.einheiten, db.artikelRubriken, db.artikelListen], async () => {
    for (const z of await db.artikelRubriken.toArray()) {
      if (z.einheitId === id) {
        await db.artikelRubriken.update(z.id, { einheitId: null, geaendertAm: t });
        if (z.geloeschtAm === null) n++;
      }
    }
    for (const v of await db.artikelListen.toArray()) {
      if (v.packEinheitId === id) await db.artikelListen.update(v.id, { packMenge: null, packEinheitId: null, geaendertAm: t });
    }
    await db.einheiten.update(id, { geloeschtAm: t, geaendertAm: t });
  });
  return n;
}

/** Steht die Einheit in der Auswahl unter «Mehr …»? Ohne eigene Wahl sind es die Zählbegriffe (Sack, Pack, Rolle …); Stk und alle Masse stehen sofort da. */
export const istMehr = (e: Pick<EinheitRecord, 'art' | 'mehr'>): boolean => e.mehr ?? e.art === 'sonstige';

/**
 * Neue Anordnung direkt in der Einheiten-Auswahl: erst die sofort sichtbaren, dann die unter «Mehr …», jeweils in der gegebenen Reihenfolge.
 * Die Reihenfolge wird zur eigenen Reihenfolge (auch unter Einstellungen → Einheiten).
 */
export async function setzeEinheitenAnordnung(db: ButlerDB, normal: readonly string[], mehr: readonly string[]): Promise<void> {
  const t = jetzt();
  await db.transaction('rw', [db.einheiten, db.meta], async () => {
    let position = 0;
    for (const id of normal) await db.einheiten.update(id, { position: position++, mehr: false, geaendertAm: t });
    for (const id of mehr) await db.einheiten.update(id, { position: position++, mehr: true, geaendertAm: t });
    await setzeEinheitenSortierung(db, 'eigene');
  });
}

/** Eigene Reihenfolge: die Positionen werden in der Reihenfolge der Ids neu vergeben. */
export async function setzeEinheitenReihenfolge(db: ButlerDB, ids: readonly string[]): Promise<void> {
  const t = jetzt();
  await db.transaction('rw', [db.einheiten, db.meta], async () => {
    for (const [position, id] of ids.entries()) await db.einheiten.update(id, { position, geaendertAm: t });
    await setzeEinheitenSortierung(db, 'eigene');
  });
}

/**
 * Einmalige Anpassung der bestehenden Einheiten (Version 0.28): «cm» wird durch «m» ersetzt (Mengen in cm werden in m umgerechnet),
 * «Zweige» fällt weg (Artikel damit wechseln zu «keine») und alle bekommen eine Position in der Standardreihenfolge.
 * Läuft je Gerät einmal und ist wiederholbar.
 */
export async function migriereEinheiten(db: ButlerDB): Promise<void> {
  if (await holeMeta(db, 'einheiten-v2')) return;
  const t = jetzt();
  await db.transaction('rw', [db.einheiten, db.artikelRubriken, db.artikelListen, db.meta], async () => {
    const alle = (await db.einheiten.toArray()).filter((e) => e.geloeschtAm === null);
    const m = alle.find((e) => e.name === 'm' && e.art === 'laenge');
    const cm = alle.find((e) => e.name === 'cm' && e.art === 'laenge');
    if (cm) {
      if (m) {
        for (const z of await db.artikelRubriken.toArray()) {
          if (z.einheitId === cm.id) await db.artikelRubriken.update(z.id, { einheitId: m.id, anzahl: Math.round(z.anzahl * cm.faktor * 1000) / 1000, geaendertAm: t });
        }
        for (const v of await db.artikelListen.toArray()) {
          if (v.packEinheitId === cm.id && v.packMenge != null) await db.artikelListen.update(v.id, { packEinheitId: m.id, packMenge: Math.round(v.packMenge * cm.faktor * 1000) / 1000, geaendertAm: t });
        }
        await db.einheiten.update(cm.id, { geloeschtAm: t, geaendertAm: t });
      }
    }
    const zweige = alle.find((e) => e.name === 'Zweige' && e.art === 'sonstige');
    if (zweige) {
      for (const z of await db.artikelRubriken.toArray()) if (z.einheitId === zweige.id) await db.artikelRubriken.update(z.id, { einheitId: null, geaendertAm: t });
      await db.einheiten.update(zweige.id, { geloeschtAm: t, geaendertAm: t });
    }
    const rest = (await db.einheiten.toArray()).filter((e) => e.geloeschtAm === null && e.position === undefined);
    for (const e of rest) await db.einheiten.update(e.id, { position: standardPosition(e.name), geaendertAm: t });
    await db.meta.put({ key: 'einheiten-v2', value: 1 });
  });
}
