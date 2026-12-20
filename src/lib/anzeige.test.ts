import { describe, expect, it } from 'vitest';
import { bereinigeAnzeige, rundeSkala, STANDARD_ANZEIGE, bereinigeKnopfOrdnung, startKnoepfe, ordneEinstellungsReiter } from './anzeigeKern';

describe('bereinigeAnzeige', () => {
  it('nimmt ohne Gespeichertes die Vorgaben: Fotos an, Vorschauzeile aus', () => {
    expect(bereinigeAnzeige(undefined)).toEqual(STANDARD_ANZEIGE);
    expect(bereinigeAnzeige(null)).toEqual(STANDARD_ANZEIGE);
    expect(STANDARD_ANZEIGE.vorschau).toBe('aus');
    expect(STANDARD_ANZEIGE.fotos).toBe(true);
    expect(STANDARD_ANZEIGE.reiterAlle).toBe(false); // der Reiter «Alle» ist erst einmal aus
    expect(STANDARD_ANZEIGE.ladenSumme).toBe(false);
    expect(Object.entries(STANDARD_ANZEIGE).filter(([k, v]) => k !== 'vorschau' && k !== 'fotos' && k !== 'ladenSumme' && k !== 'ladenSummeKorb' && k !== 'notiz' && k !== 'reiterAlle' && k !== 'knopfStartRechner' && k !== 'knopfSpalten' && k !== 'knopfScan' && k !== 'seiten' && typeof v === 'boolean' && v !== true)).toEqual([]);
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

describe('Schrift und Grösse in der Anzeige', () => {
  it('Standard: Manrope überall, Faktoren 90, 100 und 110 Prozent wie bisher', () => {
    expect(STANDARD_ANZEIGE).toMatchObject({ schriftKachel: 'manrope', schriftLaeden: 'manrope', schriftNotiz: 'manrope', skalaNormal: 0.9, skalaGross: 1, skalaSehrgross: 1.1 });
  });

  it('übernimmt gültige Schriften und Faktoren, rundet auf 5 Prozent und hält die Grenzen ein', () => {
    const a = bereinigeAnzeige({ schriftKachel: 'bebas', schriftLaeden: 'slab', schriftNotiz: 'hand', skalaNormal: 0.93, skalaGross: 3, skalaSehrgross: 0.1 });
    expect(a).toMatchObject({ schriftKachel: 'bebas', schriftLaeden: 'slab', schriftNotiz: 'hand', skalaNormal: 0.95, skalaGross: 1.6, skalaSehrgross: 0.7 });
  });

  it('ignoriert unbekannte Schriften und unbrauchbare Faktoren (zum Beispiel aus 0.32.0.0: outfit)', () => {
    const a = bereinigeAnzeige({ schriftKachel: 'outfit', schriftLaeden: 5, schriftNotiz: null, skalaNormal: 'gross', skalaGross: NaN, skalaSehrgross: Infinity });
    expect(a).toMatchObject({ schriftKachel: 'manrope', schriftLaeden: 'manrope', schriftNotiz: 'manrope', skalaNormal: 0.9, skalaGross: 1, skalaSehrgross: 1.1 });
  });

  it('rundeSkala: 5-Prozent-Schritte ohne Gleitkomma-Reste', () => {
    expect(rundeSkala(0.9 + 0.05)).toBe(0.95);
    expect(rundeSkala(1.1 - 0.05)).toBe(1.05);
    expect(rundeSkala(0.6)).toBe(0.7);
    expect(rundeSkala(1.7)).toBe(1.6);
  });
});

describe('Knopfzeile', () => {
  const basis = { knopfOrdnung: bereinigeKnopfOrdnung(undefined), knopfReihen: 1 as const, knopfSchrift: true, knopfDunkel: true, knopfSucheUeberall: true, knopfStartRechner: false, knopfSpalten: false };
  it('Vorgabe: vier Knöpfe wie bisher', () => {
    expect(startKnoepfe(basis)).toEqual(['schrift', 'dunkel', 'suche', 'einstellungen']);
  });
  it('Rechner dazu: es sind bis zu acht Plätze, 4 pro Reihe, alle bleiben', () => {
    expect(startKnoepfe({ ...basis, knopfStartRechner: true })).toEqual(['schrift', 'dunkel', 'suche', 'rechner', 'einstellungen']);
  });
  it('Höchstens acht Knöpfe: die Einstellungen bleiben, die letzten anderen entfallen', () => {
    const alle = { ...basis, knopfStartRechner: true, knopfSpalten: true, knopfScan: true };
    const k = startKnoepfe(alle);
    expect(k.length).toBeLessThanOrEqual(8);
    expect(k).toContain('einstellungen');
  });
  it('Reihenfolge wird bereinigt', () => {
    expect(bereinigeKnopfOrdnung(['einstellungen', 'x', 'dunkel', 'dunkel'])).toEqual(['einstellungen', 'dunkel', 'schrift', 'suche', 'scan', 'rechner', 'spalten']);
    expect(bereinigeAnzeige({ knopfLage: 'unten', knopfReihen: 2, spalten: 3, knopfOrdnung: ['suche'] })).toMatchObject({ knopfLage: 'unten', knopfReihen: 2, spalten: 3 });
    expect(bereinigeAnzeige({ knopfLage: 'x', knopfReihen: 5, spalten: 4 })).toMatchObject({ knopfLage: 'oben', knopfReihen: 1, spalten: 2 });
  });
});

describe('Grössen je Wort (Kachel, Laden, Notiz)', () => {
  it('fehlende neue Werte übernehmen die bisherige Grösse der Stufe', () => {
    const a = bereinigeAnzeige({ skalaNormal: 0.8, skalaGross: 1.2 });
    expect(a.skalaLaedenNormal).toBe(0.8);
    expect(a.skalaLaedenGross).toBe(1.2);
    expect(a.skalaNotizNormal).toBe(0.85); // Notiz nie unter 85 %
    expect(a.skalaNotizGross).toBe(1.2);
    expect(a.skalaLaedenSehrgross).toBe(1.1);
  });
  it('eigene Werte haben Vorrang und die Notiz bleibt über 85 %', () => {
    const a = bereinigeAnzeige({ skalaNormal: 0.8, skalaNotizNormal: 0.5, skalaLaedenNormal: 0.75 });
    expect(a.skalaNotizNormal).toBe(0.85);
    expect(a.skalaLaedenNormal).toBe(0.75);
    expect(a.skalaNormal).toBe(0.8);
  });
});

describe('Akzentplätze', () => {
  it('vier Plätze: Vorgaben oder eigene Mischung, sonst Standard', () => {
    expect(bereinigeAnzeige({}).akzentFarben).toEqual(['messing', 'gruen', 'blau', 'bordeaux']);
    expect(bereinigeAnzeige({ akzentFarben: ['messing', '200:60:70', 'blau', 'bordeaux'] }).akzentFarben).toEqual(['messing', '200:60:70', 'blau', 'bordeaux']);
    expect(bereinigeAnzeige({ akzentFarben: ['x', 'gruen', 'blau', 'bordeaux'] }).akzentFarben).toEqual(['messing', 'gruen', 'blau', 'bordeaux']);
    expect(bereinigeAnzeige({ akzentFarben: ['messing'] }).akzentFarben).toHaveLength(4);
  });
});

describe('Reihenfolge der Einstellungs-Reiter', () => {
  it('Standard hat Kacheln vorn; unbekannte fallen weg, fehlende kommen hinten dazu', () => {
    expect(bereinigeAnzeige({}).einstellungsReiter.slice(0, 3)).toEqual(['allgemein', 'darstellung', 'kacheln']);
    expect(ordneEinstellungsReiter(['daten', 'x', 'allgemein', 'daten'])).toEqual(['daten', 'allgemein', 'darstellung', 'kacheln', 'laeden', 'artikel', 'einheiten', 'knoepfe', 'papierkorb']);
    expect(ordneEinstellungsReiter('kaputt')).toHaveLength(9);
  });
});

describe('Aufbau der Einstellungen', () => {
  it('Menü ist die Vorgabe, Kacheln wird übernommen, Unbekanntes fällt zurück', () => {
    expect(bereinigeAnzeige({}).einstellungenAufbau).toBe('menue');
    expect(bereinigeAnzeige({ einstellungenAufbau: 'kacheln' }).einstellungenAufbau).toBe('kacheln');
    expect(bereinigeAnzeige({ einstellungenAufbau: 'x' }).einstellungenAufbau).toBe('menue');
  });
});
