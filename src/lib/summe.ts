export interface Position {
  preis?: number | null;
  anzahl: number;
}

/**
 * Gesamtsumme (Preis × Anzahl). Positionen ohne Preis werden gezählt statt
 * still mitgerechnet, damit die Anzeige «3 Artikel ohne Preis» möglich ist.
 * Gerechnet wird in Rappen, um Fliesskomma-Fehler zu vermeiden.
 */
export function gesamtsumme(positionen: readonly Position[]): { summe: number; ohnePreis: number } {
  let rappen = 0;
  let ohnePreis = 0;
  for (const p of positionen) {
    if (p.preis === null || p.preis === undefined || !Number.isFinite(p.preis)) {
      ohnePreis++;
      continue;
    }
    rappen += Math.round(p.preis * p.anzahl * 100);
  }
  return { summe: rappen / 100, ohnePreis };
}
