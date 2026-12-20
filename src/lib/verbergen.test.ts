import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ladeListenInhalt, ladeListenUebersicht, legeArtikelAn, leereLaden, planeLadenLeeren, setzeStatus, setzeVerborgen, verbirgeAlteArtikel, zaehleVerborgenProRubrik } from './artikel';
import { ButlerDB } from './db';
import { ladeKategorien } from './kategorien';
import { legeListeAn } from './listen';
import { ladeRubriken } from './rubriken';
import { ersterStart } from './seed';

async function aufgebaut() {
  const db = new ButlerDB('test-' + crypto.randomUUID());
  await ersterStart(db);
  const shoppen = (await ladeRubriken(db))[0]!;
  const liste = await legeListeAn(db, shoppen.id, 'Coop');
  const kategorieId = (await ladeKategorien(db)).kategorien[0]!.id;
  const neu = async (name: string) => legeArtikelAn(db, { name, anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [liste.id] });
  return { db, shoppen, liste, neu };
}

describe('Verbergen im Sortiment', () => {
  it('nur im Sortiment, mit Zähler, und ein neuer Status macht ihn wieder sichtbar', async () => {
    const { db, shoppen, liste, neu } = await aufgebaut();
    const a = await neu('Schraube');
    await expect(setzeVerborgen(db, shoppen.id, a.id, true)).rejects.toThrow('Sortiment'); // steht noch auf der Liste (benötigt)
    await setzeStatus(db, shoppen.id, a.id, 'vorhanden');
    await setzeVerborgen(db, shoppen.id, a.id, true);
    expect((await ladeListenInhalt(db, shoppen.id, liste.id))[0]?.zeile.verborgen).toBe(true);
    expect(await zaehleVerborgenProRubrik(db)).toEqual({ [shoppen.id]: 1 });
    await setzeStatus(db, shoppen.id, a.id, 'benoetigt'); // «Auf die Liste setzen»
    const z = (await ladeListenInhalt(db, shoppen.id, liste.id))[0]!.zeile;
    expect(z.verborgen).toBeFalsy();
    expect(z.status).toBe('benoetigt');
    expect(await zaehleVerborgenProRubrik(db)).toEqual({});
  });

  it('wieder anzeigen', async () => {
    const { db, shoppen, neu } = await aufgebaut();
    const a = await neu('Dübel');
    await setzeStatus(db, shoppen.id, a.id, 'vorhanden');
    await setzeVerborgen(db, shoppen.id, a.id, true);
    await setzeVerborgen(db, shoppen.id, a.id, false);
    expect(await zaehleVerborgenProRubrik(db)).toEqual({});
  });
});

describe('Automatisch verbergen', () => {
  it('verbirgt nur Sortiment-Artikel, die länger nicht benutzt wurden; aus bei 0', async () => {
    const { db, shoppen, neu } = await aufgebaut();
    const alt = await neu('Alte Schraube');
    const frisch = await neu('Frische Schraube');
    const liste = await neu('Auf der Liste');
    await setzeStatus(db, shoppen.id, alt.id, 'vorhanden');
    await setzeStatus(db, shoppen.id, frisch.id, 'vorhanden');
    // Der alte Artikel wurde zuletzt vor 14 Monaten benutzt.
    const vor14 = new Date();
    vor14.setMonth(vor14.getMonth() - 14);
    const z = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([alt.id, shoppen.id]).first();
    await db.artikelRubriken.update(z!.id, { zuletztGekauftAm: vor14.toISOString(), geaendertAm: vor14.toISOString() });
    expect(await verbirgeAlteArtikel(db, 0)).toBe(0);
    expect(await verbirgeAlteArtikel(db, 12)).toBe(1);
    const zeilen = await db.artikelRubriken.toArray();
    const von = (id: string) => zeilen.find((x) => x.artikelId === id)!;
    expect(von(alt.id).verborgen).toBe(true);
    expect(von(frisch.id).verborgen).toBeFalsy();
    expect(von(liste.id).verborgen).toBeFalsy();
    expect(await verbirgeAlteArtikel(db, 12)).toBe(0); // schon verborgen
  });
});

describe('Laden leeren', () => {
  it('alle benötigten Artikel des Ladens gehen zurück ins Sortiment, auch die in zwei Läden; Rückgängig stellt her', async () => {
    const { db, shoppen, liste, neu } = await aufgebaut();
    const migros = await legeListeAn(db, shoppen.id, 'Migros');
    const kategorieId = (await ladeKategorien(db)).kategorien[0]!.id;
    const nurCoop = await neu('Nur Coop');
    const beide = await legeArtikelAn(db, { name: 'Beide', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [liste.id, migros.id] });
    const plan = await planeLadenLeeren(db, shoppen.id, liste.id);
    expect(plan.artikelIds.sort()).toEqual([nurCoop.id, beide.id].sort());
    expect(plan.auchAnderswo).toBe(1);
    const zurueck = await leereLaden(db, shoppen.id, liste.id, plan.artikelIds);
    const st = async (id: string) => (await db.artikelRubriken.where('[artikelId+rubrikId]').equals([id, shoppen.id]).first())!.status;
    expect(await st(nurCoop.id)).toBe('vorhanden');
    expect(await st(beide.id)).toBe('vorhanden');
    expect(await db.anforderungen.where('artikelId').equals(nurCoop.id).count()).toBe(0);
    await zurueck();
    expect(await st(nurCoop.id)).toBe('benoetigt');
    expect(await db.anforderungen.where('artikelId').equals(nurCoop.id).count()).toBe(1);
  });
});

describe('Status pro Liste (Rubrik ohne Einkaufswagen)', () => {
  it('Socken nur aus Adelboden entfernen, im Städte-Trip bleiben; Shoppen bleibt unberührt; Rückgängig; alle Listen leer = Rubrik vorhanden', async () => {
    const { db, neu, shoppen, liste } = await aufgebaut();
    const reisen = (await ladeRubriken(db)).find((r) => r.symbol === 'case')!;
    const adelboden = await legeListeAn(db, reisen.id, 'Adelboden');
    const stadt = await legeListeAn(db, reisen.id, 'Städte-Trip');
    const kategorieId = (await ladeKategorien(db)).kategorien[0]!.id;
    const socken = await legeArtikelAn(db, { name: 'Socken', anzahl: 1, einheitId: null, kategorieId, rubrikId: reisen.id, listenIds: [adelboden.id, stadt.id] });
    await neu('Socken Shop'); // anderer Artikel in Shoppen, soll unberührt bleiben
    const st = async (rid: string, id: string) => (await db.artikelRubriken.where('[artikelId+rubrikId]').equals([id, rid]).first())!.status;
    const inListe = async (lid: string) => (await ladeListenInhalt(db, reisen.id, lid)).find((e) => e.artikel.id === socken.id)!.zeile.status;
    const plan = await planeLadenLeeren(db, reisen.id, adelboden.id);
    expect(plan.proListe).toBe(true);
    expect(plan.artikelIds).toEqual([socken.id]);
    const zurueck = await leereLaden(db, reisen.id, adelboden.id, plan.artikelIds);
    expect(await inListe(adelboden.id)).toBe('vorhanden');
    expect(await inListe(stadt.id)).toBe('benoetigt');
    expect(await st(reisen.id, socken.id)).toBe('benoetigt');
    expect((await ladeListenUebersicht(db, reisen.id)).map((u) => [u.liste.name, u.anzahl]).sort()).toEqual([['Adelboden', 0], ['Städte-Trip', 1]]);
    await zurueck();
    expect(await inListe(adelboden.id)).toBe('benoetigt');
    // beide einzeln erledigen: dann ist der Artikel in der Rubrik vorhanden
    await setzeStatus(db, reisen.id, socken.id, 'vorhanden', undefined, undefined, adelboden.id);
    await setzeStatus(db, reisen.id, socken.id, 'vorhanden', undefined, undefined, stadt.id);
    expect(await st(reisen.id, socken.id)).toBe('vorhanden');
    // wieder auf die Liste: nur in Adelboden
    await setzeStatus(db, reisen.id, socken.id, 'benoetigt', undefined, undefined, adelboden.id);
    expect(await inListe(adelboden.id)).toBe('benoetigt');
    expect(await inListe(stadt.id)).toBe('vorhanden');
    // Shoppen: Status gilt weiter für die ganze Rubrik
    expect(await st(shoppen.id, (await db.artikel.where('nameNorm').equals('socken shop').first())!.id)).toBe('benoetigt');
    expect(liste.id).toBeTruthy();
  });
});

describe('Warenkorb gehört dem Laden (Einkaufsrubrik)', () => {
  it('Apfelessig in Landi eingelegt: in Landi im Warenkorb, in Migros im Sortiment; Kasse und Zurück wirken für beide', async () => {
    const { db, shoppen, liste: landi } = await aufgebaut();
    const migros = await legeListeAn(db, shoppen.id, 'Migros');
    const kategorieId = (await ladeKategorien(db)).kategorien[0]!.id;
    const a = await legeArtikelAn(db, { name: 'Apfelessig', anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [landi.id, migros.id] });
    const st = async (lid: string) => (await ladeListenInhalt(db, shoppen.id, lid)).find((e) => e.artikel.id === a.id)!.zeile.status;
    await setzeStatus(db, shoppen.id, a.id, 'imWarenkorb', undefined, undefined, landi.id);
    expect(await st(landi.id)).toBe('imWarenkorb');
    expect(await st(migros.id)).toBe('vorhanden');
    const u = await ladeListenUebersicht(db, shoppen.id);
    expect(u.map((x) => [x.liste.name, x.anzahl, x.korbAnzahl]).sort()).toEqual([['Coop', 0, 1], ['Migros', 0, 0]]);
    await setzeStatus(db, shoppen.id, a.id, 'benoetigt', undefined, 'rueckgaengig', landi.id);
    expect(await st(migros.id)).toBe('benoetigt');
    expect((await db.artikelRubriken.where('artikelId').equals(a.id).first())!.korbListeId).toBeUndefined();
  });
});

describe('Laden ausblenden', () => {
  it('ausgeblendeter Laden fehlt in der Übersicht, bleibt bei den Verborgenen, einblenden bringt ihn zurück; Artikel bleiben', async () => {
    const { ladeListenUebersicht } = await import('./artikel');
    const { ladeVerborgeneListen, setzeListeVerborgen } = await import('./listen');
    const { db, shoppen, liste, neu } = await aufgebaut();
    await neu('Schraube');
    expect((await ladeListenUebersicht(db, shoppen.id)).map((u) => u.liste.name)).toEqual(['Coop']);
    await setzeListeVerborgen(db, liste.id, true);
    expect(await ladeListenUebersicht(db, shoppen.id)).toEqual([]);
    expect((await ladeVerborgeneListen(db, shoppen.id)).map((l) => l.name)).toEqual(['Coop']);
    expect((await db.artikelListen.toArray()).filter((v) => v.listeId === liste.id && v.geloeschtAm === null)).toHaveLength(1);
    await setzeListeVerborgen(db, liste.id, false);
    expect((await ladeListenUebersicht(db, shoppen.id)).map((u) => u.liste.name)).toEqual(['Coop']);
    expect(await ladeVerborgeneListen(db, shoppen.id)).toEqual([]);
  });
});
