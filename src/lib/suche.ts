import { suchSchluessel } from './normalisieren';

export interface SuchArtikel {
  id: string;
  name: string;
  /** Häufigkeit in der aktuellen Rubrik (vom Aufrufer geliefert). */
  haeufigkeit?: number;
  /** Zeitpunkt der letzten Benutzung (grösser = neuer). */
  zuletzt?: number;
}

export type Trefferart = 'praefix' | 'wortanfang' | 'enthaelt';

export interface Treffer<T extends SuchArtikel> {
  artikel: T;
  art: Trefferart;
}

const RANG: Record<Trefferart, number> = { praefix: 0, wortanfang: 1, enthaelt: 2 };

/**
 * Sofort-Suche. Reihenfolge: Präfix-Treffer, dann Wortanfang, dann «enthält».
 * Innerhalb einer Stufe: Häufigkeit, zuletzt benutzt, alphabetisch.
 * Leere Eingabe liefert keine Treffer.
 */
export function sucheArtikel<T extends SuchArtikel>(
  artikel: readonly T[],
  eingabe: string,
  limit = 50,
): Treffer<T>[] {
  const key = suchSchluessel(eingabe);
  if (key === '') return [];
  const treffer: Treffer<T>[] = [];
  for (const a of artikel) {
    const n = suchSchluessel(a.name);
    let art: Trefferart | null = null;
    if (n.startsWith(key)) art = 'praefix';
    else if (n.split(/[\s\-/,.()]+/).some((w) => w.startsWith(key))) art = 'wortanfang';
    else if (n.includes(key)) art = 'enthaelt';
    if (art) treffer.push({ artikel: a, art });
  }
  treffer.sort(
    (x, y) =>
      RANG[x.art] - RANG[y.art] ||
      (y.artikel.haeufigkeit ?? 0) - (x.artikel.haeufigkeit ?? 0) ||
      (y.artikel.zuletzt ?? 0) - (x.artikel.zuletzt ?? 0) ||
      x.artikel.name.localeCompare(y.artikel.name, 'de-CH'),
  );
  return treffer.slice(0, limit);
}

/** Gibt es schon genau diesen Namen (ohne Gross/Klein und Umlaute)? */
export function existiertGenau(artikel: readonly SuchArtikel[], eingabe: string): boolean {
  const key = suchSchluessel(eingabe);
  return key !== '' && artikel.some((a) => suchSchluessel(a.name) === key);
}

/** «+ hinzufügen» nur anbieten, wenn die Eingabe nicht leer ist und noch nicht existiert. */
export function kannNeuAnlegen(artikel: readonly SuchArtikel[], eingabe: string): boolean {
  const key = suchSchluessel(eingabe);
  return key !== '' && !existiertGenau(artikel, eingabe);
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur: number[] = [i];
    for (let j = 1; j <= n; j++) {
      const kosten = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min((prev[j] ?? 0) + 1, (cur[j - 1] ?? 0) + 1, (prev[j - 1] ?? 0) + kosten);
    }
    prev = cur;
  }
  return prev[n] ?? 0;
}

/**
 * Hinweis «meintest du…?» beim Anlegen: ähnliche, aber nicht identische Namen
 * (z.B. «7ner Nuss» zu «7er Nuss»). Nur ein Hinweis, kein Verbot.
 */
export function aehnlicheNamen<T extends SuchArtikel>(artikel: readonly T[], name: string): T[] {
  const key = suchSchluessel(name);
  if (key.length < 3) return [];
  const maxDistanz = key.length >= 6 ? 2 : 1;
  return artikel.filter((a) => {
    const k = suchSchluessel(a.name);
    return k !== key && levenshtein(k, key) <= maxDistanz;
  });
}
