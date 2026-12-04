import type { ButlerDB } from './db';
import { normalisiereWebsite } from './abosIcon';
import { normalisiereName } from './normalisieren';
import type { Abo, Rhythmus } from './types';

/** Datum als JJJJ-MM-TT in der Ortszeit (nicht UTC, sonst springt es nachts). */
export const datumText = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const heute = (): string => datumText(new Date());

const tageImMonat = (jahr: number, monat: number): number => new Date(jahr, monat, 0).getDate();
const zweistellig = (n: number) => String(n).padStart(2, '0');
const datum = (jahr: number, monat: number, tag: number) => `${jahr}-${zweistellig(monat)}-${zweistellig(Math.min(tag, tageImMonat(jahr, monat)))}`;

type Plan = Pick<Abo, 'rhythmus' | 'tag' | 'monat'>;

/** Fälligkeitsdatum des Abos in diesem Monat, oder null (jährliche Abos nur in ihrem Monat). Kurze Monate nehmen ihren letzten Tag. */
export function faelligkeitIm(abo: Plan, jahr: number, monat: number): string | null {
  if (abo.rhythmus === 'jaehrlich' && abo.monat !== monat) return null;
  return datum(jahr, monat, abo.tag);
}

/** Alle Fälligkeiten zwischen zwei Monaten (einschliesslich), in zeitlicher Reihenfolge. */
function faelligkeiten(abo: Plan, vonJahr: number, vonMonat: number, bisJahr: number, bisMonat: number): string[] {
  const aus: string[] = [];
  for (let j = vonJahr, m = vonMonat; j < bisJahr || (j === bisJahr && m <= bisMonat); m === 12 ? ((m = 1), j++) : m++) {
    const d = faelligkeitIm(abo, j, m);
    if (d) aus.push(d);
  }
  return aus;
}
const teile = (iso: string): [number, number, number] => [Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), Number(iso.slice(8, 10))];

/** Letzte Fälligkeit am oder vor `tag` (JJJJ-MM-TT). */
export function letzteFaelligkeit(abo: Plan, tag: string): string {
  const [j, m] = teile(tag);
  const liste = faelligkeiten(abo, j - 2, m, j, m).filter((d) => d <= tag);
  return liste[liste.length - 1]!;
}

/** Nächste Fälligkeit am oder nach `tag`. */
export function naechsteFaelligkeit(abo: Plan, tag: string): string {
  const [j, m] = teile(tag);
  return faelligkeiten(abo, j, m, j + 2, m).find((d) => d >= tag)!;
}

/**
 * Die nächste Zahlung, die noch zu leisten ist. Wie `naechsteFaelligkeit`, aber ein heute fälliges und schon bezahltes Abo
 * zeigt die Zahlung danach (sonst stünde heute nach dem Bezahlen noch das heutige Datum da).
 */
export function naechsteZahlung(abo: Pick<Abo, 'rhythmus' | 'tag' | 'monat' | 'bezahltBis'>, tag: string): string {
  if (abo.bezahltBis && abo.bezahltBis >= tag) {
    const [j, m, t] = teile(abo.bezahltBis);
    return naechsteFaelligkeit(abo, datumText(new Date(j, m - 1, t + 1)));
  }
  return naechsteFaelligkeit(abo, tag);
}

/** Älteste noch nicht bezahlte Fälligkeit bis heute. Automatische Abos sind nie offen. */
export function offeneFaelligkeit(abo: Abo, tag: string): string | null {
  if (abo.automatisch || abo.geloeschtAm !== null) return null;
  const [j, m] = teile(tag);
  const von = abo.bezahltBis ?? letzteFaelligkeit(abo, tag);
  const [vj, vm] = teile(von);
  return faelligkeiten(abo, Math.max(vj, j - 5), vj < j - 5 ? m : vm, j, m).find((d) => d > von && d <= tag) ?? null;
}

/** Wie viel das Abo im Durchschnitt pro Monat kostet (jährlich geteilt durch 12). */
export const proMonat = (abo: Pick<Abo, 'betrag' | 'rhythmus'>): number => (abo.rhythmus === 'jaehrlich' ? abo.betrag / 12 : abo.betrag);
export const proJahr = (abo: Pick<Abo, 'betrag' | 'rhythmus'>): number => (abo.rhythmus === 'jaehrlich' ? abo.betrag : abo.betrag * 12);

export interface AboEingabe {
  name: string;
  betrag: number;
  rhythmus: Rhythmus;
  tag: number;
  monat: number | null;
  zahlungsartId: string | null;
  automatisch: boolean;
  notiz: string | null;
  /** Website des Anbieters für das Symbol, leer ohne. */
  website?: string | null;
}

function pruefe(e: AboEingabe): AboEingabe {
  const name = normalisiereName(e.name);
  if (!name) throw new Error('Bitte einen Namen eingeben.');
  if (!Number.isFinite(e.betrag) || e.betrag < 0) throw new Error('Der Betrag ist ungültig.');
  if (!Number.isInteger(e.tag) || e.tag < 1 || e.tag > 31) throw new Error('Der Tag muss zwischen 1 und 31 liegen.');
  if (e.rhythmus === 'jaehrlich' && (!e.monat || !Number.isInteger(e.monat) || e.monat < 1 || e.monat > 12)) throw new Error('Bei jährlichen Abos braucht es einen Monat.');
  return { ...e, name, betrag: Math.round(e.betrag * 100) / 100, monat: e.rhythmus === 'jaehrlich' ? e.monat : null, notiz: e.notiz?.trim() || null, website: normalisiereWebsite(e.website) };
}

const jetzt = () => new Date().toISOString();

export async function ladeAbos(db: ButlerDB, rubrikId: string): Promise<Abo[]> {
  return (await db.abos.where('rubrikId').equals(rubrikId).toArray()).filter((a) => a.geloeschtAm === null);
}

export async function legeAboAn(db: ButlerDB, rubrikId: string, eingabe: AboEingabe, tag: string = heute()): Promise<Abo> {
  const e = pruefe(eingabe);
  if ((await ladeAbos(db, rubrikId)).some((a) => a.name.toLowerCase() === e.name.toLowerCase())) throw new Error('Das gibt es schon.');
  const t = jetzt();
  // Was vor dem Anlegen fällig war, gilt als bezahlt, sonst wäre jedes neue Abo gleich rot.
  const abo: Abo = { id: crypto.randomUUID(), erstelltAm: t, geaendertAm: t, geloeschtAm: null, rubrikId, ...e, bezahltBis: letzteFaelligkeit(e, tag) };
  await db.abos.add(abo);
  return abo;
}

export async function aendereAbo(db: ButlerDB, id: string, eingabe: AboEingabe): Promise<void> {
  const alt = await db.abos.get(id);
  if (!alt || alt.geloeschtAm !== null) throw new Error('Das Abo gibt es nicht.');
  const e = pruefe(eingabe);
  if ((await ladeAbos(db, alt.rubrikId)).some((a) => a.id !== id && a.name.toLowerCase() === e.name.toLowerCase())) throw new Error('Das gibt es schon.');
  await db.abos.update(id, { ...e, geaendertAm: jetzt() });
}

export async function loescheAbo(db: ButlerDB, id: string): Promise<void> {
  const t = jetzt();
  await db.abos.update(id, { geloeschtAm: t, geaendertAm: t });
}
export async function stelleAboWiederHer(db: ButlerDB, id: string): Promise<void> {
  await db.abos.update(id, { geloeschtAm: null, geaendertAm: jetzt() });
}

/** Hakt die älteste offene Fälligkeit ab. Gibt das bezahlte Datum zurück, oder null, wenn nichts offen war. */
export async function markiereAboBezahlt(db: ButlerDB, id: string, tag: string = heute()): Promise<string | null> {
  const abo = await db.abos.get(id);
  if (!abo || abo.geloeschtAm !== null) throw new Error('Das Abo gibt es nicht.');
  const offen = offeneFaelligkeit(abo, tag);
  if (!offen) return null;
  await db.abos.update(id, { bezahltBis: offen, geaendertAm: jetzt() });
  return offen;
}

/** Wie viele Abos gerade offen (rot) sind, pro Rubrik. Gelöschte zählen nicht. */
export async function zaehleOffeneAbos(db: ButlerDB, tag: string = heute()): Promise<Record<string, number>> {
  const aus: Record<string, number> = {};
  for (const a of await db.abos.toArray()) if (a.geloeschtAm === null && offeneFaelligkeit(a, tag)) aus[a.rubrikId] = (aus[a.rubrikId] ?? 0) + 1;
  return aus;
}

/** Wie viele Abos es pro Rubrik gibt (ohne gelöschte), für die Kachel auf dem Startbildschirm. */
export async function zaehleAbosProRubrik(db: ButlerDB): Promise<Record<string, number>> {
  const aus: Record<string, number> = {};
  for (const a of await db.abos.toArray()) if (a.geloeschtAm === null) aus[a.rubrikId] = (aus[a.rubrikId] ?? 0) + 1;
  return aus;
}
