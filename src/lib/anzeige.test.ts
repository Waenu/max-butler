import { describe, expect, it } from 'vitest';
import { bereinigeAnzeige, STANDARD_ANZEIGE } from './anzeigeKern';

describe('bereinigeAnzeige', () => {
  it('nimmt ohne Gespeichertes die Vorgaben: alles an, nur Vorschauzeile und Fotos aus', () => {
    expect(bereinigeAnzeige(undefined)).toEqual(STANDARD_ANZEIGE);
    expect(bereinigeAnzeige(null)).toEqual(STANDARD_ANZEIGE);
    expect(STANDARD_ANZEIGE.vorschau).toBe('aus');
    expect(STANDARD_ANZEIGE.fotos).toBe(false);
    expect(STANDARD_ANZEIGE.ladenSumme).toBe(false);
    expect(Object.entries(STANDARD_ANZEIGE).filter(([k, v]) => k !== 'vorschau' && k !== 'fotos' && k !== 'ladenSumme' && k !== 'ladenSummeKorb' && k !== 'notiz' && v !== true)).toEqual([]);
  });

  it('übernimmt gültige Werte und füllt Fehlendes auf', () => {
    const a = bereinigeAnzeige({ vorschau: 'laufschrift', sterne: false, gruppenZu: false });
    expect(a).toMatchObject({ vorschau: 'laufschrift', sterne: false, gruppenZu: false, preis: true, menue: true });
  });

  it('ignoriert Unbekanntes und Ungültiges', () => {
    const a = bereinigeAnzeige({ vorschau: 'blinken', sterne: 'nein', unbekannt: true, preis: 0, menue: false });
    expect(a.vorschau).toBe('aus');
    expect(a.sterne).toBe(true);
    expect(a.preis).toBe(true);
    expect(a.menue).toBe(false);
    expect('unbekannt' in a).toBe(false);
  });
});
