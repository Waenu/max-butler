import { describe, expect, it } from 'vitest';

describe('Kategorie-Vorschlag', () => {
  const a = [
    { name: 'Senkschrauben 5x60', kategorieId: 'garten' },
    { name: 'Schraube M8', kategorieId: 'garten' },
    { name: 'Schraubenzieher', kategorieId: 'werkzeug' },
    { name: 'Milch', kategorieId: 'essen' },
  ];
  it('schlägt die Kategorie ähnlicher Artikel vor, häufigste zuerst', async () => {
    const { schlageKategorienVorAus } = await import('./kategorien');
    expect(schlageKategorienVorAus('Schrauben M6', a)).toEqual(['garten', 'werkzeug']);
    expect(schlageKategorienVorAus('Milch fettarm', a)).toEqual(['essen']);
    expect(schlageKategorienVorAus('Xyz', a)).toEqual([]);
    expect(schlageKategorienVorAus('Schrauben', a, 'garten')).toEqual(['werkzeug']);
  });
});

describe('Kategorie-Zusatz', () => {
  it('«etc.» als Vorgabe, eigener Text oder leer', async () => {
    const { kategorieText } = await import('./kategorien');
    expect(kategorieText({ name: 'Backwaren, Teigwaren, Reis' })).toBe('Backwaren, Teigwaren, Reis etc.');
    expect(kategorieText({ name: 'Backwaren', zusatz: 'usw.' })).toBe('Backwaren usw.');
    expect(kategorieText({ name: 'Backwaren', zusatz: '' })).toBe('Backwaren');
    expect(kategorieText({ name: 'Backwaren', zusatz: '  ' })).toBe('Backwaren');
  });
});
