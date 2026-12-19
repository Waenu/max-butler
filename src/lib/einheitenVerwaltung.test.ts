import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ButlerDB, holeMeta } from './db';
import { benenneEinheitUm, istMehr, ladeEinheitenSortiert, setzeEinheitenAnordnung, legeEinheitAn, loescheEinheit, migriereEinheiten, setzeEinheitenReihenfolge, setzeEinheitenSortierung, standardPosition } from './einheitenVerwaltung';
import { ersterStart } from './seed';

const neueDb = () => new ButlerDB('test-' + crypto.randomUUID());
const namen = async (db: ButlerDB, modus?: Parameters<typeof ladeEinheitenSortiert>[1]) => (await ladeEinheitenSortiert(db, modus)).map((e) => e.name);
const t = () => new Date().toISOString();

describe('Einheiten: Reihenfolge', () => {
  it('Standard: Stk zuoberst, dann Volumen, Länge, Gewicht', async () => {
    const db = neueDb();
    await ersterStart(db);
    expect(await namen(db, 'eigene')).toEqual(['Stk', 'ml', 'cl', 'dl', 'l', 'm', 'g', 'kg']);
    expect(standardPosition('stk')).toBe(0);
    expect(standardPosition('Irgendwas')).toBeGreaterThan(8);
  });
  it('A–Z und nach Häufigkeit', async () => {
    const db = neueDb();
    await ersterStart(db);
    expect(await namen(db, 'alphabet')).toEqual(['cl', 'dl', 'g', 'kg', 'l', 'm', 'ml', 'Stk']);
    const kg = (await db.einheiten.toArray()).find((e) => e.name === 'kg')!;
    const rubrik = (await db.rubriken.toArray())[0]!;
    for (let i = 0; i < 3; i++) await db.artikelRubriken.add({ id: 'z' + i, erstelltAm: t(), geaendertAm: t(), geloeschtAm: null, artikelId: 'a' + i, rubrikId: rubrik.id, status: 'benoetigt', anzahl: 1, einheitId: kg.id, zuletztGekauftVon: null, zuletztGekauftAm: null } as never);
    expect((await namen(db, 'haeufigkeit'))[0]).toBe('kg');
    await setzeEinheitenSortierung(db, 'haeufigkeit');
    expect((await namen(db))[0]).toBe('kg');
  });
  it('eigene Reihenfolge per Ids, schaltet auf «eigene»', async () => {
    const db = neueDb();
    await ersterStart(db);
    await setzeEinheitenSortierung(db, 'alphabet');
    const alle = await ladeEinheitenSortiert(db, 'eigene');
    await setzeEinheitenReihenfolge(db, [...alle].reverse().map((e) => e.id));
    expect(await namen(db)).toEqual(['kg', 'g', 'm', 'l', 'dl', 'cl', 'ml', 'Stk']);
    expect(await holeMeta(db, 'einheiten-sortierung')).toBe('eigene');
  });
});

describe('Einheiten verwalten', () => {
  it('ergänzen: erscheint am Ende, doppelte (auch anders geschrieben) nicht', async () => {
    const db = neueDb();
    await ersterStart(db);
    const n = await legeEinheitAn(db, '  sack ');
    expect(n.name).toBe('Sack');
    expect((await namen(db, 'eigene')).pop()).toBe('Sack');
    await expect(legeEinheitAn(db, 'SACK')).rejects.toThrow('schon');
    await expect(legeEinheitAn(db, ' ')).rejects.toThrow('Namen');
  });
  it('umbenennen behält die Schreibweise und ist eindeutig', async () => {
    const db = neueDb();
    await ersterStart(db);
    const m = (await db.einheiten.toArray()).find((e) => e.name === 'm')!;
    await benenneEinheitUm(db, m.id, 'Mtr');
    expect((await db.einheiten.get(m.id))!.name).toBe('Mtr');
    await expect(benenneEinheitUm(db, m.id, 'KG')).rejects.toThrow('schon');
    await expect(benenneEinheitUm(db, m.id, '  ')).rejects.toThrow('Namen');
    const l = (await db.einheiten.toArray()).find((e) => e.name === 'l')!;
    await benenneEinheitUm(db, l.id, 'L');
    expect((await db.einheiten.get(l.id))!.name).toBe('L');
  });
  it('Messeinheiten lassen sich nicht löschen, eigene schon (Artikel wechseln zu «keine»)', async () => {
    const db = neueDb();
    await ersterStart(db);
    const kg = (await db.einheiten.toArray()).find((e) => e.name === 'kg')!;
    await expect(loescheEinheit(db, kg.id)).rejects.toThrow('Preisvergleich');
    const sack = await legeEinheitAn(db, 'Sack');
    const rubrik = (await db.rubriken.toArray())[0]!;
    await db.artikelRubriken.add({ id: 'z1', erstelltAm: t(), geaendertAm: t(), geloeschtAm: null, artikelId: 'a1', rubrikId: rubrik.id, status: 'benoetigt', anzahl: 2, einheitId: sack.id, zuletztGekauftVon: null, zuletztGekauftAm: null } as never);
    expect(await loescheEinheit(db, sack.id)).toBe(1);
    expect((await db.artikelRubriken.get('z1'))!.einheitId).toBeNull();
    expect((await namen(db, 'eigene')).includes('Sack')).toBe(false);
  });
});

describe('Einheiten: Anpassung der bestehenden Daten (cm weg, Zweige weg)', () => {
  const alteDb = async () => {
    const db = neueDb();
    await ersterStart(db);
    const x = t();
    const rec = (name: string, art: 'laenge' | 'sonstige', faktor: number) => ({ id: 'e-' + name, erstelltAm: x, geaendertAm: x, geloeschtAm: null, name, art, faktor });
    await db.einheiten.bulkAdd([rec('cm', 'laenge', 0.01), rec('Zweige', 'sonstige', 1), rec('Packung', 'sonstige', 1)]);
    // alte Daten hatten keine Positionen
    for (const e of await db.einheiten.toArray()) await db.einheiten.update(e.id, { position: undefined });
    await db.meta.delete('einheiten-v2');
    return db;
  };
  it('cm wird durch m ersetzt, Mengen werden umgerechnet, Zweige fallen weg', async () => {
    const db = await alteDb();
    const rubrik = (await db.rubriken.toArray())[0]!;
    const mk = (id: string, einheit: string, anzahl: number) => ({ id, erstelltAm: t(), geaendertAm: t(), geloeschtAm: null, artikelId: id, rubrikId: rubrik.id, status: 'benoetigt', anzahl, einheitId: einheit, zuletztGekauftVon: null, zuletztGekauftAm: null }) as never;
    await db.artikelRubriken.bulkAdd([mk('a', 'e-cm', 150), mk('b', 'e-Zweige', 4)]);
    await migriereEinheiten(db);
    const m = (await db.einheiten.toArray()).find((e) => e.name === 'm')!;
    expect((await db.artikelRubriken.get('a'))).toMatchObject({ einheitId: m.id, anzahl: 1.5 });
    expect((await db.artikelRubriken.get('b'))).toMatchObject({ einheitId: null, anzahl: 4 });
    const aktiv = await namen(db, 'eigene');
    expect(aktiv).not.toContain('cm');
    expect(aktiv).not.toContain('Zweige');
    expect(aktiv).toEqual(['Stk', 'ml', 'cl', 'dl', 'l', 'm', 'g', 'kg', 'Packung']);
  });
  it('läuft nur einmal und ändert danach nichts mehr', async () => {
    const db = await alteDb();
    await migriereEinheiten(db);
    const vorher = JSON.stringify(await db.einheiten.toArray());
    await migriereEinheiten(db);
    expect(JSON.stringify(await db.einheiten.toArray())).toBe(vorher);
  });
});

describe('Einheiten: Gruppen «Mehr» und Anordnung', () => {
  it('Zählbegriffe stehen unter Mehr, Masse sofort; die Anordnung gilt überall', async () => {
    const db = neueDb();
    await ersterStart(db);
    const sack = await legeEinheitAn(db, 'Sack');
    const alle = await ladeEinheitenSortiert(db, 'eigene');
    expect(alle.filter((e) => istMehr(e)).map((e) => e.name)).toEqual(['Sack']);
    expect(alle.filter((e) => !istMehr(e)).map((e) => e.name)).toContain('kg');
    // kg nach Mehr, Sack nach vorn
    const kg = alle.find((e) => e.name === 'kg')!;
    const normal = alle.filter((e) => e.id !== kg.id && e.id !== sack.id).map((e) => e.id);
    await setzeEinheitenAnordnung(db, [sack.id, ...normal], [kg.id]);
    const neu = await ladeEinheitenSortiert(db, 'eigene');
    expect(neu[0]!.name).toBe('Sack');
    expect(istMehr(neu.find((e) => e.name === 'Sack')!)).toBe(false);
    expect(istMehr(neu.find((e) => e.name === 'kg')!)).toBe(true);
    expect(neu[neu.length - 1]!.name).toBe('kg');
  });
});
