/** Zugang zum Daten-Repo. Liegt nur in `localStorage` dieses Geräts, nie in der Datenbank, der Sicherung oder einem Protokoll. */
export interface AbgleichEinstellung {
  repo: string;
  token: string;
  /** Ablaufdatum des Tokens (JJJJ-MM-TT), von Hand eingetragen. Der Browser kann es nicht lesen. */
  ablauf: string;
  /** Hat dieses Gerät sich schon bewusst mit den Daten auf GitHub verbunden (übernommen, zusammengeführt oder als erstes hochgeladen)? Vorher gleicht es nichts ab. */
  verbunden: boolean;
}

const KEY = 'max-butler-abgleich';

export function ladeEinstellung(): AbgleichEinstellung | null {
  try {
    const t = localStorage.getItem(KEY);
    if (!t) return null;
    const d = JSON.parse(t) as Partial<AbgleichEinstellung>;
    if (typeof d.repo !== 'string' || typeof d.token !== 'string' || !d.repo || !d.token) return null;
    return { repo: d.repo, token: d.token, ablauf: typeof d.ablauf === 'string' ? d.ablauf : '', verbunden: d.verbunden === true };
  } catch {
    return null;
  }
}

export function speichereEinstellung(e: AbgleichEinstellung): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(e));
  } catch {
    /* Speicher gesperrt: der Abgleich läuft dann nur bis zum Neuladen nicht weiter */
  }
}

export function loescheEinstellung(): void {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(KEY + '-letzte');
  } catch {
    /* nichts zu tun */
  }
}

export const LETZTE_KEY = KEY + '-letzte';

/** Normalisiert «Besitzer/repo» (auch aus einer eingefügten GitHub-Adresse). Null bei ungültiger Eingabe. */
export function normalisiereRepo(eingabe: string): string | null {
  const t = eingabe.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '');
  return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(t) ? t : null;
}

/** Datum in der Form JJJJ-MM-TT; akzeptiert auch TT.MM.JJJJ. Leer bleibt leer, Ungültiges ist null. */
export function normalisiereAblauf(eingabe: string): string | null {
  const t = eingabe.trim();
  if (t === '') return '';
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  const ch = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(t);
  let j: string;
  let mo: string;
  let d: string;
  if (iso) {
    j = iso[1]!;
    mo = iso[2]!;
    d = iso[3]!;
  } else if (ch) {
    j = ch[3]!;
    mo = ch[2]!.padStart(2, '0');
    d = ch[1]!.padStart(2, '0');
  } else return null;
  const datum = new Date(`${j}-${mo}-${d}T12:00:00`);
  if (Number.isNaN(datum.getTime()) || datum.getMonth() + 1 !== Number(mo) || datum.getDate() !== Number(d)) return null;
  return `${j}-${mo}-${d}`;
}
