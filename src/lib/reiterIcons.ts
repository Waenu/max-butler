import type { Rubrik } from './types';

/** Alle Symbole, die für die drei Reiter (links, mitte, rechts) wählbar sind. */
export const REITER_ICONS: readonly string[] = [
  'cart', 'cartfull', 'kasse', 'sortiment', 'regal', 'regal_gestell', 'korb', 'tragkorb', 'hammer', 'bag', 'tasche', 'koffer_offen', 'koffer_rollen', 'tshirt', 'liste', 'zahnrad', 'sanduhr', 'check', 'lkw', 'kisten', 'kiste_bereit', 'werkzeug',
  'kalender', 'karte', 'uhr', 'stern', 'herz', 'haus', 'auto', 'flugzeug', 'buch', 'glocke', 'schloss', 'geschenk', 'pille', 'tag', 'plus',
];

type Dreier = readonly [string, string, string];

/** Vorgaben je Kachel-Symbol der Rubrik. Eigene Wahl (reiterSymbole) hat Vorrang. */
const VORGABEN: Record<string, Dreier> = {
  cart: ['cart', 'kasse', 'sortiment'],
  bag: ['cart', 'kasse', 'sortiment'],
  case: ['koffer_offen', 'koffer_rollen', 'regal'],
  todo: ['liste', 'hammer', 'check'],
  box: ['cart', 'lkw', 'kisten'],
  list: ['liste', 'tragkorb', 'check'],
  repeat: ['kalender', 'karte', 'check'],
};

/** Symbol des Reiters: pos 0 = links (benötigt), 1 = mitte, 2 = rechts. */
export function reiterIcon(r: Pick<Rubrik, 'symbol' | 'reiterSymbole'>, pos: 0 | 1 | 2): string {
  const e = r.reiterSymbole?.[pos];
  if (e && REITER_ICONS.includes(e)) return e;
  return (VORGABEN[r.symbol] ?? VORGABEN.list ?? ['liste', 'tragkorb', 'check'])[pos]!;
}

/** Vorgabe für Rüstliste (gleiches Kachel-Symbol wie «Leer»). */
export const RUEST_SYMBOLE: Dreier = ['werkzeug', 'tragkorb', 'check'];
