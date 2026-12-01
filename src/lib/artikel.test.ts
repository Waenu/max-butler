import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  fuegeZuRubrikHinzu,
  ladeListenInhalt,
  ladeListenUebersicht,
  ladeRubrikZeilen,
  ladeVorkommen,
  ladeSuchArtikel,
  legeArtikelAn,
  legeArtikelUeberallAn,
  ordneListeZu,
  setzeStatus,
  zaehleBenoetigtProRubrik,
} from './artikel';
import { ButlerDB, holeMeta, setzeMeta } from './db';
import { gruppiereKategorien, ladeKategorien, OHNE_KATEGORIE, STANDARD_KATEGORIEN } from './kategorien';
import { ladeListen, legeListeAn } from './listen';
import { META } from './meta';
import { ladeRubriken } from './rubriken';
import { ersterStart } from './seed';

async function aufgebaut() {
  const db = new ButlerDB('test-' + crypto.randomUUID());
  await ersterStart(db);
  const rubriken = await ladeRubriken(db);
  const shoppen = rubriken[0]!;
  const reisen = rubriken[1]!;
  const migros = await legeListeAn(db, shoppen.id, 'migros');
  const coop = await legeListeAn(db, shoppen.id, 'coop');
  const kat = (await ladeKategorien(db)).kategorien;
  const kategorieId = kat.find((k) => k.name.startsWith('Milchprodukte'))!.id;
  return { db, shoppen, reisen, migros, coop, kategorieId };
}

describe('Startkategorien', () => {
  it('legt Ober- und Unterkategorien einmal an, in fester Reihenfolge', async () => {
    const db = new ButlerDB('test-' + crypto.randomUUID());
    await ersterStart(db);
    await ersterStart(db);
    const { ober, kategorien } = await ladeKategorien(db);
    expect(ober.map((o) => o.name)).toEqual(['Lebensmittel', 'Haushalt & Pflege', 'Garten & Baumarkt', 'Sonstiges']);
    expect(kategorien).toHaveLength(STANDARD_KATEGORIEN.reduce((n, o) => n + o.kategorien.length, 0));
    expect(kategorien.some((k) => k.name === OHNE_KATEGORIE)).toBe(true);
    expect(kategorien.every((k) => /^\d+$/.test(k.farbe))).toBe(true);
    const gruppen = gruppiereKategorien(ober, kategorien);
    expect(gruppen[0]?.kategorien[0]?.name).toBe('Backwaren, Teigwaren, Reis');
  });

  it('bestehende Installation (nur Version 0.1.0.0) bekommt die Kategorien nachgeliefert', async () => {
    const db = new ButlerDB('test-' + crypto.randomUUID());
    await setzeMeta(db, META.seed, 1);
    await ersterStart(db);
    expect((await ladeKategorien(db)).kategorien.length).toBeGreaterThan(10);
    expect(await db.rubriken.count()).toBe(0); // Startrubriken werden nicht doppelt angelegt
    expect(await holeMeta(db, META.kategorien)).toBe(1);
  });
});

describe('Listen', () => {
  it('normalisiert, lehnt Doppelte ab und hält die Reihenfolge', async () => {
    const { db, shoppen, reisen } = await aufgebaut();
    await legeListeAn(db, shoppen.id, 'landi & volg');
    await expect(legeListeAn(db, shoppen.id, 'MIGROS')).rejects.toThrow('schon');
    await expect(legeListeAn(db, shoppen.id, '  ')).rejects.toThrow('Namen');
    await legeListeAn(db, reisen.id, 'Migros'); // gleicher Name in anderer Rubrik ist erlaubt
    expect((await ladeListen(db, shoppen.id)).map((l) => l.name)).toEqual(['Migros', 'Coop', 'Landi & volg']);
  });
});

describe('legeArtikelAn', () => {
  it('legt Artikel, Status, Zuordnung, Anforderung und Verlauf an', async () => {
    const { db, shoppen, migros, coop, kategorieId } = await aufgebaut();
    const a = await legeArtikelAn(db, { name: 'milch', anzahl: 2, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id, coop.id] });
    expect(a.name).toBe('Milch');
    expect(a.nameNorm).toBe('milch');
    const inhalt = await ladeListenInhalt(db, shoppen.id, coop.id);
    expect(inhalt).toHaveLength(1);
    expect(inhalt[0]?.zeile).toMatchObject({ status: 'benoetigt', anzahl: 2 });
    expect(await db.anforderungen.count()).toBe(1);
    expect(await db.verlauf.count()).toBe(1);
  });

  it('prüft die Pflichtfelder', async () => {
    const { db, shoppen, reisen, migros, kategorieId } = await aufgebaut();
    const ok = { name: 'Butter', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] };
    await expect(legeArtikelAn(db, { ...ok, name: '  ' })).rejects.toThrow('Namen');
    await expect(legeArtikelAn(db, { ...ok, anzahl: 0 })).rejects.toThrow('Anzahl');
    await expect(legeArtikelAn(db, { ...ok, kategorieId: '' })).rejects.toThrow('Kategorie');
    await expect(legeArtikelAn(db, { ...ok, kategorieId: 'gibt-es-nicht' })).rejects.toThrow('Kategorie');
    await expect(legeArtikelAn(db, { ...ok, listenIds: [] })).rejects.toThrow('Mindestens');
    await expect(legeArtikelAn(db, { ...ok, rubrikId: reisen.id })).rejects.toThrow('Ungültig');
    expect(await db.artikel.count()).toBe(0);
    await legeArtikelAn(db, ok);
    await expect(legeArtikelAn(db, { ...ok, name: 'BUTTER' })).rejects.toThrow('schon');
    expect(await db.artikel.count()).toBe(1);
  });
});

describe('legeArtikelUeberallAn', () => {
  it('legt einen Artikel einmal an und ordnet ihn in mehreren Rubriken zu', async () => {
    const { db, shoppen, reisen, migros, kategorieId } = await aufgebaut();
    const adelboden = await legeListeAn(db, reisen.id, 'Adelboden');
    const a = await legeArtikelUeberallAn(db, {
      name: 'milch',
      anzahl: 1,
      einheitId: null,
      kategorieId,
      ziele: [
        { rubrikId: shoppen.id, listenIds: [migros.id] },
        { rubrikId: reisen.id, listenIds: [adelboden.id] },
      ],
    });
    expect(await db.artikel.count()).toBe(1);
    expect(await db.artikelRubriken.where('artikelId').equals(a.id).count()).toBe(2);
    expect(await ladeListenInhalt(db, shoppen.id, migros.id)).toHaveLength(1);
    expect(await ladeListenInhalt(db, reisen.id, adelboden.id)).toHaveLength(1);
    expect((await ladeVorkommen(db, a.id)).map((v) => v.rubrik.id).sort()).toEqual([shoppen.id, reisen.id].sort());
  });

  it('verlangt mindestens eine Liste und prüft die Zuordnung zur Rubrik', async () => {
    const { db, shoppen, reisen, migros, kategorieId } = await aufgebaut();
    const ok = { name: 'Butter', anzahl: 1, einheitId: null, kategorieId };
    await expect(legeArtikelUeberallAn(db, { ...ok, ziele: [] })).rejects.toThrow('Mindestens');
    await expect(legeArtikelUeberallAn(db, { ...ok, ziele: [{ rubrikId: shoppen.id, listenIds: [] }] })).rejects.toThrow('Mindestens');
    await expect(legeArtikelUeberallAn(db, { ...ok, ziele: [{ rubrikId: reisen.id, listenIds: [migros.id] }] })).rejects.toThrow('Ungültig');
    expect(await db.artikel.count()).toBe(0);
  });
});

describe('setzeStatus', () => {
  it('Abhaken gilt für alle Läden, die Zuordnung bleibt, Rückgängig stellt her', async () => {
    const { db, shoppen, migros, coop, kategorieId } = await aufgebaut();
    const mehl = await legeArtikelAn(db, { name: 'Mehl', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id, coop.id] });
    await setzeStatus(db, shoppen.id, mehl.id, 'vorhanden', 'lokal', undefined, coop.id);
    for (const l of [migros, coop]) {
      expect((await ladeListenInhalt(db, shoppen.id, l.id))[0]?.zeile.status).toBe('vorhanden');
    }
    const zeile = (await ladeRubrikZeilen(db, shoppen.id)).get(mehl.id);
    expect(zeile?.zuletztGekauftVon).toBe('lokal');
    expect(await db.anforderungen.count()).toBe(0);
    expect((await ladeListenInhalt(db, shoppen.id, migros.id))).toHaveLength(1); // Zuordnung bleibt

    await setzeStatus(db, shoppen.id, mehl.id, 'benoetigt', 'lokal', 'rueckgaengig');
    expect((await ladeListenInhalt(db, shoppen.id, coop.id))[0]?.zeile.status).toBe('benoetigt');
    expect(await db.anforderungen.count()).toBe(1);
    const aktionen = (await db.verlauf.toArray()).map((v) => v.aktion).sort();
    expect(aktionen).toEqual(['benoetigt', 'gekauft', 'rueckgaengig']);
  });

  it('meldet einen Artikel ohne Eintrag in der Rubrik', async () => {
    const { db, reisen, migros, shoppen, kategorieId } = await aufgebaut();
    const a = await legeArtikelAn(db, { name: 'Salz', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    await expect(setzeStatus(db, reisen.id, a.id, 'vorhanden')).rejects.toThrow('nicht zu dieser Rubrik');
  });
});

describe('Rubriken und Zuordnung', () => {
  it('Zahnpasta in Reisen und Einkauf hat zwei unabhängige Status', async () => {
    const { db, shoppen, reisen, migros, kategorieId } = await aufgebaut();
    const koffer = await legeListeAn(db, reisen.id, 'Adelboden');
    const z = await legeArtikelAn(db, { name: 'Zahnpasta', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    await fuegeZuRubrikHinzu(db, z.id, reisen.id, [koffer.id]);
    await expect(fuegeZuRubrikHinzu(db, z.id, reisen.id, [koffer.id])).rejects.toThrow('schon');
    await setzeStatus(db, reisen.id, z.id, 'vorhanden'); // eingepackt
    expect((await ladeListenInhalt(db, shoppen.id, migros.id))[0]?.zeile.status).toBe('benoetigt');
    expect((await ladeListenInhalt(db, reisen.id, koffer.id))[0]?.zeile.status).toBe('vorhanden');
  });

  it('ladeVorkommen zeigt je Rubrik Status und Listen, in fester Reihenfolge', async () => {
    const { db, shoppen, reisen, migros, coop, kategorieId } = await aufgebaut();
    const koffer = await legeListeAn(db, reisen.id, 'Ferien');
    const z = await legeArtikelAn(db, { name: 'Zahnpasta', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [coop.id, migros.id] });
    await fuegeZuRubrikHinzu(db, z.id, reisen.id, [koffer.id]);
    await setzeStatus(db, shoppen.id, z.id, 'vorhanden');
    const v = await ladeVorkommen(db, z.id);
    expect(v.map((x) => x.rubrik.name)).toEqual(['Shoppen', 'Reisen']);
    expect(v.map((x) => x.zeile.status)).toEqual(['vorhanden', 'benoetigt']);
    expect(v[0]?.listen.map((l) => l.name)).toEqual(['Coop', 'Migros']);
    expect(v[1]?.listen.map((l) => l.name)).toEqual(['Ferien']);
    const andere = await legeArtikelAn(db, { name: 'Salz', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    expect((await ladeVorkommen(db, andere.id)).map((x) => x.rubrik.name)).toEqual(['Shoppen']);
  });

  it('ordneListeZu ist doppelt aufgerufen harmlos und prüft die Rubrik', async () => {
    const { db, shoppen, reisen, migros, coop, kategorieId } = await aufgebaut();
    const koffer = await legeListeAn(db, reisen.id, 'Picknick');
    const a = await legeArtikelAn(db, { name: 'Brot', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    await ordneListeZu(db, a.id, shoppen.id, coop.id);
    await ordneListeZu(db, a.id, shoppen.id, coop.id);
    expect(await db.artikelListen.count()).toBe(2);
    await expect(ordneListeZu(db, a.id, shoppen.id, koffer.id)).rejects.toThrow('Ungültig');
  });
});

describe('Übersicht, Zähler, Suche', () => {
  it('zählt, was auf der Liste steht, und zeigt die ersten Namen', async () => {
    const { db, shoppen, migros, coop, kategorieId } = await aufgebaut();
    for (const n of ['Zucker', 'Äpfel', 'Butter', 'Eier']) {
      await legeArtikelAn(db, { name: n, anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    }
    const salz = await legeArtikelAn(db, { name: 'Salz', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [coop.id] });
    await setzeStatus(db, shoppen.id, salz.id, 'vorhanden');
    const u = await ladeListenUebersicht(db, shoppen.id);
    expect(u.map((x) => [x.liste.name, x.anzahl])).toEqual([['Migros', 4], ['Coop', 0]]);
    expect(u[0]?.vorschau).toEqual(['Äpfel', 'Butter', 'Eier']);
    expect(await zaehleBenoetigtProRubrik(db)).toEqual({ [shoppen.id]: 4 });
  });

  it('Häufigkeit und letzte Benutzung stammen aus dem Verlauf', async () => {
    const { db, shoppen, migros, kategorieId } = await aufgebaut();
    const a = await legeArtikelAn(db, { name: 'Brot', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    await legeArtikelAn(db, { name: 'Butter', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    await setzeStatus(db, shoppen.id, a.id, 'vorhanden');
    await setzeStatus(db, shoppen.id, a.id, 'benoetigt');
    const such = await ladeSuchArtikel(db);
    expect(such.find((s) => s.name === 'Brot')?.haeufigkeit).toBe(3);
    expect(such.find((s) => s.name === 'Butter')?.haeufigkeit).toBe(1);
    expect(such.find((s) => s.name === 'Brot')?.zuletzt).toBeGreaterThan(0);
  });
});
