import { describe, expect, it } from 'vitest';
import { bereinigeAnzeige } from './anzeigeKern';
import { bereinigeEbene, leistenKnoepfe, ordneNeu, schalteKnopf, standardEbene } from './knoepfe';

describe('Knopfzeilen der Ebenen', () => {
  it('Vorgabe: alle Knöpfe, nichts ausgeschaltet', () => {
    expect(standardEbene('laden').ordnung).toEqual(['zurueck', 'home', 'sortieren', 'listensuche', 'suche', 'rechner', 'scan', 'plus', 'einstellungen']);
    // Der Knopf «Einstellungen» ist von Anfang an aus; die Leisten bleiben, wie sie waren.
    expect(standardEbene('rubrik').aus).toEqual(['einstellungen', 'zaehler', 'summe', 'summeKorb', 'vorschau']);
  });

  it('bereinigt: Unbekanntes fliegt raus, Fehlendes hängt hinten an', () => {
    const c = bereinigeEbene({ ordnung: ['plus', 'gibtsnicht', 'zurueck', 'plus'], aus: ['home', 'x'] }, 'rubrik');
    expect(c.ordnung).toEqual(['plus', 'zurueck', 'home', 'sortieren', 'suche', 'rechner', 'einstellungen', 'zaehler', 'summe', 'summeKorb', 'vorschau']);
    // Der neue Knopf «Einstellungen» erscheint bei schon gespeicherten Leisten nicht von selbst.
    expect(c.aus.sort()).toEqual(['einstellungen', 'home', 'summe', 'summeKorb', 'vorschau', 'zaehler']);
  });

  it('ohne gespeicherte Wahl gelten die bisherigen Schalter als Vorgabe', () => {
    const a = bereinigeAnzeige({ knopfHome: false, knopfRechner: false, knopfListenSuche: false, knopfSucheUeberall: false, knopfSortieren: true });
    expect(a.knoepfeLaden.aus.sort()).toEqual(['einstellungen', 'home', 'listensuche', 'rechner', 'suche']);
    expect(a.knoepfeRubrik.aus.sort()).toEqual(['einstellungen', 'home', 'rechner', 'suche', 'summe', 'summeKorb', 'vorschau', 'zaehler']);
  });

  it('gespeicherte Wahl hat Vorrang vor den alten Schaltern', () => {
    const a = bereinigeAnzeige({ knopfHome: false, knoepfeLaden: { ordnung: ['plus', 'zurueck'], aus: [] } });
    expect(a.knoepfeLaden.aus.sort()).toEqual(['einstellungen', 'suche']);
    expect(a.knoepfeLaden.ordnung.slice(0, 2)).toEqual(['plus', 'zurueck']);
  });

  it('Leiste: ohne ausgeschaltete und nicht mögliche Knöpfe, in der Reihenfolge der Einstellung', () => {
    const c = { ordnung: ['plus', 'zurueck', 'scan', 'home'], aus: ['home'] };
    expect(leistenKnoepfe(c, (id) => id !== 'scan')).toEqual(['plus', 'zurueck']);
  });

  it('Umstellen in der Leiste lässt nicht gezeigte Knöpfe an ihrer Stelle', () => {
    const c = { ordnung: ['zurueck', 'home', 'scan', 'plus'], aus: ['home'] };
    const gezeigt = leistenKnoepfe(c, () => true); // zurueck, scan, plus
    expect(ordneNeu(c, gezeigt, ['plus', 'zurueck', 'scan'])).toEqual(['plus', 'home', 'zurueck', 'scan']);
  });

  it('ein- und ausschalten', () => {
    let c = standardEbene('rubrik');
    const start = [...c.aus].sort();
    c = schalteKnopf(c, 'zurueck');
    expect(c.aus.sort()).toEqual([...start, 'zurueck'].sort());
    c = schalteKnopf(c, 'zurueck');
    expect([...c.aus].sort()).toEqual(start);
    c = schalteKnopf(c, 'einstellungen');
    expect(c.aus).not.toContain('einstellungen');
  });
});

describe('Lage der Knopfzeile je Ebene', () => {
  it('ohne eigene Wahl gilt die bisherige Lage, mit eigener Wahl diese', () => {
    expect(bereinigeAnzeige({ knopfLage: 'unten' })).toMatchObject({ knopfLage: 'unten', lageRubrik: 'unten', lageLaden: 'unten' });
    expect(bereinigeAnzeige({ knopfLage: 'oben' })).toMatchObject({ lageRubrik: 'oben', lageLaden: 'oben' });
    expect(bereinigeAnzeige({ knopfLage: 'unten', lageLaden: 'oben' })).toMatchObject({ knopfLage: 'unten', lageRubrik: 'unten', lageLaden: 'oben' });
    expect(bereinigeAnzeige({ knopfLage: 'oben', lageRubrik: 'x' })).toMatchObject({ lageRubrik: 'oben' });
  });
});
