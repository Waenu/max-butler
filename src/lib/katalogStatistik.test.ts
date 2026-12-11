import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ButlerDB } from './db';
import { ladeKatalogStatistik, zaehleKatalogErgebnis } from './katalogStatistik';

describe('Katalog-Statistik', () => {
  it('zählt gefunden, nicht gefunden und nicht erreichbar', async () => {
    const db = new ButlerDB('stat-' + crypto.randomUUID());
    expect(await ladeKatalogStatistik(db)).toEqual({ gefunden: 0, nichtGefunden: 0, nichtErreichbar: 0 });
    const p = { name: 'x', marke: null, menge: null, einheit: null, bildUrl: null, quelle: 'q' };
    await zaehleKatalogErgebnis(db, { produkt: p, unerreichbar: false });
    await zaehleKatalogErgebnis(db, { produkt: null, unerreichbar: false });
    await zaehleKatalogErgebnis(db, { produkt: null, unerreichbar: false });
    await zaehleKatalogErgebnis(db, { produkt: null, unerreichbar: true });
    expect(await ladeKatalogStatistik(db)).toEqual({ gefunden: 1, nichtGefunden: 2, nichtErreichbar: 1 });
  });
});
