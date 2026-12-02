import { FARBEN_SICHTBAR } from './variante';

/**
 * Kräftige Farben für Rubrikkacheln. Die normalen Farben sind nur ein Farbton, Sättigung und Helligkeit sind für alle gleich
 * (hell pastellig, dunkel gedämpft). Eine kräftige Farbe bringt ihre eigenen Werte mit und ist in hellem und dunklem Modus gleich.
 * Der gespeicherte Wert ist der Farbton plus 360 (ein Farbton über 360 zeigt in CSS denselben Ton, ältere Versionen zeigen also die normale Farbe).
 */
export interface KraeftigeFarbe {
  farbe: string;
  name: string;
  /** Farbton der Kachel. */
  h: number;
  /** Sättigung und Helligkeit des Hintergrunds in Prozent. */
  s: number;
  l: number;
  /** Helligkeit von Symbol und Zählertext in Prozent. */
  ic: number;
  tx: number;
  /** Farbe des Kachelnamens. */
  fg: string;
}

export const KRAEFTIGE_FARBEN: readonly KraeftigeFarbe[] = [
  { farbe: '385', name: 'Orange kräftig', h: 24, s: 96, l: 54, ic: 12, tx: 14, fg: 'hsl(24 70% 10%)' },
  { farbe: '420', name: 'Gelb kräftig', h: 50, s: 100, l: 52, ic: 12, tx: 14, fg: 'hsl(45 80% 8%)' },
  { farbe: '585', name: 'Königsblau kräftig', h: 225, s: 80, l: 44, ic: 96, tx: 94, fg: '#ffffff' },
];

/** Alle Farben, die für Rubriken angeboten werden: die Auswahl nach Freischaltung, dazu die kräftigen. */
export function rubrikFarben(grund: readonly { farbe: string; name: string }[]): readonly { farbe: string; name: string }[] {
  return FARBEN_SICHTBAR ? [...grund, ...KRAEFTIGE_FARBEN.map(({ farbe, name }) => ({ farbe, name }))] : grund;
}

/**
 * Inline-Stil für eine Farbe: nur der Farbton, bei kräftigen Farben zusätzlich Sättigung, Helligkeit und Textfarben.
 * `variable` ist der Name der Farbton-Variable: `th` für Kacheln und Auswahl, `ch` für die kleinen Quadrate bei Rubrik und Laden.
 */
export function farbStil(farbe: string | null | undefined, variable: 'th' | 'ch' = 'th'): string {
  const f = farbe ?? '40';
  const k = KRAEFTIGE_FARBEN.find((x) => x.farbe === f);
  if (!k) return `--${variable}:${f}`;
  return `--${variable}:${k.h};--kachel-s:${k.s}%;--kachel-l:${k.l}%;--kachel-ic:${k.ic}%;--kachel-tx:${k.tx}%;--tile-fg:${k.fg}`;
}
