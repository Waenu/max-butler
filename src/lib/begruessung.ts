/**
 * Begrüssung auf dem Startbildschirm: ein Spruch, der bei jedem App-Start wechselt.
 * `{name}` im Text wird durch den Namen aus den Einstellungen ersetzt.
 */
export const SPRUECHE: readonly string[] = [
  'Stets zu Diensten, Durchlaucht.',
  'Was gibt’s, Majestät?',
  'Willkommen zurück, Eure Hoheit.',
  'Der Butler erwartet Eure Befehle.',
  'Alles vorbereitet, Sire.',
  'Eure Audienz beginnt jetzt.',
  'Wie kann ich dienen, mein Herr?',
  'Alter, was geht ab?',
  'Ah, der Chef lebt noch.',
  'Du schon wieder?',
  'Willkommen zurück, Störenfried.',
  'Zeit, produktiv auszusehen.',
  'Der Meister der offenen Projekte ist zurück.',
  'Schon wieder eine geniale Idee gehabt?',
  'Motivation wird geladen ... Fehler 404.',
  'Heute schon etwas aufgeschoben?',
  'Arbeit erkannt. Fluchtmodus deaktiviert.',
  'Der Tee ist kalt, die Liste ist heiss.',
  'Kaffee zuerst, dann Befehle.',
];

/** Wählt zufällig einen Spruch, nie denselben wie `letzter` (falls es mehr als einen gibt). */
export function waehleSpruch(letzter: string | null, zufall: () => number = Math.random, sprueche: readonly string[] = SPRUECHE): string {
  const auswahl = sprueche.length > 1 ? sprueche.filter((s) => s !== letzter) : [...sprueche];
  if (auswahl.length === 0) return '';
  return auswahl[Math.min(auswahl.length - 1, Math.floor(zufall() * auswahl.length))]!;
}

export const mitName = (spruch: string, name: string): string => spruch.replaceAll('{name}', name);
