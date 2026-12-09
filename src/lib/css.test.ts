import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Schutz vor einem Fehler aus 0.54.1.0: Ein Suchen-und-Ersetzen hatte bei mehreren Regeln den Rahmen entfernt und leere Regeln hinterlassen.
describe('Stylesheets', () => {
  for (const datei of ['app.css', 'liste.css', 'schriften.css']) {
    it(`${datei} hat keine leeren Regeln`, () => {
      const css = readFileSync(new URL(`../${datei}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      const leer = css.match(/[^{}]+\{\s*\}/g) ?? [];
      expect(leer.map((x) => x.trim())).toEqual([]);
    });
  }
  it('die gewählte Stufe und das gewählte Wort der Schriftgrössen haben einen Rahmen in der Akzentfarbe', () => {
    const css = readFileSync(new URL('../app.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.groesse \.wahl\.an \{ border-color: var\(--accent\); \}/);
    expect(css).toMatch(/\.groesse \.pw\.aktiv \{ border-color: var\(--accent\); \}/);
  });
});
