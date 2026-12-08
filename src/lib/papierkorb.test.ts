import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { legeArtikelAn, loescheArtikel } from './artikel';
import { ButlerDB } from './db';
import { legeAboAn, loescheAbo } from './abos';
import { legeListeAn, loescheListe } from './listen';
import { ladeKategorien } from './kategorien';
import { ladePapierkorb, leereAlteEintraege, leerePapierkorb, loescheEndgueltig, stelleAusPapierkorbWiederHer } from './papierkorb';
import { ladeRubriken, legeRubrikAn, loescheRubrik } from './rubriken';
import { ersterStart } from './seed';
import { stelleStandardSicher } from './zahlung';

const neueDb = () => new ButlerDB('test-' + crypto.randomUUID());
const einr = async () => {
  const db = neueDb();
  await stelleStandardSicher(db);
  await ersterStart(db);
  const r = (await ladeRubriken(db))[0]!;
  const l = await legeListeAn(db, r.id, 'Migros');
  const kategorieId = (await ladeKategorien(db)).kategorien[0]!.id;
  const art = await legeArtikelAn(db, { name: 'Glühbirne', anzahl: 1, einheitId: null, kategorieId, rubrikId: r.id, listenIds: [l.id] });
  return { db, r, l, art };
};

describe('Papierkorb', () => {
  it('zeigt Gelöschtes, neueste zuerst, und holt Artikel zurück', async () => {
    const { db, art } = await einr();
    expect(await ladePapierkorb(db)).toEqual([]);
    await loescheArtikel(db, art.id);
    const k = await ladePapierkorb(db);
    expect(k).toHaveLength(1);
    expect(k[0]).toMatchObject({ art: 'artikel', id: art.id, titel: 'Glühbirne' });
    await stelleAusPapierkorbWiederHer(db, 'artikel', art.id);
    expect(await ladePapierkorb(db)).toEqual([]);
    expect((await db.artikel.get(art.id))!.geloeschtAm).toBeNull();
  });

  it('Laden: beim Zurückholen kommen die mit gelöschten Artikel der Rubrik mit', async () => {
    const { db, r, l, art } = await einr();
    await loescheListe(db, l.id);
    expect((await ladePapierkorb(db)).map((e) => e.art)).toEqual(['laeden']);
    expect((await ladePapierkorb(db))[0]!.zusatz).toBe(r.name);
    await stelleAusPapierkorbWiederHer(db, 'laeden', l.id);
    expect((await db.listen.get(l.id))!.geloeschtAm).toBeNull();
    const zeile = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([art.id, r.id]).first();
    expect(zeile!.geloeschtAm).toBeNull();
  });

  it('Zurückholen scheitert verständlich, wenn der Name inzwischen vergeben ist', async () => {
    const { db, r, l } = await einr();
    await loescheListe(db, l.id);
    await legeListeAn(db, r.id, 'Migros');
    await expect(stelleAusPapierkorbWiederHer(db, 'laeden', l.id)).rejects.toThrow(/schon/);
  });

  it('endgültig: Inhalt leer, Marke gesetzt, nicht mehr im Papierkorb und nicht zurückholbar, Zeile bleibt für den Abgleich', async () => {
    const { db, art } = await einr();
    await loescheArtikel(db, art.id);
    await loescheEndgueltig(db, 'artikel', art.id);
    const z = (await db.artikel.get(art.id))!;
    expect(z).toMatchObject({ endgueltig: true, name: '', nameNorm: '', notiz: null });
    expect(z.geloeschtAm).not.toBeNull();
    expect(await ladePapierkorb(db)).toEqual([]);
  });

  it('endgültig löscht nur, was im Papierkorb liegt', async () => {
    const { db, art } = await einr();
    await loescheEndgueltig(db, 'artikel', art.id);
    expect((await db.artikel.get(art.id))!.name).toBe('Glühbirne');
  });

  it('Rubrik und Abo: leeren und nach Alter leeren', async () => {
    const { db, r } = await einr();
    const abosRubrik = await legeRubrikAn(db, 'Abos', 'abos');
    const abo = await legeAboAn(db, abosRubrik.id, { name: 'Spotify', betrag: 13.9, rhythmus: 'monatlich', tag: 15, monat: null, zahlungsartId: null, automatisch: false, notiz: 'geheim' });
    await loescheAbo(db, abo.id);
    await loescheRubrik(db, r.id);
    expect((await ladePapierkorb(db)).map((e) => e.art).sort()).toEqual(['abos', 'rubriken']);
    // Eintrag künstlich alt machen: nur der alte wird nach 30 Tagen geleert
    await db.abos.update(abo.id, { geloeschtAm: new Date(Date.now() - 40 * 86400000).toISOString() });
    expect(await leereAlteEintraege(db, 30)).toBe(1);
    expect((await db.abos.get(abo.id))!).toMatchObject({ endgueltig: true, name: '', notiz: null });
    expect((await ladePapierkorb(db)).map((e) => e.art)).toEqual(['rubriken']);
    expect(await leereAlteEintraege(db, 0)).toBe(0); // nie
    expect(await leerePapierkorb(db)).toBe(1);
    expect(await ladePapierkorb(db)).toEqual([]);
  });
});
