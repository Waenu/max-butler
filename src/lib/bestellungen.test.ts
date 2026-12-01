import { describe, expect, it } from 'vitest';
import { istOffen, sichtbarFuer, zaehleOffene } from './bestellungen';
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
