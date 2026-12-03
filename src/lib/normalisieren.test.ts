import { describe, expect, it } from 'vitest';
import { ersterGross, normalisiereName, suchSchluessel } from './normalisieren';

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

describe('ersterGross (beim Tippen)', () => {
  it('macht nur den ersten Buchstaben gross und lässt den Rest, auch das zweite Wort, wie getippt', () => {
    expect(ersterGross('milch')).toBe('Milch');
    expect(ersterGross('bio milch')).toBe('Bio milch');
    expect(ersterGross('bio Milch')).toBe('Bio Milch');
    expect(ersterGross('äpfel')).toBe('Äpfel');
  });
  it('lässt Leerzeichen, Ziffern und Leeres unverändert (Trimmen macht erst das Speichern)', () => {
    expect(ersterGross('')).toBe('');
    expect(ersterGross(' milch')).toBe(' milch');
    expect(ersterGross('milch ')).toBe('Milch ');
    expect(ersterGross('2 kg mehl')).toBe('2 kg mehl');
    expect(ersterGross('Milch')).toBe('Milch');
  });
});
