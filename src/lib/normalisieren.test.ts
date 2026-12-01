import { describe, expect, it } from 'vitest';
import { normalisiereName, suchSchluessel } from './normalisieren';

describe('normalisiereName', () => {
  it('schreibt den ersten Buchstaben gross', () => {
    expect(normalisiereName('schraube')).toBe('Schraube');
    expect(normalisiereName('ändern')).toBe('Ändern');
  });
  it('trimmt und fasst Leerzeichen zusammen', () => {
    expect(normalisiereName('  mehl   fein ')).toBe('Mehl fein');
  });
  it('lässt Ziffern am Anfang und den Rest unverändert', () => {
    expect(normalisiereName('3 kanthölzer')).toBe('3 kanthölzer');
    expect(normalisiereName('iPhone')).toBe('IPhone');
  });
  it('leere Eingabe bleibt leer', () => {
    expect(normalisiereName('   ')).toBe('');
  });
});

describe('suchSchluessel', () => {
  it('ignoriert Gross/Klein und Umlaute', () => {
    expect(suchSchluessel('Äpfel')).toBe('apfel');
    expect(suchSchluessel('  Süsses   Brot ')).toBe('susses brot');
  });
});
