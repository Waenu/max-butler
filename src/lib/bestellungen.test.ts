import { describe, expect, it } from 'vitest';
import { istOffen, rechneTotal, sichtbarFuer, zaehleOffene } from './bestellungen';
import type { Bestellung } from './types';

type B = Pick<Bestellung, 'status' | 'bezahlt' | 'sichtbarkeit' | 'besitzerId' | 'geloeschtAm'>;

const b = (extra: Partial<B>): B => ({
  status: 'bestellt',
  bezahlt: false,
  sichtbarkeit: 'gemeinsam',
  besitzerId: 'benutzerA',
  geloeschtAm: null,
  ...extra,
});

describe('Zähler offene Bestellungen', () => {
  const liste: B[] = [
    b({}), // bestellt, unbezahlt -> offen
    b({ status: 'erhalten', bezahlt: true }), // erledigt
    b({ status: 'erhalten', bezahlt: false }), // offen (nicht bezahlt)
    b({ status: 'bestellt', bezahlt: true }), // offen (nicht erhalten)
    b({ sichtbarkeit: 'privat', besitzerId: 'benutzerB' }), // Geschenk von Benutzer B
    b({ geloeschtAm: '2026-12-01T00:00:00Z' }), // im Papierkorb
  ];

  it('offen = nicht erhalten ODER nicht bezahlt', () => {
    expect(istOffen(b({ status: 'erhalten', bezahlt: false }))).toBe(true);
    expect(istOffen(b({ status: 'bestellt', bezahlt: true }))).toBe(true);
    expect(istOffen(b({ status: 'erhalten', bezahlt: true }))).toBe(false);
    expect(istOffen(b({ geloeschtAm: 'x' }))).toBe(false);
  });

  it('Benutzer A sieht die private Bestellung von B nicht', () => {
    expect(sichtbarFuer(liste[4]!, 'benutzerA')).toBe(false);
    expect(zaehleOffene(liste, 'benutzerA')).toEqual({ offen: 3, nichtErhalten: 2, nichtBezahlt: 2 });
  });

  it('Benutzer B sieht die eigene private Bestellung mit', () => {
    expect(zaehleOffene(liste, 'benutzerB')).toEqual({ offen: 4, nichtErhalten: 3, nichtBezahlt: 3 });
  });
});

describe('Total einer Bestellung', () => {
  it('rechnet Anzahl mal Einzelpreis plus Versand', () => {
    expect(rechneTotal([{ anzahl: 3, einzelpreis: 13.9 }, { anzahl: 1, einzelpreis: 0.1 }], 6.9, false)).toBe(48.7);
  });
  it('kostenloser Versand zählt nicht', () => {
    expect(rechneTotal([{ anzahl: 2, einzelpreis: 5 }], 6.9, true)).toBe(10);
  });
  it('ohne jeden Preis gibt es keinen Total', () => {
    expect(rechneTotal([{ anzahl: 2 }], null, false)).toBeNull();
  });
  it('rundet auf Rappen ohne Gleitkomma-Fehler', () => {
    expect(rechneTotal([{ anzahl: 3, einzelpreis: 0.1 }], null, false)).toBe(0.3);
  });
});
