/**
 * Knopfzeilen der Ebenen «Rubrik» (Läden einer Rubrik) und «Laden» (Artikelliste): welche Knöpfe, in welcher Reihenfolge.
 * Der Startbildschirm hat seine eigene Knopfzeile (siehe anzeigeKern.ts).
 */
import { bereinigePlaetze, type Plaetze } from './plaetze';

/** Höchstzahl Knöpfe in der Leiste der Rubrik- und der Laden-Seite (mehr passen auf einem schmalen Handy nicht nebeneinander). */
/** Höchstens 8 Knöpfe, 4 pro Reihe; die zweite Reihe erscheint von selbst (wie auf der Startseite). */
export const MAX_EBENE = 8;
export const EBENE_PRO_REIHE = 4;

export type Ebene = 'rubrik' | 'laden';

export interface KnopfEbene {
  /** Alle Knöpfe der Ebene in der Reihenfolge der Leiste (auch ausgeschaltete). */
  ordnung: string[];
  /** Ausgeschaltete Knöpfe. */
  aus: string[];
  /** Feste Plätze der Knöpfe (null = leerer Platz); fehlt: der Reihe nach. */
  plaetze?: Plaetze;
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
    { id: 'suche', text: 'Suche in der Rubrik (mit «Überall»)', icon: 'search' },
    { id: 'rechner', text: 'Preisrechner', icon: 'calc' },
    { id: 'plus', text: 'Laden hinzufügen', icon: 'plus' },
    { id: 'einstellungen', text: 'Einstellungen', icon: 'sliders' },
    { id: 'zaehler', text: 'Zähler hinter den Läden ein/aus', icon: 'zaehler' },
    { id: 'summe', text: 'Summe je Laden (Einkauf) ein/aus', icon: null },
    { id: 'summeKorb', text: 'Summe je Laden (Warenkorb) ein/aus', icon: 'cart' },
    { id: 'vorschau', text: 'Vorschauzeile wechseln (aus, Laufschrift, wechselnd)', icon: 'laufschrift' },
  ],
  laden: [
    { id: 'zurueck', text: 'Zurück', icon: 'back' },
    { id: 'home', text: 'Zum Startbildschirm', icon: 'home' },
    { id: 'sortieren', text: 'Sortierung wechseln', icon: null },
    { id: 'listensuche', text: 'In diesem Laden suchen', icon: 'listensuche' },
    { id: 'suche', text: 'Suche überall', icon: 'search' },
    { id: 'rechner', text: 'Preisrechner', icon: 'calc' },
    { id: 'scan', text: 'Strichcode scannen', icon: 'scan' },
    { id: 'plus', text: 'Artikel hinzufügen', icon: 'plus' },
    { id: 'einstellungen', text: 'Einstellungen', icon: 'sliders' },
  ],
};

/** Knöpfe, die von Anfang an ausgeschaltet sind (die Leisten bleiben, wie sie waren). */
export const STANDARD_AUS: Record<Ebene, readonly string[]> = { rubrik: ['einstellungen', 'zaehler', 'summe', 'summeKorb', 'vorschau'], laden: ['einstellungen', 'suche'] };

export const standardEbene = (ebene: Ebene): KnopfEbene => ({ ordnung: EBENEN_KNOEPFE[ebene].map((k) => k.id), aus: [...STANDARD_AUS[ebene]] });

/** Gültige Einstellung: bekannte Knöpfe, jeder einmal; Fehlende hängen hinten an (in Vorgabereihenfolge). */
export function bereinigeEbene(roh: unknown, ebene: Ebene, vorgabeAus: string[] = []): KnopfEbene {
  const ids = EBENEN_KNOEPFE[ebene].map((k) => k.id);
  const o = roh && typeof roh === 'object' ? (roh as Partial<KnopfEbene>) : null;
  if (!o) return { ordnung: ids, aus: [...new Set([...STANDARD_AUS[ebene], ...vorgabeAus])].filter((x) => ids.includes(x)) };
  const ordnung: string[] = [];
  if (Array.isArray(o.ordnung)) for (const x of o.ordnung) if (typeof x === 'string' && ids.includes(x) && !ordnung.includes(x)) ordnung.push(x);
  const neu: string[] = [];
  for (const id of ids) if (!ordnung.includes(id)) {
    ordnung.push(id);
    neu.push(id);
  }
  const aus = Array.isArray(o.aus) ? [...new Set(o.aus.filter((x): x is string => typeof x === 'string' && ids.includes(x)))] : [];
  // Ein Knopf, den es früher nicht gab und der von Anfang an aus ist, erscheint nicht von selbst.
  for (const id of neu) if (STANDARD_AUS[ebene].includes(id) && !aus.includes(id)) aus.push(id);
  const plaetze = bereinigePlaetze(o.plaetze, ids, MAX_EBENE);
  return plaetze ? { ordnung, aus, plaetze } : { ordnung, aus };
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
  return { ...cfg, aus: cfg.aus.includes(id) ? cfg.aus.filter((x) => x !== id) : [...cfg.aus, id] };
}

