import { holeMeta, setzeMeta, type ButlerDB } from './db';
import { META } from './meta';
import { jetzt, neueId } from './rubriken';
import type { Kategorie, Oberkategorie } from './types';

export interface StandardKategorie {
  name: string;
  farbe: string;
}
export interface StandardOberkategorie {
  name: string;
  kategorien: StandardKategorie[];
}

export const OHNE_KATEGORIE = 'Ohne Kategorie';

/** Startauswahl, angelehnt an die gewohnte Einteilung. Alles ist später änderbar. */
export const STANDARD_KATEGORIEN: readonly StandardOberkategorie[] = [
  {
    name: 'Lebensmittel',
    kategorien: [
      { name: 'Backwaren, Teigwaren, Reis', farbe: '35' },
      { name: 'Dosen, Tuben & Eingemachtes', farbe: '20' },
      { name: 'Früchte & Gemüse', farbe: '130' },
      { name: 'Milchprodukte, Käse & Fleisch', farbe: '205' },
      { name: 'Salziges, Süsses, Gewürze', farbe: '320' },
      { name: 'Getränke (auch alkoholische)', farbe: '265' },
      { name: 'Tiefkühlprodukte', farbe: '185' },
    ],
  },
  {
    name: 'Haushalt & Pflege',
    kategorien: [
      { name: 'Haushaltartikel & Papeterie', farbe: '175' },
      { name: 'Kosmetik & Pflegeartikel', farbe: '340' },
      { name: 'Möbel, Einrichtung & Kleider', farbe: '250' },
    ],
  },
  {
    name: 'Garten & Baumarkt',
    kategorien: [
      { name: 'Autopflege, Farben & Chemie', farbe: '10' },
      { name: 'Garten & Outdoor', farbe: '100' },
      { name: 'Schrauben, Holz & Beschläge', farbe: '45' },
      { name: 'Werkzeuge, Elektro & Unterhaltungselektronik', farbe: '215' },
    ],
  },
  { name: 'Sonstiges', kategorien: [{ name: OHNE_KATEGORIE, farbe: '200' }] },
];

/** Legt die Startkategorien einmal an. Bestehende Installationen bekommen sie beim nächsten Start. */
export async function seedKategorien(db: ButlerDB): Promise<void> {
  if (await holeMeta(db, META.kategorien)) return;
  await db.transaction('rw', [db.oberkategorien, db.kategorien, db.meta], async () => {
    const t = jetzt();
    let positionO = 0;
    let positionK = 0;
    for (const o of STANDARD_KATEGORIEN) {
      const oberId = neueId();
      await db.oberkategorien.add({ id: oberId, erstelltAm: t, geaendertAm: t, geloeschtAm: null, name: o.name, position: positionO++ });
      for (const k of o.kategorien) {
        await db.kategorien.add({
          id: neueId(),
          erstelltAm: t,
          geaendertAm: t,
          geloeschtAm: null,
          farbe: k.farbe,
          oberkategorieId: oberId,
          name: k.name,
          position: positionK++,
        });
      }
    }
    await setzeMeta(db, META.kategorien, 1);
  });
}

export interface KategorieGruppe {
  ober: Oberkategorie;
  kategorien: Kategorie[];
}

export async function ladeKategorien(db: ButlerDB): Promise<{ ober: Oberkategorie[]; kategorien: Kategorie[] }> {
  const ober = (await db.oberkategorien.toArray()).filter((o) => o.geloeschtAm === null).sort((a, b) => a.position - b.position);
  const kategorien = (await db.kategorien.toArray()).filter((k) => k.geloeschtAm === null).sort((a, b) => a.position - b.position);
  return { ober, kategorien };
}

/** Gruppiert die Kategorien unter ihren Oberkategorien. Kategorien ohne Oberkategorie kommen in eine eigene Gruppe am Ende. */
export function gruppiereKategorien(ober: Oberkategorie[], kategorien: Kategorie[]): KategorieGruppe[] {
  const gruppen: KategorieGruppe[] = ober.map((o) => ({ ober: o, kategorien: kategorien.filter((k) => k.oberkategorieId === o.id) }));
  const bekannt = new Set(ober.map((o) => o.id));
  const lose = kategorien.filter((k) => !k.oberkategorieId || !bekannt.has(k.oberkategorieId));
  if (lose.length) {
    const t = jetzt();
    gruppen.push({ ober: { id: 'ohne-oberkategorie', erstelltAm: t, geaendertAm: t, geloeschtAm: null, name: 'Weitere', position: 9999 }, kategorien: lose });
  }
  return gruppen.filter((g) => g.kategorien.length > 0);
}
