/** Schriften, die sich für Rubriken und Läden wählen lassen. Die Dateien liegen in der App (auch offline da). */
export interface Schrift {
  id: string;
  name: string;
  /** CSS font-family (mit Ersatzschriften). */
  familie: string;
  gewicht: number;
}

export const STANDARD_SCHRIFT = 'manrope';

export const SCHRIFTEN: readonly Schrift[] = [
  { id: 'manrope', name: 'Manrope', familie: "'Manrope Variable', 'Manrope', system-ui, sans-serif", gewicht: 700 },
  { id: 'outfit', name: 'Outfit', familie: "'Outfit Variable', system-ui, sans-serif", gewicht: 600 },
  { id: 'space', name: 'Space Grotesk', familie: "'Space Grotesk Variable', system-ui, sans-serif", gewicht: 600 },
  { id: 'sora', name: 'Sora', familie: "'Sora Variable', system-ui, sans-serif", gewicht: 600 },
  { id: 'bebas', name: 'Bebas Neue', familie: "'Bebas Neue', Impact, 'Arial Narrow', sans-serif", gewicht: 400 },
];

/** Die Schrift zu einer gespeicherten Id. Unbekannte oder fehlende Ids ergeben die Standardschrift. */
export function holeSchrift(id: string | null | undefined): Schrift {
  return SCHRIFTEN.find((s) => s.id === id) ?? SCHRIFTEN[0]!;
}

/** Inline-Stil für Namen von Rubriken und Läden. */
export function schriftStil(id: string | null | undefined): string {
  const s = holeSchrift(id);
  return `font-family:${s.familie};font-weight:${s.gewicht}`;
}
