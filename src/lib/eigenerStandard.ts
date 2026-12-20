import { holeMeta, setzeMeta, type ButlerDB } from './db';

/** Dein eigener Standard: Darstellung (hell/dunkel), Akzentfarbe, Schriftgrösse und alle Anzeige-Einstellungen. Keine Daten. */
export interface EigenerStandard {
  gespeichertAm: string;
  theme: string;
  akzent: string;
  schrift: string;
  anzeige: unknown;
}

const KEY = 'eigener-standard';

export async function ladeEigenenStandard(db: ButlerDB): Promise<EigenerStandard | null> {
  const w = await holeMeta<EigenerStandard>(db, KEY);
  return w && typeof w === 'object' && typeof w.theme === 'string' && typeof w.akzent === 'string' && typeof w.schrift === 'string' ? w : null;
}

export async function merkeEigenenStandard(db: ButlerDB, s: Omit<EigenerStandard, 'gespeichertAm'>): Promise<void> {
  await setzeMeta(db, KEY, { ...s, gespeichertAm: new Date().toISOString() });
}
