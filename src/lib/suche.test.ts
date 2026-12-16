import { describe, expect, it } from 'vitest';
import { aehnlicheNamen, existiertGenau, kannNeuAnlegen, markiere, sucheArtikel, waehleWortChips, entferneWort, notizAusschnitt, type SuchArtikel } from './suche';

const a = (name: string, extra: Partial<SuchArtikel> = {}): SuchArtikel => ({
  id: name,
  name,
  ...extra,
});

const ARTIKEL = [
  a('Ski'),
  a('Schokolade'),
  a('Schraube'),
  a('Vollmilch'),
  a('Milch'),
  a('Hafermilch'),
  a('Apfelessig'),
  a('Äpfel'),
];

const namen = (t: { artikel: SuchArtikel }[]) => t.map((x) => x.artikel.name);

describe('sucheArtikel', () => {
  it('«s» zeigt Ski, Schokolade, Schraube als Präfix-Treffer', () => {
    const t = sucheArtikel(ARTIKEL, 's');
    expect(namen(t.filter((x) => x.art === 'praefix'))).toEqual(['Schokolade', 'Schraube', 'Ski']);
  });

  it('«sc» schränkt auf Schokolade und Schraube ein', () => {
    expect(namen(sucheArtikel(ARTIKEL, 'sc'))).toEqual(['Schokolade', 'Schraube']);
  });

  it('Gross/Klein und Umlaute sind egal', () => {
    expect(namen(sucheArtikel(ARTIKEL, 'SC'))).toEqual(['Schokolade', 'Schraube']);
    expect(namen(sucheArtikel(ARTIKEL, 'ap')).sort()).toEqual(['Apfelessig', 'Äpfel']);
  });

  it('sortiert nach Häufigkeit innerhalb der Stufe', () => {
    const liste = [a('Ski'), a('Schokolade'), a('Schraube', { haeufigkeit: 5 })];
    const t = sucheArtikel(liste, 's').filter((x) => x.art === 'praefix');
    expect(namen(t)).toEqual(['Schraube', 'Schokolade', 'Ski']);
  });

  it('Präfix vor Teilwort: «milch» findet Milch, dann Hafermilch und Vollmilch', () => {
    expect(namen(sucheArtikel(ARTIKEL, 'milch'))).toEqual(['Milch', 'Hafermilch', 'Vollmilch']);
  });

  it('leere Eingabe liefert nichts', () => {
    expect(sucheArtikel(ARTIKEL, '')).toEqual([]);
    expect(sucheArtikel(ARTIKEL, '   ')).toEqual([]);
  });

  it('respektiert das Limit', () => {
    expect(sucheArtikel(ARTIKEL, 's', 2)).toHaveLength(2);
  });
});

describe('Neu anlegen', () => {
  it('bietet «+» nur ohne exakten Treffer an', () => {
    expect(kannNeuAnlegen(ARTIKEL, 'Mehl')).toBe(true);
    expect(kannNeuAnlegen(ARTIKEL, 'schraube')).toBe(false);
    expect(kannNeuAnlegen(ARTIKEL, 'apfel')).toBe(false);
    expect(kannNeuAnlegen(ARTIKEL, '')).toBe(false);
  });
  it('existiertGenau', () => {
    expect(existiertGenau(ARTIKEL, 'MILCH')).toBe(true);
    expect(existiertGenau(ARTIKEL, 'Milchpulver')).toBe(false);
  });
});

describe('aehnlicheNamen', () => {
  it('findet «7er Nuss» zu «7ner Nuss»', () => {
    const l = [a('7er Nuss'), a('Schraube')];
    expect(namen(aehnlicheNamen(l, '7ner Nuss').map((x) => ({ artikel: x })))).toEqual(['7er Nuss']);
  });
  it('schliesst identische Namen aus und ignoriert sehr kurze Eingaben', () => {
    expect(aehnlicheNamen([a('Milch')], 'milch')).toEqual([]);
    expect(aehnlicheNamen([a('Ei')], 'E')).toEqual([]);
  });
});

describe('markiere', () => {
  it('hebt den Treffer hervor, ohne auf Gross/Klein zu achten', () => {
    expect(markiere('Schokolade', 'sc')).toEqual([{ text: 'Sc', treffer: true }, { text: 'hokolade', treffer: false }]);
    expect(markiere('Schokolade', 'LAD')).toEqual([{ text: 'Schoko', treffer: false }, { text: 'lad', treffer: true }, { text: 'e', treffer: false }]);
  });
  it('ignoriert Umlaute wie die Suche', () => {
    expect(markiere('Äpfel', 'apf')).toEqual([{ text: 'Äpf', treffer: true }, { text: 'el', treffer: false }]);
    expect(markiere('Brötchen', 'brot')).toEqual([{ text: 'Bröt', treffer: true }, { text: 'chen', treffer: false }]);
  });
  it('bevorzugt den Wortanfang', () => {
    expect(markiere('Salz & Sauce', 'sa')).toEqual([{ text: 'Sa', treffer: true }, { text: 'lz & Sauce', treffer: false }]);
    expect(markiere('Pasta Salz', 'sa')).toEqual([{ text: 'Pasta ', treffer: false }, { text: 'Sa', treffer: true }, { text: 'lz', treffer: false }]);
  });
  it('gibt den Text unverändert zurück, wenn nichts passt oder die Eingabe leer ist', () => {
    expect(markiere('Mehl', 'xyz')).toEqual([{ text: 'Mehl', treffer: false }]);
    expect(markiere('Mehl', '  ')).toEqual([{ text: 'Mehl', treffer: false }]);
  });
});

describe('Suche mit mehreren Wörtern und Grössen', () => {
  const a = (id: string, name: string): SuchArtikel => ({ id, name });
  const liste = [a('1', 'Schraube Senkkopf Torx 5×60 Edelstahl'), a('2', 'Schraube Linsenkopf 4×20'), a('3', 'Unterlagscheibe M6'), a('4', 'Senkkopfbohrer')];

  it('Wörter in beliebiger Reihenfolge, alle müssen passen', () => {
    expect(sucheArtikel(liste, 'senkkopf schraube').map((t) => t.artikel.id)).toEqual(['1']);
    expect(sucheArtikel(liste, 'torx senkkopf').map((t) => t.artikel.id)).toEqual(['1']);
    expect(sucheArtikel(liste, 'senkkopf').map((t) => t.artikel.id).sort()).toEqual(['1', '4']);
    expect(sucheArtikel(liste, 'schraube bohrer')).toEqual([]);
  });

  it('Grössen: 5x60, 5 x 60, 5*60 und 5×60 sind gleich', () => {
    for (const e of ['5x60', '5 x 60', '5*60', '5×60', 'schraube 5 x 60']) expect(sucheArtikel(liste, e).map((t) => t.artikel.id)).toEqual(['1']);
  });

  it('markiert jedes Wort, auch bei vertauschter Reihenfolge', () => {
    const t = markiere('Schraube Senkkopf Torx 5×60', 'torx schraube');
    expect(t.filter((x) => x.treffer).map((x) => x.text)).toEqual(['Schraube', 'Torx']);
    expect(markiere('Schraube 5×60', '5x60').filter((x) => x.treffer).map((x) => x.text)).toEqual(['5×60']);
  });
});


describe('Wort-Chips', () => {
  const namen = [
    'Schraube Senkkopf Torx 5×60',
    'Schraube Senkkopf Torx 4×40',
    'Schraube Senkkopf Kreuz 4×40',
    'Schraube Linsenkopf Torx 5×60',
    'Schraube Zylinderkopf Torx 6×80',
    'Schraube Senkkopf Torx 5×50 Edelstahl',
  ];
  it('häufigste Wörter zuerst, ohne Wörter der Eingabe und ohne solche, die alle Namen haben', () => {
    const c = waehleWortChips(namen, 'schraube');
    expect(c.map((x) => x.wort)).not.toContain('Schraube');
    expect(c[0]).toEqual({ wort: 'Torx', anzahl: 5 });
    expect(c[1]).toEqual({ wort: 'Senkkopf', anzahl: 4 });
  });
  it('Grössen zählen als ein Wort, auch in anderer Schreibweise', () => {
    const c = waehleWortChips(['A 5×60', 'B 5x60', 'C 5 x 60', 'D 4×40', 'E 4×40', 'F 3×10'], 'z');
    expect(c.find((x) => x.wort.includes('60'))?.anzahl).toBe(2);
  });
  it('bei wenigen Treffern keine Chips', () => expect(waehleWortChips(namen.slice(0, 3), 'schraube')).toEqual([]));
  it('Eingabe mit mehreren Wörtern: beide fehlen in den Chips', () => {
    const c = waehleWortChips(namen, 'schraube senkkopf').map((x) => x.wort);
    expect(c).not.toContain('Schraube');
    expect(c).not.toContain('Senkkopf');
  });
});


describe('Wort aus der Suche nehmen', () => {
  it('entfernt das Wort, auch in anderer Schreibweise, und lässt die anderen stehen', () => {
    expect(entferneWort('schraube senkkopf ', 'Senkkopf')).toBe('schraube ');
    expect(entferneWort('schraube 5×60 torx ', '5x60')).toBe('schraube torx ');
    expect(entferneWort('senkkopf ', 'Senkkopf')).toBe('');
  });
});


describe('Suche in der Notiz', () => {
  const a = (id: string, name: string, notiz: string | null = null): SuchArtikel => ({ id, name, notiz });
  const liste = [a('1', 'Schraube M6', 'Edelstahl A2, 50 Stück'), a('2', 'Edelstahl Spüle'), a('3', 'Dübel', 'passt zu Schraube M6'), a('4', 'Leim')];
  it('Treffer im Namen stehen vor Treffern nur in der Notiz', () => {
    const t = sucheArtikel(liste, 'edelstahl');
    expect(t.map((x) => x.artikel.id)).toEqual(['2', '1']);
    expect(t.map((x) => x.art)).toEqual(['praefix', 'notiz']);
  });
  it('Wörter dürfen auf Name und Notiz verteilt sein', () => {
    expect(sucheArtikel(liste, 'schraube edelstahl').map((x) => x.artikel.id)).toEqual(['1']);
  });
  it('ohne Notiz-Treffer bleibt alles wie vorher', () => {
    expect(sucheArtikel(liste, 'leim').map((x) => x.art)).toEqual(['praefix']);
    expect(sucheArtikel(liste, 'gibtsnicht')).toEqual([]);
  });
  it('Ausschnitt der Notiz um das gefundene Wort', () => {
    expect(notizAusschnitt('Edelstahl A2, 50 Stück', 'edelstahl')).toContain('Edelstahl');
    expect(notizAusschnitt(null, 'x')).toBe('');
    expect(notizAusschnitt('x'.repeat(100) + ' passt gut ' + 'y'.repeat(100), 'passt')).toMatch(/….*passt/);
  });
});
