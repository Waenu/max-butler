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
  aendereArtikelFeld,
  vergleichePreise,
  loescheArtikel,
  setzePreis,
  setzeStatusMehrere,
  speichereArtikel,
  stelleArtikelWiederHer,
  ordneListeZu,
  setzeStatus,
  zaehleBenoetigtProRubrik,
} from './artikel';
import { erstelleSicherung } from './backup';
import { entferneFoto, fotoStatistik, ladeFotoBlob, loescheAlleFotos, speichereFoto, zielGroesse } from './fotos';
import { ButlerDB, holeMeta, setzeMeta } from './db';
import {
  aendereKategorie,
  gruppiereKategorien,
  ladeKategorieReihenfolge,
  ordneTeilmenge,
  setzeKategorieReihenfolge,
  wendeReihenfolgeAn,
  ladeKategorieBeispiele,
  ladeKategorien,
  legeKategorieAn,
  loescheKategorie,
  OHNE_KATEGORIE,
  setzeKategorienReihenfolge,
  STANDARD_KATEGORIEN,
  stelleKategorieWiederHer,
  zaehleKategorieArtikel,
} from './kategorien';
import { aendereListe, loescheListe, stelleListeWiederHer, zaehleListeInhalt, ladeListen, ladeListenGeordnet, ladeSortierung, legeListeAn, naechsteSortierung, pinneListe, setzeListenReihenfolge, setzeSortierung, verschiebeListe, verschiebeListeZurueck } from './listen';
import { holeSchrift, SCHRIFTEN, schriftVariablen } from './schriften';
import { META } from './meta';
import { aendereRubrik, bestellungenName, STANDARD_BESTELLUNGEN, ALLE_FARBEN, belegteFarben, ersteFreieFarbe, istBekannteFarbe, ladeRubriken, legeRubrikAn, VORLAGEN, warenkorbName } from './rubriken';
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
  it('normalisiert, lehnt Doppelte ab und ordnet ohne Benutzung alphabetisch', async () => {
    const { db, shoppen, reisen } = await aufgebaut();
    await legeListeAn(db, shoppen.id, 'landi & volg');
    await expect(legeListeAn(db, shoppen.id, 'MIGROS')).rejects.toThrow('schon');
    await expect(legeListeAn(db, shoppen.id, '  ')).rejects.toThrow('Namen');
    await legeListeAn(db, reisen.id, 'Migros'); // gleicher Name in anderer Rubrik ist erlaubt
    expect((await ladeListen(db, shoppen.id)).map((l) => l.name)).toEqual(['Coop', 'Landi & volg', 'Migros']);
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

describe('speichereArtikel', () => {
  async function basisFall() {
    const f = await aufgebaut();
    const coop = f.coop;
    const adelboden = await legeListeAn(f.db, f.reisen.id, 'Adelboden');
    const a = await legeArtikelAn(f.db, { name: 'Mehl', anzahl: 1, einheitId: null, kategorieId: f.kategorieId, rubrikId: f.shoppen.id, listenIds: [f.migros.id] });
    const aenderung = (p: Partial<Parameters<typeof speichereArtikel>[3]> = {}) => ({
      name: 'Mehl',
      kategorieId: f.kategorieId,
      prioritaet: 0,
      notiz: '',
      anzahl: 1,
      einheitId: null,
      ziele: [
        { rubrikId: f.shoppen.id, listenIds: [f.migros.id] },
        { rubrikId: f.reisen.id, listenIds: [] },
      ],
      ...p,
    });
    return { ...f, coop, adelboden, a, aenderung };
  }

  it('ändert Name, Priorität, Notiz und Menge', async () => {
    const { db, shoppen, a, aenderung } = await basisFall();
    await speichereArtikel(db, a.id, shoppen.id, aenderung({ name: 'weissmehl', prioritaet: 3, notiz: ' Typ 550 ', anzahl: 2.5 }));
    const neu = await db.artikel.get(a.id);
    expect(neu).toMatchObject({ name: 'Weissmehl', nameNorm: 'weissmehl', prioritaet: 3, notiz: 'Typ 550' });
    const zeilen = await ladeRubrikZeilen(db, shoppen.id);
    expect(zeilen.get(a.id)?.anzahl).toBe(2.5);
  });

  it('ordnet Läden zu und entfernt sie, auch über Rubriken hinweg', async () => {
    const { db, shoppen, reisen, migros, coop, adelboden, a, aenderung } = await basisFall();
    await speichereArtikel(db, a.id, shoppen.id, aenderung({ ziele: [{ rubrikId: shoppen.id, listenIds: [migros.id, coop.id] }, { rubrikId: reisen.id, listenIds: [adelboden.id] }] }));
    expect((await ladeVorkommen(db, a.id)).map((v) => v.rubrik.name).sort()).toEqual(['Reisen', 'Shoppen']);
    expect((await ladeListenInhalt(db, shoppen.id, coop.id)).length).toBe(1);
    // aus Shoppen ganz raus, nur noch Reisen
    await speichereArtikel(db, a.id, shoppen.id, aenderung({ ziele: [{ rubrikId: shoppen.id, listenIds: [] }, { rubrikId: reisen.id, listenIds: [adelboden.id] }] }));
    expect((await ladeVorkommen(db, a.id)).map((v) => v.rubrik.name)).toEqual(['Reisen']);
    expect((await ladeListenInhalt(db, shoppen.id, migros.id)).length).toBe(0);
    // wieder in Shoppen aufnehmen: keine doppelten Zeilen
    await speichereArtikel(db, a.id, shoppen.id, aenderung({ ziele: [{ rubrikId: shoppen.id, listenIds: [coop.id] }, { rubrikId: reisen.id, listenIds: [adelboden.id] }] }));
    expect((await ladeVorkommen(db, a.id)).map((v) => v.rubrik.name).sort()).toEqual(['Reisen', 'Shoppen']);
    expect((await ladeListenInhalt(db, shoppen.id, coop.id)).length).toBe(1);
    expect((await ladeListenInhalt(db, shoppen.id, migros.id)).length).toBe(0);
    expect(await db.artikelRubriken.where('artikelId').equals(a.id).count()).toBe(2);
  });

  it('«In Rubrik» klappt auch nach dem Entfernen wieder (fuegeZuRubrikHinzu belebt die alte Zeile)', async () => {
    const { db, shoppen, reisen, migros, adelboden, a, aenderung } = await basisFall();
    await speichereArtikel(db, a.id, shoppen.id, aenderung({ ziele: [{ rubrikId: shoppen.id, listenIds: [] }, { rubrikId: reisen.id, listenIds: [adelboden.id] }] }));
    await fuegeZuRubrikHinzu(db, a.id, shoppen.id, [migros.id]);
    expect((await ladeListenInhalt(db, shoppen.id, migros.id)).length).toBe(1);
    expect(await db.artikelRubriken.where('artikelId').equals(a.id).count()).toBe(2);
  });

  it('prüft vor dem Schreiben und ändert bei Fehlern nichts', async () => {
    const { db, shoppen, migros, a, aenderung, kategorieId } = await basisFall();
    await legeArtikelAn(db, { name: 'Butter', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    await expect(speichereArtikel(db, a.id, shoppen.id, aenderung({ name: ' ' }))).rejects.toThrow('Namen');
    await expect(speichereArtikel(db, a.id, shoppen.id, aenderung({ name: 'BUTTER' }))).rejects.toThrow('schon');
    await expect(speichereArtikel(db, a.id, shoppen.id, aenderung({ anzahl: 0 }))).rejects.toThrow('Anzahl');
    await expect(speichereArtikel(db, a.id, shoppen.id, aenderung({ kategorieId: 'x' }))).rejects.toThrow('Kategorie');
    await expect(speichereArtikel(db, a.id, shoppen.id, aenderung({ prioritaet: 6 }))).rejects.toThrow('Priorität');
    await expect(speichereArtikel(db, a.id, shoppen.id, aenderung({ ziele: [{ rubrikId: shoppen.id, listenIds: [] }] }))).rejects.toThrow('Mindestens');
    expect((await db.artikel.get(a.id))?.name).toBe('Mehl');
    await speichereArtikel(db, a.id, shoppen.id, aenderung({ name: 'MEHL' }));
  });

  it('löscht weich und holt zurück, wenn der Name frei ist', async () => {
    const { db, shoppen, migros, a, kategorieId } = await basisFall();
    await loescheArtikel(db, a.id);
    expect(await ladeListenInhalt(db, shoppen.id, migros.id)).toHaveLength(0);
    expect((await ladeSuchArtikel(db)).some((x) => x.id === a.id)).toBe(false);
    await stelleArtikelWiederHer(db, a.id);
    expect(await ladeListenInhalt(db, shoppen.id, migros.id)).toHaveLength(1);
    await loescheArtikel(db, a.id);
    await legeArtikelAn(db, { name: 'Mehl', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    await expect(stelleArtikelWiederHer(db, a.id)).rejects.toThrow('schon');
  });
});

describe('Kategorien verwalten', () => {
  it('legt Kategorien an und hält Namen eindeutig', async () => {
    const { db } = await aufgebaut();
    const { ober, kategorien } = await ladeKategorien(db);
    const k = await legeKategorieAn(db, 'konserven', ober[0]!.id, '60');
    expect(k).toMatchObject({ name: 'Konserven', farbe: '60', oberkategorieId: ober[0]!.id });
    expect(k.position).toBeGreaterThan(Math.max(...kategorien.map((x) => x.position)));
    await expect(legeKategorieAn(db, 'KONSERVEN', ober[0]!.id, '60')).rejects.toThrow('schon');
    await expect(legeKategorieAn(db, ' ', ober[0]!.id, '60')).rejects.toThrow('Namen');
    await expect(legeKategorieAn(db, 'Neu', ober[0]!.id, 'rot')).rejects.toThrow('Farbe');
    await expect(legeKategorieAn(db, 'Neu', 'gibtsnicht', '60')).rejects.toThrow('Oberkategorie');
  });

  it('ändert Name, Farbe und Oberkategorie, «Ohne Kategorie» nur die Farbe', async () => {
    const { db } = await aufgebaut();
    const { ober, kategorien } = await ladeKategorien(db);
    const k = kategorien[0]!;
    await aendereKategorie(db, k.id, { name: 'brot & mehl', farbe: '10', oberkategorieId: ober[1]!.id });
    expect((await db.kategorien.get(k.id))).toMatchObject({ name: 'Brot & mehl', farbe: '10', oberkategorieId: ober[1]!.id });
    await expect(aendereKategorie(db, kategorien[1]!.id, { name: 'brot & mehl' })).rejects.toThrow('schon');
    const ohne = kategorien.find((x) => x.name === OHNE_KATEGORIE)!;
    await aendereKategorie(db, ohne.id, { farbe: '300' });
    await expect(aendereKategorie(db, ohne.id, { name: 'Anderes' })).rejects.toThrow('fest');
    await expect(aendereKategorie(db, ohne.id, { oberkategorieId: ober[0]!.id })).rejects.toThrow('fest');
  });

  it('löscht weich, schiebt Artikel nach «Ohne Kategorie» und holt alles zurück', async () => {
    const { db, shoppen, migros, kategorieId } = await aufgebaut();
    const a = await legeArtikelAn(db, { name: 'Mehl', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    expect(await zaehleKategorieArtikel(db, kategorieId)).toBe(1);
    const betroffen = await loescheKategorie(db, kategorieId);
    expect(betroffen).toEqual([a.id]);
    const ohne = (await ladeKategorien(db)).kategorien.find((x) => x.name === OHNE_KATEGORIE)!;
    expect((await db.artikel.get(a.id))?.kategorieId).toBe(ohne.id);
    expect((await ladeKategorien(db)).kategorien.some((x) => x.id === kategorieId)).toBe(false);
    await stelleKategorieWiederHer(db, kategorieId, betroffen);
    expect((await db.artikel.get(a.id))?.kategorieId).toBe(kategorieId);
    await expect(loescheKategorie(db, ohne.id)).rejects.toThrow('nicht löschen');
  });

  it('verschiebt innerhalb einer Gruppe, ohne die anderen Gruppen zu berühren', async () => {
    const { db } = await aufgebaut();
    const { ober, kategorien } = await ladeKategorien(db);
    const gruppe = kategorien.filter((k) => k.oberkategorieId === ober[0]!.id);
    const andere = kategorien.filter((k) => k.oberkategorieId !== ober[0]!.id).map((k) => [k.id, k.position]);
    const neu = [gruppe[2]!.id, ...gruppe.filter((k) => k.id !== gruppe[2]!.id).map((k) => k.id)];
    await setzeKategorienReihenfolge(db, ober[0]!.id, neu);
    const nachher = await ladeKategorien(db);
    expect(nachher.kategorien.filter((k) => k.oberkategorieId === ober[0]!.id).map((k) => k.id)).toEqual(neu);
    expect(nachher.kategorien.filter((k) => k.oberkategorieId !== ober[0]!.id).map((k) => [k.id, k.position])).toEqual(andere);
    await expect(setzeKategorienReihenfolge(db, ober[0]!.id, neu.slice(1))).rejects.toThrow('Reihenfolge');
  });

  it('wählt Beispielartikel nach Priorität und Alphabet', async () => {
    const { db, shoppen, migros, kategorieId } = await aufgebaut();
    const ids: Record<string, string> = {};
    for (const n of ['Zucker', 'Brot', 'Mehl', 'Anis', 'Reis']) ids[n] = (await legeArtikelAn(db, { name: n, anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] })).id;
    await db.artikel.update(ids.Zucker!, { prioritaet: 5 });
    const bsp = await ladeKategorieBeispiele(db, 3);
    expect(bsp.get(kategorieId)).toEqual(['Zucker', 'Anis', 'Brot']);
  });
});

describe('Läden ordnen und anheften', () => {
  async function laeden() {
    const f = await aufgebaut();
    const aldi = await legeListeAn(f.db, f.shoppen.id, 'Aldi');
    const lidl = await legeListeAn(f.db, f.shoppen.id, 'Lidl');
    const namen = async () => (await ladeListen(f.db, f.shoppen.id)).map((l) => l.name);
    return { ...f, aldi, lidl, namen };
  }

  it('ordnet standardmässig nach Häufigkeit, bei Gleichstand alphabetisch', async () => {
    const { db, shoppen, migros, coop, lidl, namen } = await laeden();
    expect(await ladeSortierung(db, shoppen.id)).toBe('haeufigkeit');
    const alphabet = (await namen()).slice().sort((a, b) => a.localeCompare(b, 'de-CH'));
    expect(await namen()).toEqual(alphabet);
    // Lidl wird am häufigsten gebraucht, dann Migros
    const a = await legeArtikelAn(db, { name: 'Mehl', anzahl: 1, einheitId: null, kategorieId: (await ladeKategorien(db)).kategorien[0]!.id, rubrikId: shoppen.id, listenIds: [lidl.id, migros.id] });
    await setzeStatus(db, shoppen.id, a.id, 'vorhanden', 'lokal', undefined, lidl.id);
    await setzeStatus(db, shoppen.id, a.id, 'benoetigt', 'lokal', undefined, lidl.id);
    await setzeStatus(db, shoppen.id, a.id, 'vorhanden', 'lokal', undefined, lidl.id);
    expect((await namen())[0]).toBe('Lidl');
    expect(coop.name.length).toBeGreaterThan(0);
  });

  it('schaltet die Sortierung weiter und merkt sie je Rubrik', async () => {
    const { db, shoppen, reisen, namen } = await laeden();
    expect(naechsteSortierung('handisch')).toBe('alphabet');
    expect(naechsteSortierung('alphabet')).toBe('haeufigkeit');
    expect(naechsteSortierung('haeufigkeit')).toBe('handisch');
    await setzeSortierung(db, shoppen.id, 'alphabet');
    expect(await ladeSortierung(db, shoppen.id)).toBe('alphabet');
    expect(await ladeSortierung(db, reisen.id)).toBe('haeufigkeit');
    expect(await namen()).toEqual((await namen()).slice().sort((a, b) => a.localeCompare(b, 'de-CH')));
  });

  it('eigene Reihenfolge gilt, bis ein anderer Modus gewählt wird, und kommt danach zurück', async () => {
    const { db, shoppen, namen } = await laeden();
    const alle = await ladeListen(db, shoppen.id);
    const umgekehrt = alle.map((l) => l.id).reverse();
    await setzeListenReihenfolge(db, shoppen.id, umgekehrt);
    expect(await ladeSortierung(db, shoppen.id)).toBe('handisch');
    expect((await ladeListen(db, shoppen.id)).map((l) => l.id)).toEqual(umgekehrt);
    await setzeSortierung(db, shoppen.id, 'alphabet');
    expect(await namen()).toEqual((await namen()).slice().sort((a, b) => a.localeCompare(b, 'de-CH')));
    await setzeSortierung(db, shoppen.id, 'handisch');
    expect((await ladeListen(db, shoppen.id)).map((l) => l.id)).toEqual(umgekehrt);
    await expect(setzeListenReihenfolge(db, shoppen.id, umgekehrt.slice(1))).rejects.toThrow('Reihenfolge');
  });

  it('heftet bis zu drei Läden oben an, in jedem Modus', async () => {
    const { db, shoppen, migros, coop, aldi, lidl } = await laeden();
    await pinneListe(db, shoppen.id, lidl.id, true);
    await pinneListe(db, shoppen.id, aldi.id, true);
    await pinneListe(db, shoppen.id, coop.id, true);
    await expect(pinneListe(db, shoppen.id, migros.id, true)).rejects.toThrow('höchstens 3');
    await pinneListe(db, shoppen.id, lidl.id, true); // schon angeheftet: kein Fehler
    for (const modus of ['alphabet', 'haeufigkeit', 'handisch'] as const) {
      await setzeSortierung(db, shoppen.id, modus);
      const g = (await ladeListenGeordnet(db, shoppen.id)).listen;
      expect(g.slice(0, 3).every((x) => x.gepinnt)).toBe(true);
      expect(g.slice(3).every((x) => !x.gepinnt)).toBe(true);
    }
    await pinneListe(db, shoppen.id, aldi.id, false);
    await pinneListe(db, shoppen.id, migros.id, true);
    expect((await ladeListenGeordnet(db, shoppen.id)).listen.filter((x) => x.gepinnt)).toHaveLength(3);
    expect((await ladeListenUebersicht(db, shoppen.id)).filter((u) => u.gepinnt)).toHaveLength(3);
  });
});

describe('Preise und Summe', () => {
  async function fall() {
    const f = await aufgebaut();
    const a = await legeArtikelAn(f.db, { name: 'Mehl', anzahl: 2, einheitId: null, kategorieId: f.kategorieId, rubrikId: f.shoppen.id, listenIds: [f.migros.id, f.coop.id] });
    const b = await legeArtikelAn(f.db, { name: 'Butter', anzahl: 1, einheitId: null, kategorieId: f.kategorieId, rubrikId: f.shoppen.id, listenIds: [f.migros.id] });
    return { ...f, a, b };
  }

  it('speichert den Preis je Laden und zeigt ihn in der Liste', async () => {
    const { db, shoppen, migros, coop, a } = await fall();
    await setzePreis(db, a.id, migros.id, 1.2);
    await setzePreis(db, a.id, coop.id, 1.15);
    expect((await ladeListenInhalt(db, shoppen.id, migros.id)).find((e) => e.artikel.id === a.id)?.preis).toBe(1.2);
    expect((await ladeListenInhalt(db, shoppen.id, coop.id)).find((e) => e.artikel.id === a.id)?.preis).toBe(1.15);
    await setzePreis(db, a.id, migros.id, null);
    expect((await ladeListenInhalt(db, shoppen.id, migros.id)).find((e) => e.artikel.id === a.id)?.preis).toBeNull();
  });

  it('lehnt ungültige Preise und falsche Läden ab', async () => {
    const { db, reisen, migros, a } = await fall();
    await expect(setzePreis(db, a.id, migros.id, -1)).rejects.toThrow('ungültig');
    await expect(setzePreis(db, a.id, migros.id, Number.NaN)).rejects.toThrow('ungültig');
    const adelboden = await legeListeAn(db, reisen.id, 'Adelboden');
    await expect(setzePreis(db, a.id, adelboden.id, 1)).rejects.toThrow('gehört nicht');
  });

  it('rechnet die Summe je Laden aus Preis mal Anzahl und zählt Artikel ohne Preis', async () => {
    const { db, shoppen, migros, a, b } = await fall();
    await setzePreis(db, a.id, migros.id, 1.25); // 2 Stück
    let u = (await ladeListenUebersicht(db, shoppen.id)).find((x) => x.liste.id === migros.id)!;
    expect(u).toMatchObject({ summe: 2.5, ohnePreis: 1, anzahl: 2 });
    await setzePreis(db, b.id, migros.id, 3.9);
    u = (await ladeListenUebersicht(db, shoppen.id)).find((x) => x.liste.id === migros.id)!;
    expect(u).toMatchObject({ summe: 6.4, ohnePreis: 0 });
    // abgehakte Artikel zählen nicht mehr
    await setzeStatus(db, shoppen.id, b.id, 'vorhanden', 'lokal', undefined, migros.id);
    u = (await ladeListenUebersicht(db, shoppen.id)).find((x) => x.liste.id === migros.id)!;
    expect(u.summe).toBe(2.5);
  });

  it('ändert einzelne Felder und stellt den vorherigen Stand wieder her', async () => {
    const { db, shoppen, migros, coop, a } = await fall();
    const zurueck = await aendereArtikelFeld(db, a.id, shoppen.id, { prioritaet: 4, notiz: 'Typ 550', anzahl: 3 });
    expect(await db.artikel.get(a.id)).toMatchObject({ prioritaet: 4, notiz: 'Typ 550' });
    expect((await ladeRubrikZeilen(db, shoppen.id)).get(a.id)?.anzahl).toBe(3);
    expect((await ladeVorkommen(db, a.id))[0]!.listen.map((l) => l.id).sort()).toEqual([migros.id, coop.id].sort());
    await zurueck();
    expect(await db.artikel.get(a.id)).toMatchObject({ prioritaet: 0, notiz: null });
    expect((await ladeRubrikZeilen(db, shoppen.id)).get(a.id)?.anzahl).toBe(2);
    await expect(aendereArtikelFeld(db, a.id, shoppen.id, { name: ' ' })).rejects.toThrow('Namen');
    await expect(aendereArtikelFeld(db, a.id, shoppen.id, { ziele: [{ rubrikId: shoppen.id, listenIds: [] }] })).rejects.toThrow('Mindestens');
  });
});

describe('Läden bearbeiten und löschen', () => {
  it('benennt um, setzt die Farbe und hält den Namen eindeutig', async () => {
    const { db, shoppen, reisen, migros, coop } = await aufgebaut();
    await aendereListe(db, migros.id, { name: 'migros city', farbe: '150' });
    expect(await db.listen.get(migros.id)).toMatchObject({ name: 'Migros city', farbe: '150' });
    await expect(aendereListe(db, migros.id, { name: 'COOP' })).rejects.toThrow('schon');
    await expect(aendereListe(db, migros.id, { name: ' ' })).rejects.toThrow('Namen');
    await expect(aendereListe(db, migros.id, { farbe: '999' })).rejects.toThrow('Farbe');
    await aendereListe(db, migros.id, { farbe: null });
    expect((await db.listen.get(migros.id))?.farbe).toBeNull();
    await aendereListe(db, coop.id, { name: 'Coop' }); // gleicher Name wie vorher ist erlaubt
    expect(shoppen.id).not.toBe(reisen.id);
  });

  it('löscht weich: Artikel nur in dieser Liste verschwinden aus der Rubrik, andere bleiben, Rückgängig holt alles zurück', async () => {
    const { db, shoppen, migros, coop, kategorieId } = await aufgebaut();
    const beide = await legeArtikelAn(db, { name: 'Milch', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id, coop.id] });
    const nurMigros = await legeArtikelAn(db, { name: 'Brot', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    expect(await zaehleListeInhalt(db, migros.id)).toEqual({ artikel: 2, nurHier: 1 });
    const info = await loescheListe(db, migros.id);
    expect((await ladeListen(db, shoppen.id)).map((l) => l.id)).toEqual([coop.id]);
    expect((await ladeListenInhalt(db, shoppen.id, coop.id)).map((e) => e.artikel.id)).toEqual([beide.id]);
    expect((await ladeVorkommen(db, nurMigros.id))).toHaveLength(0);
    expect((await ladeVorkommen(db, beide.id))[0]!.listen.map((l) => l.id)).toEqual([coop.id]);
    expect(await db.artikel.get(nurMigros.id)).toMatchObject({ geloeschtAm: null }); // der Artikel selbst bleibt
    await stelleListeWiederHer(db, migros.id, info.rubrikZeilenIds);
    expect((await ladeListen(db, shoppen.id)).map((l) => l.id).sort()).toEqual([migros.id, coop.id].sort());
    expect((await ladeListenInhalt(db, shoppen.id, migros.id)).map((e) => e.artikel.id).sort()).toEqual([beide.id, nurMigros.id].sort());
    await expect(loescheListe(db, 'gibtsnicht')).rejects.toThrow('gibt es nicht');
  });

  it('holt eine Liste nicht zurück, wenn der Name inzwischen vergeben ist', async () => {
    const { db, shoppen, migros } = await aufgebaut();
    const info = await loescheListe(db, migros.id);
    await legeListeAn(db, shoppen.id, 'Migros');
    await expect(stelleListeWiederHer(db, migros.id, info.rubrikZeilenIds)).rejects.toThrow('schon');
  });
});

describe('Kategorien-Reihenfolge je Laden', () => {
  it('speichert die Reihenfolge nur für den einen Laden', async () => {
    const { db, migros, coop } = await aufgebaut();
    const ids = (await ladeKategorien(db)).kategorien.map((k) => k.id);
    expect(await ladeKategorieReihenfolge(db, migros.id)).toEqual([]);
    await setzeKategorieReihenfolge(db, migros.id, [ids[2]!, ids[0]!]);
    expect(await ladeKategorieReihenfolge(db, migros.id)).toEqual([ids[2], ids[0]]);
    expect(await ladeKategorieReihenfolge(db, coop.id)).toEqual([]);
    await expect(setzeKategorieReihenfolge(db, migros.id, [ids[0]!, ids[0]!])).rejects.toThrow('doppelte');
    await expect(setzeKategorieReihenfolge(db, 'gibtsnicht', [])).rejects.toThrow('gibt es nicht');
  });

  it('wendet die eigene Reihenfolge an und ordnet Teilmengen ein', () => {
    const standard = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
    expect(wendeReihenfolgeAn(standard, ['c', 'a']).map((x) => x.id)).toEqual(['c', 'a', 'b', 'd']);
    expect(wendeReihenfolgeAn(standard, ['x', 'd']).map((x) => x.id)).toEqual(['d', 'a', 'b', 'c']); // Unbekanntes wird ignoriert
    expect(wendeReihenfolgeAn(standard, []).map((x) => x.id)).toEqual(['a', 'b', 'c', 'd']);
    // sichtbar sind b und d, sie tauschen die Plätze, a und c bleiben
    expect(ordneTeilmenge(['a', 'b', 'c', 'd'], ['d', 'b'])).toEqual(['a', 'd', 'c', 'b']);
  });
});

describe('Fotos', () => {
  const bild = (n: number) => ({ blob: new Blob([new Uint8Array(n)], { type: 'image/jpeg' }), breite: 800, hoehe: 600 });
  async function fall() {
    const f = await aufgebaut();
    const a = await legeArtikelAn(f.db, { name: 'Mehl', anzahl: 1, einheitId: null, kategorieId: f.kategorieId, rubrikId: f.shoppen.id, listenIds: [f.migros.id] });
    return { ...f, a };
  }

  it('rechnet die Zielgrösse: längste Kante höchstens 1000, nie vergrössern', () => {
    expect(zielGroesse(4000, 3000)).toEqual({ breite: 1000, hoehe: 750 });
    expect(zielGroesse(3000, 4000)).toEqual({ breite: 750, hoehe: 1000 });
    expect(zielGroesse(800, 600)).toEqual({ breite: 800, hoehe: 600 });
    expect(zielGroesse(1, 5000)).toEqual({ breite: 1, hoehe: 1000 });
  });

  it('speichert, lädt, ersetzt und entfernt das Foto eines Artikels', async () => {
    const { db, a } = await fall();
    const id1 = await speichereFoto(db, a.id, bild(1000));
    expect((await db.artikel.get(a.id))?.fotoRef).toBe(id1);
    expect((await ladeFotoBlob(db, id1))?.size).toBe(1000);
    const id2 = await speichereFoto(db, a.id, bild(500));
    expect(id2).not.toBe(id1);
    expect(await ladeFotoBlob(db, id1)).toBeNull(); // altes Foto ist weg
    expect(await fotoStatistik(db)).toEqual({ anzahl: 1, bytes: 500 });
    await entferneFoto(db, a.id);
    expect((await db.artikel.get(a.id))?.fotoRef).toBeNull();
    expect(await fotoStatistik(db)).toEqual({ anzahl: 0, bytes: 0 });
  });

  it('lehnt ein Foto für einen unbekannten Artikel ab und löscht alle Fotos auf Wunsch', async () => {
    const { db, a, shoppen, migros, kategorieId } = await fall();
    await expect(speichereFoto(db, 'gibtsnicht', bild(10))).rejects.toThrow('gibt es nicht');
    const b = await legeArtikelAn(db, { name: 'Butter', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    await speichereFoto(db, a.id, bild(100));
    await speichereFoto(db, b.id, bild(200));
    expect(await loescheAlleFotos(db)).toBe(2);
    expect((await db.artikel.get(a.id))?.fotoRef).toBeNull();
    expect((await db.artikel.get(b.id))?.fotoRef).toBeNull();
    expect(await fotoStatistik(db)).toEqual({ anzahl: 0, bytes: 0 });
  });

  it('nimmt die Fotos nicht in die Sicherung auf', async () => {
    const { db, a } = await fall();
    await speichereFoto(db, a.id, bild(100));
    const s = await erstelleSicherung(db, '0.16.0.0');
    expect(Object.keys(s.tabellen)).not.toContain('fotos');
  });
});

describe('Warenkorb (mittlerer Status)', () => {
  async function fall() {
    const f = await aufgebaut();
    const a = await legeArtikelAn(f.db, { name: 'Mehl', anzahl: 2, einheitId: null, kategorieId: f.kategorieId, rubrikId: f.shoppen.id, listenIds: [f.migros.id] });
    const b = await legeArtikelAn(f.db, { name: 'Butter', anzahl: 1, einheitId: null, kategorieId: f.kategorieId, rubrikId: f.shoppen.id, listenIds: [f.migros.id] });
    return { ...f, a, b };
  }

  it('benötigt → im Warenkorb → vorhanden, die Anforderung bleibt im Warenkorb bestehen', async () => {
    const { db, shoppen, migros, a } = await fall();
    expect(await db.anforderungen.where('artikelId').equals(a.id).count()).toBe(1);
    await setzeStatus(db, shoppen.id, a.id, 'imWarenkorb', 'lokal', undefined, migros.id);
    expect((await ladeRubrikZeilen(db, shoppen.id)).get(a.id)?.status).toBe('imWarenkorb');
    expect(await db.anforderungen.where('artikelId').equals(a.id).count()).toBe(1);
    expect((await db.verlauf.toArray()).filter((v) => v.artikelId === a.id).map((v) => v.aktion)).toContain('warenkorb');
    await setzeStatus(db, shoppen.id, a.id, 'vorhanden', 'lokal', undefined, migros.id);
    expect(await db.anforderungen.where('artikelId').equals(a.id).count()).toBe(0);
    expect((await ladeRubrikZeilen(db, shoppen.id)).get(a.id)).toMatchObject({ status: 'vorhanden', zuletztGekauftVon: 'lokal' });
  });

  it('zählt im Warenkorb nicht mehr zu «benötigt»', async () => {
    const { db, shoppen, migros, a, b } = await fall();
    expect((await zaehleBenoetigtProRubrik(db))[shoppen.id]).toBe(2);
    await setzeStatus(db, shoppen.id, a.id, 'imWarenkorb', 'lokal', undefined, migros.id);
    expect((await zaehleBenoetigtProRubrik(db))[shoppen.id]).toBe(1);
    expect((await ladeListenUebersicht(db, shoppen.id)).find((u) => u.liste.id === migros.id)?.anzahl).toBe(1);
    expect(b.id).toBeTruthy();
  });

  it('Zur Kasse: alle auf vorhanden, und Rückgängig stellt jeden auf seinen früheren Stand', async () => {
    const { db, shoppen, migros, a, b } = await fall();
    await setzeStatus(db, shoppen.id, a.id, 'imWarenkorb', 'lokal', undefined, migros.id);
    await setzeStatus(db, shoppen.id, b.id, 'imWarenkorb', 'lokal', undefined, migros.id);
    const zurueck = await setzeStatusMehrere(db, shoppen.id, [a.id, b.id], 'vorhanden', 'lokal', migros.id);
    const nach = await ladeRubrikZeilen(db, shoppen.id);
    expect(nach.get(a.id)?.status).toBe('vorhanden');
    expect(nach.get(b.id)?.status).toBe('vorhanden');
    await zurueck();
    const wieder = await ladeRubrikZeilen(db, shoppen.id);
    expect(wieder.get(a.id)?.status).toBe('imWarenkorb');
    expect(wieder.get(b.id)?.status).toBe('imWarenkorb');
    await expect(setzeStatusMehrere(db, shoppen.id, [a.id, 'gibtsnicht'], 'vorhanden')).rejects.toThrow('gehört nicht');
    expect((await ladeRubrikZeilen(db, shoppen.id)).get(a.id)?.status).toBe('imWarenkorb'); // nichts halb geändert
  });

  it('benennt den mittleren Status je Rubrik, auch bei älteren Rubriken ohne Feld', () => {
    expect(warenkorbName({ bezeichnungWarenkorb: 'Eingepackt', symbol: 'case' })).toBe('Eingepackt');
    expect(warenkorbName({ symbol: 'bag' })).toBe('Im Warenkorb');
    expect(warenkorbName({ symbol: 'cart' })).toBe('Im Warenkorb');
    expect(warenkorbName({ symbol: 'case' })).toBe('Eingepackt');
    expect(warenkorbName({ symbol: 'todo' })).toBe('In Arbeit');
    expect(warenkorbName({ symbol: 'list' })).toBe('Unterwegs');
  });
});

describe('Günstigster Laden', () => {
  async function fall() {
    const f = await aufgebaut();
    const a = await legeArtikelAn(f.db, { name: 'Milch', anzahl: 1, einheitId: null, kategorieId: f.kategorieId, rubrikId: f.shoppen.id, listenIds: [f.migros.id, f.coop.id] });
    const landi = await legeListeAn(f.db, f.shoppen.id, 'Landi');
    await ordneListeZu(f.db, a.id, f.shoppen.id, landi.id);
    const einheiten = new Map((await f.db.einheiten.toArray()).map((e) => [e.id, e]));
    const id = (name: string) => (await_(einheiten)).find((e) => e.name === name)!.id;
    const await_ = (m: Map<string, { id: string; name: string }>) => [...m.values()];
    const vergleich = async () => vergleichePreise(await ladeVorkommen(f.db, a.id), einheiten);
    return { ...f, a, landi, einheiten, vergleich, id };
  }

  it('liefert Preis und Packung je Laden mit', async () => {
    const { db, a, migros, coop, id } = await fall();
    await setzePreis(db, a.id, migros.id, 1.75, { menge: 12, einheitId: id('Stk') });
    const v = (await ladeVorkommen(db, a.id))[0]!;
    expect(v.preise[migros.id]).toBe(1.75);
    expect(v.packs[migros.id]).toEqual({ menge: 12, einheitId: id('Stk') });
    expect(v.packs[coop.id]).toBeNull();
  });

  it('hebt den Laden mit dem tiefsten Preis hervor, erst ab zwei Preisen', async () => {
    const { db, a, migros, coop, landi, vergleich } = await fall();
    expect((await vergleich()).guenstig.size).toBe(0); // keine Preise
    await setzePreis(db, a.id, migros.id, 1.75);
    expect((await vergleich()).guenstig.size).toBe(0); // nur ein Preis: kein Vergleich
    await setzePreis(db, a.id, coop.id, 1.6);
    expect([...(await vergleich()).guenstig]).toEqual([coop.id]);
    await setzePreis(db, a.id, landi.id, 1.6); // gleicher Tiefstpreis: beide
    expect([...(await vergleich()).guenstig].sort()).toEqual([coop.id, landi.id].sort());
  });

  it('hebt nichts hervor, wenn alle Läden gleich viel verlangen', async () => {
    const { db, a, migros, coop, vergleich } = await fall();
    await setzePreis(db, a.id, migros.id, 2);
    await setzePreis(db, a.id, coop.id, 2);
    expect((await vergleich()).guenstig.size).toBe(0);
  });

  it('vergleicht mit der Packungsgrösse pro Stück: 12 für 13.00 gegen 6 für 9.00', async () => {
    const { db, a, migros, coop, vergleich, id } = await fall();
    await setzePreis(db, a.id, coop.id, 13, { menge: 12, einheitId: id('Stk') }); // 1.08 pro Stk
    await setzePreis(db, a.id, migros.id, 9, { menge: 6, einheitId: id('Stk') }); // 1.50 pro Stk, aber tieferer Preis in der Summe
    const v = await vergleich();
    expect([...v.guenstig]).toEqual([coop.id]);
    expect(v.grundpreise.get(coop.id)?.wert).toBeCloseTo(13 / 12, 6);
    expect(v.grundpreise.get(migros.id)?.wert).toBeCloseTo(1.5, 6);
    expect(v.grundpreise.get(coop.id)?.basis).toBe('pro Stk');
    // ohne Packungsangabe würde der Preis allein Migros (9.00) vorziehen
    await setzePreis(db, a.id, coop.id, 13);
    await setzePreis(db, a.id, migros.id, 9);
    expect([...(await vergleich()).guenstig]).toEqual([migros.id]);
  });

  it('rechnet g und kg um und vergleicht nicht Stück mit Gramm, und mischt Läden mit und ohne Packung nicht', async () => {
    const { db, a, migros, coop, landi, vergleich, id } = await fall();
    await setzePreis(db, a.id, coop.id, 7.5, { menge: 500, einheitId: id('g') }); // 1.50 pro 100 g
    await setzePreis(db, a.id, migros.id, 1.25, { menge: 100, einheitId: id('g') }); // 1.25 pro 100 g
    expect([...(await vergleich()).guenstig]).toEqual([migros.id]);
    await setzePreis(db, a.id, migros.id, 1.0, { menge: 1, einheitId: id('kg') }); // 0.10 pro 100 g
    expect([...(await vergleich()).guenstig]).toEqual([migros.id]);
    await setzePreis(db, a.id, migros.id, 1.0, { menge: 4, einheitId: id('Stk') }); // Stück gegen Gramm
    expect((await vergleich()).guenstig.size).toBe(0);
    // ein Laden ohne Packungsangabe wird nicht mit Läden mit Packung gemischt
    await setzePreis(db, a.id, landi.id, 0.5);
    expect((await vergleich()).guenstig.size).toBe(0);
  });

  it('prüft die Packungsangabe', async () => {
    const { db, a, migros, id } = await fall();
    await expect(setzePreis(db, a.id, migros.id, 5, { menge: 0, einheitId: id('Stk') })).rejects.toThrow('Menge');
    await expect(setzePreis(db, a.id, migros.id, 5, { menge: 3, einheitId: null })).rejects.toThrow('Einheit');
    await expect(setzePreis(db, a.id, migros.id, null, { menge: 3, einheitId: id('Stk') })).rejects.toThrow('Preis');
    await setzePreis(db, a.id, migros.id, 5, { menge: 3, einheitId: id('Stk') });
    await setzePreis(db, a.id, migros.id, null); // Preis löschen entfernt auch die Packung
    expect((await ladeVorkommen(db, a.id))[0]!.packs[migros.id]).toBeNull();
  });
});

describe('Liste in eine andere Rubrik verschieben', () => {
  it('übernimmt Status, Anzahl, Einheit und Preis; Artikel nur in dieser Liste verschwinden in der alten Rubrik; Rückgängig stellt alles her', async () => {
    const { db, shoppen, reisen, migros, coop, kategorieId } = await aufgebaut();
    const einheit = (await db.einheiten.toArray())[0]!.id;
    const nurMigros = await legeArtikelAn(db, { name: 'Pinsel', anzahl: 3, einheitId: einheit, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    const beide = await legeArtikelAn(db, { name: 'Milch', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id, coop.id] });
    await setzeStatus(db, shoppen.id, nurMigros.id, 'imWarenkorb', 'lokal', undefined, migros.id);
    await setzeStatus(db, shoppen.id, beide.id, 'vorhanden', 'lokal', undefined, migros.id);
    await setzePreis(db, nurMigros.id, migros.id, 4.5);
    for (const b of (await db.benutzerListen.toArray()).filter((x) => x.listeId === migros.id)) await db.benutzerListen.update(b.id, { gepinnt: true });

    const spur = await verschiebeListe(db, migros.id, reisen.id);
    expect((await db.listen.get(migros.id))!.rubrikId).toBe(reisen.id);
    expect((await db.benutzerListen.toArray()).find((x) => x.listeId === migros.id)!.gepinnt).toBe(false);
    const inReisen = await ladeListenInhalt(db, reisen.id, migros.id);
    expect(inReisen.map((e) => [e.artikel.name, e.zeile.status, e.zeile.anzahl, e.zeile.einheitId, e.preis]).sort()).toEqual([
      ['Milch', 'vorhanden', 1, null, null],
      ['Pinsel', 'imWarenkorb', 3, einheit, 4.5],
    ]);
    // alte Rubrik: Pinsel weg, Milch bleibt über Coop mit altem Status
    expect(await ladeRubrikZeilen(db, shoppen.id).then((m) => [...m.keys()])).toEqual([beide.id]);
    expect((await ladeListenInhalt(db, shoppen.id, coop.id)).map((e) => e.artikel.name)).toEqual(['Milch']);

    await verschiebeListeZurueck(db, spur);
    expect((await db.listen.get(migros.id))!.rubrikId).toBe(shoppen.id);
    expect((await db.benutzerListen.toArray()).find((x) => x.listeId === migros.id)!.gepinnt).toBe(true);
    expect((await ladeListenInhalt(db, shoppen.id, migros.id)).map((e) => [e.artikel.name, e.zeile.status, e.zeile.anzahl]).sort()).toEqual([['Milch', 'vorhanden', 1], ['Pinsel', 'imWarenkorb', 3]]);
    expect(await ladeListenInhalt(db, reisen.id, migros.id)).toHaveLength(0);
    expect([...(await ladeRubrikZeilen(db, reisen.id)).keys()]).toEqual([]);
  });

  it('Kette ToDo → Lager → Shoppen und zurück, Namensgleichheit und Abos werden abgelehnt, Zielzeile bleibt unverändert', async () => {
    const { db, shoppen, reisen, migros, kategorieId } = await aufgebaut();
    const lager = await legeRubrikAn(db, 'Lager2', 'lager');
    const abos = await legeRubrikAn(db, 'Abos2', 'abos');
    const a = await legeArtikelAn(db, { name: 'Farbe', anzahl: 2, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    await setzeStatus(db, shoppen.id, a.id, 'imWarenkorb', 'lokal', undefined, migros.id);
    await verschiebeListe(db, migros.id, lager.id);
    await verschiebeListe(db, migros.id, reisen.id);
    await verschiebeListe(db, migros.id, shoppen.id);
    const e = await ladeListenInhalt(db, shoppen.id, migros.id);
    expect(e.map((x) => [x.artikel.name, x.zeile.status, x.zeile.anzahl])).toEqual([['Farbe', 'imWarenkorb', 2]]);
    await expect(verschiebeListe(db, migros.id, shoppen.id)).rejects.toThrow('schon');
    await expect(verschiebeListe(db, migros.id, abos.id)).rejects.toThrow('Abos');
    await expect(verschiebeListe(db, migros.id, 'gibtsnicht')).rejects.toThrow('Zielrubrik');
    const gleich = await legeListeAn(db, lager.id, 'Migros');
    expect(gleich.rubrikId).toBe(lager.id);
    await expect(verschiebeListe(db, migros.id, lager.id)).rejects.toThrow('gibt es schon');
    // Artikel steht in der Zielrubrik schon über eine andere Liste: sein Status dort bleibt
    const x = await legeArtikelAn(db, { name: 'Leim', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
    await setzeStatus(db, shoppen.id, x.id, 'vorhanden', 'lokal', undefined, migros.id);
    await fuegeZuRubrikHinzu(db, x.id, lager.id, [gleich.id], 7);
    await legeListeAn(db, shoppen.id, 'Zweite'); // damit Migros nicht die einzige ist
    await aendereListe(db, gleich.id, { name: 'Anders' });
    await verschiebeListe(db, migros.id, lager.id);
    const z = (await ladeRubrikZeilen(db, lager.id)).get(x.id)!;
    expect([z.status, z.anzahl]).toEqual(['benoetigt', 7]);
  });

  it('Reiterwörter ändern, Vorlage «Rüstliste» existiert', async () => {
    const { db, reisen } = await aufgebaut();
    expect(VORLAGEN.find((v) => v.id === 'ruest')).toMatchObject({ name: 'Rüstliste', bezeichnungBenoetigt: 'Rüsten', bezeichnungWarenkorb: 'Bereit', bezeichnungVorhanden: 'Erledigt' });
    const r = await legeRubrikAn(db, 'Rüstliste', 'ruest');
    expect(r.symbol).toBe('list');
    await aendereRubrik(db, reisen.id, { bezeichnungBenoetigt: ' Auto  laden ', bezeichnungWarenkorb: 'Im Auto', bezeichnungVorhanden: 'Fertig' });
    const neu = (await ladeRubriken(db)).find((x) => x.id === reisen.id)!;
    expect([neu.bezeichnungBenoetigt, neu.bezeichnungWarenkorb, neu.bezeichnungVorhanden]).toEqual(['Auto laden', 'Im Auto', 'Fertig']);
    await expect(aendereRubrik(db, reisen.id, { bezeichnungWarenkorb: '  ' })).rejects.toThrow('Reiter');
  });
});

describe('Schriften', () => {
  it('kennt sechs Schriften, unbekannte Ids ergeben die Standardschrift, die Variablen folgen der Wahl', () => {
    expect(SCHRIFTEN).toHaveLength(6);
    expect(holeSchrift(undefined).id).toBe('manrope');
    expect(holeSchrift('gibtsnicht').id).toBe('manrope');
    const v = schriftVariablen('bebas', 'slab', 'hand');
    expect(v['--f-kachel']).toContain('Bebas');
    expect(v['--f-laeden']).toContain('Roboto Slab');
    expect(v['--f-notiz']).toContain('Caveat');
    expect(v['--w-notiz']).toBe('700'); // Notiz nimmt das Text-Gewicht, nicht das Titel-Gewicht
    expect(schriftVariablen('mono', 'mono', 'manrope')['--w-notiz']).toBe('500');
  });
});

describe('Farben', () => {
  it('14 Farbtöne, eindeutig und nach dem Farbkreis geordnet; die bisherigen 9 bleiben gültig', () => {
    expect(ALLE_FARBEN).toHaveLength(14);
    const werte = ALLE_FARBEN.map((f) => Number(f.farbe));
    expect(new Set(werte).size).toBe(14);
    expect([...werte].sort((a, b) => a - b)).toEqual(werte);
    expect(new Set(ALLE_FARBEN.map((f) => f.name)).size).toBe(14);
    expect(ALLE_FARBEN.map((f) => f.name)).toEqual(expect.arrayContaining(['Smaragd', 'Königsblau']));
    // Messing (40) liegt zu nah bei Orange (25) und fehlt in der Auswahl, bleibt aber gültig (Rubriken, Läden und Kategorien mit Messing behalten es); die Vorlage Shoppen nimmt Orange
    expect(ALLE_FARBEN.some((f) => f.name === 'Messing')).toBe(false);
    expect(ALLE_FARBEN.some((f) => f.name === 'Orange')).toBe(true);
    expect(istBekannteFarbe('40')).toBe(true);
    expect(VORLAGEN.find((v) => v.id === 'shoppen')!.farbe).toBe('25');
    expect(ALLE_FARBEN.map((f) => f.name)).not.toEqual(expect.arrayContaining(['Lindgrün']));
    expect(ALLE_FARBEN.map((f) => f.name)).not.toEqual(expect.arrayContaining(['Frischgrün']));
    // Die bisherigen 9 Farben bleiben gültig, auch das frühere Grün (150), das in der neuen Auswahl fehlt
    for (const alt of ['40', '10', '25', '60', '150', '175', '205', '280', '330']) expect(istBekannteFarbe(alt)).toBe(true);
    expect(istBekannteFarbe('225')).toBe(true);
    expect(istBekannteFarbe('999')).toBe(false);
    expect(istBekannteFarbe('blau')).toBe(false);
    expect(istBekannteFarbe('')).toBe(false);
  });

  it('mit Sperre: Eine Farbe geht nur einmal an Rubriken, die eigene bleibt wählbar, Neues nimmt die erste freie', async () => {
    const { db, shoppen, reisen } = await aufgebaut();
    const sperre = { sperre: true };
    const fremd = reisen.farbe!;
    await expect(aendereRubrik(db, shoppen.id, { farbe: fremd }, sperre)).rejects.toThrow(`«${reisen.name}»`);
    await aendereRubrik(db, shoppen.id, { farbe: shoppen.farbe! }, sperre); // eigene Farbe wieder wählen ist erlaubt
    await aendereRubrik(db, shoppen.id, { farbe: '350' }, sperre);
    expect((await ladeRubriken(db)).find((r) => r.id === shoppen.id)!.farbe).toBe('350');
    await aendereRubrik(db, reisen.id, { farbe: shoppen.farbe! }, sperre); // die frei gewordene Farbe ist wieder frei
    // Neue Rubrik aus einer Vorlage, deren Farbe vergeben ist: erste freie Farbe des Farbkreises
    const vorlage = VORLAGEN.find((v) => v.id === 'reisen')!;
    const neu1 = await legeRubrikAn(db, 'Reise A', 'reisen', 'lokal', sperre);
    expect(neu1.farbe).toBe(vorlage.farbe); // frei: die Farbe der Vorlage
    const neu2 = await legeRubrikAn(db, 'Reise B', 'reisen', 'lokal', sperre);
    expect(neu2.farbe).not.toBe(vorlage.farbe); // vergeben: die erste freie
    expect(neu2.farbe).toBe(ersteFreieFarbe(belegteFarben((await ladeRubriken(db)).filter((r) => r.id !== neu2.id))));
    const alle = await ladeRubriken(db);
    expect(new Set(alle.map((r) => r.farbe)).size).toBe(alle.length);
  });

  it('ohne Sperre (ausdrücklich abgeschaltet): gleiche Farbe mehrfach erlaubt; Läden und Kategorien dürfen immer gleiche Farben teilen', async () => {
    const { db, shoppen, reisen, migros, coop } = await aufgebaut();
    await aendereRubrik(db, shoppen.id, { farbe: reisen.farbe! }, { sperre: false });
    expect((await ladeRubriken(db)).filter((r) => r.farbe === reisen.farbe)).toHaveLength(2);
    // Mit der Standardeinstellung (seit 0.37.0.0 Sperre an) geht es nicht
    await expect(aendereRubrik(db, reisen.id, { farbe: '350' }, { sperre: true })).resolves.toBeUndefined();
    await expect(aendereRubrik(db, shoppen.id, { farbe: '350' })).rejects.toThrow('Diese Farbe hat schon');
    await aendereListe(db, migros.id, { farbe: '225' });
    await aendereListe(db, coop.id, { farbe: '225' });
    expect((await db.listen.get(coop.id))!.farbe).toBe('225');
    await expect(aendereRubrik(db, shoppen.id, { farbe: '999' }, { sperre: false })).rejects.toThrow('Farbe');
    const kat = (await ladeKategorien(db)).ober[0]!;
    const k1 = await legeKategorieAn(db, 'Eins', kat.id, '255');
    const k2 = await legeKategorieAn(db, 'Zwei', kat.id, '255');
    expect([k1.farbe, k2.farbe]).toEqual(['255', '255']);
  });

  it('Eine Farbe, die es in der Auswahl nicht mehr gibt (Lindgrün 100, Frischgrün 120 aus 0.35.0.0), lässt sich weiter speichern', async () => {
    const { db, shoppen, migros } = await aufgebaut();
    await db.rubriken.update(shoppen.id, { farbe: '120' }); // so hat es eine frühere Version gespeichert
    await aendereRubrik(db, shoppen.id, { name: 'Shoppen 2', farbe: '120' }, { sperre: true });
    expect((await ladeRubriken(db)).find((r) => r.id === shoppen.id)).toMatchObject({ name: 'Shoppen 2', farbe: '120' });
    await db.listen.update(migros.id, { farbe: '100' });
    await aendereListe(db, migros.id, { name: 'Migros 2', farbe: '100' });
    expect((await db.listen.get(migros.id))!.farbe).toBe('100');
  });

  it('Werte über 360 (die kräftigen Farben aus 0.36.0.0) bleiben gültig und die Sperre gilt für sie', async () => {
    const { db, shoppen, reisen } = await aufgebaut();
    await aendereRubrik(db, shoppen.id, { farbe: '385' }, { sperre: true });
    await expect(aendereRubrik(db, reisen.id, { farbe: '385' }, { sperre: true })).rejects.toThrow(`«${shoppen.name}»`);
    await aendereRubrik(db, shoppen.id, { name: 'Shoppen 3', farbe: '385' }, { sperre: true });
    expect((await ladeRubriken(db)).find((r) => r.id === shoppen.id)!.farbe).toBe('385');
  });
});

describe('Reiter der Online-Bestellungen', () => {
  it('heisst standardmässig «Bestellungen», lässt sich pro Rubrik umbenennen und mit leerem Feld oder dem Standardnamen zurücksetzen', async () => {
    const { db, shoppen } = await aufgebaut();
    expect(STANDARD_BESTELLUNGEN).toBe('Bestellungen');
    expect(bestellungenName(shoppen)).toBe('Bestellungen');
    await aendereRubrik(db, shoppen.id, { bezeichnungBestellungen: '  Aufträge   online ' });
    let r = (await ladeRubriken(db)).find((x) => x.id === shoppen.id)!;
    expect(r.bezeichnungBestellungen).toBe('Aufträge online');
    expect(bestellungenName(r)).toBe('Aufträge online');
    await aendereRubrik(db, shoppen.id, { name: 'Shoppen 5' }); // andere Änderungen lassen den Namen stehen
    r = (await ladeRubriken(db)).find((x) => x.id === shoppen.id)!;
    expect(r.bezeichnungBestellungen).toBe('Aufträge online');
    await aendereRubrik(db, shoppen.id, { bezeichnungBestellungen: 'Bestellungen' });
    r = (await ladeRubriken(db)).find((x) => x.id === shoppen.id)!;
    expect(r.bezeichnungBestellungen).toBeUndefined();
    expect(bestellungenName(r)).toBe('Bestellungen');
    await aendereRubrik(db, shoppen.id, { bezeichnungBestellungen: 'Bestellt' });
    await aendereRubrik(db, shoppen.id, { bezeichnungBestellungen: '' });
    expect(bestellungenName((await ladeRubriken(db)).find((x) => x.id === shoppen.id)!)).toBe('Bestellungen');
  });
});
