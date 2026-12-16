/**
 * Knopfzeilen der Ebenen «Rubrik» (Läden einer Rubrik) und «Laden» (Artikelliste): welche Knöpfe, in welcher Reihenfolge.
 * Der Startbildschirm hat seine eigene Knopfzeile (siehe anzeigeKern.ts).
 */
export type Ebene = 'rubrik' | 'laden';

export interface KnopfEbene {
  /** Alle Knöpfe der Ebene in der Reihenfolge der Leiste (auch ausgeschaltete). */
  ordnung: string[];
  /** Ausgeschaltete Knöpfe. */
  aus: string[];
}

export interface KnopfDef {
  id: string;
  text: string;
  /** Name des Symbols in Icon.svelte, oder `null` bei Knöpfen mit Text (Sortierung). */
  icon: string | null;
}

export const EBENEN_KNOEPFE: Record<Ebene, KnopfDef[]> = {
  rubrik: [
    { id: 'zurueck', text: 'Zurück', icon: 'back' },
    { id: 'home', text: 'Zum Startbildschirm', icon: 'home' },
    { id: 'sortieren', text: 'Sortierung wechseln', icon: null },
    { id: 'suche', text: 'Suche überall', icon: 'search' },
    { id: 'rechner', text: 'Preisrechner', icon: 'calc' },
    { id: 'plus', text: 'Laden hinzufügen', icon: 'plus' },
  ],
  laden: [
    { id: 'zurueck', text: 'Zurück', icon: 'back' },
    { id: 'home', text: 'Zum Startbildschirm', icon: 'home' },
    { id: 'sortieren', text: 'Sortierung wechseln', icon: null },
    { id: 'listensuche', text: 'In diesem Laden suchen', icon: 'search' },
    { id: 'rechner', text: 'Preisrechner', icon: 'calc' },
    { id: 'scan', text: 'Strichcode scannen', icon: 'scan' },
    { id: 'plus', text: 'Artikel hinzufügen', icon: 'plus' },
  ],
};

export const standardEbene = (ebene: Ebene): KnopfEbene => ({ ordnung: EBENEN_KNOEPFE[ebene].map((k) => k.id), aus: [] });

/** Gültige Einstellung: bekannte Knöpfe, jeder einmal; Fehlende hängen hinten an (in Vorgabereihenfolge). */
export function bereinigeEbene(roh: unknown, ebene: Ebene, vorgabeAus: string[] = []): KnopfEbene {
  const ids = EBENEN_KNOEPFE[ebene].map((k) => k.id);
  const o = roh && typeof roh === 'object' ? (roh as Partial<KnopfEbene>) : null;
  if (!o) return { ordnung: ids, aus: vorgabeAus.filter((x) => ids.includes(x)) };
  const ordnung: string[] = [];
  if (Array.isArray(o.ordnung)) for (const x of o.ordnung) if (typeof x === 'string' && ids.includes(x) && !ordnung.includes(x)) ordnung.push(x);
  for (const id of ids) if (!ordnung.includes(id)) ordnung.push(id);
  const aus = Array.isArray(o.aus) ? [...new Set(o.aus.filter((x): x is string => typeof x === 'string' && ids.includes(x)))] : [];
  return { ordnung, aus };
}

/** Die Knöpfe, die in der Leiste stehen: in der Reihenfolge der Einstellung, ohne ausgeschaltete und ohne jetzt nicht mögliche. */
export function leistenKnoepfe(cfg: KnopfEbene, moeglich: (id: string) => boolean): string[] {
  return cfg.ordnung.filter((id) => !cfg.aus.includes(id) && moeglich(id));
}

/** Neue Gesamtreihenfolge, wenn die gezeigten Knöpfe `neu` umgestellt wurden: nicht gezeigte behalten ihre Stelle. */
export function ordneNeu(cfg: KnopfEbene, gezeigt: string[], neu: string[]): string[] {
  const it = neu[Symbol.iterator]();
  return cfg.ordnung.map((id) => (gezeigt.includes(id) ? (it.next().value as string) : id));
}

export function schalteKnopf(cfg: KnopfEbene, id: string): KnopfEbene {
  return { ordnung: cfg.ordnung, aus: cfg.aus.includes(id) ? cfg.aus.filter((x) => x !== id) : [...cfg.aus, id] };
}

export function verschiebeKnopf(cfg: KnopfEbene, id: string, richtung: -1 | 1): KnopfEbene {
  const o = [...cfg.ordnung];
  const i = o.indexOf(id);
  const j = i + richtung;
  if (i < 0 || j < 0 || j >= o.length) return cfg;
  [o[i], o[j]] = [o[j] as string, o[i] as string];
  return { ordnung: o, aus: cfg.aus };
}

/** Überträgt Reihenfolge und Ein/Aus der Knöpfe, die beide Ebenen haben, von `von` auf `nach` (die übrigen Knöpfe bleiben, wie sie sind). */
export function uebertrage(von: KnopfEbene, nach: KnopfEbene, ebeneNach: Ebene): KnopfEbene {
  const ids = EBENEN_KNOEPFE[ebeneNach].map((k) => k.id);
  const gemeinsam = von.ordnung.filter((id) => ids.includes(id));
  const it = gemeinsam[Symbol.iterator]();
  const ordnung = nach.ordnung.map((id) => (gemeinsam.includes(id) ? (it.next().value as string) : id));
  const aus = [...nach.aus.filter((id) => !gemeinsam.includes(id)), ...von.aus.filter((id) => ids.includes(id))];
  return { ordnung, aus: [...new Set(aus)] };
}
