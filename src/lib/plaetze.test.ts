import { describe, expect, it } from 'vitest';
import { bereinigePlaetze, ordnePlaetze, verschiebePlatz } from './plaetze';

const ids = ['a', 'b', 'c', 'd', 'e'];
const an = (x: string) => x !== 'd';

describe('Plätze der Knöpfe', () => {
  it('ohne gespeicherte Belegung: eingeschaltete Knöpfe der Reihe nach, Rest leer', () => {
    expect(ordnePlaetze(undefined, an, ids, 6)).toEqual(['a', 'b', 'c', 'e', null, null]);
  });
  it('Lücken bleiben stehen', () => {
    // «e» hat noch keinen Platz und nimmt den ersten freien (Platz 2).
    expect(ordnePlaetze(['a', null, null, 'c', null, 'b'], an, ids, 6)).toEqual(['a', 'e', null, 'c', null, 'b']);
  });
  it('ausgeschaltete Knöpfe verlieren ihren Platz, ein später eingeschalteter nimmt den ersten freien', () => {
    expect(ordnePlaetze(['a', 'd', 'b'], an, ids, 5)).toEqual(['a', 'c', 'b', 'e', null]);
  });
  it('weniger Plätze: ein Knopf jenseits der Grenze rutscht auf den ersten freien Platz', () => {
    expect(ordnePlaetze(['a', null, null, null, null, 'b'], an, ids, 4)).toEqual(['a', 'b', 'c', 'e']);
  });
  it('doppelte und unbekannte Einträge fliegen raus', () => {
    expect(ordnePlaetze(['a', 'a', 'x', 'b'], an, ids, 6)).toEqual(['a', 'c', 'e', 'b', null, null]);
  });
  it('Pflichtknopf bekommt immer einen Platz, notfalls verdrängt er den letzten anderen', () => {
    expect(ordnePlaetze(['a', 'b', 'c', 'e'], an, ids, 4, ['e'])).toEqual(['a', 'b', 'c', 'e']);
    expect(ordnePlaetze(['a', 'b', 'c', 'x'], an, ids, 3, ['e'])).toEqual(['a', 'b', 'e']);
    // Ohne Platzmangel bleibt der Pflichtknopf an seiner Stelle der Reihenfolge (am Ende).
    expect(ordnePlaetze(undefined, an, ids, 6, ['e'])).toEqual(['a', 'b', 'c', 'e', null, null]);
  });
  it('zu viele Knöpfe: die überzähligen werden nicht gezeigt', () => {
    expect(ordnePlaetze(undefined, () => true, ids, 3)).toEqual(['a', 'b', 'c']);
  });
});

describe('Verschieben', () => {
  it('auf einen leeren Platz', () => expect(verschiebePlatz(['a', 'b', null, null], 0, 3)).toEqual([null, 'b', null, 'a']));
  it('auf einen besetzten Platz tauschen', () => expect(verschiebePlatz(['a', 'b', null], 0, 1)).toEqual(['b', 'a', null]));
  it('ungültige Plätze ändern nichts', () => expect(verschiebePlatz(['a', 'b'], 0, 5)).toEqual(['a', 'b']));
});

describe('Bereinigen', () => {
  it('prüft bekannte Knöpfe, schneidet auf die Höchstzahl, kein Doppel', () => {
    expect(bereinigePlaetze(['a', 'a', 'z', null, 'b', 'c'], ids, 4)).toEqual(['a', null, null, null]);
    expect(bereinigePlaetze('x', ids, 4)).toBeUndefined();
  });
});
