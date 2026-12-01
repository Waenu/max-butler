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

export interface Abschnitt {
  text: string;
  treffer: boolean;
}

/**
 * Teilt einen Namen in Abschnitte, damit der gefundene Teil hervorgehoben werden kann.
 * Gross/Klein und Umlaute zählen wie in der Suche gleich. Ein Treffer am Wortanfang gilt vor einem mitten im Wort.
 */
export function markiere(text: string, eingabe: string): Abschnitt[] {
  const key = suchSchluessel(eingabe);
  if (!key) return [{ text, treffer: false }];
  let norm = '';
  const ursprung: number[] = [];
  const ende: number[] = [];
  for (let i = 0; i < text.length; ) {
    const ch = String.fromCodePoint(text.codePointAt(i) as number);
    const n = ch.normalize('NFD').replace(/\p{M}+/gu, '').toLocaleLowerCase('de-CH');
    for (const c of n) {
      norm += c;
      ursprung.push(i);
      ende.push(i + ch.length);
    }
    i += ch.length;
  }
  let start = -1;
  for (let i = norm.indexOf(key); i !== -1; i = norm.indexOf(key, i + 1)) {
    if (start === -1) start = i;
    if (i === 0 || /[\s\-/,.()]/.test(norm[i - 1] as string)) {
      start = i;
      break;
    }
  }
  if (start === -1) return [{ text, treffer: false }];
  const von = ursprung[start] as number;
  const bis = ende[start + key.length - 1] as number;
  return [
    { text: text.slice(0, von), treffer: false },
    { text: text.slice(von, bis), treffer: true },
    { text: text.slice(bis), treffer: false },
  ].filter((a) => a.text !== '');
}
