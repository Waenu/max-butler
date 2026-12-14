import { describe, expect, it } from 'vitest';
import { sicherungsHinweis } from './sicherungHinweis';
import { waehleStreifen } from './abgleich/status.svelte';

const jetzt = new Date('2026-12-14T12:00:00Z');
const vor = (tage: number) => new Date(jetzt.getTime() - tage * 86_400_000).toISOString();
const basis = { hatDaten: true, verbunden: false, letzterAbgleich: null, letzteSicherung: null, spaeterBis: null, jetzt };

describe('Sicherungs-Hinweis', () => {
  it('keine Daten: kein Hinweis', () => expect(sicherungsHinweis({ ...basis, hatDaten: false })).toBeNull());
  it('Daten nur auf dem Gerät, nie gesichert: Hinweis', () => expect(sicherungsHinweis(basis)).toContain('noch nie'));
  it('frischer Abgleich ersetzt die Sicherung nicht: wöchentlicher Hinweis bleibt', () => expect(sicherungsHinweis({ ...basis, verbunden: true, letzterAbgleich: vor(1) })).toContain('wöchentliche Sicherung'));
  it('alter Abgleich: Hinweis auf Geräte-Daten', () => expect(sicherungsHinweis({ ...basis, verbunden: true, letzterAbgleich: vor(5) })).toContain('nur auf diesem Gerät'));
  it('frischer Abgleich und frische Sicherung: kein Hinweis', () => expect(sicherungsHinweis({ ...basis, verbunden: true, letzterAbgleich: vor(1), letzteSicherung: vor(2) })).toBeNull());
  it('Abgleich ohne Verbindung zählt nicht', () => expect(sicherungsHinweis({ ...basis, verbunden: false, letzterAbgleich: vor(0.1) })).not.toBeNull());
  it('frische Sicherung deckt ab, alte nicht', () => {
    expect(sicherungsHinweis({ ...basis, letzteSicherung: vor(3) })).toBeNull();
    expect(sicherungsHinweis({ ...basis, letzteSicherung: vor(9) })).toContain('vor 9 Tagen');
  });
  it('«Später» blendet aus', () => expect(sicherungsHinweis({ ...basis, spaeterBis: vor(-1) })).toBeNull());
});

describe('Streifen: veralteter Abgleich', () => {
  const a = { eingerichtet: true, verbunden: true, fehler: null, ablauf: '01.01.2028', ausstehend: false, jetzt };
  it('vor 5 Tagen: gelb', () => expect(waehleStreifen({ ...a, letzte: vor(5) })?.farbe).toBe('gelb'));
  it('vor 1 Tag: grün', () => expect(waehleStreifen({ ...a, letzte: vor(1) })?.farbe).toBe('gruen'));
});
