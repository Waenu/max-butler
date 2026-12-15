import Dexie, { type Table } from 'dexie';
import { istSyncMeta } from './abgleich/kern';
import type {
  Abo,
  Anbieter,
  Anforderung,
  Artikel,
  ArtikelListe,
  ArtikelReihenfolge,
  ArtikelRubrik,
  Benutzer,
  BenutzerListe,
  BestellPosition,
  Bestellung,
  EinheitRecord,
  Kategorie,
  Liste,
  Oberkategorie,
  Rubrik,
  Verlauf,
  Zahlungsart,
} from './types';

/** Foto eines Artikels, auf dem Gerät verkleinert (JPEG). Liegt bewusst nicht in der Sicherung (zu gross). */
export interface FotoRecord {
  id: string;
  blob: Blob;
  breite: number;
  hoehe: number;
  bytes: number;
  erstelltAm: string;
}

export interface MetaEintrag {
  key: string;
  value: unknown;
  /** Zeitpunkt der letzten Änderung, für den Abgleich zwischen Geräten. */
  geaendertAm?: string;
}

/** Tabellen der ersten Version. Bleibt unverändert, damit Dexie spätere Tabellen als Upgrade erkennt. */
const SCHEMA_V1 = {
  benutzer: 'id',
  rubriken: 'id, besitzerId, geloeschtAm',
  oberkategorien: 'id, position',
  kategorien: 'id, oberkategorieId, position',
  listen: 'id, rubrikId',
  benutzerListen: 'id, [benutzerId+listeId]',
  einheiten: 'id, name',
  artikel: 'id, nameNorm, kategorieId',
  artikelRubriken: 'id, [artikelId+rubrikId], rubrikId, status',
  artikelListen: 'id, [artikelId+listeId], listeId',
  anforderungen: 'id, artikelId',
  artikelReihenfolgen: 'id, [benutzerId+listeId]',
  verlauf: 'id, artikelId, zeitpunkt',
  bestellungen: 'id, rubrikId, status',
  bestellPositionen: 'id, bestellungId',
  meta: 'key',
} as const;

/** Alle Tabellen mit Indizes. Alle IDs sind UUIDs (Text). Änderungen am Schema brauchen eine neue Version. */
export const TABELLEN_SCHEMA = {
  ...SCHEMA_V1,
  // Version 3: Online-Bestellungen (Anbieter, Zahlungsarten) und Abos
  anbieter: 'id, position',
  zahlungsarten: 'id, position',
  abos: 'id, rubrikId',
} as const;

export type TabellenName = keyof typeof TABELLEN_SCHEMA;
export const TABELLEN_NAMEN = Object.keys(TABELLEN_SCHEMA) as TabellenName[];

export class ButlerDB extends Dexie {
  benutzer!: Table<Benutzer, string>;
  rubriken!: Table<Rubrik, string>;
  oberkategorien!: Table<Oberkategorie, string>;
  kategorien!: Table<Kategorie, string>;
  listen!: Table<Liste, string>;
  benutzerListen!: Table<BenutzerListe, string>;
  einheiten!: Table<EinheitRecord, string>;
  artikel!: Table<Artikel, string>;
  artikelRubriken!: Table<ArtikelRubrik, string>;
  artikelListen!: Table<ArtikelListe, string>;
  anforderungen!: Table<Anforderung, string>;
  artikelReihenfolgen!: Table<ArtikelReihenfolge, string>;
  verlauf!: Table<Verlauf, string>;
  bestellungen!: Table<Bestellung, string>;
  bestellPositionen!: Table<BestellPosition, string>;
  meta!: Table<MetaEintrag, string>;
  anbieter!: Table<Anbieter, string>;
  zahlungsarten!: Table<Zahlungsart, string>;
  abos!: Table<Abo, string>;
  fotos!: Table<FotoRecord, string>;
  /** Wird bei jeder Änderung einer Tabelle gerufen (Abgleich). */
  beiAenderung: ((tabelle: TabellenName) => void) | null = null;
  /** Eigener Platz für das Hub-Backup, damit es den Abgleich (`beiAenderung`) nicht stört. */
  beiAenderungHub: ((tabelle: TabellenName) => void) | null = null;

  constructor(name = 'max-butler') {
    super(name);
    this.version(1).stores(SCHEMA_V1);
    // Version 2: Fotos. Die Tabelle gehört nicht zu TABELLEN_SCHEMA, damit sie nicht in die Sicherung kommt.
    this.version(2).stores({ ...SCHEMA_V1, fotos: 'id' });
    // Version 3: Anbieter, Zahlungsarten und Abos.
    this.version(3).stores({ ...TABELLEN_SCHEMA, fotos: 'id' });
    // Jede Änderung meldet sich beim Abgleich (er legt `beiAenderung` fest). Der Abgleich selbst schaltet die Meldung ab.
    for (const name of [...TABELLEN_NAMEN]) {
      const t = this.table(name);
      // Von der Tabelle «meta» gehen nur die abgeglichenen Schlüssel (Sortierungen) den Abgleich etwas an.
      const meldet = (key: unknown) => name !== 'meta' || istSyncMeta(String(key));
      t.hook('creating', (key, obj) => {
        if (meldet(key ?? (obj as { key?: string }).key)) this.meldeAenderung(name);
      });
      t.hook('updating', (_mods, key) => {
        if (meldet(key)) this.meldeAenderung(name);
      });
      t.hook('deleting', (key) => {
        if (meldet(key)) this.meldeAenderung(name);
      });
    }
  }

  private meldeAenderung(name: TabellenName) {
    this.beiAenderung?.(name);
    this.beiAenderungHub?.(name);
  }
}

export async function holeMeta<T>(db: ButlerDB, key: string): Promise<T | undefined> {
  const e = await db.meta.get(key);
  return e?.value as T | undefined;
}

export async function setzeMeta(db: ButlerDB, key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value, geaendertAm: new Date().toISOString() });
}
