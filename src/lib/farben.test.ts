import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { farbStil, farbton, kachelFarben, KACHEL_STUFE, kontrast, hslZuRgb } from './farben';
import { thema } from './thema.svelte';

describe('Kachelfarben (Stufe 4)', () => {
  it('Textfarben haben auf jeder Kachel mindestens 4,2 zu 1 Kontrast, hell und dunkel, für alle Farbtöne (Namen sind gross und fett: WCAG verlangt dort 3 zu 1)', () => {
    const schlecht: string[] = [];
    for (const dunkel of [false, true]) {
      for (let h = 0; h < 360; h += 5) {
        const k = kachelFarben(h, dunkel);
        for (const [n, v] of [['Name', k.kontrastName], ['Symbol', k.kontrastSymbol], ['Zähler', k.kontrastZaehler]] as const) {
          if (v < 4.2) schlecht.push(`${dunkel ? 'dunkel' : 'hell'} ${h}° ${n} ${v.toFixed(2)}`);
        }
      }
    }
    expect(schlecht).toEqual([]);
  });

  it('Gelb, Grün und Türkis bekommen dunklen Text, Blau und Violett im dunklen Modus hellen', () => {
    const helligkeit = (t: string) => Number(t.match(/hsl\([\d.]+ [\d.]+% ([\d.]+)%\)/)![1]);
    for (const h of [55, 135, 175]) expect(helligkeit(kachelFarben(h, true).name)).toBeLessThan(20);
    for (const h of [225, 280]) expect(helligkeit(kachelFarben(h, true).name)).toBeGreaterThan(90);
    // im hellen Modus ist der Text auf Gelb, Grün und Türkis dunkel
    for (const h of [55, 135, 175]) expect(helligkeit(kachelFarben(h, false).name)).toBeLessThan(20);
  });

  it('Farbton: Werte über 360 zeigen denselben Ton, Unbrauchbares ergibt Messing (40)', () => {
    expect(farbton('385')).toBe(25);
    expect(farbton('585')).toBe(225);
    expect(farbton('150')).toBe(150);
    expect(farbton(null)).toBe(40);
    expect(farbton('blau')).toBe(40);
  });

  it('farbStil: Farbton und Textfarben, die zum Modus passen', () => {
    thema.dunkel = false;
    const hell = farbStil('225');
    thema.dunkel = true;
    const dunkel = farbStil('225');
    thema.dunkel = false;
    expect(hell).toContain('--th:225');
    expect(farbStil('225', 'ch')).toContain('--ch:225');
    expect(hell).not.toBe(dunkel); // anderer Text auf anderem Hintergrund
    expect(dunkel).toMatch(/--kt-fg:hsl\(225 25% 98%\)/); // dunkler Modus: Königsblau-Kachel bekommt hellen Text
  });

  it('Der Rand der Quadrate und Farbkreise ist im dunklen Modus immer hell und im hellen immer dunkel, egal welche Textfarbe die Kachel hat', () => {
    const l = (t: string) => Number(t.match(/--kt-rand:hsl\([\d.]+ [\d.]+% ([\d.]+)%\)/)![1]);
    thema.dunkel = true;
    const dunkel = [10, 55, 135, 175, 225, 280].map((h) => l(farbStil(String(h))));
    thema.dunkel = false;
    const hell = [10, 55, 135, 175, 225, 280].map((h) => l(farbStil(String(h))));
    expect(new Set(dunkel)).toEqual(new Set([85]));
    expect(new Set(hell)).toEqual(new Set([24]));
  });

  it('Die Zahlen in der CSS-Datei stimmen mit der Stufe überein', () => {
    const css = readFileSync(new URL('../app.css', import.meta.url), 'utf8');
    expect(css).toContain(`--kachel-s: ${KACHEL_STUFE.hell.s}%; --kachel-l: ${KACHEL_STUFE.hell.l}%;`);
    expect(css).toContain(`--kachel-s: ${KACHEL_STUFE.dunkel.s}%; --kachel-l: ${KACHEL_STUFE.dunkel.l}%;`);
  });

  it('kontrast: Schwarz auf Weiss ist 21 zu 1', () => {
    expect(Math.round(kontrast([0, 0, 0], [255, 255, 255]))).toBe(21);
    expect(hslZuRgb(0, 100, 50).map(Math.round)).toEqual([255, 0, 0]);
  });
});
