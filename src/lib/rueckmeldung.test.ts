import { describe, expect, it } from 'vitest';
import { bereinigeAnzeige } from './anzeigeKern';
import { gibRueckmeldung } from './rueckmeldung';

const lauf = (modus: Parameters<typeof gibRueckmeldung>[0]) => {
  const aus: string[] = [];
  gibRueckmeldung(modus, { vibriere: () => aus.push('v'), klicke: () => aus.push('t') });
  return aus.join('');
};

describe('Tasten-Rückmeldung', () => {
  it('gibt je Stufe Vibration, Ton, beides oder nichts', () => {
    expect([lauf('aus'), lauf('vibration'), lauf('ton'), lauf('beides')]).toEqual(['', 'v', 't', 'vt']);
  });
  it('ist von Haus aus aus und verwirft Unbekanntes', () => {
    expect(bereinigeAnzeige(undefined).tastenRueckmeldung).toBe('aus');
    expect(bereinigeAnzeige({ tastenRueckmeldung: 'laut' }).tastenRueckmeldung).toBe('aus');
    expect(bereinigeAnzeige({ tastenRueckmeldung: 'beides' }).tastenRueckmeldung).toBe('beides');
  });
  it('stört nie, auch wenn das Gerät einen Fehler wirft', () => {
    expect(() => gibRueckmeldung('beides', { vibriere: () => { throw new Error('x'); }, klicke: () => {} })).not.toThrow();
  });
});
