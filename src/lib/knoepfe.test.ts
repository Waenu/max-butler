import { describe, expect, it } from 'vitest';
import { bereinigeAnzeige } from './anzeigeKern';
import { bereinigeEbene, leistenKnoepfe, ordneNeu, schalteKnopf, standardEbene, uebertrage, verschiebeKnopf } from './knoepfe';

describe('Knopfzeilen der Ebenen', () => {
  it('Vorgabe: alle Knöpfe, nichts ausgeschaltet', () => {
    expect(standardEbene('laden').ordnung).toEqual(['zurueck', 'home', 'sortieren', 'listensuche', 'rechner', 'scan', 'plus']);
    expect(standardEbene('rubrik').aus).toEqual([]);
  });

  it('bereinigt: Unbekanntes fliegt raus, Fehlendes hängt hinten an', () => {
    const c = bereinigeEbene({ ordnung: ['plus', 'gibtsnicht', 'zurueck', 'plus'], aus: ['home', 'x'] }, 'rubrik');
    expect(c.ordnung).toEqual(['plus', 'zurueck', 'home', 'sortieren', 'suche', 'rechner']);
    expect(c.aus).toEqual(['home']);
  });

  it('ohne gespeicherte Wahl gelten die bisherigen Schalter als Vorgabe', () => {
    const a = bereinigeAnzeige({ knopfHome: false, knopfRechner: false, knopfListenSuche: false, knopfSucheUeberall: false, knopfSortieren: true });
    expect(a.knoepfeLaden.aus.sort()).toEqual(['home', 'listensuche', 'rechner']);
    expect(a.knoepfeRubrik.aus.sort()).toEqual(['home', 'rechner', 'suche']);
  });

  it('gespeicherte Wahl hat Vorrang vor den alten Schaltern', () => {
    const a = bereinigeAnzeige({ knopfHome: false, knoepfeLaden: { ordnung: ['plus', 'zurueck'], aus: [] } });
    expect(a.knoepfeLaden.aus).toEqual([]);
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

  it('ein- und ausschalten, verschieben', () => {
    let c = standardEbene('rubrik');
    c = schalteKnopf(c, 'zurueck');
    expect(c.aus).toEqual(['zurueck']);
    c = schalteKnopf(c, 'zurueck');
    expect(c.aus).toEqual([]);
    c = verschiebeKnopf(c, 'plus', -1);
    expect(c.ordnung.slice(-2)).toEqual(['plus', 'rechner']);
    expect(verschiebeKnopf(c, 'zurueck', -1)).toEqual(c); // am Anfang: nichts
  });

  it('Übertragen: gemeinsame Knöpfe übernehmen Reihenfolge und Ein/Aus, eigene bleiben', () => {
    const laden = { ordnung: ['plus', 'zurueck', 'home', 'sortieren', 'listensuche', 'rechner', 'scan'], aus: ['zurueck', 'scan'] };
    const rubrik = uebertrage(laden, standardEbene('rubrik'), 'rubrik');
    // Gemeinsame Knöpfe: plus, zurueck, home, sortieren, rechner; «suche» (nur Rubrik) behält seinen Platz in der Reihe.
    expect(rubrik.ordnung).toEqual(['plus', 'zurueck', 'home', 'suche', 'sortieren', 'rechner']);
    expect(rubrik.aus).toEqual(['zurueck']);
  });
});
