import { describe, expect, it } from 'vitest';
import 'fake-indexeddb/auto';
import { ButlerDB } from './db';
import { aendereRubrik, ladeRubriken, legeRubrikAn } from './rubriken';
import { reiterIcon } from './reiterIcons';

describe('Reiter-Symbole', () => {
  it('Vorgaben, eigene Wahl und Zurücksetzen', async () => {
    const db = new ButlerDB('reiter-' + Math.random());
    await legeRubrikAn(db, 'Reisen', 'reisen');
    await legeRubrikAn(db, 'Rüstliste', 'ruest');
    const [reisen, ruest] = (await ladeRubriken(db)).sort((a, b) => a.name.localeCompare(b.name));
    expect(reiterIcon(reisen!, 0)).toBe('koffer_offen');
    expect(reiterIcon(ruest!, 0)).toBe('werkzeug');
    await aendereRubrik(db, reisen!.id, { reiterSymbol: { pos: 2, name: 'tshirt' } });
    let r = (await ladeRubriken(db)).find((x) => x.id === reisen!.id)!;
    expect(reiterIcon(r, 2)).toBe('tshirt');
    expect(reiterIcon(r, 1)).toBe('koffer_rollen');
    await expect(aendereRubrik(db, r.id, { reiterSymbol: { pos: 0, name: 'gibtsnicht' } })).rejects.toThrow();
    await aendereRubrik(db, r.id, { reiterSymbol: { pos: 2, name: null } });
    r = (await ladeRubriken(db)).find((x) => x.id === reisen!.id)!;
    expect(reiterIcon(r, 2)).toBe('regal');
  });
});
