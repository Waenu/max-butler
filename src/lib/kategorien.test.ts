import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';

describe('Kategorie-Vorschlag', () => {
  const a = [
    { name: 'Senkschrauben 5x60', kategorieId: 'garten' },
    { name: 'Schraube M8', kategorieId: 'garten' },
    { name: 'Schraubenzieher', kategorieId: 'werkzeug' },
    { name: 'Milch', kategorieId: 'essen' },
  ];
  it('schlägt die Kategorie ähnlicher Artikel vor, häufigste zuerst', async () => {
    const { schlageKategorienVorAus } = await import('./kategorien');
    expect(schlageKategorienVorAus('Schrauben M6', a)).toEqual(['garten', 'werkzeug']);
    expect(schlageKategorienVorAus('Milch fettarm', a)).toEqual(['essen']);
    expect(schlageKategorienVorAus('Xyz', a)).toEqual([]);
    expect(schlageKategorienVorAus('Schrauben', a, 'garten')).toEqual(['werkzeug']);
  });
});

describe('Kategorie-Zusatz', () => {
  it('«etc.» als Vorgabe, eigener Text oder leer', async () => {
    const { kategorieText } = await import('./kategorien');
    expect(kategorieText({ name: 'Backwaren, Teigwaren, Reis' })).toBe('Backwaren, Teigwaren, Reis etc.');
    expect(kategorieText({ name: 'Backwaren', zusatz: 'usw.' })).toBe('Backwaren usw.');
    expect(kategorieText({ name: 'Backwaren', zusatz: '' })).toBe('Backwaren');
    expect(kategorieText({ name: 'Backwaren', zusatz: '  ' })).toBe('Backwaren');
  });
});

describe('Gruppenfarbe', () => {
  it('die Farbe der Oberkategorie gilt für alle Kategorien, auch neue und verschobene', async () => {
    const { ButlerDB } = await import('./db');
    const { ersterStart } = await import('./seed');
    const { ladeKategorien, aendereOberkategorie, legeKategorieAn, aendereKategorie } = await import('./kategorien');
    const db = new ButlerDB('test-' + crypto.randomUUID());
    await ersterStart(db);
    const k = await ladeKategorien(db);
    const o1 = k.ober[0]!;
    const o2 = k.ober[1]!;
    await aendereOberkategorie(db, o1.id, { farbe: '200' });
    const nach = await ladeKategorien(db);
    expect(nach.kategorien.filter((x) => x.oberkategorieId === o1.id).every((x) => x.farbe === '200')).toBe(true);
    const neu = await legeKategorieAn(db, 'Testkategorie', o1.id, '10');
    expect(neu.farbe).toBe('200');
    const fremd = nach.kategorien.find((x) => x.oberkategorieId === o2.id && x.name !== 'Ohne Kategorie')!;
    await aendereKategorie(db, fremd.id, { oberkategorieId: o1.id });
    expect((await ladeKategorien(db)).kategorien.find((x) => x.id === fremd.id)!.farbe).toBe('200');
    // eigene Farbe ändern geht nicht, wenn die Gruppe eine hat
    await aendereKategorie(db, neu.id, { farbe: '90' });
    expect((await ladeKategorien(db)).kategorien.find((x) => x.id === neu.id)!.farbe).toBe('200');
    await aendereOberkategorie(db, o1.id, { name: 'Neue Gruppe' });
    expect((await ladeKategorien(db)).ober.find((x) => x.id === o1.id)!.name).toBe('Neue Gruppe');
  });
});

describe('Gruppen anlegen und löschen', () => {
  it('neue Gruppe, Umbenennen, nur leere Gruppen löschen, Reihenfolge', async () => {
    const { ButlerDB } = await import('./db');
    const { ersterStart } = await import('./seed');
    const k = await import('./kategorien');
    const db = new ButlerDB('test-' + crypto.randomUUID());
    await ersterStart(db);
    const neu = await k.legeOberkategorieAn(db, 'Tiere', '200');
    expect(neu.farbe).toBe('200');
    await expect(k.legeOberkategorieAn(db, 'tiere', null)).rejects.toThrow('gibt es schon');
    const vorher = (await k.ladeKategorien(db)).ober.map((o) => o.name);
    expect(vorher[vorher.length - 1]).toBe('Sonstiges');
    expect(vorher).toContain('Tiere');
    const kat = await k.legeKategorieAn(db, 'Hunde', neu.id, '10');
    expect(kat.farbe).toBe('200');
    await expect(k.loescheOberkategorie(db, neu.id)).rejects.toThrow('noch 1 Kategorie');
    await k.loescheKategorie(db, kat.id);
    await k.loescheOberkategorie(db, neu.id);
    expect((await k.ladeKategorien(db)).ober.map((o) => o.name)).not.toContain('Tiere');
    const ids = (await k.ladeKategorien(db)).ober.filter((o) => o.name !== 'Sonstiges').map((o) => o.id).reverse();
    await k.setzeOberReihenfolge(db, ids);
    expect((await k.ladeKategorien(db)).ober[0]!.id).toBe(ids[0]);
  });
});

describe('Gruppenfarben vorschlagen', () => {
  it('jede Gruppe ohne Farbe bekommt eine eigene, bestehende bleibt', async () => {
    const { ButlerDB } = await import('./db');
    const { ersterStart } = await import('./seed');
    const k = await import('./kategorien');
    const db = new ButlerDB('test-' + crypto.randomUUID());
    await ersterStart(db);
    const vor = await k.ladeKategorien(db);
    await k.aendereOberkategorie(db, vor.ober[0]!.id, { farbe: '10' });
    const n = await k.schlageGruppenfarbenVor(db);
    expect(n).toBe(vor.ober.length - 1);
    const nach = await k.ladeKategorien(db);
    expect(nach.ober[0]!.farbe).toBe('10');
    const farben = nach.ober.map((o) => o.farbe);
    expect(farben.every((f) => !!f)).toBe(true);
    expect(new Set(farben).size).toBe(farben.length);
    for (const o of nach.ober) expect(nach.kategorien.filter((x) => x.oberkategorieId === o.id).every((x) => x.farbe === o.farbe)).toBe(true);
    expect(await k.schlageGruppenfarbenVor(db)).toBe(0);
  });
});
