import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { erstelleSicherung, pruefeSicherung, sicherungsDateiname, spieleSicherungEin } from './backup';
import { ButlerDB, holeMeta, setzeMeta } from './db';
import { aendereRubrik, ladeRubriken, legeRubrikAn, loescheRubrik, setzeReihenfolge, stelleRubrikWiederHer, VORLAGEN, zaehleRubrikInhalt } from './rubriken';
import { ersterStart, META } from './seed';

const neueDb = () => new ButlerDB('test-' + crypto.randomUUID());

describe('ersterStart', () => {
  it('legt Einheiten und die drei Startrubriken an', async () => {
    const db = neueDb();
    await ersterStart(db);
    const rubriken = await ladeRubriken(db);
    expect(rubriken.map((r) => r.name)).toEqual(['Shoppen', 'Reisen', 'ToDo']);
    expect(rubriken[0]).toMatchObject({ bezeichnungBenoetigt: 'Einkaufsliste', bezeichnungVorhanden: 'Sortiment', bezeichnungListe: 'Läden' });
    expect(await db.einheiten.count()).toBe(8);
    expect(await holeMeta(db, META.seed)).toBe(1);
  });

  it('ändert beim zweiten Aufruf nichts', async () => {
    const db = neueDb();
    await ersterStart(db);
    await ersterStart(db);
    expect(await db.rubriken.count()).toBe(3);
    expect(await db.einheiten.count()).toBe(8);
  });
});

describe('legeRubrikAn', () => {
  it('normalisiert den Namen und übernimmt die Bezeichnungen der Vorlage', async () => {
    const db = neueDb();
    const r = await legeRubrikAn(db, '  camping ', 'lager');
    expect(r.name).toBe('Camping');
    expect(r).toMatchObject({ bezeichnungBenoetigt: 'Nachkaufen', bezeichnungVorhanden: 'Bestand', bezeichnungListe: 'Lager', symbol: 'box', geloeschtAm: null });
    expect(r.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('lehnt leere und doppelte Namen ab (auch mit anderer Schreibweise)', async () => {
    const db = neueDb();
    await legeRubrikAn(db, 'Garten', 'leer');
    await expect(legeRubrikAn(db, '   ', 'leer')).rejects.toThrow('Namen');
    await expect(legeRubrikAn(db, 'GARTEN', 'todo')).rejects.toThrow('schon');
  });

  it('ignoriert Rubriken im Papierkorb beim Prüfen auf doppelte Namen', async () => {
    const db = neueDb();
    const r = await legeRubrikAn(db, 'Alt', 'leer');
    await db.rubriken.update(r.id, { geloeschtAm: new Date().toISOString() });
    expect(await ladeRubriken(db)).toHaveLength(0);
    await expect(legeRubrikAn(db, 'Alt', 'leer')).resolves.toMatchObject({ name: 'Alt' });
  });

  it('vergibt fortlaufende Positionen, auch wenn alles im selben Moment entsteht', async () => {
    const db = neueDb();
    await ersterStart(db);
    const neu = await legeRubrikAn(db, 'Camping', 'lager');
    const alle = await ladeRubriken(db);
    expect(alle.map((r) => r.position)).toEqual([0, 1, 2, 3]);
    expect(alle[3]?.id).toBe(neu.id);
  });

  it('kennt alle sieben Vorlagen mit eindeutiger ID', () => {
    expect(VORLAGEN.map((v) => v.id)).toEqual(['shoppen', 'reisen', 'todo', 'lager', 'ruest', 'abos', 'leer']);
  });
});

describe('Sicherung', () => {
  it('Rundlauf: exportieren, leeren, einspielen ergibt dieselben Daten', async () => {
    const db = neueDb();
    await ersterStart(db);
    await legeRubrikAn(db, 'Camping', 'lager');
    await setzeMeta(db, META.name, 'Test');
    const s = await erstelleSicherung(db, '0.1.0.0');
    expect(s.app).toBe('max-butler');
    expect(s.tabellen.rubriken).toHaveLength(4);

    const json = JSON.parse(JSON.stringify(s));
    const db2 = neueDb();
    await ersterStart(db2); // andere Daten, werden ersetzt
    await legeRubrikAn(db2, 'Wird ersetzt', 'leer');
    const r = await spieleSicherungEin(db2, json);
    expect(r.zeilen).toBeGreaterThan(10);
    expect((await ladeRubriken(db2)).map((x) => x.name)).toEqual(['Shoppen', 'Reisen', 'ToDo', 'Camping']);
    expect(await holeMeta(db2, META.name)).toBe('Test');
  });

  it('lehnt falsche, neuere und kaputte Dateien ab und ändert dabei nichts', async () => {
    const db = neueDb();
    await ersterStart(db);
    await expect(spieleSicherungEin(db, { foo: 1 })).rejects.toThrow('keine Sicherung');
    await expect(spieleSicherungEin(db, 'text')).rejects.toThrow('keine Sicherung');
    await expect(spieleSicherungEin(db, { app: 'max-butler', format: 99, tabellen: {} })).rejects.toThrow('neueren');
    await expect(spieleSicherungEin(db, { app: 'max-butler', format: 1 })).rejects.toThrow('keine Daten');
    await expect(spieleSicherungEin(db, { app: 'max-butler', format: 1, tabellen: { rubriken: [{ name: 'ohne id' }] } })).rejects.toThrow('ungültige');
    await expect(spieleSicherungEin(db, { app: 'max-butler', format: 1, tabellen: { rubriken: 'kaputt' } })).rejects.toThrow('beschädigt');
    expect(await db.rubriken.count()).toBe(3);
  });

  it('pruefeSicherung akzeptiert eine Sicherung ohne optionale Tabellen', () => {
    expect(pruefeSicherung({ app: 'max-butler', format: 1, tabellen: {} }).version).toBe('?');
  });

  it('Dateiname enthält das Datum', () => {
    expect(sicherungsDateiname(new Date('2026-12-01T10:00:00Z'))).toBe('max-butler-sicherung-2026-12-01.json');
  });
});

describe('Rubrik bearbeiten und löschen', () => {
  it('benennt um, ändert die Farbe und hält den Namen eindeutig', async () => {
    const db = neueDb();
    await ersterStart(db);
    const [shoppen, reisen] = await ladeRubriken(db);
    await aendereRubrik(db, shoppen!.id, { name: 'einkaufen', farbe: '350' });
    expect((await ladeRubriken(db)).find((r) => r.id === shoppen!.id)).toMatchObject({ name: 'Einkaufen', farbe: '350' });
    await expect(aendereRubrik(db, reisen!.id, { name: 'EINKAUFEN' })).rejects.toThrow('schon');
    await expect(aendereRubrik(db, reisen!.id, { name: '  ' })).rejects.toThrow('Namen');
    await expect(aendereRubrik(db, reisen!.id, { farbe: '999' })).rejects.toThrow('Farbe');
    await aendereRubrik(db, reisen!.id, { name: 'Reisen' });
  });

  it('löscht weich, lässt sich zurückholen und zählt den Inhalt', async () => {
    const db = neueDb();
    await ersterStart(db);
    const [, reisen] = await ladeRubriken(db);
    expect(await zaehleRubrikInhalt(db, reisen!.id)).toEqual({ listen: 0, artikel: 0 });
    await loescheRubrik(db, reisen!.id);
    expect((await ladeRubriken(db)).map((r) => r.name)).toEqual(['Shoppen', 'ToDo']);
    expect(await db.rubriken.count()).toBe(3);
    await expect(loescheRubrik(db, reisen!.id)).rejects.toThrow('gibt es nicht');
    await stelleRubrikWiederHer(db, reisen!.id);
    expect((await ladeRubriken(db)).map((r) => r.name)).toEqual(['Shoppen', 'Reisen', 'ToDo']);
  });

  it('holt eine Rubrik nicht zurück, wenn der Name inzwischen vergeben ist', async () => {
    const db = neueDb();
    await ersterStart(db);
    const [, reisen] = await ladeRubriken(db);
    await loescheRubrik(db, reisen!.id);
    await legeRubrikAn(db, 'Reisen', 'reisen');
    await expect(stelleRubrikWiederHer(db, reisen!.id)).rejects.toThrow('schon');
  });
});

describe('setzeReihenfolge', () => {
  it('speichert die neue Reihenfolge der Kacheln', async () => {
    const db = neueDb();
    await ersterStart(db);
    const [a, b, c] = await ladeRubriken(db);
    await setzeReihenfolge(db, [c!.id, a!.id, b!.id]);
    expect((await ladeRubriken(db)).map((r) => r.name)).toEqual(['ToDo', 'Shoppen', 'Reisen']);
  });

  it('lehnt unvollständige oder doppelte Listen ab', async () => {
    const db = neueDb();
    await ersterStart(db);
    const [a, b] = await ladeRubriken(db);
    await expect(setzeReihenfolge(db, [a!.id, b!.id])).rejects.toThrow('Reihenfolge');
    await expect(setzeReihenfolge(db, [a!.id, a!.id, b!.id])).rejects.toThrow('Reihenfolge');
    expect((await ladeRubriken(db)).map((r) => r.name)).toEqual(['Shoppen', 'Reisen', 'ToDo']);
  });
});
