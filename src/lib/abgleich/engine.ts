import { TABELLEN_NAMEN, type ButlerDB, type MetaEintrag, type TabellenName } from '../db';
import { AbgleichFehler, type Gegenstelle } from './github';
import { fuehreZusammen, tabelleZuText, textZuTabelle, type Zeile } from './kern';

/** Tabellen, die zwischen den Geräten abgeglichen werden. `anforderungen` wird hart gelöscht und bleibt auf dem Gerät. */
export const SYNC_TABELLEN: TabellenName[] = TABELLEN_NAMEN.filter((n) => n !== 'anforderungen' && n !== 'meta');

/** Meta-Schlüssel, die mitgehen (Sortierungen). Name, Theme, Schrift und Anzeige bleiben je Gerät. */
export const SYNC_META_PRAEFIXE = ['laeden-sortierung:', 'liste-kategorien:', 'artikel-sortierung:'];

const ORDNER = 'daten';
const META_DATEI = 'meta';
const MAX_VERSUCHE = 4;

export interface AbgleichErgebnis {
  /** Anzahl Zeilen, die aufs Gerät kamen. */
  geholt: number;
  /** Anzahl Zeilen, die zu GitHub gingen. */
  gesendet: number;
}

const istSyncMeta = (key: string) => SYNC_META_PRAEFIXE.some((p) => key.startsWith(p));
const metaZuZeile = (m: MetaEintrag): Zeile & { value: unknown } => ({ id: m.key, geaendertAm: m.geaendertAm, value: m.value });

/** Führt eine Tabelle mit der Datei auf GitHub zusammen. Bei Konflikt (andere Prüfsumme) wird neu gelesen. */
async function gleicheTabelleAb(
  db: ButlerDB,
  g: Gegenstelle,
  name: string,
  holeLokal: () => Promise<Zeile[]>,
  speichereLokal: (zeilen: Zeile[]) => Promise<void>,
  shas: Map<string, string>,
): Promise<AbgleichErgebnis> {
  const datei = `${name}.json`;
  const pfad = `${ORDNER}/${datei}`;
  let sha = shas.get(datei) ?? null;
  for (let versuch = 0; versuch < MAX_VERSUCHE; versuch++) {
    const entfernt = sha ? textZuTabelle(await g.lies(pfad)) : [];
    const lokal = await holeLokal();
    const z = fuehreZusammen(lokal, entfernt);
    if (z.nachLokal.length) await speichereLokal(z.nachLokal);
    if (z.nachEntfernt.length === 0 && sha) return { geholt: z.nachLokal.length, gesendet: 0 };
    if (z.alle.length === 0 && !sha) return { geholt: 0, gesendet: 0 };
    try {
      await g.schreibe(pfad, tabelleZuText(z.alle), sha, `Abgleich ${name}`);
      return { geholt: z.nachLokal.length, gesendet: z.nachEntfernt.length };
    } catch (e) {
      if (!(e instanceof AbgleichFehler) || e.art !== 'konflikt') throw e;
      // Jemand war schneller: aktuelle Prüfsumme holen und von vorn.
      sha = (await g.liste(ORDNER)).get(datei) ?? null;
    }
  }
  throw new AbgleichFehler('konflikt', 'Der Abgleich kollidiert immer wieder mit dem anderen Gerät. Später nochmals versuchen.');
}

/** Während der Abgleich schreibt, melden die Hooks der Datenbank nichts (sonst gäbe es eine Schleife). */
async function ohneMeldung<T>(db: ButlerDB, f: () => Promise<T>): Promise<T> {
  const alt = db.beiAenderung;
  db.beiAenderung = null;
  try {
    return await f();
  } finally {
    db.beiAenderung = alt;
  }
}

/** Gleicht alle Tabellen mit GitHub ab: je Zeile gewinnt die spätere Änderung. */
export async function gleicheAb(db: ButlerDB, g: Gegenstelle): Promise<AbgleichErgebnis> {
  const shas = await g.liste(ORDNER);
  const summe: AbgleichErgebnis = { geholt: 0, gesendet: 0 };
  const addiere = (e: AbgleichErgebnis) => {
    summe.geholt += e.geholt;
    summe.gesendet += e.gesendet;
  };
  for (const name of SYNC_TABELLEN) {
    const t = db.table(name);
    addiere(
      await gleicheTabelleAb(db, g, name, () => t.toArray() as Promise<Zeile[]>, (z) => ohneMeldung(db, () => t.bulkPut(z).then(() => undefined)), shas),
    );
  }
  addiere(
    await gleicheTabelleAb(
      db,
      g,
      META_DATEI,
      async () => (await db.meta.toArray()).filter((m) => istSyncMeta(m.key)).map(metaZuZeile),
      (z) =>
        ohneMeldung(db, () =>
          db.meta.bulkPut((z as ReturnType<typeof metaZuZeile>[]).map((m) => ({ key: m.id, value: m.value, geaendertAm: m.geaendertAm }))).then(() => undefined),
        ),
      shas,
    ),
  );
  return summe;
}

/** Zweites Gerät: ersetzt die lokalen Daten durch den Stand von GitHub (vermeidet doppelte Start-Daten). */
export async function uebernehmeVonGegenstelle(db: ButlerDB, g: Gegenstelle): Promise<number> {
  const shas = await g.liste(ORDNER);
  const geladen = new Map<string, Zeile[]>();
  for (const name of [...SYNC_TABELLEN, META_DATEI]) {
    const datei = `${name}.json`;
    geladen.set(name, shas.has(datei) ? textZuTabelle(await g.lies(`${ORDNER}/${datei}`)) : []);
  }
  let n = 0;
  await ohneMeldung(db, async () => {
    await db.transaction('rw', [...SYNC_TABELLEN.map((t) => db.table(t)), db.meta], async () => {
      for (const name of SYNC_TABELLEN) {
        const t = db.table(name);
        await t.clear();
        const zeilen = geladen.get(name) ?? [];
        await t.bulkPut(zeilen);
        n += zeilen.length;
      }
      const alte = (await db.meta.toArray()).filter((m) => istSyncMeta(m.key));
      await db.meta.bulkDelete(alte.map((m) => m.key));
      const meta = (geladen.get(META_DATEI) ?? []) as ReturnType<typeof metaZuZeile>[];
      await db.meta.bulkPut(meta.map((m) => ({ key: m.id, value: m.value, geaendertAm: m.geaendertAm })));
      n += meta.length;
    });
  });
  return n;
}
