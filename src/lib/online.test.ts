import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ladenWebsite, schlageLadenWebsiteVor, normalisiereWebsite, schlageWebsiteVor, symbolUrl, symbolUrl2, MIN_BREITE, anfangsbuchstabe } from './abosIcon';
import { aendereAbo, zaehleAbosProRubrik, faelligkeitIm, heute, ladeAbos, legeAboAn, letzteFaelligkeit, loescheAbo, markiereAboBezahlt, naechsteFaelligkeit, naechsteZahlung, offeneFaelligkeit, proJahr, proMonat, zaehleOffeneAbos, type AboEingabe } from './abos';
import { aendereBestellung, ladeUnterwegs, loescheBestellung, stelleBestellungWiederHer, ladeBestellungen, legeBestellungAn, markiereBestellungErhalten, normalisiereUrl, zaehleNichtErhalten, type BestellungEingabe } from './bestellungen';
import { ButlerDB } from './db';
import { aendereListe, legeListeAn } from './listen';
import { ladeRubriken, legeRubrikAn } from './rubriken';
import { abosMonate, abosPerMonatsende, differenz, monateMitDaten, monatsposten, monatsuebersicht } from './uebersicht';
import { ladeAnbieter, ladeZahlungsarten, legeAnbieterAn, legeZahlungsartAn, stelleStandardSicher } from './zahlung';
import { ladeListenUebersicht, legeArtikelAn, setzeStatus } from './artikel';
import { ladeKategorien } from './kategorien';
import { ersterStart } from './seed';
import { bestellAnzahl } from './einheiten';

const neueDb = () => new ButlerDB('test-' + crypto.randomUUID());
const abo = (extra: Partial<AboEingabe> = {}): AboEingabe => ({ name: 'Spotify', betrag: 13.9, rhythmus: 'monatlich', tag: 15, monat: null, zahlungsartId: null, automatisch: false, notiz: null, ...extra });

describe('Fälligkeiten', () => {
  const monatlich = { rhythmus: 'monatlich' as const, tag: 31, monat: null };
  it('kurze Monate nehmen ihren letzten Tag, Schaltjahr inklusive', () => {
    expect(faelligkeitIm(monatlich, 2026, 2)).toBe('2026-02-28');
    expect(faelligkeitIm(monatlich, 2028, 2)).toBe('2028-02-29');
    expect(faelligkeitIm(monatlich, 2026, 4)).toBe('2026-04-30');
  });
  it('jährliche Abos nur in ihrem Monat', () => {
    const j = { rhythmus: 'jaehrlich' as const, tag: 10, monat: 3 };
    expect(faelligkeitIm(j, 2026, 3)).toBe('2026-03-10');
    expect(faelligkeitIm(j, 2026, 4)).toBeNull();
  });
  it('letzte und nächste Fälligkeit, auch über den Jahreswechsel', () => {
    const m = { rhythmus: 'monatlich' as const, tag: 15, monat: null };
    expect(letzteFaelligkeit(m, '2026-12-02')).toBe('2026-11-15');
    expect(letzteFaelligkeit(m, '2026-12-15')).toBe('2026-12-15');
    expect(letzteFaelligkeit(m, '2027-01-02')).toBe('2026-12-15');
    expect(naechsteFaelligkeit(m, '2026-12-16')).toBe('2027-01-15');
    const j = { rhythmus: 'jaehrlich' as const, tag: 10, monat: 3 };
    expect(letzteFaelligkeit(j, '2026-12-02')).toBe('2026-03-10');
    expect(naechsteFaelligkeit(j, '2026-12-02')).toBe('2027-03-10');
  });
  it('Betrag pro Monat und Jahr', () => {
    expect(proMonat({ betrag: 120, rhythmus: 'jaehrlich' })).toBe(10);
    expect(proJahr({ betrag: 10, rhythmus: 'monatlich' })).toBe(120);
  });
});

describe('Abos', () => {
  it('ein neues Abo ist nicht gleich rot, wird es erst mit der nächsten Fälligkeit', async () => {
    const db = neueDb();
    const r = await legeRubrikAn(db, 'Abos', 'leer');
    const a = await legeAboAn(db, r.id, abo(), '2026-12-02');
    expect(a.bezahltBis).toBe('2026-11-15');
    expect(offeneFaelligkeit(a, '2026-12-02')).toBeNull();
    expect(offeneFaelligkeit(a, '2026-12-14')).toBeNull();
    expect(offeneFaelligkeit(a, '2026-12-15')).toBe('2026-12-15');
    expect(offeneFaelligkeit(a, '2027-01-20')).toBe('2026-12-15');
  });
  it('bezahlt haken geht Fälligkeit für Fälligkeit, auch bei mehreren verpassten', async () => {
    const db = neueDb();
    const r = await legeRubrikAn(db, 'Abos', 'leer');
    const a = await legeAboAn(db, r.id, abo(), '2026-10-20');
    expect(await markiereAboBezahlt(db, a.id, '2026-12-20')).toBe('2026-11-15');
    expect(await markiereAboBezahlt(db, a.id, '2026-12-20')).toBe('2026-12-15');
    expect(await markiereAboBezahlt(db, a.id, '2026-12-20')).toBeNull();
  });
  it('automatisch bezahlte Abos sind nie offen', async () => {
    const db = neueDb();
    const r = await legeRubrikAn(db, 'Abos', 'leer');
    const a = await legeAboAn(db, r.id, abo({ automatisch: true }), '2026-01-01');
    expect(offeneFaelligkeit(a, '2026-12-30')).toBeNull();
    expect(await markiereAboBezahlt(db, a.id, '2026-12-30')).toBeNull();
  });
  it('Zähler der Abos pro Rubrik für die Kachel: alle aktiven, gelöschte nicht, offene getrennt', async () => {
    const db = neueDb();
    const r = await legeRubrikAn(db, 'Abos', 'leer');
    const a = await legeAboAn(db, r.id, abo({ name: 'A' }), '2026-11-01');
    await legeAboAn(db, r.id, abo({ name: 'B', automatisch: true }), '2026-11-01');
    const c = await legeAboAn(db, r.id, abo({ name: 'C' }), '2026-11-01');
    expect(await zaehleAbosProRubrik(db)).toEqual({ [r.id]: 3 });
    expect(await zaehleOffeneAbos(db, '2026-12-20')).toEqual({ [r.id]: 2 }); // A und C, B ist automatisch
    await loescheAbo(db, c.id);
    expect(await zaehleAbosProRubrik(db)).toEqual({ [r.id]: 2 });
    expect(await zaehleOffeneAbos(db, '2026-12-20')).toEqual({ [r.id]: 1 }); // das gelöschte C zählt nicht mehr
    await loescheAbo(db, a.id);
    expect(await zaehleOffeneAbos(db, '2026-12-20')).toEqual({});
    expect(await zaehleAbosProRubrik(db)).toEqual({ [r.id]: 1 });
  });
  it('Zähler der offenen Abos pro Rubrik', async () => {
    const db = neueDb();
    const r = await legeRubrikAn(db, 'Abos', 'leer');
    await legeAboAn(db, r.id, abo({ name: 'A' }), '2026-11-01');
    await legeAboAn(db, r.id, abo({ name: 'B', automatisch: true }), '2026-11-01');
    expect(await zaehleOffeneAbos(db, '2026-12-20')).toEqual({ [r.id]: 1 });
  });
  it('prüft Eingaben: Name, Betrag, Tag, Monat bei jährlich, doppelt', async () => {
    const db = neueDb();
    const r = await legeRubrikAn(db, 'Abos', 'leer');
    await expect(legeAboAn(db, r.id, abo({ name: '  ' }))).rejects.toThrow('Name');
    await expect(legeAboAn(db, r.id, abo({ betrag: -1 }))).rejects.toThrow('Betrag');
    await expect(legeAboAn(db, r.id, abo({ tag: 32 }))).rejects.toThrow('Tag');
    await expect(legeAboAn(db, r.id, abo({ rhythmus: 'jaehrlich', monat: null }))).rejects.toThrow('Monat');
    await legeAboAn(db, r.id, abo());
    await expect(legeAboAn(db, r.id, abo({ name: 'spotify' }))).rejects.toThrow('schon');
  });
  it('ändern und löschen', async () => {
    const db = neueDb();
    const r = await legeRubrikAn(db, 'Abos', 'leer');
    const a = await legeAboAn(db, r.id, abo());
    await aendereAbo(db, a.id, abo({ betrag: 15, rhythmus: 'jaehrlich', monat: 6 }));
    const g = (await ladeAbos(db, r.id))[0]!;
    expect([g.betrag, g.rhythmus, g.monat]).toEqual([15, 'jaehrlich', 6]);
    await loescheAbo(db, a.id);
    expect(await ladeAbos(db, r.id)).toEqual([]);
  });
  it('heute() hat die Form JJJJ-MM-TT', () => expect(heute()).toMatch(/^\d{4}-\d{2}-\d{2}$/));
});

describe('Anbieter und Zahlungsarten', () => {
  it('Vorgaben stehen mit festen Ids da, doppeltes Aufrufen ändert nichts', async () => {
    const db = neueDb();
    await stelleStandardSicher(db);
    await stelleStandardSicher(db);
    expect((await ladeAnbieter(db)).map((a) => a.name)).toEqual(['Amazon', 'Brack', 'Digitec', 'Galaxus', 'Temu']);
    expect((await ladeZahlungsarten(db)).map((a) => a.name)).toEqual(['Twint', 'Debit', 'Kreditkarte', 'Rechnung']);
    expect((await ladeAnbieter(db))[0]!.id).toBe('anbieter-amazon');
  });
  it('neue ergänzen, gleiche (anders geschrieben) nicht doppelt', async () => {
    const db = neueDb();
    await stelleStandardSicher(db);
    const n = await legeAnbieterAn(db, '  aliexpress ');
    expect(n.name).toBe('Aliexpress');
    expect((await legeAnbieterAn(db, 'TEMU')).id).toBe('anbieter-temu');
    expect((await legeZahlungsartAn(db, 'PayPal')).name).toBe('PayPal');
    expect(await ladeAnbieter(db)).toHaveLength(6);
    await expect(legeAnbieterAn(db, ' ')).rejects.toThrow('Namen');
  });
});

describe('Bestellungen', () => {
  const einr = async () => {
    const db = neueDb();
    await stelleStandardSicher(db);
    await ersterStart(db);
    const r = (await ladeRubriken(db))[0]!;
    const l = await legeListeAn(db, r.id, 'Online (Amazon, Brack)');
    return { db, r, l };
  };
  const eingabe = (extra: Partial<BestellungEingabe> = {}): BestellungEingabe => ({
    anbieterId: 'anbieter-temu', zahlungsartId: 'zahlungsart-twint', bestelldatum: '2026-12-02', betrag: 23.45, status: 'bestellt', notiz: null,
    positionen: [{ text: 'LED-Streifen', url: 'temu.com/led', artikelId: null, anzahl: 2 }], ...extra,
  });
  it('Bestellen aus der Kasse: Artikel werden unterwegs, Löschen und Erhalten', async () => {
    const { db, r, l } = await einr();
    const kat = (await ladeKategorien(db)).kategorien[0]!;
    const neu = async (name: string) => {
      const a = await legeArtikelAn(db, { rubrikId: r.id, listenIds: [l.id], kategorieId: kat.id, name, anzahl: 1, einheitId: null });
      await setzeStatus(db, r.id, a.id, 'imWarenkorb', undefined, undefined, l.id);
      return a.id;
    };
    const status = async (id: string) => (await db.artikelRubriken.where('[artikelId+rubrikId]').equals([id, r.id]).first())!.status;
    const x = await neu('Kabel');
    const y = await neu('Klingen');
    const pos = (id: string) => ({ text: 'a', url: null, artikelId: id, anzahl: 1 });
    // Klingen wurden im Formular entfernt: sie bleiben in der Kasse.
    const b = await legeBestellungAn(db, r.id, l.id, eingabe({ positionen: [pos(x)], ausKasse: [x, y] }));
    expect([await status(x), await status(y)]).toEqual(['vorhanden', 'imWarenkorb']);
    expect([...(await ladeUnterwegs(db, r.id))]).toEqual([[x, '2026-12-02']]);
    await loescheBestellung(db, b.id);
    expect(await status(x)).toBe('imWarenkorb');
    expect((await ladeUnterwegs(db, r.id)).size).toBe(0);
    await stelleBestellungWiederHer(db, b.id);
    expect(await status(x)).toBe('vorhanden');
    await markiereBestellungErhalten(db, b.id);
    expect((await ladeUnterwegs(db, r.id)).size).toBe(0);
    await loescheBestellung(db, b.id);
    expect(await status(x)).toBe('vorhanden');
  });
  it('Summe im Laden: 500 g zählt als eine Packung, Stück werden gerechnet', async () => {
    const { db, r, l } = await einr();
    const kat = (await ladeKategorien(db)).kategorien[0]!;
    const einheiten = await db.einheiten.toArray();
    const neu = async (name: string, anzahl: number, einheit: string, preis: number) => {
      const a = await legeArtikelAn(db, { rubrikId: r.id, listenIds: [l.id], kategorieId: kat.id, name, anzahl, einheitId: einheiten.find((e) => e.name === einheit)!.id });
      const v = (await db.artikelListen.where('[artikelId+listeId]').equals([a.id, l.id]).first())!;
      await db.artikelListen.update(v.id, { preis });
    };
    await neu('Hack', 500, 'g', 7.5);
    await neu('Joghurt', 3, 'Stk', 2);
    expect((await ladeListenUebersicht(db, r.id)).find((x) => x.liste.id === l.id)!.summe).toBe(13.5);
  });
  it('Wieder gebraucht: die Lieferung nimmt den Artikel nicht von der Liste', async () => {
    const { db, r, l } = await einr();
    const kat = (await ladeKategorien(db)).kategorien[0]!;
    const status = async (id: string) => (await db.artikelRubriken.where('[artikelId+rubrikId]').equals([id, r.id]).first())!.status;
    const neu = async (name: string) => (await legeArtikelAn(db, { rubrikId: r.id, listenIds: [l.id], kategorieId: kat.id, name, anzahl: 1, einheitId: null })).id;
    const [kasse, direkt, erneut] = [await neu('A'), await neu('B'), await neu('C')];
    await setzeStatus(db, r.id, kasse, 'imWarenkorb', undefined, undefined, l.id);
    const pos = (id: string) => ({ text: 'x', url: null, artikelId: id, anzahl: 1 });
    const b = await legeBestellungAn(db, r.id, l.id, eingabe({ positionen: [pos(kasse), pos(direkt), pos(erneut)], ausKasse: [kasse] }));
    await new Promise((f) => setTimeout(f, 5));
    await setzeStatus(db, r.id, kasse, 'imWarenkorb', undefined, undefined, l.id);
    await setzeStatus(db, r.id, erneut, 'benoetigt', undefined, undefined, l.id);
    await markiereBestellungErhalten(db, b.id);
    // «direkt» stand seit vor der Bestellung auf der Liste und gilt jetzt als vorhanden.
    expect([await status(kasse), await status(direkt), await status(erneut)]).toEqual(['imWarenkorb', 'vorhanden', 'benoetigt']);
  });
  it('Adressen werden ergänzt und geprüft', () => {
    expect(normalisiereUrl('temu.com/led')).toBe('https://temu.com/led');
    expect(normalisiereUrl(' https://www.amazon.de/dp/B0 ')).toBe('https://www.amazon.de/dp/B0');
    expect(normalisiereUrl('')).toBeNull();
    expect(() => normalisiereUrl('kein url')).toThrow('ungültig');
    expect(() => normalisiereUrl('javascript:alert(1)')).toThrow('ungültig');
    expect(() => normalisiereUrl('https://localhost')).toThrow('ungültig');
  });
  it('anlegen: mehrere Positionen mit URL, neueste zuerst', async () => {
    const { db, r, l } = await einr();
    await legeBestellungAn(db, r.id, l.id, eingabe({ bestelldatum: '2026-11-20' }));
    await legeBestellungAn(db, r.id, l.id, eingabe({ positionen: [{ text: 'A', url: null, artikelId: null, anzahl: 1 }, { text: 'B', url: 'https://x.ch/b', artikelId: null, anzahl: 3 }, { text: '', url: null, artikelId: null, anzahl: 1 }] }));
    const alle = await ladeBestellungen(db, l.id);
    expect(alle.map((b) => b.bestellung.bestelldatum)).toEqual(['2026-12-02', '2026-11-20']);
    expect(alle[0]!.positionen.map((p) => [p.text, p.url, p.anzahl])).toEqual([['A', null, 1], ['B', 'https://x.ch/b', 3]]);
  });
  it('rot gilt für alle, die nicht erhalten sind, und verschwindet beim Erhalten', async () => {
    const { db, r, l } = await einr();
    const b = await legeBestellungAn(db, r.id, l.id, eingabe());
    expect(await zaehleNichtErhalten(db)).toEqual({ [l.id]: 1 });
    await markiereBestellungErhalten(db, b.id);
    expect(await zaehleNichtErhalten(db)).toEqual({});
  });
  it('erhalten macht verknüpfte Artikel «vorhanden»', async () => {
    const { db, r, l } = await einr();
    const kategorieId = (await ladeKategorien(db)).kategorien[0]!.id;
    const art = await legeArtikelAn(db, { name: 'Glühbirne', anzahl: 1, einheitId: null, kategorieId, rubrikId: r.id, listenIds: [l.id] });
    const b = await legeBestellungAn(db, r.id, l.id, eingabe({ positionen: [{ text: '', url: null, artikelId: art.id, anzahl: 1 }] }));
    expect((await db.artikelRubriken.where('artikelId').equals(art.id).first())!.status).toBe('benoetigt');
    await markiereBestellungErhalten(db, b.id);
    expect((await db.artikelRubriken.where('artikelId').equals(art.id).first())!.status).toBe('vorhanden');
  });
  it('ändern ersetzt die Positionen, prüft Eingaben', async () => {
    const { db, r, l } = await einr();
    const b = await legeBestellungAn(db, r.id, l.id, eingabe());
    await aendereBestellung(db, b.id, eingabe({ betrag: 10, positionen: [{ text: 'Neu', url: null, artikelId: null, anzahl: 1 }] }));
    const g = (await ladeBestellungen(db, l.id))[0]!;
    expect(g.bestellung.betrag).toBe(10);
    expect(g.positionen.map((p) => p.text)).toEqual(['Neu']);
    await expect(legeBestellungAn(db, r.id, l.id, eingabe({ anbieterId: '' }))).rejects.toThrow('Anbieter');
    await expect(legeBestellungAn(db, r.id, l.id, eingabe({ bestelldatum: '2.12.2026' }))).rejects.toThrow('Datum');
    await expect(legeBestellungAn(db, r.id, l.id, eingabe({ betrag: -5 }))).rejects.toThrow('Betrag');
    await expect(legeBestellungAn(db, r.id, l.id, eingabe({ positionen: [{ text: 'x', url: 'kein url', artikelId: null, anzahl: 1 }] }))).rejects.toThrow('ungültig');
    await expect(legeBestellungAn(db, r.id, l.id, eingabe({ anbieterId: 'gibts-nicht' }))).rejects.toThrow('Anbieter');
  });
});

describe('Monatsübersicht', () => {
  const b = (d: string, betrag: number | null, z: string | null, g: string | null = null) => ({ bestelldatum: d, betrag, zahlungsartId: z, geloeschtAm: g });
  const a = (extra: Partial<Parameters<typeof monatsuebersicht>[1][number]> = {}) => ({ id: 'x', erstelltAm: '', geaendertAm: '', geloeschtAm: null, rubrikId: 'r', name: 'S', betrag: 10, rhythmus: 'monatlich' as const, tag: 5, monat: null, zahlungsartId: 'k', automatisch: true, bezahltBis: null, notiz: null, ...extra });
  it('summiert je Zahlungsart und rechnet Abos in ihrem Monat mit', () => {
    const u = monatsuebersicht([b('2026-12-02', 10.1, 'k'), b('2026-12-20', 0.2, 'k'), b('2026-12-03', 5, 't'), b('2026-11-30', 99, 'k'), b('2026-12-04', 50, 'k', '2026-12-05')], [a(), a({ rhythmus: 'jaehrlich', monat: 3, betrag: 99 }), a({ rhythmus: 'jaehrlich', monat: 12, betrag: 120, zahlungsartId: 't' })], '2026-12');
    const k = u.zeilen.find((z) => z.zahlungsartId === 'k')!;
    expect([k.bestellungen, k.abos, k.summe]).toEqual([10.3, 10, 20.3]);
    const t = u.zeilen.find((z) => z.zahlungsartId === 't')!;
    expect([t.bestellungen, t.abos, t.summe]).toEqual([5, 120, 125]);
    expect(u.total).toBe(145.3);
  });
  it('Bestellungen, die noch unterwegs sind, zählen nicht mit', () => {
    const u = monatsuebersicht([{ ...b('2026-12-02', 10, 'k'), status: 'erhalten' as const }, { ...b('2026-12-03', 25.5, 'k'), status: 'bestellt' as const }, { ...b('2026-12-04', null, 't'), status: 'bestellt' as const }], [], '2026-12');
    expect(u.total).toBe(10);
    expect(u.unterwegs).toEqual({ anzahl: 2, betrag: 25.5 });
    expect(u.ohneBetrag).toBe(0);
    expect(u.zeilen.map((z) => [z.zahlungsartId, z.summe])).toEqual([['k', 10], ['t', 0]]);
  });
  it('Bestellungen ohne Betrag werden gezählt, nicht gerechnet', () => {
    expect(monatsuebersicht([b('2026-12-02', null, 'k')], [], '2026-12').ohneBetrag).toBe(1);
  });
  it('Monate, neuester zuerst, mit dem aktuellen', () => {
    expect(monateMitDaten([b('2026-10-02', 1, null), b('2026-12-02', 1, null)], '2026-12')).toEqual(['2026-12', '2026-10']);
    expect(monateMitDaten([], '2026-12')).toEqual(['2026-12']);
  });
  it('Differenz zur Rechnung ohne Fliesskomma-Reste', () => expect(differenz(145.3, 145.1)).toBe(0.2));
});

describe('Datenbank-Upgrade von Version 2 auf 3', () => {
  it('bestehende Daten bleiben, die neuen Tabellen sind da', async () => {
    const { default: Dexie } = await import('dexie');
    const name = 'upgrade-' + crypto.randomUUID();
    const alt = new Dexie(name);
    alt.version(1).stores({ rubriken: 'id, besitzerId, geloeschtAm', meta: 'key', bestellungen: 'id, rubrikId, status' });
    alt.version(2).stores({ rubriken: 'id, besitzerId, geloeschtAm', meta: 'key', bestellungen: 'id, rubrikId, status', fotos: 'id' });
    await alt.open();
    await alt.table('rubriken').add({ id: 'r1', name: 'Shoppen', besitzerId: 'lokal', geloeschtAm: null });
    await alt.table('meta').add({ key: 'name', value: 'Wänu' });
    alt.close();
    const neu = new ButlerDB(name);
    await neu.open();
    expect((await neu.rubriken.get('r1'))?.name).toBe('Shoppen');
    expect((await neu.meta.get('name'))?.value).toBe('Wänu');
    expect(await neu.abos.count()).toBe(0);
    expect(await neu.anbieter.count()).toBe(0);
    await stelleStandardSicher(neu);
    expect(await neu.zahlungsarten.count()).toBe(4);
    neu.close();
  });
});

describe('Abos pro rata, per Ende Monat', () => {
  const a = (extra: Partial<Parameters<typeof abosPerMonatsende>[0][number]> = {}) => ({ id: 'x' + Math.random(), erstelltAm: '2026-01-10T10:00:00.000Z', geaendertAm: '', geloeschtAm: null, rubrikId: 'r', name: 'S', betrag: 10, rhythmus: 'monatlich' as const, tag: 5, monat: null, zahlungsartId: null, automatisch: true, bezahltBis: null, notiz: null, ...extra });
  it('jährliche Abos zählen ein Zwölftel, in jedem Monat', () => {
    const abos = [a({ name: 'Spotify', betrag: 13.9 }), a({ name: 'Roboform', betrag: 36, rhythmus: 'jaehrlich', monat: 3 }), a({ name: 'Evernote', betrag: 100, rhythmus: 'jaehrlich', monat: 11 })];
    for (const monat of ['2026-02', '2026-03', '2026-11']) {
      const u = abosPerMonatsende(abos, monat);
      expect(u.zeilen.map((z) => [z.abo.name, z.betrag])).toEqual([['Evernote', 8.33], ['Spotify', 13.9], ['Roboform', 3]].sort((x, y) => (y[1] as number) - (x[1] as number)));
      expect(u.total).toBe(25.23);
    }
  });
  it('ein Abo zählt ab dem Monat der Anlage und bis vor seiner Löschung', () => {
    const abos = [a({ name: 'Alt', erstelltAm: '2026-03-01T00:00:00.000Z', geloeschtAm: '2026-06-15T00:00:00.000Z' }), a({ name: 'Neu', erstelltAm: '2026-05-01T00:00:00.000Z' })];
    expect(abosPerMonatsende(abos, '2026-02').zeilen).toEqual([]);
    expect(abosPerMonatsende(abos, '2026-03').zeilen.map((z) => z.abo.name)).toEqual(['Alt']);
    expect(abosPerMonatsende(abos, '2026-05').zeilen.map((z) => z.abo.name).sort()).toEqual(['Alt', 'Neu']);
    expect(abosPerMonatsende(abos, '2026-06').zeilen.map((z) => z.abo.name)).toEqual(['Neu']);
  });
  it('die Rechnung der Karte bleibt davon getrennt: jährliche Abos stehen dort nur im Zahlungsmonat', () => {
    const jaehrlich = a({ betrag: 120, rhythmus: 'jaehrlich', monat: 3, zahlungsartId: 'k' });
    expect(monatsuebersicht([], [jaehrlich], '2026-03').total).toBe(120);
    expect(monatsuebersicht([], [jaehrlich], '2026-04').total).toBe(0);
    expect(abosPerMonatsende([jaehrlich], '2026-04').total).toBe(10);
  });
  it('Monate von der ersten Anlage bis heute, neuester zuerst', () => {
    expect(abosMonate([a({ erstelltAm: '2025-11-03T00:00:00.000Z' })], '2026-02')).toEqual(['2026-02', '2026-01', '2025-12', '2025-11']);
    expect(abosMonate([], '2026-02')).toEqual(['2026-02']);
  });
});

describe('Kategorien: Sonstiges ganz unten', () => {
  it('auch wenn danach noch eine Oberkategorie dazukommt', async () => {
    const { ersterStart } = await import('./seed');
    const { ladeKategorien } = await import('./kategorien');
    const db = neueDb();
    await ersterStart(db);
    const t = new Date().toISOString();
    await db.oberkategorien.add({ id: 'o-reise', erstelltAm: t, geaendertAm: t, geloeschtAm: null, name: 'Reise & Freizeit', position: 99 });
    const { ober } = await ladeKategorien(db);
    expect(ober[ober.length - 1]!.name).toBe('Sonstiges');
    expect(ober.map((o) => o.name)).toContain('Reise & Freizeit');
  });
});

describe('Symbole der Abos', () => {
  it('Website normalisieren: Adresse, Protokoll, www und Pfad weg, Leeres ist null, Unbrauchbares wirft', () => {
    expect(normalisiereWebsite('spotify.com')).toBe('spotify.com');
    expect(normalisiereWebsite(' https://www.Spotify.com/de/premium?x=1#a ')).toBe('spotify.com');
    expect(normalisiereWebsite('http://wingo.ch:8080/')).toBe('wingo.ch');
    expect(normalisiereWebsite('one.google.com')).toBe('one.google.com');
    expect(normalisiereWebsite('')).toBeNull();
    expect(normalisiereWebsite(null)).toBeNull();
    expect(normalisiereWebsite('   ')).toBeNull();
    expect(() => normalisiereWebsite('spotify')).toThrow('Website');
    expect(() => normalisiereWebsite('spo tify.com')).toThrow('Website');
    expect(() => normalisiereWebsite('javascript:alert(1)')).toThrow('Website');
  });
  it('schlägt zu bekannten Namen eine Website vor, nicht zu unbekannten', () => {
    expect(schlageWebsiteVor('Spotify')).toBe('spotify.com');
    expect(schlageWebsiteVor('Spotify Premium')).toBe('spotify.com');
    expect(schlageWebsiteVor('Microsoft OneDrive')).toBe('onedrive.com');
    expect(schlageWebsiteVor('Google One')).toBe('google.com');
    expect(schlageWebsiteVor('Google Fotos')).toBe('google.com');
    expect(schlageWebsiteVor('Wingo')).toBe('wingo.ch');
    expect(schlageWebsiteVor('Claude')).toBe('claude.ai');
    expect(schlageWebsiteVor('Salzstreuer')).toBeNull(); // «salt» ist nur ein ganzes Wort
    expect(schlageWebsiteVor('Mein Verein')).toBeNull();
    expect(schlageWebsiteVor('')).toBeNull();
  });
  it('Symbol-Adresse und Anfangsbuchstabe', () => {
    expect(symbolUrl('spotify.com')).toBe('https://www.google.com/s2/favicons?domain=spotify.com&sz=128');
    expect(symbolUrl2('pricelabs.co')).toBe('https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https%3A%2F%2Fpricelabs.co&size=128');
    expect(MIN_BREITE).toEqual([32, 16]);
    expect(anfangsbuchstabe('wingo')).toBe('W');
    expect(anfangsbuchstabe('  äpfel')).toBe('Ä');
    expect(anfangsbuchstabe('')).toBe('?');
  });
  it('das Abo speichert die Website, ältere Abos haben keine, Ändern und Leeren geht', async () => {
    const db = neueDb();
    const r = await legeRubrikAn(db, 'Abos', 'leer');
    const a = await legeAboAn(db, r.id, abo({ name: 'Spotify', website: 'https://www.spotify.com/ch' }), '2026-11-01');
    expect((await db.abos.get(a.id))!.website).toBe('spotify.com');
    const b = await legeAboAn(db, r.id, abo({ name: 'Ohne' }), '2026-11-01');
    expect((await db.abos.get(b.id))!.website).toBeNull();
    await aendereAbo(db, a.id, abo({ name: 'Spotify', website: '' }));
    expect((await db.abos.get(a.id))!.website).toBeNull();
    await aendereAbo(db, a.id, abo({ name: 'Spotify', website: 'spotify.com' }));
    expect((await db.abos.get(a.id))!.website).toBe('spotify.com');
    await expect(legeAboAn(db, r.id, abo({ name: 'Schlecht', website: 'ohne punkt' }), '2026-11-01')).rejects.toThrow('Website');
  });
});

describe('Symbole der Läden', () => {
  it('bekannte Läden bekommen einen Vorschlag, unbekannte und Mehrdeutige nicht', () => {
    expect(schlageLadenWebsiteVor('Migros')).toBe('migros.ch');
    expect(schlageLadenWebsiteVor('Coop')).toBe('coop.ch');
    expect(schlageLadenWebsiteVor('Toom Baumarkt')).toBe('toom.ch');
    expect(schlageLadenWebsiteVor('Coop Pronto')).toBe('coop-pronto.ch');
    expect(schlageLadenWebsiteVor('Migrolino Densbüren')).toBe('migrolino.ch');
    expect(schlageLadenWebsiteVor('Bäckerei Müller')).toBeNull();
    expect(schlageLadenWebsiteVor('Online (Amazon, Brack, Digitec)')).toBeNull();
    expect(schlageLadenWebsiteVor('')).toBeNull();
  });
  it('die Anzeige nimmt die gespeicherte Website, sonst den Vorschlag', () => {
    expect(ladenWebsite({ name: 'Migros', website: null })).toBe('migros.ch');
    expect(ladenWebsite({ name: 'Migros', website: 'migros.ch/de' })).toBe('migros.ch/de');
    expect(ladenWebsite({ name: 'Metzg Hans' })).toBeNull();
  });
  it('anlegen, ändern und leeren der Website eines Ladens', async () => {
    const db = neueDb();
    await ersterStart(db);
    const r = (await ladeRubriken(db))[0]!;
    const l = await legeListeAn(db, r.id, 'Landi', { website: 'https://www.Landi.ch/de/' });
    expect((await db.listen.get(l.id))?.website).toBe('landi.ch');
    await aendereListe(db, l.id, { website: 'landi.com' });
    expect((await db.listen.get(l.id))?.website).toBe('landi.com');
    await aendereListe(db, l.id, { name: 'Landi Schinznach' });
    expect((await db.listen.get(l.id))?.website).toBe('landi.com');
    await aendereListe(db, l.id, { website: '' });
    expect((await db.listen.get(l.id))?.website).toBeNull();
    await expect(aendereListe(db, l.id, { website: 'kaputt' })).rejects.toThrow('Website');
    const ohne = await legeListeAn(db, r.id, 'Metzg');
    expect(ohne.website).toBeNull();
  });
});

describe('Nächste Zahlung nach dem Bezahlen', () => {
  const monatlich = { rhythmus: 'monatlich' as const, tag: 4, monat: null };
  it('heute fällig und bezahlt: die Zahlung danach, nicht heute', () => {
    expect(naechsteZahlung({ ...monatlich, bezahltBis: '2026-12-04' }, '2026-12-04')).toBe('2027-01-04');
  });
  it('heute fällig und noch offen: heute', () => {
    expect(naechsteZahlung({ ...monatlich, bezahltBis: '2026-11-04' }, '2026-12-04')).toBe('2026-12-04');
  });
  it('früher bezahlt oder nie bezahlt: wie bisher', () => {
    expect(naechsteZahlung({ ...monatlich, bezahltBis: null }, '2026-12-02')).toBe('2026-12-04');
    expect(naechsteZahlung({ ...monatlich, bezahltBis: '2026-12-04' }, '2026-12-10')).toBe('2027-01-04');
  });
  it('jährlich: nach dem Bezahlen in einem Jahr', () => {
    expect(naechsteZahlung({ rhythmus: 'jaehrlich', tag: 2, monat: 12, bezahltBis: '2026-12-02' }, '2026-12-02')).toBe('2027-12-02');
  });
  it('Monatsende: bezahlt am 31., nächste Zahlung am letzten Tag des Folgemonats', () => {
    expect(naechsteZahlung({ rhythmus: 'monatlich', tag: 31, monat: null, bezahltBis: '2026-12-31' }, '2026-12-31')).toBe('2027-01-31');
  });
});

describe('Einzelposten der Monatsübersicht', () => {
  const abo = { id: 'a1', erstelltAm: '', geaendertAm: '', geloeschtAm: null, rubrikId: 'r', name: 'S', betrag: 13, rhythmus: 'monatlich' as const, tag: 5, monat: null, zahlungsartId: null, automatisch: true, bezahltBis: null, notiz: null };
  const b = (id: string, bestelldatum: string, betrag: number | null, geloeschtAm: string | null = null) => ({ id, bestelldatum, betrag, zahlungsartId: 'k', geloeschtAm });

  it('listet Bestellungen und fällige Abos des Monats nach Datum', () => {
    const p = monatsposten([b('x', '2026-12-14', 60), b('y', '2026-12-03', null), b('alt', '2026-11-30', 9), b('weg', '2026-12-04', 5, 'z')], [abo], '2026-12');
    expect(p.map((x) => [x.typ, x.id, x.datum, x.betrag, x.zahlungsartId])).toEqual([
      ['bestellung', 'y', '2026-12-03', null, 'k'],
      ['abo', 'a1', '2026-12-05', 13, null],
      ['bestellung', 'x', '2026-12-14', 60, 'k'],
    ]);
  });
});

describe('Abos in früheren Monaten und Bestellmenge', () => {
  const abo = { id: 'a', erstelltAm: '2026-05-10T00:00:00Z', geaendertAm: '', geloeschtAm: '2026-09-02T00:00:00Z', rubrikId: 'r', name: 'S', betrag: 10, rhythmus: 'monatlich' as const, tag: 5, monat: null, zahlungsartId: null, automatisch: true, bezahltBis: null, notiz: null };
  it('zählt von der Erfassung bis zum Monat vor der Löschung', () => {
    expect(['2026-04', '2026-05', '2026-08', '2026-09'].map((m) => monatsuebersicht([], [abo], m).total)).toEqual([0, 10, 10, 0]);
    expect(monatsposten([], [abo], '2026-08')).toHaveLength(1);
    expect(monateMitDaten([], '2026-07', [abo])).toEqual(['2026-07', '2026-06', '2026-05']);
  });
  it('Gewicht, Volumen und Länge sind keine Stückzahl', () => {
    expect([bestellAnzahl(500, 'g'), bestellAnzahl(2, 'l'), bestellAnzahl(30, 'cm'), bestellAnzahl(3, 'Stk'), bestellAnzahl(4, 'Dose'), bestellAnzahl(null, null)]).toEqual([1, 1, 1, 3, 4, 1]);
  });
});
