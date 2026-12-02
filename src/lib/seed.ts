import { holeMeta, setzeMeta, type ButlerDB } from './db';
import { STANDARD_EINHEITEN } from './einheiten';
import { standardPosition } from './einheitenVerwaltung';
import { seedKategorien } from './kategorien';
import { META } from './meta';
import { jetzt, legeRubrikAn, neueId } from './rubriken';
import type { EinheitRecord } from './types';

export { META };

/**
 * Legt beim ersten Start die Einheiten und die drei Startrubriken an,
 * danach (auch bei bestehenden Installationen) die Startkategorien.
 * Mehrfaches Aufrufen ändert nichts.
 */
export async function ersterStart(db: ButlerDB): Promise<void> {
  if (!(await holeMeta(db, META.seed))) {
    await db.transaction('rw', [db.einheiten, db.rubriken, db.meta], async () => {
      const t = jetzt();
      for (const e of STANDARD_EINHEITEN) {
        const rec: EinheitRecord = { id: neueId(), erstelltAm: t, geaendertAm: t, geloeschtAm: null, ...e, position: standardPosition(e.name) };
        await db.einheiten.add(rec);
      }
      await legeRubrikAn(db, 'Shoppen', 'shoppen');
      await legeRubrikAn(db, 'Reisen', 'reisen');
      await legeRubrikAn(db, 'ToDo', 'todo');
      await setzeMeta(db, META.seed, 1);
    });
  }
  await seedKategorien(db);
}
