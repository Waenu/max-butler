import { describe, expect, it } from 'vitest';
import { einheitNachName, type Einheit } from './einheiten';
import { vergleiche } from './preisrechner';

const E = (n: string): Einheit => {
  const e = einheitNachName(n);
  if (!e) throw new Error(`Einheit fehlt: ${n}`);
  return e;
};

describe('vergleiche', () => {
  it('Beispiel aus dem Konzept: 500 g für 7.50 gegen 650 g für 8.10', () => {
    const r = vergleiche([
      { menge: 500, einheit: E('g'), preis: '7.50' },
      { menge: '650', einheit: E('g'), preis: '8,10' },
    ]);
    if (!r.ok) throw new Error(r.fehler);
    expect(r.basis).toBe('pro 100 g');
    expect(r.ergebnisse[0]!.grundpreisGerundet).toBe(1.5);
    expect(r.ergebnisse[1]!.grundpreisGerundet).toBe(1.25);
    expect(r.ergebnisse[1]!.guenstigste).toBe(true);
    expect(r.ergebnisse[0]!.guenstigste).toBe(false);
    expect(r.ergebnisse[1]!.ersparnisProzent).toBeCloseTo(16.92, 1);
    expect(r.ergebnisse[0]!.mehrpreisProzent).toBeCloseTo(20.37, 1);
    expect(r.rangliste.map((x) => x.zeile)).toEqual([1, 0]);
  });

  it('rechnet kg und g um', () => {
    const r = vergleiche([
      { menge: 1, einheit: E('kg'), preis: 12 },
      { menge: 500, einheit: E('g'), preis: 7.5 },
    ]);
    if (!r.ok) throw new Error(r.fehler);
    expect(r.ergebnisse[0]!.grundpreisGerundet).toBe(1.2);
    expect(r.ergebnisse[0]!.guenstigste).toBe(true);
  });

  it('Multipack als Ausdruck: 6*1.5 l für 9.00 gegen 1 l für 1.20', () => {
    const r = vergleiche([
      { menge: '6*1.5', einheit: E('l'), preis: 9 },
      { menge: 1, einheit: E('l'), preis: 1.2 },
    ]);
    if (!r.ok) throw new Error(r.fehler);
    expect(r.basis).toBe('pro 100 ml');
    expect(r.ergebnisse[0]!.grundpreisGerundet).toBe(0.1);
    expect(r.ergebnisse[1]!.grundpreisGerundet).toBe(0.12);
    expect(r.ergebnisse[0]!.guenstigste).toBe(true);
  });

  it('beliebig viele Zeilen mit Rangliste', () => {
    const r = vergleiche([
      { menge: 100, einheit: E('g'), preis: 3, bezeichnung: 'A' },
      { menge: 100, einheit: E('g'), preis: 1, bezeichnung: 'B' },
      { menge: 100, einheit: E('g'), preis: 2, bezeichnung: 'C' },
    ]);
    if (!r.ok) throw new Error(r.fehler);
    expect(r.rangliste.map((x) => x.bezeichnung)).toEqual(['B', 'C', 'A']);
    expect(r.rangliste.map((x) => x.rang)).toEqual([1, 2, 3]);
  });

  it('Gleichstand: beide günstigste, keine Ersparnis', () => {
    const r = vergleiche([
      { menge: 100, einheit: E('g'), preis: 2 },
      { menge: 200, einheit: E('g'), preis: 4 },
    ]);
    if (!r.ok) throw new Error(r.fehler);
    expect(r.ergebnisse.every((x) => x.guenstigste)).toBe(true);
    expect(r.ergebnisse.every((x) => x.ersparnisProzent === null)).toBe(true);
  });

  it('einzelne Zeile ist die günstigste ohne Ersparnis', () => {
    const r = vergleiche([{ menge: 1, einheit: E('Stk'), preis: 2.5 }]);
    if (!r.ok) throw new Error(r.fehler);
    expect(r.basis).toBe('pro Stk');
    expect(r.ergebnisse[0]!.guenstigste).toBe(true);
    expect(r.ergebnisse[0]!.ersparnisProzent).toBeNull();
  });

  it('warnt bei unterschiedlichen Arten (g gegen ml)', () => {
    const r = vergleiche([
      { menge: 1, einheit: E('g'), preis: 1 },
      { menge: 1, einheit: E('ml'), preis: 1 },
    ]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fehler).toContain('nicht vergleichbar');
  });

  it('eigene Einheit «Pack» nur mit gleicher Einheit, mit Umrechnung auch mit g', () => {
    const pack: Einheit = { name: 'Pack', art: 'sonstige', faktor: 1 };
    const rolle: Einheit = { name: 'Rolle', art: 'sonstige', faktor: 1 };
    const ok = vergleiche([
      { menge: 2, einheit: pack, preis: 6 },
      { menge: 3, einheit: pack, preis: 8 },
    ]);
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.basis).toBe('pro Pack');
    expect(
      vergleiche([
        { menge: 1, einheit: pack, preis: 1 },
        { menge: 1, einheit: rolle, preis: 1 },
      ]).ok,
    ).toBe(false);

    const pack500: Einheit = { name: 'Pack500', art: 'gewicht', faktor: 500 };
    const r = vergleiche([
      { menge: 2, einheit: pack500, preis: 6 },
      { menge: 100, einheit: E('g'), preis: 1 },
    ]);
    if (!r.ok) throw new Error(r.fehler);
    expect(r.ergebnisse[0]!.grundpreisGerundet).toBe(0.6);
  });

  it('meldet ungültige Eingaben mit Zeilennummer', () => {
    const r1 = vergleiche([
      { menge: 1, einheit: E('g'), preis: 1 },
      { menge: 0, einheit: E('g'), preis: 1 },
    ]);
    expect(r1).toEqual({ ok: false, fehler: 'Zeile 2: Menge ungültig.' });
    const r2 = vergleiche([{ menge: 1, einheit: E('g'), preis: 'abc' }]);
    expect(r2).toEqual({ ok: false, fehler: 'Zeile 1: Preis ungültig.' });
    expect(vergleiche([]).ok).toBe(false);
  });
});

import { istGeordnet, ordneNachGrundpreis } from './preisrechner';

describe('Reihenfolge im Preisrechner', () => {
  it('aufsteigend: günstigste zuerst, Zeilen ohne Preis ans Ende', () => {
    expect(ordneNachGrundpreis([3, null, 1, 2], 'auf')).toEqual([2, 3, 0, 1]);
  });
  it('absteigend: teuerste zuerst', () => {
    expect(ordneNachGrundpreis([3, null, 1, 2], 'ab')).toEqual([0, 3, 2, 1]);
  });
  it('bei Gleichstand bleibt die Reihenfolge', () => {
    expect(ordneNachGrundpreis([2, 1, 2, 1], 'auf')).toEqual([1, 3, 0, 2]);
    expect(ordneNachGrundpreis([2, 1, 2, 1], 'ab')).toEqual([0, 2, 1, 3]);
  });
  it('istGeordnet erkennt die Richtung', () => {
    expect(istGeordnet([1, null, 2, 3], 'auf')).toBe(true);
    expect(istGeordnet([1, null, 2, 3], 'ab')).toBe(false);
    expect(istGeordnet([3, 2, 2, 1], 'ab')).toBe(true);
    expect(istGeordnet([1], 'auf')).toBe(false);
    expect(istGeordnet([null, null], 'auf')).toBe(false);
  });
});
