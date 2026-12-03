import { suchSchluessel } from './normalisieren';

/**
 * Symbole für Abos: Zu jedem Abo gehört eine Website (zum Beispiel «spotify.com»). Das Symbol der Website (Favicon) holt die App
 * über den Symboldienst von Google und zeigt es vor dem Namen. Fehlt es, steht ein Kreis mit dem Anfangsbuchstaben.
 */

/** Macht aus einer Eingabe («https://www.Spotify.com/de/», «spotify.com») die Adresse «spotify.com». Leer ergibt null, Unbrauchbares wirft. */
export function normalisiereWebsite(eingabe: string | null | undefined): string | null {
  let s = (eingabe ?? '').trim().toLowerCase();
  if (!s) return null;
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/^www\./, '');
  s = s.split(/[/?#]/)[0] ?? '';
  s = s.replace(/:\d+$/, '').replace(/\.+$/, '');
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s) || s.length > 100) throw new Error('Die Website sieht nicht richtig aus. Schreibe zum Beispiel spotify.com.');
  return s;
}

/** Stichwort im Namen → Website. Die Reihenfolge zählt (das Spezifischere zuerst). */
const BEKANNT: readonly (readonly [string, string])[] = [
  ['google one', 'google.com'],
  ['onedrive', 'onedrive.com'],
  ['microsoft', 'microsoft.com'],
  ['spotify', 'spotify.com'],
  ['netflix', 'netflix.com'],
  ['disney', 'disneyplus.com'],
  ['youtube', 'youtube.com'],
  ['evernote', 'evernote.com'],
  ['claude', 'claude.ai'],
  ['anthropic', 'anthropic.com'],
  ['chatgpt', 'chatgpt.com'],
  ['openai', 'openai.com'],
  ['dropbox', 'dropbox.com'],
  ['adobe', 'adobe.com'],
  ['icloud', 'icloud.com'],
  ['amazon', 'amazon.de'],
  ['google', 'google.com'],
  ['github', 'github.com'],
  ['airbnb', 'airbnb.ch'],
  ['pricelabs', 'pricelabs.co'],
  ['roboform', 'roboform.com'],
  ['wingo', 'wingo.ch'],
  ['swisscom', 'swisscom.ch'],
  ['sunrise', 'sunrise.ch'],
  ['salt', 'salt.ch'],
  ['bluewin', 'bluewin.ch'],
  ['canon', 'canon.ch'],
];

/** Eine Website zum Namen, wenn er ein bekannter Anbieter ist, sonst null. Der Vorschlag steht nur im Feld, die Wahl bleibt bei dir. */
export function schlageWebsiteVor(name: string): string | null {
  const n = suchSchluessel(name);
  if (!n) return null;
  const wort = (stichwort: string) => new RegExp(`(^|\\s)${stichwort.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$|\\d)`).test(n);
  return BEKANNT.find(([stichwort]) => wort(stichwort))?.[1] ?? null;
}

/** Adresse des Symbols bei Google. sz=128 verlangt die grösste Fassung, kleinere liefert Google selbst, wenn es nicht mehr gibt. */
export const symbolUrl = (website: string): string => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(website)}&sz=128`;

/** Zweite Quelle, falls die erste nichts oder nur ein winziges Bild liefert (Google gibt dann ein 16-px-Weltkugel-Symbol). Sie meldet «nicht gefunden», wenn es kein Symbol gibt. */
export const symbolUrl2 = (website: string): string =>
  `https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(`https://${website}`)}&size=128`;

/** Kleinste Breite (Pixel), die ein Bild haben muss, damit es zählt: bei der ersten Quelle 32 (darunter ist es meist die Weltkugel), bei der zweiten 16. */
export const MIN_BREITE: readonly number[] = [32, 16];

/** Der Anfangsbuchstabe für den Ersatzkreis. */
export const anfangsbuchstabe = (name: string): string => (Array.from(name.trim())[0] ?? '?').toLocaleUpperCase('de-CH');

/** Ein stabiler Farbton (0 bis 359) aus dem Namen für den Ersatzkreis. */
export function farbtonAusName(name: string): number {
  let h = 0;
  for (const c of name.trim().toLowerCase()) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}
