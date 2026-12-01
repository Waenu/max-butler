import { describe, expect, it } from 'vitest';
import { parseZahl } from './zahlen';

describe('parseZahl', () => {
  it('liest Zahlen mit Punkt und Komma', () => {
    expect(parseZahl('7.50')).toBe(7.5);
    expect(parseZahl('7,50')).toBe(7.5);
    expect(parseZahl(' 500 ')).toBe(500);
    expect(parseZahl(".5")).toBe(0.5);
  });
  it('rechnet Ausdrücke (Multipack)', () => {
    expect(parseZahl('6*1.5')).toBe(9);
    expect(parseZahl('6x1,5')).toBe(9);
    expect(parseZahl('2*(0.5+0.25)')).toBe(1.5);
    expect(parseZahl('10/4')).toBe(2.5);
    expect(parseZahl('-3')).toBe(-3);
  });
  it('akzeptiert Tausendertrenner', () => {
    expect(parseZahl("1'000")).toBe(1000);
  });
  it('liefert null bei Ungültigem', () => {
    expect(parseZahl('')).toBeNull();
    expect(parseZahl('abc')).toBeNull();
    expect(parseZahl('1/0')).toBeNull();
    expect(parseZahl('1..5')).toBeNull();
    expect(parseZahl('1.5.2')).toBeNull();
    expect(parseZahl('(2')).toBeNull();
    expect(parseZahl('2+')).toBeNull();
    expect(parseZahl(Number.NaN)).toBeNull();
  });
  it('führt keinen Code aus', () => {
    expect(parseZahl('process.exit()')).toBeNull();
    expect(parseZahl('1;2')).toBeNull();
  });
});
