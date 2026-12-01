import { TABELLEN_NAMEN, type ButlerDB } from './db';

export const SICHERUNG_FORMAT = 1;

export interface Sicherung {
  app: 'max-butler';
  format: number;
  version: string;
  erstelltAm: string;
  tabellen: Record<string, unknown[]>;
}

export function sicherungsDateiname(datum: Date = new Date()): string {
  return `max-butler-sicherung-${datum.toISOString().slice(0, 10)}.json`;
}

/** Liest alle Tabellen in eine Sicherung. */
export async function erstelleSicherung(db: ButlerDB, version: string): Promise<Sicherung> {
  const tabellen: Record<string, unknown[]> = {};
  for (const name of TABELLEN_NAMEN) tabellen[name] = await db.table(name).toArray();
  return { app: 'max-butler', format: SICHERUNG_FORMAT, version, erstelltAm: new Date().toISOString(), tabellen };
}

const istObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Prüft eine eingelesene Datei. Wirft einen verständlichen Fehler, sonst liefert sie die Sicherung. */
export function pruefeSicherung(daten: unknown): Sicherung {
  if (!istObjekt(daten) || daten.app !== 'max-butler') throw new Error('Das ist keine Sicherung von Max Butler.');
  if (typeof daten.format !== 'number') throw new Error('Die Sicherung ist unvollständig.');
  if (daten.format > SICHERUNG_FORMAT) throw new Error('Die Sicherung stammt von einer neueren Version der App.');
  const tabellen = daten.tabellen;
  if (!istObjekt(tabellen)) throw new Error('Die Sicherung enthält keine Daten.');
  for (const name of TABELLEN_NAMEN) {
    const zeilen = tabellen[name];
    if (zeilen === undefined) continue;
    if (!Array.isArray(zeilen)) throw new Error(`Tabelle «${name}» ist beschädigt.`);
    const schluessel = name === 'meta' ? 'key' : 'id';
    for (const z of zeilen) {
      if (!istObjekt(z) || typeof z[schluessel] !== 'string') throw new Error(`Tabelle «${name}» enthält ungültige Einträge.`);
    }
  }
  return {
    app: 'max-butler',
    format: daten.format,
    version: typeof daten.version === 'string' ? daten.version : '?',
    erstelltAm: typeof daten.erstelltAm === 'string' ? daten.erstelltAm : '',
    tabellen: tabellen as Record<string, unknown[]>,
  };
}

/** Ersetzt alle Daten durch die der Sicherung, alles in einem Schritt (ganz oder gar nicht). */
export async function spieleSicherungEin(db: ButlerDB, daten: unknown): Promise<{ zeilen: number }> {
  const s = pruefeSicherung(daten);
  let zeilen = 0;
  await db.transaction('rw', db.tables, async () => {
    for (const name of TABELLEN_NAMEN) {
      const tabelle = db.table(name);
      await tabelle.clear();
      const rows = s.tabellen[name] ?? [];
      if (rows.length) await tabelle.bulkPut(rows);
      zeilen += rows.length;
    }
  });
  return { zeilen };
}
