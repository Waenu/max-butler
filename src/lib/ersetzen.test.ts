import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ButlerDB } from './db';
import { ersetzeWortImNamen, fuehreErsetzenAus, ladeNamen, planeErsetzen } from './ersetzen';
import { suchSchluessel } from './normalisieren';

const a = (id: string, name: string) => ({ id, name });

describe('Wort im Namen ersetzen', () => {
  it('nur ganze Wörter, Gross/Klein und Umlaute egal, Satzzeichen bleiben', () => {
    expect(ersetzeWortImNamen('Senkschrauben M4×20', 'senkschrauben', 'Senkkopfschrauben')).toBe('Senkkopfschrauben M4×20');
    expect(ersetzeWortImNamen('Senkschrauben', 'schrauben', 'X')).toBeNull(); // Wortteil
    expect(ersetzeWortImNamen('Schraube (Senkschraube), rot', 'Senkschraube', 'Senkkopfschraube')).toBe('Schraube (Senkkopfschraube), rot');
    expect(ersetzeWortImNamen('Dübel 8x40', 'duebel', 'X')).toBeNull();
    expect(ersetzeWortImNamen('Schraube 5×60', '5x60', '5×70')).toBe('Schraube 5×70');
  });
});

describe('Plan fürs Ersetzen', () => {
  const alle = [a('1', 'Senkschrauben M4×20'), a('2', 'Senkschrauben M4×30'), a('3', 'Senkkopfschrauben M4×30'), a('4', 'Senkschraube M6'), a('5', 'Dübel')];
  it('ändert die passenden und überspringt Namen, die es schon gibt', () => {
    const p = planeErsetzen(alle, 'Senkschrauben', 'Senkkopfschrauben');
    expect(p.aenderungen).toEqual([{ id: '1', alt: 'Senkschrauben M4×20', neu: 'Senkkopfschrauben M4×20' }]);
    expect(p.uebersprungen).toEqual([{ id: '2', name: 'Senkschrauben M4×30', neuName: 'Senkkopfschrauben M4×30' }]);
  });
  it('zwei Artikel, die beide denselben neuen Namen ergäben: nur einer wird geändert', () => {
    const p = planeErsetzen([a('1', 'Rot Schraube'), a('2', 'Rot Schrauben')], 'Schrauben', 'Schraube');
    expect(p.aenderungen).toHaveLength(0);
    expect(p.uebersprungen).toHaveLength(1);
  });
  it('leere Eingaben und unbekanntes Wort ändern nichts', () => {
    expect(planeErsetzen(alle, 'Senkschrauben', '  ').aenderungen).toEqual([]);
    expect(planeErsetzen(alle, '', 'X').aenderungen).toEqual([]);
    expect(planeErsetzen(alle, 'gibtsnicht', 'X').aenderungen).toEqual([]);
  });
});

describe('Umbenennen und Rückgängig', () => {
  it('benennt um, setzt den Suchschlüssel und stellt die alten Namen wieder her', async () => {
    const db = new ButlerDB('ers-' + crypto.randomUUID());
    const t = new Date().toISOString();
    for (const [id, name] of [['1', 'Senkschrauben M4'], ['2', 'Senkschrauben M6']] as [string, string][]) {
      await db.artikel.add({ id, erstelltAm: t, geaendertAm: t, geloeschtAm: null, name, nameNorm: suchSchluessel(name), notiz: null, barcodes: [], produktinfo: null, fotoRef: null } as never);
    }
    const plan = planeErsetzen(await ladeNamen(db), 'Senkschrauben', 'Senkkopfschrauben');
    expect(plan.aenderungen).toHaveLength(2);
    const zurueck = await fuehreErsetzenAus(db, plan.aenderungen);
    expect((await db.artikel.get('1'))?.name).toBe('Senkkopfschrauben M4');
    expect((await db.artikel.get('1'))?.nameNorm).toBe('senkkopfschrauben m4');
    // Einer wurde inzwischen von Hand geändert: der bleibt beim Rückgängig unberührt.
    await db.artikel.update('2', { name: 'Eigener Name' });
    expect(await zurueck()).toBe(1);
    expect((await db.artikel.get('1'))?.name).toBe('Senkschrauben M4');
    expect((await db.artikel.get('2'))?.name).toBe('Eigener Name');
  });
});

describe('Ausnahmen beim Ersetzen', () => {
  it('ausgenommene Artikel behalten ihren Namen und blockieren ihn weiter', () => {
    const alle = [a('1', 'Senkschrauben M4'), a('2', 'Senkschrauben M6')];
    const p = planeErsetzen(alle, 'Senkschrauben', 'Senkkopfschrauben', new Set(['1']));
    expect(p.aenderungen.map((x) => x.id)).toEqual(['2']);
    // Der ausgenommene Artikel heisst weiter so; ein anderer, der so heissen würde, wird übersprungen.
    const q = planeErsetzen([a('1', 'Rot Schraube'), a('2', 'Rot Schrauben')], 'Schrauben', 'Schraube', new Set(['1']));
    expect(q.aenderungen).toHaveLength(0);
    expect(q.uebersprungen).toHaveLength(1);
  });
});
