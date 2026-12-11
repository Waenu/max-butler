import { holeMeta, setzeMeta, type ButlerDB } from './db';
import type { Suchergebnis } from './katalog';

/** Zählt pro Scan eines unbekannten Codes, ob ein Katalog das Produkt kannte. Bleibt auf dem Gerät (kein Abgleich). Nur Zahlen, keine Codes. */
export interface KatalogStatistik {
  gefunden: number;
  nichtGefunden: number;
  nichtErreichbar: number;
}

const KEY = 'katalog-statistik';
export const LEERE_STATISTIK: KatalogStatistik = { gefunden: 0, nichtGefunden: 0, nichtErreichbar: 0 };

export const ladeKatalogStatistik = async (db: ButlerDB): Promise<KatalogStatistik> => ({ ...LEERE_STATISTIK, ...(await holeMeta<KatalogStatistik>(db, KEY)) });

export async function zaehleKatalogErgebnis(db: ButlerDB, e: Pick<Suchergebnis, 'produkt' | 'unerreichbar'>): Promise<void> {
  const s = await ladeKatalogStatistik(db);
  if (e.produkt) s.gefunden++;
  else if (e.unerreichbar) s.nichtErreichbar++;
  else s.nichtGefunden++;
  await setzeMeta(db, KEY, s);
}
