import { holeMeta, setzeMeta, type ButlerDB } from './db';
import { bereinigeAnzeige, STANDARD_ANZEIGE, type Anzeige } from './anzeigeKern';

export { STANDARD_ANZEIGE };
export type { Anzeige };

const SCHLUESSEL = 'anzeige';

/** Die aktuellen Schalter der Kontrolltafel. Die Oberfläche liest direkt hier. */
export const anzeige: Anzeige = $state({ ...STANDARD_ANZEIGE });

export async function ladeAnzeige(db: ButlerDB): Promise<void> {
  Object.assign(anzeige, bereinigeAnzeige(await holeMeta<unknown>(db, SCHLUESSEL)));
}

export async function setzeAnzeige<K extends keyof Anzeige>(db: ButlerDB, key: K, wert: Anzeige[K]): Promise<void> {
  anzeige[key] = wert;
  await setzeMeta(db, SCHLUESSEL, { ...$state.snapshot(anzeige) });
}

export async function setzeAnzeigeZurueck(db: ButlerDB): Promise<void> {
  Object.assign(anzeige, STANDARD_ANZEIGE);
  await setzeMeta(db, SCHLUESSEL, { ...STANDARD_ANZEIGE });
}

/** Ersetzt alle Anzeige-Einstellungen auf einmal (zum Beispiel beim Zurücksetzen auf den eigenen Standard). */
export async function ersetzeAnzeige(db: ButlerDB, werte: unknown): Promise<void> {
  Object.assign(anzeige, bereinigeAnzeige(werte));
  await setzeMeta(db, SCHLUESSEL, { ...$state.snapshot(anzeige) });
}
