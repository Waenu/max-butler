import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ButlerDB } from '../db';
import { FakeGegenstelle } from './fake';
import { setzeGegenstelleFabrik, vergleichsZahlen } from './status.svelte';
import { tabelleZuText } from './kern';

describe('Vergleichszahlen beim Verbinden', () => {
  it('zählt Artikel und Läden auf GitHub und lokal, ohne gelöschte', async () => {
    const g = new FakeGegenstelle();
    const z = (id: string, geloescht = false) => ({ id, geaendertAm: '2026-12-01T00:00:00Z', geloeschtAm: geloescht ? '2026-12-02T00:00:00Z' : null });
    g.dateien.set('daten/artikel.json', { text: tabelleZuText([z('a1'), z('a2'), z('a3', true)]), sha: 's1' });
    g.dateien.set('daten/listen.json', { text: tabelleZuText([z('l1')]), sha: 's2' });
    setzeGegenstelleFabrik(() => g);
    const db = new ButlerDB('vgl-' + crypto.randomUUID());
    await db.artikel.add({ id: 'x1', geloeschtAm: null, name: 'x' } as never);
    const r = await vergleichsZahlen({ repo: 'a/b', token: 't', ablauf: '', verbunden: false }, db);
    expect(r).toEqual({ githubArtikel: 2, githubLaeden: 1, lokalArtikel: 1, lokalLaeden: 0 });
  });
});
