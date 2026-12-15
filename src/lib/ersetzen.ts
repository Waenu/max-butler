import type { ButlerDB } from './db';
import { normalisiereName, suchSchluessel } from './normalisieren';
import { wortSchluessel } from './suche';
import { jetzt } from './rubriken';

export interface Aenderung {
  id: string;
  alt: string;
  neu: string;
}
export interface Uebersprungen {
  id: string;
  name: string;
  /** Der Name, den der Artikel bekommen hätte. */
  neuName: string;
}
export interface ErsetzenPlan {
  aenderungen: Aenderung[];
  /** Würde einen schon vorhandenen Namen ergeben: wird nicht geändert. */
  uebersprungen: Uebersprungen[];
}

const SATZZEICHEN = /^([(\[«"'„]*)(.*?)([)\]»"'“.,;:!?]*)$/su;

/**
 * Ersetzt in einem Namen ein ganzes Wort (zwischen Leerzeichen). Gross/Klein, Umlaute und die Schreibweise von Grössen
 * (5x60 und 5×60) zählen beim Vergleich nicht. Satzzeichen am Wortrand bleiben stehen. Gibt null zurück, wenn das Wort nicht vorkommt.
 */
export function ersetzeWortImNamen(name: string, alt: string, neu: string): string | null {
  const ziel = wortSchluessel(alt);
  if (!ziel) return null;
  let gefunden = false;
  const teile = name.split(/(\s+)/).map((t) => {
    if (!t.trim()) return t;
    const m = SATZZEICHEN.exec(t);
    const kern = m?.[2] ?? t;
    if (kern && wortSchluessel(kern) === ziel) {
      gefunden = true;
      return `${m?.[1] ?? ''}${neu}${m?.[3] ?? ''}`;
    }
    return t;
  });
  return gefunden ? teile.join('') : null;
}

/** Plant das Ersetzen für alle Artikel (id, Name). Es entstehen nie zwei gleiche Namen. Artikel in `ausnahmen` werden nicht umbenannt. */
export function planeErsetzen(artikel: readonly { id: string; name: string }[], alt: string, neu: string, ausnahmen: ReadonlySet<string> = new Set()): ErsetzenPlan {
  const plan: ErsetzenPlan = { aenderungen: [], uebersprungen: [] };
  const neuSauber = neu.trim().replace(/\s+/g, ' ');
  if (!wortSchluessel(alt) || !neuSauber) return plan;
  const vergeben = new Set(artikel.map((a) => suchSchluessel(a.name)));
  const reihe = [...artikel].sort((a, b) => a.name.localeCompare(b.name, 'de-CH', { numeric: true }));
  for (const a of reihe) {
    // Ausgenommene Artikel behalten ihren Namen (der Name bleibt in `vergeben`).
    if (ausnahmen.has(a.id)) continue;
    const ergebnis = ersetzeWortImNamen(a.name, alt, neuSauber);
    if (ergebnis === null) continue;
    const neuName = normalisiereName(ergebnis);
    if (neuName === a.name) continue;
    const key = suchSchluessel(neuName);
    // Ein Namenswechsel nur in Gross/Klein oder Umlauten (gleicher Suchschlüssel) ist erlaubt, sonst darf der Name nicht schon vergeben sein.
    if (key !== suchSchluessel(a.name) && vergeben.has(key)) {
      plan.uebersprungen.push({ id: a.id, name: a.name, neuName });
      continue;
    }
    vergeben.delete(suchSchluessel(a.name));
    vergeben.add(key);
    plan.aenderungen.push({ id: a.id, alt: a.name, neu: neuName });
  }
  return plan;
}

/** Benennt die Artikel um. Gibt eine Funktion zurück, die die alten Namen wiederherstellt (nur dort, wo der Name noch der neue ist). */
export async function fuehreErsetzenAus(db: ButlerDB, aenderungen: readonly Aenderung[]): Promise<() => Promise<number>> {
  const t = jetzt();
  await db.transaction('rw', db.artikel, async () => {
    for (const a of aenderungen) {
      const z = await db.artikel.get(a.id);
      if (!z || z.geloeschtAm !== null) continue;
      await db.artikel.update(a.id, { name: a.neu, nameNorm: suchSchluessel(a.neu), geaendertAm: t });
    }
  });
  return async () => {
    let n = 0;
    const t2 = jetzt();
    await db.transaction('rw', db.artikel, async () => {
      for (const a of aenderungen) {
        const z = await db.artikel.get(a.id);
        if (!z || z.geloeschtAm !== null || z.name !== a.neu) continue;
        await db.artikel.update(a.id, { name: a.alt, nameNorm: suchSchluessel(a.alt), geaendertAm: t2 });
        n++;
      }
    });
    return n;
  };
}

/** Alle Namen laden (id, Name), für die Vorschau. */
export async function ladeNamen(db: ButlerDB): Promise<{ id: string; name: string }[]> {
  return (await db.artikel.toArray()).filter((a) => a.geloeschtAm === null).map((a) => ({ id: a.id, name: a.name }));
}
