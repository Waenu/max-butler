/**
 * Einheiten stehen bei der Anzahl in der richtigen Zahl: «1 Packung», aber «3 Packungen», «2 Rollen».
 * Masseinheiten (kg, g, l, m, Stk …) bleiben, wie sie sind.
 */
const MEHRZAHL: Record<string, string> = {
  packung: 'Packungen',
  tube: 'Tuben',
  rolle: 'Rollen',
  tafel: 'Tafeln',
  dose: 'Dosen',
  bund: 'Bunde',
  flasche: 'Flaschen',
  sack: 'Säcke',
  kiste: 'Kisten',
  schachtel: 'Schachteln',
  becher: 'Becher',
  beutel: 'Beutel',
  glas: 'Gläser',
};

export function einheitMitZahl(name: string, anzahl: number): string {
  const n = name.trim();
  if (!n || anzahl === 1) return name;
  const fest = MEHRZAHL[n.toLowerCase()];
  if (fest) return fest;
  // Eigene Einheiten, die wie ein Hauptwort aussehen (gross geschrieben, mehr als drei Buchstaben).
  if (n.length > 3 && /^\p{Lu}/u.test(n)) {
    if (/(ung|ion|heit|keit|schaft)$/i.test(n)) return `${n}en`;
    if (/(e|el|er)$/i.test(n)) return /e$/i.test(n) || /el$/i.test(n) ? `${n}n` : n;
  }
  return name;
}
