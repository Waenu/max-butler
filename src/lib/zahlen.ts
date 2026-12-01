/**
 * Liest Zahlen und einfache Rechenausdrücke, ohne eval.
 * Erlaubt: Punkt oder Komma als Dezimalzeichen, + - * / x × :, Klammern,
 * Tausendertrenner ' und ’. Beispiele: «7.50», «7,50», «6*1.5», «6x1,5».
 * Ungültiges ergibt null.
 */
export function parseZahl(eingabe: string | number): number | null {
  if (typeof eingabe === 'number') return Number.isFinite(eingabe) ? eingabe : null;
  const s = eingabe
    .replace(/['’\s]/g, '')
    .replace(/,/g, '.')
    .replace(/[x×]/gi, '*')
    .replace(/:/g, '/');
  if (s === '') return null;

  let i = 0;
  const peek = (): string | undefined => s[i];

  const ausdruck = (): number | null => {
    let v = term();
    if (v === null) return null;
    while (peek() === '+' || peek() === '-') {
      const op = s[i++];
      const r = term();
      if (r === null) return null;
      v = op === '+' ? v + r : v - r;
    }
    return v;
  };

  const term = (): number | null => {
    let v = faktor();
    if (v === null) return null;
    while (peek() === '*' || peek() === '/') {
      const op = s[i++];
      const r = faktor();
      if (r === null) return null;
      if (op === '/') {
        if (r === 0) return null;
        v /= r;
      } else {
        v *= r;
      }
    }
    return v;
  };

  const faktor = (): number | null => {
    if (peek() === '-') {
      i++;
      const v = faktor();
      return v === null ? null : -v;
    }
    if (peek() === '(') {
      i++;
      const v = ausdruck();
      if (v === null || peek() !== ')') return null;
      i++;
      return v;
    }
    const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (!m) return null;
    i += m[0].length;
    return parseFloat(m[0]);
  };

  const wert = ausdruck();
  if (wert === null || i !== s.length || !Number.isFinite(wert)) return null;
  return wert;
}
