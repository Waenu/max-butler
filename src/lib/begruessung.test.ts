import { describe, expect, it } from 'vitest';
import { mitName, SPRUECHE, waehleSpruch } from './begruessung';

describe('waehleSpruch', () => {
  it('nie derselbe wie zuletzt, auch nicht bei jedem Zufallswert', () => {
    const letzter = SPRUECHE[3]!;
    for (let i = 0; i < 200; i++) expect(waehleSpruch(letzter, () => i / 200)).not.toBe(letzter);
  });
  it('trifft jeden anderen Spruch erreichbar und bleibt in der Liste', () => {
    const gesehen = new Set<string>();
    for (let i = 0; i < SPRUECHE.length * 3; i++) gesehen.add(waehleSpruch(null, () => i / (SPRUECHE.length * 3)));
    expect(gesehen.size).toBe(SPRUECHE.length);
    for (const s of gesehen) expect(SPRUECHE).toContain(s);
  });
  it('Zufallswert 0.9999 und 0 bleiben im Bereich', () => {
    expect(SPRUECHE).toContain(waehleSpruch(null, () => 0.9999999));
    expect(SPRUECHE).toContain(waehleSpruch(null, () => 0));
  });
  it('mit nur einem Spruch wird er wiederholt, ohne Spruch kommt Leeres', () => {
    expect(waehleSpruch('a', () => 0.5, ['a'])).toBe('a');
    expect(waehleSpruch(null, () => 0.5, [])).toBe('');
  });
});

describe('mitName', () => {
  it('ersetzt den Platzhalter überall', () => expect(mitName('{name}, hallo {name}.', 'Wänu')).toBe('Wänu, hallo Wänu.'));
  it('ohne Platzhalter bleibt der Text', () => expect(mitName('Du schon wieder?', 'Wänu')).toBe('Du schon wieder?'));
});
