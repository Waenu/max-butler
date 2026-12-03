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

/**
 * Für das Tippen: macht nur den ersten Buchstaben gross und lässt alles andere stehen, auch Leerzeichen am Anfang oder Ende
 * (die dürfen beim Tippen bleiben, das Trimmen macht erst das Speichern). Beginnt der Text mit Leerzeichen, bleibt er unverändert.
 */
export function ersterGross(eingabe: string): string {
  if (eingabe === '' || /^\s/u.test(eingabe)) return eingabe;
  const [erstes = '', ...rest] = Array.from(eingabe);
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
