/** Schriften, die sich in den Einstellungen wählen lassen. Die Dateien liegen in der App (auch offline da). */
export interface Schrift {
  id: string;
  name: string;
  /** CSS font-family (mit Ersatzschriften). */
  familie: string;
  /** Gewicht für Namen (Kacheln, Läden). */
  titel: number;
  /** Gewicht für Fliesstext (Notizen). */
  text: number;
}

export const STANDARD_SCHRIFT = 'manrope';

export const SCHRIFTEN: readonly Schrift[] = [
  { id: 'manrope', name: 'Manrope', familie: "'Manrope Variable', 'Manrope', system-ui, sans-serif", titel: 700, text: 500 },
  { id: 'bebas', name: 'Bebas Neue', familie: "'Bebas Neue', Impact, 'Arial Narrow', sans-serif", titel: 400, text: 400 },
  { id: 'slab', name: 'Roboto Slab', familie: "'Roboto Slab', Rockwell, 'Courier New', serif", titel: 700, text: 400 },
  { id: 'mono', name: 'Space Mono', familie: "'Space Mono', ui-monospace, 'Courier New', monospace", titel: 700, text: 400 },
  { id: 'atkinson', name: 'Atkinson Hyperlegible', familie: "'Atkinson Hyperlegible', system-ui, sans-serif", titel: 700, text: 400 },
  { id: 'hand', name: 'Caveat', familie: "'Caveat', 'Comic Sans MS', cursive", titel: 700, text: 700 },
];

/** Ist das eine bekannte Schrift-Id? */
export const istSchrift = (id: unknown): id is string => typeof id === 'string' && SCHRIFTEN.some((s) => s.id === id);

/** Die Schrift zu einer gespeicherten Id. Unbekannte oder fehlende Ids ergeben die Standardschrift. */
export function holeSchrift(id: string | null | undefined): Schrift {
  return SCHRIFTEN.find((s) => s.id === id) ?? SCHRIFTEN[0]!;
}

/** Inline-Stil für ein Beispiel in einer Schrift (Auswahl in den Einstellungen). */
export function schriftStil(id: string | null | undefined): string {
  const s = holeSchrift(id);
  return `font-family:${s.familie};font-weight:${s.titel}`;
}

/** Die drei Schrift-Variablen für den Wurzelknoten: Kacheln, Läden, Notiz. */
export function schriftVariablen(kachel: string, laeden: string, notiz: string): Record<string, string> {
  const k = holeSchrift(kachel);
  const l = holeSchrift(laeden);
  const n = holeSchrift(notiz);
  return {
    '--f-kachel': k.familie,
    '--w-kachel': String(k.titel),
    '--f-laeden': l.familie,
    '--w-laeden': String(l.titel),
    '--f-notiz': n.familie,
    '--w-notiz': String(n.text),
  };
}
