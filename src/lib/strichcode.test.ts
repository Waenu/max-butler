import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { codeVarianten, ladeBild, leseProdukt, parseMenge, sucheProdukt, sucheProduktDetail } from './katalog';
import { ButlerDB } from './db';
import { legeArtikelAn } from './artikel';
import { ladeKategorien } from './kategorien';
import { legeListeAn } from './listen';
import { ladeRubriken } from './rubriken';
import { ersterStart } from './seed';
import { akzeptiereLesung, istGueltigerEan, ladeArtikelPerCode, Lesefilter, letzteKategorie, normalisiereCode, ordneCodeZu, SCAN_FORMATE, setzeArtikelAufListe } from './strichcode';

const neueDb = () => new ButlerDB('test-' + crypto.randomUUID());
const antwort = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('Strichcode-Nummern', () => {
  it('Prüfziffer von EAN-13, EAN-8 und UPC-A', () => {
    expect(istGueltigerEan('7610200123457')).toBe(false);
    expect(istGueltigerEan('4006381333931')).toBe(true);
    expect(istGueltigerEan('96385074')).toBe(true);
    expect(istGueltigerEan('036000291452')).toBe(true);
    expect(istGueltigerEan('4006381333932')).toBe(false);
    expect(istGueltigerEan('12345')).toBe(false);
    expect(istGueltigerEan('abc4006381333')).toBe(false);
  });
  it('normalisiert Leerzeichen und Striche', () => {
    expect(normalisiereCode(' 4006 3813-33931 ')).toBe('4006381333931');
    expect(normalisiereCode('   ')).toBe('');
  });
});

describe('Katalog', () => {
  it('Menge lesen: Komma, ohne Leerzeichen, Gross/Klein; Mehrfachpackungen nicht', () => {
    expect(parseMenge('2,5 l')).toEqual({ menge: 2.5, einheit: 'l' });
    expect(parseMenge('750ml')).toEqual({ menge: 750, einheit: 'ml' });
    expect(parseMenge('500 G')).toEqual({ menge: 500, einheit: 'g' });
    expect(parseMenge('6 x 33 cl')).toBeNull();
    expect(parseMenge(undefined)).toBeNull();
  });
  it('Produkt lesen: deutscher Name zuerst, nur Treffer mit Status 1', () => {
    const p = leseProdukt({ status: 1, product: { product_name: 'Wall paint', product_name_de: 'Wandfarbe weiss', brands: 'Jumbo, Test', quantity: '2.5 l', image_front_url: 'https://x.ch/a.jpg' } }, 'Q');
    expect(p).toMatchObject({ name: 'Wandfarbe weiss', marke: 'Jumbo', menge: 2.5, einheit: 'l', bildUrl: 'https://x.ch/a.jpg', quelle: 'Q' });
    expect(leseProdukt({ status: 0 }, 'Q')).toBeNull();
    expect(leseProdukt({ status: 1, product: { product_name: ' ' } }, 'Q')).toBeNull();
    expect(leseProdukt({ status: 1, product: { product_name: 'X', image_url: 'http://unsicher.ch/a.jpg' } }, 'Q')?.bildUrl).toBeNull();
  });
  it('fragt die Kataloge der Reihe nach, übergeht Fehler', async () => {
    const urls: string[] = [];
    const f = async (u: string) => {
      urls.push(u);
      if (u.includes('openfoodfacts')) throw new TypeError('offline');
      if (u.includes('openproductsfacts')) return antwort({ status: 1, product: { product_name: 'Farbe Weiss', quantity: '1 l' } });
      return antwort({ status: 0 });
    };
    const p = await sucheProdukt('7610200123456', f);
    expect(p?.name).toBe('Farbe Weiss');
    expect(p?.quelle).toBe('Open Products Facts');
    expect(urls).toHaveLength(2);
    expect(urls[0]).toContain('/api/v2/product/7610200123456.json');
  });
  it('kein Treffer, Fehlerantworten und ungültige Nummern ergeben null (ohne Netz bei ungültiger Nummer)', async () => {
    expect(await sucheProdukt('7610200123456', async () => antwort({ status: 0 }))).toBeNull();
    expect(await sucheProdukt('7610200123456', async () => antwort({}, 500))).toBeNull();
    let aufrufe = 0;
    expect(await sucheProdukt('abc', async () => { aufrufe++; return antwort({}); })).toBeNull();
    expect(aufrufe).toBe(0);
  });
  it('Zeitlimit: ein hängender Katalog hält die Suche nicht auf', async () => {
    const f = (u: string, i?: RequestInit) => new Promise<Response>((_, rej) => i?.signal?.addEventListener('abort', () => rej(new Error('abgebrochen'))));
    expect(await sucheProdukt('7610200123456', f as never, 30)).toBeNull();
  });
  it('Bild laden: nur echte, nicht zu grosse Bilder', async () => {
    expect(await ladeBild('https://x.ch/a.jpg', async () => new Response(new Blob(['x'], { type: 'image/jpeg' })))).not.toBeNull();
    expect(await ladeBild('https://x.ch/a', async () => new Response(new Blob(['x'], { type: 'text/html' })))).toBeNull();
    expect(await ladeBild('https://x.ch/a', async () => new Response('', { status: 404 }))).toBeNull();
    expect(await ladeBild('https://x.ch/a', async () => { throw new Error('x'); })).toBeNull();
  });
});

describe('Artikel und Strichcode', () => {
  const einr = async () => {
    const db = neueDb();
    await ersterStart(db);
    const r = (await ladeRubriken(db))[0]!;
    const l = await legeListeAn(db, r.id, 'Jumbo');
    const kat = (await ladeKategorien(db)).kategorien;
    const a = await legeArtikelAn(db, { name: 'Farbe', anzahl: 1, einheitId: null, kategorieId: kat[0]!.id, rubrikId: r.id, listenIds: [l.id] });
    return { db, r, l, a, kat };
  };
  it('Zuordnen, Finden, Umhängen auf einen anderen Artikel', async () => {
    const { db, r, l, a, kat } = await einr();
    expect(await ladeArtikelPerCode(db, '7610200123456')).toBeNull();
    await ordneCodeZu(db, a.id, ' 7610 2001-23456 ');
    expect((await ladeArtikelPerCode(db, '7610200123456'))?.id).toBe(a.id);
    const b = await legeArtikelAn(db, { name: 'Lack', anzahl: 1, einheitId: null, kategorieId: kat[0]!.id, rubrikId: r.id, listenIds: [l.id] });
    await ordneCodeZu(db, b.id, '7610200123456');
    expect((await ladeArtikelPerCode(db, '7610200123456'))?.id).toBe(b.id);
    expect((await db.artikel.get(a.id))!.barcodes).toEqual([]);
    await expect(ordneCodeZu(db, b.id, '  ')).rejects.toThrow('leer');
  });
  it('letzte Kategorie ist die des zuletzt angelegten Artikels', async () => {
    const { db, r, l, kat } = await einr();
    await new Promise((x) => setTimeout(x, 5));
    await legeArtikelAn(db, { name: 'Neu', anzahl: 1, einheitId: null, kategorieId: kat[2]!.id, rubrikId: r.id, listenIds: [l.id] });
    expect(await letzteKategorie(db)).toBe(kat[2]!.id);
  });
  it('bekannter Artikel auf die Liste: neu in einem anderen Laden, erneut nach dem Abhaken', async () => {
    const { db, r, l, a } = await einr();
    const coop = await legeListeAn(db, r.id, 'Coop');
    await setzeArtikelAufListe(db, a.id, r.id, coop.id, 3, null);
    expect((await db.artikelListen.where('[artikelId+listeId]').equals([a.id, coop.id]).first())?.geloeschtAm).toBeNull();
    expect((await db.artikelRubriken.where('[artikelId+rubrikId]').equals([a.id, r.id]).first())).toMatchObject({ status: 'benoetigt', anzahl: 3 });
    // abgehakt (vorhanden), dann wieder gescannt
    await db.artikelRubriken.where('[artikelId+rubrikId]').equals([a.id, r.id]).modify({ status: 'vorhanden' });
    await setzeArtikelAufListe(db, a.id, r.id, l.id, 2, null);
    expect((await db.artikelRubriken.where('[artikelId+rubrikId]').equals([a.id, r.id]).first())).toMatchObject({ status: 'benoetigt', anzahl: 2 });
    await expect(setzeArtikelAufListe(db, a.id, r.id, l.id, 0, null)).rejects.toThrow('Anzahl');
  });
});

describe('Lesen: Fehllesungen abfangen', () => {
  it('die Milchflasche: 7610200390998 hat eine stimmende Prüfziffer', () => {
    expect(istGueltigerEan('7610200390998')).toBe(true);
    expect(istGueltigerEan('7610200390999')).toBe(false);
  });
  it('EAN-Lesungen zählen nur mit stimmender Prüfziffer, andere Formate immer', () => {
    expect(akzeptiereLesung('ean_13', '7610200390998')).toBe(true);
    expect(akzeptiereLesung('ean_13', '7610200390999')).toBe(false);
    expect(akzeptiereLesung('ean_8', '96385074')).toBe(true);
    expect(akzeptiereLesung('qr_code', 'https://x.ch')).toBe(true);
    expect(akzeptiereLesung('code_128', 'AB-12')).toBe(true);
    expect(akzeptiereLesung('ean_13', '  ')).toBe(false);
  });
  it('UPC-A/E sind nicht unter den gelesenen Formaten (die Fehllesung 500904390998 kam von dort)', () => {
    expect(SCAN_FORMATE).not.toContain('upc_a');
    expect(SCAN_FORMATE).not.toContain('upc_e');
    expect(SCAN_FORMATE).toContain('ean_13');
  });
  it('Lesefilter: erst bei zwei gleichen Lesungen hintereinander', () => {
    const f = new Lesefilter(2);
    expect(f.push('A')).toBeNull();
    expect(f.push('B')).toBeNull();
    expect(f.push('B')).toBe('B');
    expect(f.push(null)).toBeNull();
    expect(f.push('B')).toBeNull();
    expect(f.push('B')).toBe('B');
  });
});

describe('Katalog: Schreibweisen und Diagnose', () => {
  it('UPC-A (12) auch mit führender 0, EAN-13 mit 0 auch ohne', () => {
    expect(codeVarianten('500904390998')).toEqual(['0500904390998', '500904390998']);
    expect(codeVarianten('0500904390998')).toEqual(['0500904390998', '500904390998']);
    expect(codeVarianten('7610200390998')).toEqual(['7610200390998']);
  });
  it('fragt bei 12 Ziffern beide Schreibweisen je Katalog', async () => {
    const urls: string[] = [];
    await sucheProduktDetail('500904390998', async (u) => { urls.push(u); return antwort({ status: 0 }); });
    expect(urls).toHaveLength(6);
    expect(urls.filter((u) => u.includes('/0500904390998.json'))).toHaveLength(3);
  });
  it('nicht gefunden (Status 0 oder 404) gegen nicht erreichbar (Netzfehler, 500)', async () => {
    const nichtGefunden = await sucheProduktDetail('7610200390998', async (u) => (u.includes('openbeautyfacts') ? antwort({}, 404) : antwort({ status: 0 })));
    expect(nichtGefunden.unerreichbar).toBe(false);
    expect(nichtGefunden.antworten.map((a) => a.art)).toEqual(['nichtGefunden', 'nichtGefunden', 'nichtGefunden']);
    const netz = await sucheProduktDetail('7610200390998', async () => { throw new TypeError('offline'); });
    expect(netz.unerreichbar).toBe(true);
    expect(netz.antworten.map((a) => a.art)).toEqual(['fehler', 'fehler', 'fehler']);
    const gemischt = await sucheProduktDetail('7610200390998', async (u) => (u.includes('openfoodfacts') ? antwort({}, 500) : antwort({ status: 0 })));
    expect(gemischt.unerreichbar).toBe(false);
    expect(gemischt.antworten[0]!.art).toBe('fehler');
  });
  it('Treffer: meldet gefunden mit Katalogname', async () => {
    const r = await sucheProduktDetail('7610200390998', async () => antwort({ status: 1, product: { product_name: 'Vollmilch', brands: 'Heidi', quantity: '1 l' } }));
    expect(r.produkt).toMatchObject({ name: 'Vollmilch', marke: 'Heidi', menge: 1, einheit: 'l', quelle: 'Open Food Facts' });
    expect(r.antworten).toEqual([{ katalog: 'Open Food Facts', art: 'gefunden' }]);
  });
});
