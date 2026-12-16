import { suchSchluessel } from './normalisieren';

export interface SuchArtikel {
  id: string;
  name: string;
  /** Häufigkeit in der aktuellen Rubrik (vom Aufrufer geliefert). */
  haeufigkeit?: number;
  /** Zeitpunkt der letzten Benutzung (grösser = neuer). */
  zuletzt?: number;
  /** Notiz des Artikels: wird mitgesucht, aber schwächer gewertet als der Name. */
  notiz?: string | null;
}

export type Trefferart = 'praefix' | 'wortanfang' | 'enthaelt' | 'notiz';

export interface Treffer<T extends SuchArtikel> {
  artikel: T;
  art: Trefferart;
}

/** Grössen wie «5 x 60», «5×60» und «5*60» werden zu «5x60» (nach suchSchluessel). */
export function normalisiereGroessen(schluessel: string): string {
  let t = schluessel.replace(/×/g, 'x').replace(/(\d)\s*[*x]\s*(?=\d)/g, '$1x');
  // Mehrfach: 5x6x7
  t = t.replace(/(\d)\s*[*x]\s*(?=\d)/g, '$1x');
  return t;
}

/** Die Wörter einer Sucheingabe (klein, ohne Umlaute, Grössen vereinheitlicht). */
export function suchWoerter(eingabe: string): string[] {
  return normalisiereGroessen(suchSchluessel(eingabe)).split(' ').filter(Boolean);
}

/** Passt der Name zu allen Wörtern der Eingabe? Die Reihenfolge der Wörter ist egal. `nameNorm` ist der Suchschlüssel des Namens. */
export function passtZuSuche(nameNorm: string, eingabe: string): boolean {
  const w = suchWoerter(eingabe);
  if (w.length === 0) return false;
  const n = normalisiereGroessen(nameNorm);
  return w.every((x) => n.includes(x));
}

const RANG: Record<Trefferart, number> = { praefix: 0, wortanfang: 1, enthaelt: 2, notiz: 3 };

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
  const woerter = suchWoerter(eingabe);
  if (woerter.length === 0) return [];
  const key = woerter.join(' ');
  const treffer: Treffer<T>[] = [];
  for (const a of artikel) {
    const n = normalisiereGroessen(suchSchluessel(a.name));
    if (!woerter.every((w) => n.includes(w))) {
      // Nicht im Namen: die Notiz zählt mit (alle Wörter zusammen aus Name und Notiz), schwächer gewertet.
      if (a.notiz) {
        const nn = `${n} ${normalisiereGroessen(suchSchluessel(a.notiz))}`;
        if (woerter.every((w) => nn.includes(w))) treffer.push({ artikel: a, art: 'notiz' });
      }
      continue;
    }
    const teile = n.split(/[\s\-/,.()]+/);
    let art: Trefferart;
    if (n.startsWith(key) || n.startsWith(woerter[0] as string)) art = 'praefix';
    else if (woerter.every((w) => teile.some((t) => t.startsWith(w)))) art = 'wortanfang';
    else art = 'enthaelt';
    treffer.push({ artikel: a, art });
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
  const woerter = suchWoerter(eingabe);
  if (woerter.length === 0) return [{ text, treffer: false }];
  let norm = '';
  const ursprung: number[] = [];
  const ende: number[] = [];
  for (let i = 0; i < text.length; ) {
    const ch = String.fromCodePoint(text.codePointAt(i) as number);
    const n = ch.normalize('NFD').replace(/\p{M}+/gu, '').toLocaleLowerCase('de-CH').replace(/×/g, 'x');
    for (const c of n) {
      norm += c;
      ursprung.push(i);
      ende.push(i + ch.length);
    }
    i += ch.length;
  }
  // Je Wort der erste Treffer, am Wortanfang bevorzugt.
  const bereiche: [number, number][] = [];
  for (const key of woerter) {
    let start = -1;
    for (let i = norm.indexOf(key); i !== -1; i = norm.indexOf(key, i + 1)) {
      if (start === -1) start = i;
      if (i === 0 || /[\s\-/,.()]/.test(norm[i - 1] as string)) {
        start = i;
        break;
      }
    }
    if (start !== -1) bereiche.push([ursprung[start] as number, ende[start + key.length - 1] as number]);
  }
  if (bereiche.length === 0) return [{ text, treffer: false }];
  bereiche.sort((x, y) => x[0] - y[0]);
  const verschmolzen: [number, number][] = [];
  for (const [von, bis] of bereiche) {
    const letzter = verschmolzen[verschmolzen.length - 1];
    if (letzter && von <= letzter[1]) letzter[1] = Math.max(letzter[1], bis);
    else verschmolzen.push([von, bis]);
  }
  const aus: Abschnitt[] = [];
  let pos = 0;
  for (const [von, bis] of verschmolzen) {
    aus.push({ text: text.slice(pos, von), treffer: false }, { text: text.slice(von, bis), treffer: true });
    pos = bis;
  }
  aus.push({ text: text.slice(pos), treffer: false });
  return aus.filter((a) => a.text !== '');
}


export interface WortChip {
  /** Das Wort so, wie es im ersten Namen steht. */
  wort: string;
  /** In wie vielen der gefundenen Namen es vorkommt. */
  anzahl: number;
}

const FUELLWOERTER = new Set(['und', 'oder', 'mit', 'ohne', 'fur', 'von', 'der', 'die', 'das', 'in', 'im', 'zu', 'a', '&', '-', '+']);

/**
 * Wörter aus den gefundenen Namen, mit denen sich die Suche weiter eingrenzen lässt (die häufigsten zuerst).
 * Nicht dabei: Wörter, die schon in der Eingabe stehen, Füllwörter und Wörter, die in allen Namen vorkommen (sie grenzen nichts ein).
 * `namen` sind alle Treffer der aktuellen Eingabe. Bei weniger als `mindestTreffer` Namen gibt es keine Chips.
 */
export function waehleWortChips(namen: readonly string[], eingabe: string, max = 12, mindestTreffer = 6): WortChip[] {
  if (namen.length < mindestTreffer) return [];
  const imSuchtext = new Set(suchWoerter(eingabe));
  const zaehler = new Map<string, WortChip>();
  for (const name of namen) {
    const gesehen = new Set<string>();
    for (const roh of name.split(/[\s,;()/]+/)) {
      const wort = roh.replace(/^[.:;!?]+|[.:;!?]+$/g, '');
      if (!wort) continue;
      const key = normalisiereGroessen(suchSchluessel(wort));
      if (key.length < 2 || FUELLWOERTER.has(key) || imSuchtext.has(key) || gesehen.has(key)) continue;
      gesehen.add(key);
      const alt = zaehler.get(key);
      if (alt) alt.anzahl++;
      else zaehler.set(key, { wort, anzahl: 1 });
    }
  }
  return [...zaehler.values()]
    .filter((c) => c.anzahl < namen.length)
    .sort((a, b) => b.anzahl - a.anzahl || a.wort.localeCompare(b.wort, 'de-CH', { numeric: true }))
    .slice(0, max);
}

/** Suchschlüssel eines einzelnen Worts (klein, ohne Umlaute, Grössen vereinheitlicht). */
export const wortSchluessel = (wort: string): string => normalisiereGroessen(suchSchluessel(wort));

/** Nimmt ein Wort aus der Sucheingabe (alle Vorkommen, auch in anderer Schreibweise). Gibt die Eingabe mit einem Leerzeichen am Ende zurück. */
export function entferneWort(eingabe: string, wort: string): string {
  const w = wortSchluessel(wort);
  const rest = eingabe.split(/\s+/).filter((t) => t && wortSchluessel(t) !== w);
  return rest.length ? `${rest.join(' ')} ` : '';
}

/** Alle Wörter der Namen mit Zahl der Namen, in denen sie vorkommen (häufigste zuerst). Für die Auswahl beim Ersetzen. */
export function zaehleWoerter(namen: readonly string[], max = 15): WortChip[] {
  const zaehler = new Map<string, WortChip>();
  for (const name of namen) {
    const gesehen = new Set<string>();
    for (const roh of name.split(/[\s,;()/]+/)) {
      const wort = roh.replace(/^[.:;!?]+|[.:;!?]+$/g, '');
      if (!wort) continue;
      const key = wortSchluessel(wort);
      if (key.length < 2 || gesehen.has(key)) continue;
      gesehen.add(key);
      const alt = zaehler.get(key);
      if (alt) alt.anzahl++;
      else zaehler.set(key, { wort, anzahl: 1 });
    }
  }
  return [...zaehler.values()].sort((a, b) => b.anzahl - a.anzahl || a.wort.localeCompare(b.wort, 'de-CH', { numeric: true })).slice(0, max);
}

/** Ein Stück der Notiz rund um das erste gefundene Wort, für die Zeile «in der Notiz: …» (leer, wenn nichts gefunden). */
export function notizAusschnitt(notiz: string | null | undefined, eingabe: string, breite = 36): string {
  if (!notiz) return '';
  const norm = normalisiereGroessen(suchSchluessel(notiz));
  for (const w of suchWoerter(eingabe)) {
    const i = norm.indexOf(w);
    if (i >= 0) {
      // suchSchluessel kann die Länge ändern (Umlaute); der Ausschnitt ist darum nur eine Näherung am Anfang des Treffers.
      const von = Math.max(0, i - Math.floor(breite / 2));
      return `${von > 0 ? '…' : ''}${notiz.slice(von, von + breite + w.length)}${von + breite + w.length < notiz.length ? '…' : ''}`;
    }
  }
  return notiz.length > breite ? `${notiz.slice(0, breite)}…` : notiz;
}
