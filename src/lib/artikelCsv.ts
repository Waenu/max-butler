/**
 * CSV-Export und -Import der Artikel: eine Zeile pro Artikel, mehrere Werte in einer Zelle mit «;» getrennt.
 * Spalten: Name, Kategorie, Einheit, Priorität, Notiz, Rubriken, Läden, Status, Anzahl, Preise (und «Codes» auf Wunsch).
 * Der Import prüft zuerst (Plan, ohne etwas zu schreiben) und führt erst danach aus. Er ändert nur, was in der Datei steht.
 */
import { leseCsv, schreibeCsv } from './csv';
import type { ButlerDB } from './db';
import { legeListeAn } from './listen';
import { normalisiereName, suchSchluessel } from './normalisieren';
import { jetzt, LOKALER_BENUTZER, neueId } from './rubriken';
import { normalisiereCode, ordneCodeZu } from './strichcode';
import type { Artikel, ArtikelListe, ArtikelRubrik, ArtikelStatus, Liste, Rubrik } from './types';

export const SPALTEN = ['Name', 'Kategorie', 'Einheit', 'Priorität', 'Notiz', 'Rubriken', 'Läden', 'Status', 'Anzahl', 'Preise'] as const;
const STATUS_TEXT: Record<ArtikelStatus, string> = { benoetigt: 'benötigt', imWarenkorb: 'Warenkorb', vorhanden: 'vorhanden', bestellt: 'bestellt' };
const STATUS_PARSE: Record<string, ArtikelStatus> = { benotigt: 'benoetigt', benoetigt: 'benoetigt', warenkorb: 'imWarenkorb', imwarenkorb: 'imWarenkorb', vorhanden: 'vorhanden', bestellt: 'bestellt' };
const liste = (s: string | undefined): string[] => (s ?? '').split(';').map((x) => x.trim()).filter(Boolean);
const k = suchSchluessel;
const spaltenKey = (s: string) => k(s).replace(/[^a-z0-9]/g, '');

interface Welt {
  artikel: Artikel[];
  kategorien: Map<string, { id: string; name: string }>;
  einheiten: Map<string, { id: string; name: string }>;
  rubriken: Rubrik[];
  listen: Liste[];
  zeilen: ArtikelRubrik[];
  verbindungen: ArtikelListe[];
}

async function lade(db: ButlerDB): Promise<Welt> {
  const [artikel, kategorien, einheiten, rubriken, listen, zeilen, verbindungen] = await Promise.all([
    db.artikel.toArray(),
    db.kategorien.toArray(),
    db.einheiten.toArray(),
    db.rubriken.toArray(),
    db.listen.toArray(),
    db.artikelRubriken.toArray(),
    db.artikelListen.toArray(),
  ]);
  const aktiv = <T extends { geloeschtAm: string | null }>(x: T[]) => x.filter((e) => e.geloeschtAm === null);
  return {
    artikel: aktiv(artikel),
    kategorien: new Map(aktiv(kategorien).map((e) => [k(e.name), { id: e.id, name: e.name }])),
    einheiten: new Map(aktiv(einheiten).map((e) => [k(e.name), { id: e.id, name: e.name }])),
    rubriken: aktiv(rubriken).sort((a, b) => a.position - b.position),
    listen: aktiv(listen),
    zeilen: aktiv(zeilen),
    verbindungen: aktiv(verbindungen),
  };
}

const mehrdeutig = (w: Welt, l: Liste) => w.listen.some((x) => x.id !== l.id && k(x.name) === k(l.name));
const listenText = (w: Welt, l: Liste) => (mehrdeutig(w, l) ? `${w.rubriken.find((r) => r.id === l.rubrikId)?.name ?? ''}/${l.name}` : l.name);

export interface ExportOptionen {
  /** Nur diese Artikel (zum Beispiel die Treffer einer Suche); leer = alle. */
  artikelIds?: ReadonlySet<string> | null;
  /** Nur Artikel dieser Rubrik, mit den Werten dieser Rubrik. */
  rubrikId?: string | null;
  mitCodes?: boolean;
}

export async function exportiereArtikelCsv(db: ButlerDB, opt: ExportOptionen = {}): Promise<{ text: string; anzahl: number }> {
  const w = await lade(db);
  const kopf: string[] = [...SPALTEN, ...(opt.mitCodes ? ['Codes'] : [])];
  const rubrikPos = new Map(w.rubriken.map((r, i) => [r.id, i]));
  const listenMap = new Map(w.listen.map((l) => [l.id, l]));
  const zeilen: string[][] = [kopf];
  const artikel = w.artikel
    .filter((a) => !opt.artikelIds || opt.artikelIds.has(a.id))
    .sort((a, b) => a.name.localeCompare(b.name, 'de-CH', { numeric: true }));
  for (const a of artikel) {
    let rz = w.zeilen.filter((z) => z.artikelId === a.id && rubrikPos.has(z.rubrikId));
    if (opt.rubrikId) rz = rz.filter((z) => z.rubrikId === opt.rubrikId);
    if (opt.rubrikId && rz.length === 0) continue;
    rz.sort((x, y) => (rubrikPos.get(x.rubrikId) ?? 0) - (rubrikPos.get(y.rubrikId) ?? 0));
    const rIds = new Set(rz.map((z) => z.rubrikId));
    const vb = w.verbindungen
      .filter((v) => v.artikelId === a.id && listenMap.has(v.listeId) && rIds.has(listenMap.get(v.listeId)!.rubrikId))
      .sort((x, y) => (rubrikPos.get(listenMap.get(x.listeId)!.rubrikId) ?? 0) - (rubrikPos.get(listenMap.get(y.listeId)!.rubrikId) ?? 0) || listenMap.get(x.listeId)!.name.localeCompare(listenMap.get(y.listeId)!.name, 'de-CH'));
    const einheit = a.standardEinheitId ? [...w.einheiten.values()].find((e) => e.id === a.standardEinheitId)?.name ?? '' : '';
    const kat = [...w.kategorien.values()].find((c) => c.id === a.kategorieId)?.name ?? '';
    zeilen.push([
      a.name,
      kat,
      einheit,
      String(a.prioritaet),
      a.notiz ?? '',
      rz.map((z) => w.rubriken.find((r) => r.id === z.rubrikId)?.name ?? '').join('; '),
      vb.map((v) => listenText(w, listenMap.get(v.listeId)!)).join('; '),
      rz.map((z) => STATUS_TEXT[z.status]).join('; '),
      rz.map((z) => String(z.anzahl)).join('; '),
      vb.filter((v) => v.preis !== null).map((v) => `${listenText(w, listenMap.get(v.listeId)!)}=${(v.preis as number).toFixed(2)}`).join('; '),
      ...(opt.mitCodes ? [(a.barcodes ?? []).join('; ')] : []),
    ]);
  }
  return { text: schreibeCsv(zeilen), anzahl: zeilen.length - 1 };
}

// ---------------------------------------------------------------- Import

export interface Problem {
  zeile: number;
  text: string;
}
interface ListenRef {
  /** Bestehender Laden. */
  listeId?: string;
  /** Laden, der noch angelegt wird (Rubrik und Name). */
  neu?: { rubrikId: string; name: string };
}
interface RubrikPlan {
  rubrikId: string;
  neuInRubrik: boolean;
  status?: ArtikelStatus;
  anzahl?: number;
  laeden?: ListenRef[];
}
export interface ZeilenPlan {
  zeile: number;
  name: string;
  artikelId: string | null;
  felder: { kategorieId?: string; einheitId?: string; prioritaet?: 0 | 1 | 2 | 3 | 4 | 5; notiz?: string };
  rubriken: RubrikPlan[];
  preise: { ref: ListenRef; preis: number }[];
  codes: string[];
  art: 'neu' | 'neuInRubrik' | 'geaendert' | 'unveraendert';
  wegfall: string[];
}
export interface ImportPlan {
  zeilen: ZeilenPlan[];
  probleme: Problem[];
  zaehler: { neu: number; neuInRubrik: number; geaendert: number; unveraendert: number; nichtUebernommen: number };
  /** Läden, die es nicht gibt (mit Rubrik und Zahl der Zeilen). Sie werden nur mit `neueLaeden` angelegt. */
  unbekannteLaeden: { name: string; rubrikId: string; rubrikName: string; zeilen: number }[];
  wegfallArtikel: number;
  wegfallLaeden: string[];
  fehlerKopf: string | null;
}

export interface ImportOptionen {
  neueLaeden?: boolean;
}

const leerPlan = (fehler: string | null = null): ImportPlan => ({ zeilen: [], probleme: [], zaehler: { neu: 0, neuInRubrik: 0, geaendert: 0, unveraendert: 0, nichtUebernommen: 0 }, unbekannteLaeden: [], wegfallArtikel: 0, wegfallLaeden: [], fehlerKopf: fehler });

export async function pruefeImport(db: ButlerDB, text: string, opt: ImportOptionen = {}): Promise<ImportPlan> {
  const w = await lade(db);
  const tabelle = leseCsv(text);
  if (tabelle.length < 1) return leerPlan('Die Datei ist leer.');
  const kopf = (tabelle[0] ?? []).map(spaltenKey);
  const idx = (name: string): number | undefined => {
    const i = kopf.indexOf(spaltenKey(name));
    return i >= 0 ? i : undefined;
  };
  if (idx('Name') === undefined) return leerPlan('In der ersten Zeile fehlt die Spalte «Name». Ist das eine Datei aus dem Export?');
  const plan = leerPlan();
  const rubrikByKey = new Map(w.rubriken.map((r) => [k(r.name), r]));
  const artikelByKey = new Map(w.artikel.map((a) => [a.nameNorm, a]));
  const gesehen = new Set<string>();
  const unbek = new Map<string, { name: string; rubrikId: string; rubrikName: string; zeilen: number }>();
  const wegfallListe = new Set<string>();

  for (let i = 1; i < tabelle.length; i++) {
    const row = tabelle[i] ?? [];
    const nr = i + 1;
    if (row.every((x) => x.trim() === '')) continue;
    const hole = (spalte: string): string | undefined => {
      const j = idx(spalte);
      return j === undefined ? undefined : (row[j] ?? '').trim();
    };
    const probleme: string[] = [];
    const name = normalisiereName(hole('Name') ?? '');
    if (!name) {
      plan.probleme.push({ zeile: nr, text: 'Name fehlt' });
      plan.zaehler.nichtUebernommen++;
      continue;
    }
    const schl = k(name);
    if (gesehen.has(schl)) {
      plan.probleme.push({ zeile: nr, text: `«${name}» steht zweimal in der Datei (nur die erste Zeile zählt)` });
      plan.zaehler.nichtUebernommen++;
      continue;
    }
    gesehen.add(schl);
    const alt = artikelByKey.get(schl) ?? null;
    const zp: ZeilenPlan = { zeile: nr, name, artikelId: alt?.id ?? null, felder: {}, rubriken: [], preise: [], codes: [], art: 'unveraendert', wegfall: [] };
    let geaendert = false;

    // --- Felder des Artikels
    const katText = hole('Kategorie');
    if (katText) {
      const kat = w.kategorien.get(k(katText));
      if (!kat) probleme.push(`Kategorie «${katText}» gibt es nicht`);
      else if (!alt || alt.kategorieId !== kat.id) {
        zp.felder.kategorieId = kat.id;
        geaendert = true;
      }
    } else if (!alt) probleme.push('Kategorie fehlt (neue Artikel brauchen eine)');
    const einText = hole('Einheit');
    if (einText) {
      const ein = w.einheiten.get(k(einText));
      if (!ein) probleme.push(`Einheit «${einText}» gibt es nicht`);
      else if (!alt || alt.standardEinheitId !== ein.id) {
        zp.felder.einheitId = ein.id;
        geaendert = true;
      }
    }
    const prioText = hole('Priorität');
    if (prioText) {
      if (!/^[0-5]$/.test(prioText)) probleme.push(`Priorität «${prioText}» ist ungültig (0 bis 5)`);
      else if (!alt || alt.prioritaet !== Number(prioText)) {
        zp.felder.prioritaet = Number(prioText) as 0 | 1 | 2 | 3 | 4 | 5;
        geaendert = true;
      }
    }
    const notiz = hole('Notiz');
    if (notiz && notiz !== (alt?.notiz ?? '')) {
      zp.felder.notiz = notiz;
      geaendert = true;
    }

    // --- Rubriken und Läden
    const rubrikZellen = liste(hole('Rubriken'));
    const rubrikenGenannt: Rubrik[] = [];
    for (const t of rubrikZellen) {
      const r = rubrikByKey.get(k(t));
      if (!r) probleme.push(`Rubrik «${t}» gibt es nicht`);
      else if (!rubrikenGenannt.includes(r)) rubrikenGenannt.push(r);
    }
    const bekannteListen = w.listen;
    const loese = (tokenRoh: string): { ref?: ListenRef; rubrikId?: string; name?: string; fehler?: string } => {
      const token = tokenRoh.trim();
      let rubrikFilter: Rubrik[] | null = rubrikenGenannt.length ? rubrikenGenannt : null;
      let ladenName = token;
      const slash = token.indexOf('/');
      if (slash > 0) {
        const r = rubrikByKey.get(k(token.slice(0, slash)));
        if (r) {
          rubrikFilter = [r];
          ladenName = token.slice(slash + 1).trim();
        }
      }
      let kand = bekannteListen.filter((l) => k(l.name) === k(ladenName));
      if (rubrikFilter) {
        const eng = kand.filter((l) => rubrikFilter!.some((r) => r.id === l.rubrikId));
        if (eng.length) kand = eng;
      }
      if (kand.length === 1) return { ref: { listeId: kand[0]!.id }, rubrikId: kand[0]!.rubrikId, name: kand[0]!.name };
      if (kand.length > 1) return { fehler: `Laden «${ladenName}» gibt es in mehreren Rubriken: schreibe «Rubrik/${ladenName}»` };
      // Unbekannter Laden: die Rubrik muss eindeutig sein.
      if (rubrikFilter && rubrikFilter.length === 1) return { ref: { neu: { rubrikId: rubrikFilter[0]!.id, name: normalisiereName(ladenName) } }, rubrikId: rubrikFilter[0]!.id, name: normalisiereName(ladenName) };
      return { fehler: `Laden «${ladenName}» gibt es nicht und die Rubrik ist unklar (schreibe «Rubrik/${ladenName}» oder trage die Rubrik ein)` };
    };
    const ladenZellen = liste(hole('Läden'));
    const geloest = ladenZellen.map(loese);
    for (const g of geloest) if (g.fehler) probleme.push(g.fehler);
    const nachRubrik = new Map<string, ListenRef[]>();
    for (const g of geloest) {
      if (!g.ref || !g.rubrikId) continue;
      const arr = nachRubrik.get(g.rubrikId) ?? [];
      if (!arr.some((x) => (x.listeId && x.listeId === g.ref!.listeId) || (x.neu && g.ref!.neu && k(x.neu.name) === k(g.ref!.neu.name)))) arr.push(g.ref);
      nachRubrik.set(g.rubrikId, arr);
      if (g.ref.neu) {
        const key = `${g.rubrikId}|${k(g.ref.neu.name)}`;
        const e = unbek.get(key);
        if (e) e.zeilen++;
        else unbek.set(key, { name: g.ref.neu.name, rubrikId: g.rubrikId, rubrikName: w.rubriken.find((r) => r.id === g.rubrikId)?.name ?? '', zeilen: 1 });
      }
    }
    if (!opt.neueLaeden && geloest.some((g) => g.ref?.neu)) {
      probleme.push(`Laden «${geloest.find((g) => g.ref?.neu)!.name}» gibt es noch nicht (in der Vorschau ein- oder ausschalten: «Neue Läden anlegen»)`);
    }
    // Alle beteiligten Rubriken: genannte plus die der Läden.
    const rIds: string[] = [];
    for (const r of rubrikenGenannt) if (!rIds.includes(r.id)) rIds.push(r.id);
    for (const rid of nachRubrik.keys()) if (!rIds.includes(rid)) rIds.push(rid);
    // Ohne Angabe der Rubrik gelten Status und Anzahl für die Rubriken, in denen der Artikel schon steht (in der Reihenfolge des Exports).
    if (alt && rIds.length === 0) {
      const pos = new Map(w.rubriken.map((r, n) => [r.id, n]));
      const vorhanden = w.zeilen.filter((z) => z.artikelId === alt.id && pos.has(z.rubrikId)).sort((a, b) => pos.get(a.rubrikId)! - pos.get(b.rubrikId)!);
      for (const z of vorhanden) {
        rIds.push(z.rubrikId);
        rubrikenGenannt.push(w.rubriken.find((r) => r.id === z.rubrikId)!);
      }
    }
    // Status und Anzahl: in der Reihenfolge der Spalte «Rubriken»; ein einzelner Wert gilt für alle.
    const statusTokens = liste(hole('Status'));
    const anzahlTokens = liste(hole('Anzahl'));
    const wert = <T,>(tokens: string[], rid: string, parse: (t: string) => T | undefined, was: string): T | undefined => {
      if (tokens.length === 0) return undefined;
      let t: string | undefined;
      if (tokens.length === 1) t = tokens[0];
      else {
        const pos = rubrikenGenannt.findIndex((r) => r.id === rid);
        if (rubrikenGenannt.length !== tokens.length || pos < 0) {
          probleme.push(`${was}: ${tokens.length} Werte, aber ${rubrikenGenannt.length} Rubriken (sie gehören in dieselbe Reihenfolge)`);
          return undefined;
        }
        t = tokens[pos];
      }
      const v = parse(t ?? '');
      if (v === undefined) probleme.push(`${was} «${t}» ist ungültig`);
      return v;
    };
    const zeilenDes = alt ? w.zeilen.filter((z) => z.artikelId === alt.id) : [];
    for (const rid of rIds) {
      const bestehend = zeilenDes.find((z) => z.rubrikId === rid);
      const status = wert(statusTokens, rid, (t) => STATUS_PARSE[k(t)], 'Status');
      const anzahl = wert(anzahlTokens, rid, (t) => { const n = Number(t.replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : undefined; }, 'Anzahl');
      const laeden = nachRubrik.get(rid);
      const rp: RubrikPlan = { rubrikId: rid, neuInRubrik: !bestehend };
      if (!bestehend) {
        rp.status = status ?? 'vorhanden';
        rp.anzahl = anzahl ?? 1;
        if (!laeden?.length) probleme.push(`In der Rubrik «${w.rubriken.find((r) => r.id === rid)?.name}» fehlt ein Laden`);
        geaendert = true;
      } else {
        if (status && status !== bestehend.status) { rp.status = status; geaendert = true; }
        if (anzahl !== undefined && anzahl !== bestehend.anzahl) { rp.anzahl = anzahl; geaendert = true; }
      }
      if (laeden?.length) {
        rp.laeden = laeden;
        if (alt) {
          const jetztIds = new Set(w.verbindungen.filter((v) => v.artikelId === alt.id && w.listen.find((l) => l.id === v.listeId)?.rubrikId === rid).map((v) => v.listeId));
          const neuIds = new Set(laeden.filter((r) => r.listeId).map((r) => r.listeId as string));
          const hatNeue = laeden.some((r) => r.neu);
          if (hatNeue || [...neuIds].some((x) => !jetztIds.has(x)) || [...jetztIds].some((x) => !neuIds.has(x))) geaendert = true;
          for (const id of jetztIds) if (!neuIds.has(id)) {
            const n = w.listen.find((l) => l.id === id)?.name ?? '';
            zp.wegfall.push(n);
            wegfallListe.add(n);
          }
        }
      }
      if (rp.neuInRubrik || rp.status || rp.anzahl !== undefined || rp.laeden) zp.rubriken.push(rp);
      if (rp.neuInRubrik && alt) zp.art = 'neuInRubrik';
    }
    // --- Preise
    for (const t of liste(hole('Preise'))) {
      const eq = t.lastIndexOf('=');
      if (eq < 1) { probleme.push(`Preis «${t}» ist ungültig (Laden=Preis)`); continue; }
      const g = loese(t.slice(0, eq));
      const p = Number(t.slice(eq + 1).replace(',', '.'));
      if (g.fehler || !g.ref) { probleme.push(g.fehler ?? `Laden in «${t}» unbekannt`); continue; }
      if (!Number.isFinite(p) || p < 0 || p > 1e6) { probleme.push(`Preis in «${t}» ist ungültig`); continue; }
      const bisher = alt && g.ref.listeId ? w.verbindungen.find((v) => v.artikelId === alt.id && v.listeId === g.ref!.listeId)?.preis : undefined;
      if (bisher !== p) { zp.preise.push({ ref: g.ref, preis: p }); geaendert = true; }
    }
    // --- Codes
    const codeZellen = hole('Codes');
    if (codeZellen !== undefined) {
      for (const t of liste(codeZellen)) {
        const c = normalisiereCode(t);
        if (!c) probleme.push(`Code «${t}» ist ungültig`);
        else if (!(alt?.barcodes ?? []).includes(c)) {
          zp.codes.push(c);
          geaendert = true;
        }
      }
    }
    if (!alt && rIds.length === 0) probleme.push('Rubrik oder Laden fehlt (neue Artikel brauchen mindestens einen Laden)');
    if (probleme.length) {
      for (const p of probleme) plan.probleme.push({ zeile: nr, text: p });
      plan.zaehler.nichtUebernommen++;
      continue;
    }
    if (!alt) zp.art = 'neu';
    else if (zp.art !== 'neuInRubrik') zp.art = geaendert ? 'geaendert' : 'unveraendert';
    plan.zeilen.push(zp);
  }
  for (const z of plan.zeilen) plan.zaehler[z.art]++;
  plan.unbekannteLaeden = [...unbek.values()];
  plan.wegfallArtikel = plan.zeilen.filter((z) => z.wegfall.length).length;
  plan.wegfallLaeden = [...wegfallListe];
  return plan;
}

// ---------------------------------------------------------------- Ausführen und Rückgängig

/** Schreibt den geprüften Plan. Gibt eine Funktion zurück, die alles wieder rückgängig macht. */
export async function fuehreImportAus(db: ButlerDB, plan: ImportPlan): Promise<() => Promise<void>> {
  const t = jetzt();
  const w = await lade(db);
  const betroffenIds = new Set(plan.zeilen.map((z) => z.artikelId).filter((x): x is string => !!x));
  for (const z of plan.zeilen) for (const c of z.codes) for (const a of w.artikel) if ((a.barcodes ?? []).includes(c)) betroffenIds.add(a.id);
  const alleRubrikZeilen = await db.artikelRubriken.toArray();
  const alleVerbindungen = await db.artikelListen.toArray();
  const alleAnforderungen = await db.anforderungen.toArray();
  const vorherArtikel = (await db.artikel.bulkGet([...betroffenIds])).filter((x): x is Artikel => !!x);
  const vorherZeilen = alleRubrikZeilen.filter((r) => betroffenIds.has(r.artikelId));
  const vorherVerb = alleVerbindungen.filter((r) => betroffenIds.has(r.artikelId));
  const vorherAnf = alleAnforderungen.filter((r) => betroffenIds.has(r.artikelId));
  const neuArtikel: string[] = [];
  const neuZeilen = new Set<string>();
  const neuVerb = new Set<string>();
  const neuAnf: string[] = [];
  const neueListen: string[] = [];
  const bekanntZeilen = new Set(alleRubrikZeilen.map((r) => r.id));
  const bekanntVerb = new Set(alleVerbindungen.map((r) => r.id));

  // Neue Läden zuerst
  const listenId = new Map<string, string>();
  for (const z of plan.zeilen) {
    for (const rp of z.rubriken) for (const ref of rp.laeden ?? []) if (ref.neu) {
      const key = `${ref.neu.rubrikId}|${k(ref.neu.name)}`;
      if (!listenId.has(key)) {
        const l = await legeListeAn(db, ref.neu.rubrikId, ref.neu.name);
        listenId.set(key, l.id);
        neueListen.push(l.id);
      }
    }
  }
  const aufloesen = (ref: ListenRef) => (ref.listeId ?? listenId.get(`${ref.neu!.rubrikId}|${k(ref.neu!.name)}`)) as string;

  await db.transaction('rw', [db.artikel, db.artikelRubriken, db.artikelListen, db.anforderungen, db.listen], async () => {
    for (const z of plan.zeilen) {
      let artikelId = z.artikelId;
      if (!artikelId) {
        const a: Artikel = {
          id: neueId(), erstelltAm: t, geaendertAm: t, geloeschtAm: null, name: z.name, nameNorm: k(z.name),
          prioritaet: z.felder.prioritaet ?? 0, notiz: z.felder.notiz ?? null, kategorieId: z.felder.kategorieId as string,
          standardEinheitId: z.felder.einheitId ?? null, barcodes: [], produktinfo: null, fotoRef: null, sichtbarkeit: 'gemeinsam', besitzerId: LOKALER_BENUTZER,
        };
        await db.artikel.add(a);
        neuArtikel.push(a.id);
        artikelId = a.id;
      } else if (Object.keys(z.felder).length) {
        await db.artikel.update(artikelId, {
          ...(z.felder.kategorieId ? { kategorieId: z.felder.kategorieId } : {}),
          ...(z.felder.einheitId ? { standardEinheitId: z.felder.einheitId } : {}),
          ...(z.felder.prioritaet !== undefined ? { prioritaet: z.felder.prioritaet } : {}),
          ...(z.felder.notiz !== undefined ? { notiz: z.felder.notiz } : {}),
          geaendertAm: t,
        });
      }
      const artikel = (await db.artikel.get(artikelId)) as Artikel;
      for (const rp of z.rubriken) {
        const ex = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([artikelId, rp.rubrikId]).first();
        let status: ArtikelStatus | undefined = rp.status;
        if (!ex) {
          const id = neueId();
          await db.artikelRubriken.add({ id, erstelltAm: t, geaendertAm: t, geloeschtAm: null, artikelId, rubrikId: rp.rubrikId, status: rp.status ?? 'vorhanden', anzahl: rp.anzahl ?? 1, einheitId: artikel.standardEinheitId, zuletztGekauftVon: null, zuletztGekauftAm: null });
          neuZeilen.add(id);
          status = rp.status ?? 'vorhanden';
        } else {
          await db.artikelRubriken.update(ex.id, {
            ...(rp.status ? { status: rp.status } : {}),
            ...(rp.anzahl !== undefined ? { anzahl: rp.anzahl } : {}),
            ...(z.felder.einheitId ? { einheitId: z.felder.einheitId } : {}),
            geloeschtAm: null,
            geaendertAm: t,
            verborgen: rp.status && rp.status !== 'vorhanden' ? undefined : ex.verborgen,
          });
        }
        if (status) {
          const anf = (await db.anforderungen.where('artikelId').equals(artikelId).toArray()).filter((a) => a.rubrikId === rp.rubrikId);
          if (status === 'benoetigt' && !anf.some((a) => a.benutzerId === LOKALER_BENUTZER)) {
            const id = neueId();
            await db.anforderungen.add({ id, erstelltAm: t, geaendertAm: t, geloeschtAm: null, artikelId, rubrikId: rp.rubrikId, benutzerId: LOKALER_BENUTZER, zeitpunkt: t });
            neuAnf.push(id);
          } else if (status === 'vorhanden' || status === 'bestellt') await db.anforderungen.bulkDelete(anf.map((a) => a.id));
        }
        if (rp.laeden?.length) {
          const soll = new Set(rp.laeden.map(aufloesen));
          const verb = (await db.artikelListen.where('artikelId').equals(artikelId).toArray());
          const dieseRubrik = new Set((await db.listen.where('rubrikId').equals(rp.rubrikId).toArray()).map((l) => l.id));
          for (const v of verb) if (dieseRubrik.has(v.listeId) && !soll.has(v.listeId) && v.geloeschtAm === null) await db.artikelListen.update(v.id, { geloeschtAm: t, geaendertAm: t });
          for (const lid of soll) {
            const v = verb.find((x) => x.listeId === lid);
            if (v) {
              if (v.geloeschtAm !== null) await db.artikelListen.update(v.id, { geloeschtAm: null, geaendertAm: t });
            } else {
              const id = neueId();
              await db.artikelListen.add({ id, erstelltAm: t, geaendertAm: t, geloeschtAm: null, artikelId, listeId: lid, preis: null, gang: null, bestand: null, mindestbestand: null, bestandGeprueftAm: null });
              neuVerb.add(id);
            }
          }
        }
      }
      for (const p of z.preise) {
        const lid = aufloesen(p.ref);
        const v = await db.artikelListen.where('[artikelId+listeId]').equals([artikelId, lid]).first();
        if (v) await db.artikelListen.update(v.id, { preis: p.preis, geaendertAm: t, geloeschtAm: null });
      }
    }
  });
  for (const z of plan.zeilen) {
    const id = z.artikelId ?? (await db.artikel.where('nameNorm').equals(k(z.name)).filter((a) => a.geloeschtAm === null).first())?.id;
    if (id) for (const c of z.codes) await ordneCodeZu(db, id, c);
  }
  void bekanntZeilen;
  void bekanntVerb;

  return async () => {
    const t2 = jetzt();
    await db.transaction('rw', [db.artikel, db.artikelRubriken, db.artikelListen, db.anforderungen, db.listen], async () => {
      for (const a of vorherArtikel) await db.artikel.put({ ...a, geaendertAm: t2 });
      for (const r of vorherZeilen) await db.artikelRubriken.put({ ...r, geaendertAm: t2 });
      for (const r of vorherVerb) await db.artikelListen.put({ ...r, geaendertAm: t2 });
      const zeilenJetzt = await db.artikelRubriken.toArray();
      for (const r of zeilenJetzt) if (neuZeilen.has(r.id)) await db.artikelRubriken.update(r.id, { geloeschtAm: t2, geaendertAm: t2 });
      const verbJetzt = await db.artikelListen.toArray();
      for (const r of verbJetzt) if (neuVerb.has(r.id)) await db.artikelListen.update(r.id, { geloeschtAm: t2, geaendertAm: t2 });
      await db.anforderungen.bulkDelete(neuAnf);
      await db.anforderungen.bulkPut(vorherAnf);
      for (const id of neuArtikel) await db.artikel.update(id, { geloeschtAm: t2, endgueltig: true, name: '', nameNorm: '', notiz: null, barcodes: [], produktinfo: null, geaendertAm: t2 });
      for (const id of neueListen) await db.listen.update(id, { geloeschtAm: t2, geaendertAm: t2 });
    });
  };
}

/** Dateiname wie «max-butler-artikel-schraube-2026-12-20.csv». */
export function csvDateiname(zusatz: string, datum = new Date()): string {
  const teil = suchSchluessel(zusatz).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
  return `max-butler-artikel${teil ? '-' + teil : ''}-${datum.toISOString().slice(0, 10)}.csv`;
}

/** Lädt Text als CSV-Datei herunter (Adresse bleibt 120 s gültig, sonst entstehen auf dem Handy leere Dateien). */
export function ladeCsvHerunter(text: string, dateiname: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = dateiname;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 120_000);
}
