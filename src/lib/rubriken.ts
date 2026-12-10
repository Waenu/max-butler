import type { ButlerDB } from './db';
import { REITER_ICONS, RUEST_SYMBOLE } from './reiterIcons';
import { normalisiereName, suchSchluessel } from './normalisieren';
import type { Rubrik } from './types';
import { FARBEN_SICHTBAR } from './variante';
import { leseEigeneFarbe } from './farben';

/** Solange es kein Login gibt, gehört alles dem lokalen Benutzer. */
export const LOKALER_BENUTZER = 'lokal';

export type VorlagenId = 'shoppen' | 'reisen' | 'todo' | 'lager' | 'ruest' | 'leer' | 'abos';

export interface Vorlage {
  id: VorlagenId;
  name: string;
  text: string;
  bezeichnungBenoetigt: string;
  bezeichnungVorhanden: string;
  bezeichnungWarenkorb: string;
  bezeichnungListe: string;
  symbol: Rubrik['symbol'];
  reiterSymbole?: string[];
  farbe: string;
  /** «abos»: wiederkehrende Zahlungen statt Artikellisten. */
  typ?: 'artikel' | 'abos';
}

/** Bezeichnungen laut Konzept; jede Rubrik darf sie später umbenennen. */
export const VORLAGEN: readonly Vorlage[] = [
  { id: 'shoppen', name: 'Shoppen', text: 'Einkaufsliste, Kasse und Sortiment, die Listen heissen Läden', bezeichnungBenoetigt: 'Einkaufsliste', bezeichnungVorhanden: 'Sortiment', bezeichnungWarenkorb: 'Kasse', bezeichnungListe: 'Läden', symbol: 'cart', farbe: '25' },
  { id: 'reisen', name: 'Reisen', text: 'Packen und Auswahl', bezeichnungBenoetigt: 'Packen', bezeichnungVorhanden: 'Auswahl', bezeichnungWarenkorb: 'Eingepackt', bezeichnungListe: 'Listen', symbol: 'case', farbe: '205' },
  { id: 'todo', name: 'ToDo', text: 'Offen und Erledigt', bezeichnungBenoetigt: 'Offen', bezeichnungVorhanden: 'Erledigt', bezeichnungWarenkorb: 'In Arbeit', bezeichnungListe: 'Listen', symbol: 'todo', farbe: '150' },
  { id: 'lager', name: 'Lager', text: 'Nachkaufen und Bestand, die Listen heissen Lager', bezeichnungBenoetigt: 'Nachkaufen', bezeichnungVorhanden: 'Bestand', bezeichnungWarenkorb: 'Unterwegs', bezeichnungListe: 'Lager', symbol: 'box', farbe: '280' },
  { id: 'ruest', name: 'Rüstliste', text: 'Material und Sachen bereitstellen: Rüsten, Bereit und Erledigt', bezeichnungBenoetigt: 'Rüsten', bezeichnungVorhanden: 'Erledigt', bezeichnungWarenkorb: 'Bereit', bezeichnungListe: 'Listen', symbol: 'list', farbe: '60' },
  { id: 'abos', name: 'Abos', text: 'Wiederkehrende Zahlungen: Betrag, monatlich oder jährlich, automatisch oder von Hand', bezeichnungBenoetigt: 'Offen', bezeichnungVorhanden: 'Bezahlt', bezeichnungWarenkorb: 'Unterwegs', bezeichnungListe: 'Abos', symbol: 'repeat', farbe: '320', typ: 'abos' },
  { id: 'leer', name: 'Leer', text: 'Neutrale Bezeichnungen, später anpassbar', bezeichnungBenoetigt: 'Liste', bezeichnungVorhanden: 'Auswahl', bezeichnungWarenkorb: 'Unterwegs', bezeichnungListe: 'Listen', symbol: 'list', farbe: '175' },
];

export const neueId = (): string => crypto.randomUUID();
export const jetzt = (): string => new Date().toISOString();

export async function ladeRubriken(db: ButlerDB): Promise<Rubrik[]> {
  const alle = await db.rubriken.toArray();
  return alle
    .filter((r) => r.geloeschtAm === null)
    .sort((a, b) => a.position - b.position || a.erstelltAm.localeCompare(b.erstelltAm) || a.name.localeCompare(b.name, 'de-CH'));
}

/** Legt eine Rubrik an. Der Name wird normalisiert (erster Buchstabe gross) und muss eindeutig sein. */
export async function legeRubrikAn(
  db: ButlerDB,
  name: string,
  vorlageId: VorlagenId,
  besitzerId: string = LOKALER_BENUTZER,
  optionen: { sperre?: boolean } = {},
): Promise<Rubrik> {
  const sauber = normalisiereName(name);
  if (!sauber) throw new Error('Bitte einen Namen eingeben.');
  const vorlage = VORLAGEN.find((v) => v.id === vorlageId);
  if (!vorlage) throw new Error('Unbekannte Vorlage.');
  const schluessel = suchSchluessel(sauber);
  const vorhanden = (await ladeRubriken(db)).some((r) => suchSchluessel(r.name) === schluessel);
  if (vorhanden) throw new Error('Eine Rubrik mit diesem Namen gibt es schon.');
  // Jede Farbe nur einmal pro Rubrik (nur wo freigeschaltet): Ist die Farbe der Vorlage vergeben, nimmt die neue Rubrik die erste freie.
  let farbe: string | null = vorlage.farbe;
  if (optionen.sperre ?? FARBEN_SICHTBAR) {
    const belegt = belegteFarben(await ladeRubriken(db));
    if (farbe && belegt.has(farbe)) farbe = ersteFreieFarbe(belegt) ?? farbe;
  }
  const t = jetzt();
  const position = (await db.rubriken.toArray()).reduce((m, r) => Math.max(m, r.position), -1) + 1;
  const rubrik: Rubrik = {
    id: neueId(),
    erstelltAm: t,
    geaendertAm: t,
    geloeschtAm: null,
    name: sauber,
    bezeichnungBenoetigt: vorlage.bezeichnungBenoetigt,
    bezeichnungVorhanden: vorlage.bezeichnungVorhanden,
    bezeichnungWarenkorb: vorlage.bezeichnungWarenkorb,
    bezeichnungListe: vorlage.bezeichnungListe,
    farbe,
    symbol: vorlage.symbol,
    ...(vorlage.id === 'ruest' ? { reiterSymbole: [...RUEST_SYMBOLE] } : {}),
    ...(vorlage.typ ? { typ: vorlage.typ } : {}),
    position,
    besitzerId,
    freigegebenFuer: null,
  };
  await db.rubriken.add(rubrik);
  return rubrik;
}

/** Die bisherigen 9 Farbtöne (Wert ist der Farbton 0 bis 360 als Text). */
const BASIS_FARBEN: readonly { farbe: string; name: string }[] = [
  { farbe: '40', name: 'Messing' },
  { farbe: '10', name: 'Rot' },
  { farbe: '25', name: 'Orange' },
  { farbe: '60', name: 'Gelb' },
  { farbe: '150', name: 'Grün' },
  { farbe: '175', name: 'Türkis' },
  { farbe: '205', name: 'Blau' },
  { farbe: '280', name: 'Violett' },
  { farbe: '330', name: 'Rosa' },
];

/** Die 14 Farbtöne der erweiterten Auswahl, in der Reihenfolge des Farbkreises. Gültig sind sie immer, angeboten werden sie je nach Freischaltung. Die bisherigen 9 (auch das frühere «Grün») bleiben gültig. */
export const ALLE_FARBEN: readonly { farbe: string; name: string }[] = [
  { farbe: '10', name: 'Rot' },
  { farbe: '25', name: 'Orange' },
  { farbe: '60', name: 'Gelb' },
  { farbe: '80', name: 'Olive' },
  { farbe: '135', name: 'Smaragd' },
  { farbe: '175', name: 'Türkis' },
  { farbe: '190', name: 'Himmelblau' },
  { farbe: '205', name: 'Blau' },
  { farbe: '225', name: 'Königsblau' },
  { farbe: '255', name: 'Indigo' },
  { farbe: '280', name: 'Violett' },
  { farbe: '305', name: 'Magenta' },
  { farbe: '330', name: 'Rosa' },
  { farbe: '350', name: 'Karmin' },
];

/**
 * Ist das ein gültiger Farbton? Jeder Wert von 0 bis 720 gilt (über 360: kräftige Farben, siehe `farben.ts`). Die Auswahl hat sich schon geändert (18, dann 15 Farben),
 * und was ein Gerät einmal gespeichert hat, muss sich weiter speichern lassen, auch wenn es nicht mehr angeboten wird.
 */
export const istBekannteFarbe = (farbe: string): boolean => (/^\d{1,3}$/.test(farbe) && Number(farbe) <= 720) || leseEigeneFarbe(farbe) !== null;

/** Farbtöne zur Auswahl für Kacheln, Läden und Kategorien. */
export const KACHEL_FARBEN: readonly { farbe: string; name: string }[] = FARBEN_SICHTBAR ? ALLE_FARBEN : BASIS_FARBEN;

/** Farben, die andere Rubriken schon haben (Farbton → Rubrikname). */
export function belegteFarben(rubriken: readonly Pick<Rubrik, 'id' | 'name' | 'farbe'>[], ausserId?: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const r of rubriken) if (r.id !== ausserId && r.farbe) m.set(r.farbe, r.name);
  return m;
}

/** Die erste Farbe des Farbkreises, die keine andere Rubrik hat, oder null. */
export function ersteFreieFarbe(belegt: ReadonlyMap<string, string>): string | null {
  return ALLE_FARBEN.find((f) => !belegt.has(f.farbe))?.farbe ?? null;
}

async function holeRubrik(db: ButlerDB, id: string): Promise<Rubrik> {
  const r = await db.rubriken.get(id);
  if (!r || r.geloeschtAm !== null) throw new Error('Die Rubrik gibt es nicht.');
  return r;
}

/** Ändert Name, Farbe und/oder die drei Reiterwörter einer Rubrik. Der Name bleibt eindeutig. */
export async function aendereRubrik(
  db: ButlerDB,
  id: string,
  aenderung: { name?: string; versteckt?: boolean; farbe?: string; bezeichnungBenoetigt?: string; bezeichnungWarenkorb?: string; bezeichnungVorhanden?: string; bezeichnungBestellungen?: string; reiterSymbol?: { pos: 0 | 1 | 2; name: string | null } },
  optionen: { sperre?: boolean } = {},
): Promise<void> {
  const r = await holeRubrik(db, id);
  const neu: Partial<Rubrik> = { geaendertAm: jetzt() };
  if (aenderung.name !== undefined) {
    const sauber = normalisiereName(aenderung.name);
    if (!sauber) throw new Error('Bitte einen Namen eingeben.');
    const schluessel = suchSchluessel(sauber);
    if ((await ladeRubriken(db)).some((x) => x.id !== id && suchSchluessel(x.name) === schluessel)) throw new Error('Eine Rubrik mit diesem Namen gibt es schon.');
    neu.name = sauber;
  }
  if (aenderung.versteckt !== undefined) neu.versteckt = aenderung.versteckt ? true : undefined;
  if (aenderung.farbe !== undefined) {
    if (!istBekannteFarbe(aenderung.farbe)) throw new Error('Unbekannte Farbe.');
    if ((optionen.sperre ?? FARBEN_SICHTBAR) && aenderung.farbe !== r.farbe && !leseEigeneFarbe(aenderung.farbe)) {
      const von = belegteFarben(await ladeRubriken(db), id).get(aenderung.farbe);
      if (von) throw new Error(`Diese Farbe hat schon «${von}».`);
    }
    neu.farbe = aenderung.farbe;
  }
  if (aenderung.reiterSymbol) {
    const { pos, name } = aenderung.reiterSymbol;
    if (name !== null && !REITER_ICONS.includes(name)) throw new Error('Unbekanntes Symbol.');
    const liste = [...(r.reiterSymbole ?? [null, null, null])];
    liste[pos] = name;
    neu.reiterSymbole = liste.every((x) => !x) ? undefined : liste;
  }
  const woerter = [
    ['bezeichnungBenoetigt', aenderung.bezeichnungBenoetigt],
    ['bezeichnungWarenkorb', aenderung.bezeichnungWarenkorb],
    ['bezeichnungVorhanden', aenderung.bezeichnungVorhanden],
  ] as const;
  for (const [feld, wert] of woerter) {
    if (wert === undefined) continue;
    const sauber = wert.trim().replace(/\s+/g, ' ');
    if (!sauber) throw new Error('Die Reiter brauchen einen Namen.');
    neu[feld] = sauber;
  }
  if (aenderung.bezeichnungBestellungen !== undefined) {
    const sauber = aenderung.bezeichnungBestellungen.trim().replace(/\s+/g, ' ');
    // Leer oder gleich der Vorgabe: zurück auf «Bestellungen» (kein eigener Wert gespeichert).
    neu.bezeichnungBestellungen = sauber && sauber !== STANDARD_BESTELLUNGEN ? sauber : undefined;
  }
  await db.rubriken.update(r.id, neu);
}

/** Was in einer Rubrik steckt, für die Rückfrage vor dem Löschen. */
export async function zaehleRubrikInhalt(db: ButlerDB, id: string): Promise<{ listen: number; artikel: number }> {
  const listen = (await db.listen.where('rubrikId').equals(id).toArray()).filter((l) => l.geloeschtAm === null).length;
  const artikel = (await db.artikelRubriken.where('rubrikId').equals(id).toArray()).filter((z) => z.geloeschtAm === null).length;
  return { listen, artikel };
}

/**
 * Löscht eine Rubrik (weich, wiederherstellbar). Die Artikel bleiben erhalten, sie stehen danach nur
 * in dieser Rubrik nicht mehr. Läden und Zuordnungen bleiben im Hintergrund, damit «Rückgängig» alles zurückbringt.
 */
export async function loescheRubrik(db: ButlerDB, id: string): Promise<void> {
  await holeRubrik(db, id);
  const t = jetzt();
  await db.rubriken.update(id, { geloeschtAm: t, geaendertAm: t });
}

export async function stelleRubrikWiederHer(db: ButlerDB, id: string): Promise<void> {
  const r = await db.rubriken.get(id);
  if (!r || r.geloeschtAm === null) return;
  if ((await ladeRubriken(db)).some((x) => suchSchluessel(x.name) === suchSchluessel(r.name))) throw new Error('Eine Rubrik mit diesem Namen gibt es schon.');
  await db.rubriken.update(id, { geloeschtAm: null, geaendertAm: jetzt() });
}

/** Setzt die Reihenfolge der Kacheln. `ids` enthält alle sichtbaren Rubriken in der neuen Reihenfolge. */
export async function setzeReihenfolge(db: ButlerDB, ids: string[]): Promise<void> {
  const sichtbar = await ladeRubriken(db);
  if (ids.length !== sichtbar.length || new Set(ids).size !== ids.length || sichtbar.some((r) => !ids.includes(r.id))) throw new Error('Die Reihenfolge passt nicht zu den Rubriken.');
  const t = jetzt();
  await db.transaction('rw', db.rubriken, async () => {
    for (const [position, id] of ids.entries()) await db.rubriken.update(id, { position, geaendertAm: t });
  });
}

/** Vorgabe für den Reiter der Online-Bestellungen. */
export const STANDARD_BESTELLUNGEN = 'Bestellungen';

/** Name des Reiters der Online-Bestellungen einer Rubrik. */
export function bestellungenName(r: Pick<Rubrik, 'bezeichnungBestellungen'>): string {
  return r.bezeichnungBestellungen || STANDARD_BESTELLUNGEN;
}

/** Name des mittleren Status einer Rubrik. Ältere Rubriken ohne Feld bekommen einen Namen nach ihrem Symbol. */
export function warenkorbName(r: Pick<Rubrik, 'bezeichnungWarenkorb' | 'symbol'>): string {
  if (r.bezeichnungWarenkorb) return r.bezeichnungWarenkorb;
  if (r.symbol === 'case') return 'Eingepackt';
  if (r.symbol === 'todo') return 'In Arbeit';
  if (r.symbol === 'bag' || r.symbol === 'cart') return 'Im Warenkorb';
  return 'Unterwegs';
}

/** Einzahl der Listenbezeichnung einer Rubrik: «Läden» → «Laden», «Listen» → «Liste». */
export function einzahlListe(bezeichnung: string): string {
  const b = bezeichnung.trim();
  if (b === 'Läden') return 'Laden';
  if (b === 'Listen') return 'Liste';
  return b;
}
