import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { legeArtikelAn } from './artikel';
import { exportiereArtikelCsv, fuehreImportAus, pruefeImport } from './artikelCsv';
import { ButlerDB } from './db';
import { ladeKategorien } from './kategorien';
import { legeListeAn } from './listen';
import { ladeRubriken } from './rubriken';
import { ersterStart } from './seed';

async function aufgebaut() {
  const db = new ButlerDB('test-' + crypto.randomUUID());
  await ersterStart(db);
  const rubriken = await ladeRubriken(db);
  const shoppen = rubriken[0]!;
  const coop = await legeListeAn(db, shoppen.id, 'Coop');
  const migros = await legeListeAn(db, shoppen.id, 'Migros');
  const kategorie = (await ladeKategorien(db)).kategorien[0]!;
  const a = await legeArtikelAn(db, { name: 'Schraube 5x60', anzahl: 2, einheitId: null, kategorieId: kategorie.id, rubrikId: shoppen.id, listenIds: [coop.id, migros.id] });
  return { db, shoppen, rubriken, coop, migros, kategorie, a };
}

describe('Artikel-CSV', () => {
  it('Export: eine Zeile pro Artikel, Mehrfachwerte mit Semikolon', async () => {
    const { db, shoppen, kategorie } = await aufgebaut();
    const { text, anzahl } = await exportiereArtikelCsv(db);
    expect(anzahl).toBe(1);
    expect(text).toContain('Name;Kategorie;Einheit;Priorität;Notiz;Rubriken;Läden;Status;Anzahl;Preise');
    expect(text).toContain('Schraube 5x60');
    expect(text).toContain(kategorie.name);
    expect(text).toContain(shoppen.name);
    expect(text).toContain('"Coop; Migros"');
  });

  it('Import des eigenen Exports ändert nichts', async () => {
    const { db } = await aufgebaut();
    const { text } = await exportiereArtikelCsv(db);
    const plan = await pruefeImport(db, text);
    expect(plan.probleme).toEqual([]);
    expect(plan.zaehler).toMatchObject({ neu: 0, geaendert: 0, unveraendert: 1, nichtUebernommen: 0 });
  });

  it('Änderung, neuer Artikel, Laden weg, Rückgängig', async () => {
    const { db, shoppen, kategorie, a } = await aufgebaut();
    const csv = [
      'Name;Kategorie;Rubriken;Läden;Status;Anzahl;Preise',
      `Schraube 5x60;;;Coop;vorhanden;7,5;Coop=1.20`,
      `Mutter M8;${kategorie.name};${shoppen.name};Coop;;;`,
      `Unbekannt;Gibtsnicht;${shoppen.name};Coop;;;`,
      `mutter m8;${kategorie.name};${shoppen.name};Coop;;;`,
    ].join('\r\n');
    const plan = await pruefeImport(db, csv);
    expect(plan.zaehler).toMatchObject({ neu: 1, geaendert: 1, nichtUebernommen: 2 });
    expect(plan.wegfallArtikel).toBe(1);
    expect(plan.probleme.map((p) => p.zeile).sort()).toEqual([4, 5]);
    const rueckgaengig = await fuehreImportAus(db, plan);
    const zeile = await db.artikelRubriken.where('artikelId').equals(a.id).first();
    expect(zeile?.status).toBe('vorhanden');
    expect(zeile?.anzahl).toBe(7.5);
    const mutter = await db.artikel.where('nameNorm').equals('mutter m8').first();
    expect(mutter).toBeTruthy();
    expect((await db.artikelListen.where('artikelId').equals(a.id).toArray()).filter((v) => v.geloeschtAm === null)).toHaveLength(1);
    await rueckgaengig();
    const z2 = await db.artikelRubriken.where('artikelId').equals(a.id).first();
    expect(z2?.status).toBe('benoetigt');
    expect(z2?.anzahl).toBe(2);
    expect((await db.artikelListen.where('artikelId').equals(a.id).toArray()).filter((v) => v.geloeschtAm === null)).toHaveLength(2);
    expect((await db.artikel.get(mutter!.id))?.geloeschtAm).not.toBeNull();
  });

  it('Neuer Laden nur mit Schalter', async () => {
    const { db, shoppen, kategorie } = await aufgebaut();
    const csv = `Name;Kategorie;Rubriken;Läden\r\nDübel;${kategorie.name};${shoppen.name};Hornbach`;
    const ohne = await pruefeImport(db, csv);
    expect(ohne.zaehler.nichtUebernommen).toBe(1);
    const mit = await pruefeImport(db, csv, { neueLaeden: true });
    expect(mit.zaehler.neu).toBe(1);
    expect(mit.unbekannteLaeden[0]).toMatchObject({ name: 'Hornbach' });
    await fuehreImportAus(db, mit);
    expect((await db.listen.toArray()).some((l) => l.name === 'Hornbach')).toBe(true);
  });
});

describe('Artikel-CSV ohne Rubrikspalte', () => {
  it('Anzahl allein ändert die Rubriken, in denen der Artikel steht', async () => {
    const { db, a } = await aufgebaut();
    const plan = await pruefeImport(db, 'Name;Anzahl\r\nSchraube 5x60;9');
    expect(plan.zaehler).toMatchObject({ geaendert: 1, unveraendert: 0 });
    await fuehreImportAus(db, plan);
    expect((await db.artikelRubriken.where('artikelId').equals(a.id).first())?.anzahl).toBe(9);
  });
});
