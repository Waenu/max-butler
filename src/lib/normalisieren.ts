/**
 * Namen normalisieren und Suchschlüssel bilden.
 * Konzept: erster Buchstabe automatisch gross, Suche ignoriert Gross/Klein und Umlaute.
 */

/** Trimmt, fasst Leerzeichen zusammen und schreibt den ersten Buchstaben gross. */
export function normalisiereName(eingabe: string): string {
  const s = eingabe.trim().replace(/\s+/g, ' ');
  if (s === '') return '';
  const [erstes = '', ...rest] = Array.from(s);
  return erstes.toLocaleUpperCase('de-CH') + rest.join('');
}

/** Kleinschreibung ohne Akzente/Umlaute («Äpfel» -> «apfel»), für Suche und Vergleich. */
export function suchSchluessel(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLocaleLowerCase('de-CH')
    .replace(/\s+/g, ' ')
    .trim();
}
