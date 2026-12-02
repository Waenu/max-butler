import { thema } from './thema.svelte';

/**
 * Farbstufe der Kacheln: Sättigung und Helligkeit des Hintergrunds in Prozent, hell und dunkel getrennt.
 * Dieselben Zahlen stehen in `app.css` (`--kachel-s`, `--kachel-l`), ein Test prüft, dass sie übereinstimmen.
 * Gewählt wurde die Stufe 4 der Vorschau von Wänu (mittel zwischen dem früheren Matt und dem früheren Kräftig).
 */
export const KACHEL_STUFE = {
  hell: { s: 86, l: 62 },
  dunkel: { s: 66, l: 43 },
} as const;

export type Rgb = [number, number, number];

export function hslZuRgb(h: number, s: number, l: number): Rgb {
  const sat = s / 100;
  const li = l / 100;
  const a = sat * Math.min(li, 1 - li);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return li - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

const leuchtdichte = ([r, g, b]: Rgb): number => {
  const c = [r, g, b].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};

/** Kontrastverhältnis nach WCAG (1 bis 21). */
export const kontrast = (a: Rgb, b: Rgb): number => {
  const x = leuchtdichte(a);
  const y = leuchtdichte(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** Farbton 0 bis 359. Werte über 360 (die kräftigen Farben aus 0.36.0.0) zeigen denselben Ton. */
export const farbton = (farbe: string | null | undefined): number => {
  const n = Number(farbe ?? 40);
  return Number.isFinite(n) ? ((n % 360) + 360) % 360 : 40;
};

export interface KachelFarben {
  /** Hintergrund als Farbwert, für Prüfung und Auswahl. */
  hintergrund: Rgb;
  /** Textfarben: Name, Symbol, Zähler und ihre Kontraste zum Hintergrund. */
  name: string;
  symbol: string;
  zaehler: string;
  kontrastName: number;
  kontrastSymbol: number;
  kontrastZaehler: number;
}

/**
 * Die Textfarben auf einer Kachel dieses Farbtons. Je nach Helligkeit des Hintergrunds (Gelb, Grün und Türkis sind hell, Blau und Violett dunkel)
 * steht dunkler oder heller Text. Gewählt wird der Text mit dem grösseren Kontrast.
 */
export function kachelFarben(h: number, dunkel: boolean): KachelFarben {
  const st = dunkel ? KACHEL_STUFE.dunkel : KACHEL_STUFE.hell;
  const bg = hslZuRgb(h, st.s, st.l);
  const dunkelText = { name: `hsl(${h} 50% 7%)`, symbol: `hsl(${h} 50% 7%)`, zaehler: `hsl(${h} 50% 7%)` };
  const hellText = { name: `hsl(${h} 25% 98%)`, symbol: `hsl(${h} 25% 98%)`, zaehler: `hsl(${h} 25% 98%)` };
  const rgbVon = (t: string): Rgb => {
    const m = t.match(/hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)/)!;
    return hslZuRgb(Number(m[1]), Number(m[2]), Number(m[3]));
  };
  const dunkelKontrast = kontrast(bg, rgbVon(dunkelText.name));
  const hellKontrast = kontrast(bg, rgbVon(hellText.name));
  const t = dunkelKontrast >= hellKontrast ? dunkelText : hellText;
  return {
    hintergrund: bg,
    name: t.name,
    symbol: t.symbol,
    zaehler: t.zaehler,
    kontrastName: kontrast(bg, rgbVon(t.name)),
    kontrastSymbol: kontrast(bg, rgbVon(t.symbol)),
    kontrastZaehler: kontrast(bg, rgbVon(t.zaehler)),
  };
}

/**
 * Inline-Stil für eine Farbe: Farbton und passende Textfarben. `variable` ist der Name der Farbton-Variable:
 * `th` für Kacheln und Auswahl, `ch` für die kleinen Quadrate und die Kategorien.
 */
export function farbStil(farbe: string | null | undefined, variable: 'th' | 'ch' = 'th'): string {
  const h = farbton(farbe);
  const k = kachelFarben(h, thema.dunkel);
  // Der Rand der Quadrate und Farbkreise ist immer hell (dunkler Modus) oder dunkel (heller Modus), unabhängig von der Textfarbe der Kachel.
  const rand = thema.dunkel ? `hsl(${h} 60% 85%)` : `hsl(${h} 60% 24%)`;
  return `--${variable}:${h};--kt-fg:${k.name};--kt-ic:${k.symbol};--kt-tc:${k.zaehler};--kt-rand:${rand}`;
}
