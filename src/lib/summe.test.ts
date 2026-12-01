import { describe, expect, it } from 'vitest';
import { gesamtsumme } from './summe';

describe('gesamtsumme', () => {
  it('rechnet Preis mal Anzahl und zählt Artikel ohne Preis', () => {
    const r = gesamtsumme([
      { preis: 1.1, anzahl: 3 },
      { preis: null, anzahl: 1 },
      { anzahl: 2 },
      { preis: 2.5, anzahl: 2 },
    ]);
    expect(r).toEqual({ summe: 8.3, ohnePreis: 2 });
  });
  it('leere Liste', () => {
    expect(gesamtsumme([])).toEqual({ summe: 0, ohnePreis: 0 });
  });
  it('vermeidet Fliesskomma-Fehler', () => {
    expect(gesamtsumme([{ preis: 0.1, anzahl: 3 }, { preis: 0.2, anzahl: 1 }]).summe).toBe(0.5);
  });
});
