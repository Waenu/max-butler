import { describe, expect, it } from 'vitest';
import { erkenneAchse, wischErgebnis } from './wischen';

describe('erkenneAchse', () => {
  it('bleibt offen bei kleiner Bewegung', () => expect(erkenneAchse({ dx: 5, dy: 3 })).toBe('offen'));
  it('senkrecht: Scrollen', () => expect(erkenneAchse({ dx: 4, dy: 30 })).toBe('senkrecht'));
  it('schräg ist kein Wischen', () => expect(erkenneAchse({ dx: 30, dy: 25 })).toBe('senkrecht'));
  it('waagrecht: Wischen', () => expect(erkenneAchse({ dx: -40, dy: 8 })).toBe('waagrecht'));
});

describe('wischErgebnis', () => {
  it('links und rechts ab 60 Pixel', () => {
    expect(wischErgebnis({ dx: -80, dy: 5 })).toBe('links');
    expect(wischErgebnis({ dx: 80, dy: -5 })).toBe('rechts');
  });
  it('zu kurz oder zu schräg: nichts', () => {
    expect(wischErgebnis({ dx: -50, dy: 0 })).toBeNull();
    expect(wischErgebnis({ dx: -90, dy: 70 })).toBeNull();
  });
});
