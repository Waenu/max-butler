import { describe, expect, it } from 'vitest';
import { aehnlicheNamen, existiertGenau, kannNeuAnlegen, markiere, sucheArtikel, type SuchArtikel } from './suche';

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
