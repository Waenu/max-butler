/** CSV für Excel: Trenner «;», Anführungszeichen bei Bedarf, UTF-8 mit Kennzeichen (BOM), Zeilenende CRLF. */
export const CSV_TRENNER = ';';

const braucht = (s: string) => s.includes(CSV_TRENNER) || s.includes('"') || s.includes('\n') || s.includes('\r');
const zelle = (s: string) => (braucht(s) ? `"${s.replace(/"/g, '""')}"` : s);

export function schreibeCsv(zeilen: readonly (readonly string[])[]): string {
  return '﻿' + zeilen.map((z) => z.map(zelle).join(CSV_TRENNER)).join('\r\n') + '\r\n';
}

/** Liest CSV (Trenner «;», «,» oder Tab, erkannt an der ersten Zeile). Leere Zeilen am Ende fallen weg. */
export function leseCsv(text: string): string[][] {
  const t = text.replace(/^﻿/, '');
  const erste = t.split(/\r?\n/, 1)[0] ?? '';
  const trenner = [';', '\t', ','].sort((a, b) => erste.split(b).length - erste.split(a).length)[0] ?? ';';
  const zeilen: string[][] = [];
  let zeile: string[] = [];
  let feld = '';
  let inAnf = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i] as string;
    if (inAnf) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          feld += '"';
          i++;
        } else inAnf = false;
      } else feld += c;
    } else if (c === '"' && feld === '') inAnf = true;
    else if (c === trenner) {
      zeile.push(feld);
      feld = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      zeile.push(feld);
      zeilen.push(zeile);
      zeile = [];
      feld = '';
    } else feld += c;
  }
  if (feld !== '' || zeile.length) {
    zeile.push(feld);
    zeilen.push(zeile);
  }
  while (zeilen.length && zeilen[zeilen.length - 1]!.every((x) => x.trim() === '')) zeilen.pop();
  return zeilen;
}
