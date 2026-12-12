import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ButlerDB } from './db';
import { alleFotoIds, entferneEinzelFoto, fuegeFotoHinzu, MAX_FOTOS, setzeHauptfoto } from './fotos';

const bild = () => ({ blob: new Blob(['x']), breite: 10, hoehe: 10 });

describe('Mehrere Fotos', () => {
  it('Hauptfoto, weitere, Wechsel, Entfernen und Grenze', async () => {
    const db = new ButlerDB('fotos-' + crypto.randomUUID());
    const t = new Date().toISOString();
    await db.artikel.add({ id: 'a1', erstelltAm: t, geaendertAm: t, geloeschtAm: null, name: 'Test', nameNorm: 'test', notiz: null, barcodes: [], produktinfo: null, fotoRef: null } as never);
    const f1 = await fuegeFotoHinzu(db, 'a1', bild());
    const f2 = await fuegeFotoHinzu(db, 'a1', bild());
    const f3 = await fuegeFotoHinzu(db, 'a1', bild());
    let a = (await db.artikel.get('a1'))!;
    expect(a.fotoRef).toBe(f1);
    expect(a.weitereFotos).toEqual([f2, f3]);
    await setzeHauptfoto(db, 'a1', f3);
    a = (await db.artikel.get('a1'))!;
    expect(alleFotoIds(a)).toEqual([f3, f1, f2]);
    await entferneEinzelFoto(db, 'a1', f3);
    a = (await db.artikel.get('a1'))!;
    expect(a.fotoRef).toBe(f1);
    expect(await db.fotos.get(f3)).toBeUndefined();
    await entferneEinzelFoto(db, 'a1', f1);
    await entferneEinzelFoto(db, 'a1', f2);
    a = (await db.artikel.get('a1'))!;
    expect(a.fotoRef).toBeNull();
    expect(a.weitereFotos).toBeUndefined();
    for (let i = 0; i < MAX_FOTOS; i++) await fuegeFotoHinzu(db, 'a1', bild());
    await expect(fuegeFotoHinzu(db, 'a1', bild())).rejects.toThrow();
    expect(await db.fotos.count()).toBe(MAX_FOTOS);
  });
});
