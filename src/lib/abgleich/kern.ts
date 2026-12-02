/**
 * Kern des Abgleichs: Zusammenführen von Zeilen und Hilfen. Reine Funktionen ohne Browser und ohne Netz.
 * Regel: Je Zeile (Id) gewinnt die spätere Änderung (`geaendertAm`). Gelöscht wird weich (`geloeschtAm`), eine
 * gelöschte Zeile ist also nur eine Zeile mit Datum und gewinnt, wenn sie später geändert wurde.
 */
/** Meta-Schlüssel, die zwischen den Geräten abgeglichen werden (Sortierungen). Name, Theme, Schrift, Anzeige und «zuletzt benutzt» bleiben je Gerät. */
export const SYNC_META_PRAEFIXE = ['laeden-sortierung:', 'liste-kategorien:', 'artikel-sortierung:', 'monat-pruefung:', 'einheiten-sortierung'];
export const istSyncMeta = (key: string): boolean => SYNC_META_PRAEFIXE.some((p) => key.startsWith(p));

export interface Zeile {
  id: string;
  geaendertAm?: string;
}

const stabil = (z: unknown) => JSON.stringify(z);

/** Wählt bei gleicher Id die spätere Zeile. Bei gleichem Zeitpunkt entscheidet der Text, damit beide Geräte dasselbe wählen. */
export function waehle<T extends Zeile>(lokal: T, entfernt: T): T {
  const a = lokal.geaendertAm ?? '';
  const b = entfernt.geaendertAm ?? '';
  if (a > b) return lokal;
  if (b > a) return entfernt;
  return stabil(lokal) >= stabil(entfernt) ? lokal : entfernt;
}

export interface Zusammenfuehrung<T extends Zeile> {
  /** Alle Zeilen nach dem Zusammenführen. */
  alle: T[];
  /** Zeilen, die lokal neu oder geändert sind (aus der Gegenstelle). */
  nachLokal: T[];
  /** Zeilen, die in der Gegenstelle neu oder geändert sind (vom Gerät). */
  nachEntfernt: T[];
}

export function fuehreZusammen<T extends Zeile>(lokal: readonly T[], entfernt: readonly T[]): Zusammenfuehrung<T> {
  const l = new Map(lokal.map((z) => [z.id, z]));
  const e = new Map(entfernt.map((z) => [z.id, z]));
  const alle: T[] = [];
  const nachLokal: T[] = [];
  const nachEntfernt: T[] = [];
  for (const id of new Set([...l.keys(), ...e.keys()])) {
    const a = l.get(id);
    const b = e.get(id);
    if (a && !b) {
      alle.push(a);
      nachEntfernt.push(a);
    } else if (!a && b) {
      alle.push(b);
      nachLokal.push(b);
    } else if (a && b) {
      const w = waehle(a, b);
      alle.push(w);
      if (stabil(w) !== stabil(a)) nachLokal.push(w);
      if (stabil(w) !== stabil(b)) nachEntfernt.push(w);
    }
  }
  return { alle, nachLokal, nachEntfernt };
}

/** Text einer Tabellendatei: ein Eintrag je Zeile, nach Id sortiert, damit die Unterschiede in Git lesbar bleiben. */
export function tabelleZuText(zeilen: readonly Zeile[]): string {
  const sortiert = [...zeilen].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return `[\n${sortiert.map((z) => stabil(z)).join(',\n')}\n]\n`;
}

export function textZuTabelle(text: string): Zeile[] {
  const t = text.trim();
  if (t === '') return [];
  const daten: unknown = JSON.parse(t);
  if (!Array.isArray(daten)) throw new Error('Die Datei auf GitHub ist keine Liste.');
  for (const z of daten) if (typeof z !== 'object' || z === null || typeof (z as { id?: unknown }).id !== 'string') throw new Error('Die Datei auf GitHub enthält ungültige Einträge.');
  return daten as Zeile[];
}

/** Ganze Tage bis zum Ablauf (0 = heute der letzte Tag, negativ = abgelaufen). Null bei fehlendem oder ungültigem Datum. */
export function tageBisAblauf(ablauf: string | null | undefined, jetzt: Date = new Date()): number | null {
  if (!ablauf || !/^\d{4}-\d{2}-\d{2}$/.test(ablauf)) return null;
  const ende = new Date(`${ablauf}T23:59:59`);
  if (Number.isNaN(ende.getTime())) return null;
  return Math.floor((ende.getTime() - jetzt.getTime()) / 86_400_000);
}

/** Text → Base64 (UTF-8). */
export function nachBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
