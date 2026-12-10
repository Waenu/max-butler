import { describe, expect, it } from 'vitest';
import { einheitMitZahl } from './mehrzahl';

describe('Einheit in der richtigen Zahl', () => {
  it('Einzahl bei 1', () => expect(einheitMitZahl('Packung', 1)).toBe('Packung'));
  it('Mehrzahl bei 2 und mehr', () => {
    expect(einheitMitZahl('Packung', 2)).toBe('Packungen');
    expect(einheitMitZahl('Rolle', 3)).toBe('Rollen');
    expect(einheitMitZahl('Dose', 12)).toBe('Dosen');
    expect(einheitMitZahl('Tafel', 2)).toBe('Tafeln');
  });
  it('Mehrzahl auch bei Bruchzahlen und 0', () => {
    expect(einheitMitZahl('Packung', 0.5)).toBe('Packungen');
    expect(einheitMitZahl('Tube', 0)).toBe('Tuben');
  });
  it('Masseinheiten bleiben', () => {
    for (const e of ['kg', 'g', 'l', 'dl', 'm', 'Stk']) expect(einheitMitZahl(e, 5)).toBe(e);
  });
  it('eigene Hauptwörter', () => {
    expect(einheitMitZahl('Lieferung', 2)).toBe('Lieferungen');
    expect(einheitMitZahl('Palette', 2)).toBe('Paletten');
  });
});
