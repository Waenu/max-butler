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

/** Eigene Farbe aus dem Farbmischer: «Farbton:Sättigung:Helligkeit» in Grad und Prozent (HSV), z. B. «210:70:80». Helligkeit mindestens 15 %. */
export interface Hsv {
  h: number;
  s: number;
  v: number;
  /** Schriftfarbe der Kachel: w = weiss, d = dunkel, ohne Angabe automatisch nach Kontrast. */
  t?: 'w' | 'd';
}
export const MIN_HELLIGKEIT = 15;
export function leseEigeneFarbe(farbe: string | null | undefined): Hsv | null {
  const m = /^(\d{1,3}):(\d{1,3}):(\d{1,3})(?::([wd]))?$/.exec(farbe ?? '');
  if (!m) return null;
  const h = Number(m[1]);
  const s = Number(m[2]);
  const v = Number(m[3]);
  if (h > 360 || s > 100 || v < MIN_HELLIGKEIT || v > 100) return null;
  return m[4] ? { h: h % 360, s, v, t: m[4] as 'w' | 'd' } : { h: h % 360, s, v };
}
export const eigeneFarbe = (c: Hsv): string => `${Math.round(c.h) % 360}:${Math.round(Math.min(100, Math.max(0, c.s)))}:${Math.round(Math.min(100, Math.max(MIN_HELLIGKEIT, c.v)))}${c.t ? ':' + c.t : ''}`;

/** Die fünf Stufen der Kachelfarbe: Sättigung und Helligkeit (HSV, Prozent). */
export const STUFEN: readonly { id: string; text: string; s: number; v: number }[] = [
  { id: 'blass', text: 'blass', s: 28, v: 96 },
  { id: 'hell', text: 'hell', s: 45, v: 92 },
  { id: 'mittel', text: 'mittel', s: 62, v: 86 },
  { id: 'kraeftig', text: 'kräftig', s: 80, v: 78 },
  { id: 'satt', text: 'satt', s: 92, v: 66 },
];
export const stufeVon = (c: Hsv): string => STUFEN.find((x) => x.s === Math.round(c.s) && x.v === Math.round(c.v))?.id ?? 'eigen';
export function hsvZuRgb({ h, s, v }: Hsv): Rgb {
  const sat = s / 100;
  const val = v / 100;
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return (val - val * sat * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return [f(5), f(3), f(1)];
}

/** Die Standardfarbe eines Farbtons als HSV, damit der Farbmischer dort starten kann, wo die Kachel jetzt steht. */
export function hslAlsHsv(h: number, sProzent: number, lProzent: number): Hsv {
  const sl = sProzent / 100;
  const l = lProzent / 100;
  const v = l + sl * Math.min(l, 1 - l);
  return { h, s: v === 0 ? 0 : 2 * (1 - l / v) * 100, v: v * 100 };
}
export function standardAlsHsv(h: number, dunkel: boolean): Hsv {
  const st = dunkel ? KACHEL_STUFE.dunkel : KACHEL_STUFE.hell;
  return hslAlsHsv(h, st.s, st.l);
}

/** Setzt die Akzentfarbe als eigene Farbe (aus «H:S:V») am Wurzelelement. Text auf dem Akzent wird hell oder dunkel nach Kontrast. */
export function wendeEigenenAkzentAn(wurzel: HTMLElement, farbe: string | null | undefined): boolean {
  const c = leseEigeneFarbe(farbe);
  if (!c) {
    for (const k of ['--accent', '--accent-soft', '--on-accent']) wurzel.style.removeProperty(k);
    return false;
  }
  const rgb = hsvZuRgb(c);
  const wert = `rgb(${rgb.map(Math.round).join(' ')})`;
  wurzel.style.setProperty('--accent', wert);
  wurzel.style.setProperty('--accent-soft', `color-mix(in srgb, ${wert} 16%, var(--surface))`);
  wurzel.style.setProperty('--on-accent', kontrast(rgb, [255, 255, 255]) >= kontrast(rgb, [16, 20, 26]) ? '#ffffff' : '#10141a');
  return true;
}

/** Farbton 0 bis 359. Werte über 360 (die kräftigen Farben aus 0.36.0.0) zeigen denselben Ton. */
export const farbton = (farbe: string | null | undefined): number => {
  const eigen = leseEigeneFarbe(farbe);
  if (eigen) return eigen.h;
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
export function kachelFarben(h: number, dunkel: boolean, eigenerHintergrund?: Rgb): KachelFarben {
  const st = dunkel ? KACHEL_STUFE.dunkel : KACHEL_STUFE.hell;
  const bg = eigenerHintergrund ?? hslZuRgb(h, st.s, st.l);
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
  const eigen = leseEigeneFarbe(farbe);
  const bg = eigen ? hsvZuRgb(eigen) : undefined;
  const k = kachelFarben(h, thema.dunkel, bg);
  if (eigen?.t) {
    const t = eigen.t === 'w' ? `hsl(${h} 25% 98%)` : `hsl(${h} 50% 7%)`;
    k.name = k.symbol = k.zaehler = t;
  }
  // Der Rand der Quadrate und Farbkreise ist immer hell (dunkler Modus) oder dunkel (heller Modus), unabhängig von der Textfarbe der Kachel.
  const rand = thema.dunkel ? `hsl(${h} 60% 85%)` : `hsl(${h} 60% 24%)`;
  const eigenStil = bg ? `--kachel-bg:rgb(${bg.map(Math.round).join(' ')});` : '';
  return `${eigenStil}--${variable}:${h};--kt-fg:${k.name};--kt-ic:${k.symbol};--kt-tc:${k.zaehler};--kt-rand:${rand}`;
}
