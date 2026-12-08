import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { farbStil, farbton, kachelFarben, KACHEL_STUFE, kontrast, hslZuRgb, leseEigeneFarbe, hsvZuRgb, eigeneFarbe, standardAlsHsv, STUFEN, stufeVon } from './farben';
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

describe('Eigene Farben (Farbmischer)', () => {
  it('liest und prüft «H:S:V»', () => {
    expect(leseEigeneFarbe('210:70:80')).toEqual({ h: 210, s: 70, v: 80 });
    expect(leseEigeneFarbe('40')).toBeNull();
    expect(leseEigeneFarbe('210:70:10')).toBeNull(); // Helligkeit unter 15 %
    expect(leseEigeneFarbe('400:70:80')).toBeNull();
    expect(leseEigeneFarbe('210:101:80')).toBeNull();
    expect(leseEigeneFarbe(null)).toBeNull();
  });
  it('wandelt HSV in RGB um', () => {
    expect(hsvZuRgb({ h: 0, s: 100, v: 100 }).map(Math.round)).toEqual([255, 0, 0]);
    expect(hsvZuRgb({ h: 120, s: 100, v: 100 }).map(Math.round)).toEqual([0, 255, 0]);
    expect(hsvZuRgb({ h: 240, s: 100, v: 50 }).map(Math.round)).toEqual([0, 0, 128]);
    expect(hsvZuRgb({ h: 77, s: 0, v: 100 }).map(Math.round)).toEqual([255, 255, 255]);
  });
  it('schreibt und rundet', () => {
    expect(eigeneFarbe({ h: 359.6, s: 70.4, v: 5 })).toBe('0:70:15');
  });
  it('Farbton und Stil: eigener Hintergrund und lesbarer Text', () => {
    expect(farbton('210:70:80')).toBe(210);
    expect(farbStil('210:70:80')).toContain('--kachel-bg:rgb(');
    expect(farbStil('60:100:100')).toContain('--kt-fg:hsl(60 50% 7%)'); // gelb: dunkler Text
    expect(farbStil('240:100:30')).toContain('--kt-fg:hsl(240 25% 98%)'); // dunkelblau: heller Text
    expect(farbStil('40')).not.toContain('--kachel-bg');
  });
  it('Standardfarbe als HSV reproduziert den Farbton', () => {
    const c = standardAlsHsv(200, false);
    expect(c.h).toBe(200);
    expect(c.s).toBeGreaterThan(0);
    expect(c.v).toBeGreaterThan(50);
  });
});

describe('Stufen und Schriftfarbe', () => {
  it('liest und schreibt die Schriftfarbe als vierten Teil', () => {
    expect(leseEigeneFarbe('210:62:86:w')).toEqual({ h: 210, s: 62, v: 86, t: 'w' });
    expect(leseEigeneFarbe('210:62:86')).toEqual({ h: 210, s: 62, v: 86 });
    expect(leseEigeneFarbe('210:62:86:x')).toBeNull();
    expect(eigeneFarbe({ h: 210, s: 62, v: 86, t: 'd' })).toBe('210:62:86:d');
  });
  it('erkennt die fünf Stufen und sonst «eigen»', () => {
    for (const st of STUFEN) expect(stufeVon({ h: 100, s: st.s, v: st.v })).toBe(st.id);
    expect(stufeVon({ h: 100, s: 50, v: 50 })).toBe('eigen');
  });
  it('die Schriftfarbe überstimmt den Kontrast', () => {
    expect(farbStil('50:28:96:w')).toContain('--kt-fg:hsl(50 25% 98%)');
    expect(farbStil('50:28:96:d')).toContain('--kt-fg:hsl(50 50% 7%)');
  });
});
