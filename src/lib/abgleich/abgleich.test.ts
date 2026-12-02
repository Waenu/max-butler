import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ButlerDB, holeMeta, setzeMeta } from '../db';
import { legeAboAn } from '../abos';
import { aendereRubrik, ladeRubriken } from '../rubriken';
import { stelleStandardSicher } from '../zahlung';
import { ersterStart } from '../seed';
import { gleicheAb, uebernehmeVonGegenstelle } from './engine';
import { FakeGegenstelle } from './fake';
import { AbgleichFehler, GitHubGegenstelle } from './github';
import { fuehreZusammen, nachBase64, tabelleZuText, tageBisAblauf, textZuTabelle } from './kern';

const neueDb = () => new ButlerDB('test-' + crypto.randomUUID());
const warte = (ms = 5) => new Promise((r) => setTimeout(r, ms));

describe('Kern', () => {
  it('die spätere Änderung gewinnt, bei Gleichstand entscheidet der Text (auf beiden Seiten gleich)', () => {
    const a = { id: '1', geaendertAm: '2026-01-02', n: 'a' };
    const b = { id: '1', geaendertAm: '2026-01-03', n: 'b' };
    expect(fuehreZusammen([a], [b]).alle).toEqual([b]);
    expect(fuehreZusammen([b], [a]).alle).toEqual([b]);
    const c = { id: '2', geaendertAm: '2026-01-01', n: 'x' };
    const d = { id: '2', geaendertAm: '2026-01-01', n: 'y' };
    expect(fuehreZusammen([c], [d]).alle).toEqual(fuehreZusammen([d], [c]).alle);
  });
  it('neue Zeilen gehen in beide Richtungen, Löschung (weich) gewinnt wenn später', () => {
    const l = [{ id: '1', geaendertAm: '2026-01-01' }, { id: '3', geaendertAm: '2026-01-01', geloeschtAm: null as string | null }];
    const e = [{ id: '2', geaendertAm: '2026-01-01' }, { id: '3', geaendertAm: '2026-02-01', geloeschtAm: '2026-02-01' as string | null }];
    const z = fuehreZusammen(l, e);
    expect(z.alle.length).toBe(3);
    expect(z.nachLokal.map((x) => x.id).sort()).toEqual(['2', '3']);
    expect(z.nachEntfernt.map((x) => x.id)).toEqual(['1']);
  });
  it('Text: sortiert, ein Eintrag je Zeile, Rundlauf', () => {
    const t = tabelleZuText([{ id: 'b' }, { id: 'a', geaendertAm: 'x' }]);
    expect(t.split('\n')[1]).toContain('"a"');
    expect(textZuTabelle(t)).toEqual([{ id: 'a', geaendertAm: 'x' }, { id: 'b' }]);
    expect(textZuTabelle('')).toEqual([]);
    expect(() => textZuTabelle('{}')).toThrow();
  });
  it('Tage bis Ablauf', () => {
    const jetzt = new Date('2026-12-01T10:00:00');
    expect(tageBisAblauf('2026-12-13', jetzt)).toBe(12);
    expect(tageBisAblauf('2026-12-01', jetzt)).toBe(0);
    expect(tageBisAblauf('2026-11-30', jetzt)).toBeLessThan(0);
    expect(tageBisAblauf('', jetzt)).toBeNull();
    expect(tageBisAblauf('13.12.2026', jetzt)).toBeNull();
  });
  it('Base64 mit Umlauten', () => {
    expect(atob(nachBase64('Würzlädeli'))).toBe(new TextDecoder('latin1').decode(new TextEncoder().encode('Würzlädeli')));
  });
});

describe('Abgleich zwischen zwei Geräten', () => {
  it('erstes Gerät lädt hoch, zweites übernimmt alles', async () => {
    const g = new FakeGegenstelle();
    const pc = neueDb();
    await ersterStart(pc);
    const r = await gleicheAb(pc, g);
    expect(r.gesendet).toBeGreaterThan(10);
    expect(g.dateien.has('daten/rubriken.json')).toBe(true);
    expect(g.dateien.has('daten/anforderungen.json')).toBe(false);
    const handy = neueDb();
    await ersterStart(handy); // eigene Start-Ids
    const n = await uebernehmeVonGegenstelle(handy, g);
    expect(n).toBeGreaterThan(10);
    expect((await ladeRubriken(handy)).map((x) => x.id)).toEqual((await ladeRubriken(pc)).map((x) => x.id));
    expect(await handy.einheiten.count()).toBe(8);
  });

  it('Änderung auf einem Gerät kommt auf dem anderen an, die spätere gewinnt', async () => {
    const g = new FakeGegenstelle();
    const pc = neueDb();
    await ersterStart(pc);
    await gleicheAb(pc, g);
    const handy = neueDb();
    await uebernehmeVonGegenstelle(handy, g);
    const id = (await ladeRubriken(pc))[0]!.id;
    await aendereRubrik(pc, id, { name: 'Einkaufen' });
    await warte();
    await aendereRubrik(handy, id, { name: 'Besorgen' });
    await gleicheAb(handy, g); // Handy ist später
    await gleicheAb(pc, g);
    expect((await pc.rubriken.get(id))?.name).toBe('Besorgen');
    expect((await handy.rubriken.get(id))?.name).toBe('Besorgen');
  });

  it('Sortierung (Meta) geht mit, Gerätewerte (Name) bleiben', async () => {
    const g = new FakeGegenstelle();
    const pc = neueDb();
    await ersterStart(pc);
    await setzeMeta(pc, 'artikel-sortierung:x', 'abc');
    await setzeMeta(pc, 'geraetename', 'PC');
    await gleicheAb(pc, g);
    const handy = neueDb();
    await uebernehmeVonGegenstelle(handy, g);
    expect(await holeMeta(handy, 'artikel-sortierung:x')).toBe('abc');
    expect(await holeMeta(handy, 'geraetename')).toBeUndefined();
  });

  it('Konflikt (409): neu lesen, zusammenführen, erneut schreiben, nichts geht verloren', async () => {
    const g = new FakeGegenstelle();
    const pc = neueDb();
    await ersterStart(pc);
    await gleicheAb(pc, g);
    const handy = neueDb();
    await uebernehmeVonGegenstelle(handy, g);
    const id = (await ladeRubriken(pc))[0]!.id;
    await aendereRubrik(pc, id, { name: 'PcName' });
    // Während der PC schreibt, ändert das Handy dieselbe Datei
    g.vorSchreiben = () => {
      const alt = g.dateien.get('daten/rubriken.json')!;
      const zeilen = JSON.parse(alt.text) as { id: string; name: string; geaendertAm: string }[];
      const z = zeilen.find((x) => x.id === id)!;
      z.name = 'HandyName';
      z.geaendertAm = new Date(Date.now() + 60_000).toISOString();
      g.dateien.set('daten/rubriken.json', { text: JSON.stringify(zeilen), sha: 'fremd' });
    };
    await gleicheAb(pc, g);
    expect((await pc.rubriken.get(id))?.name).toBe('HandyName');
  });

  it('ohne Änderungen schreibt der zweite Lauf nichts', async () => {
    const g = new FakeGegenstelle();
    const pc = neueDb();
    await ersterStart(pc);
    await gleicheAb(pc, g);
    const n = g.schreibzugriffe;
    const r = await gleicheAb(pc, g);
    expect(r).toEqual({ geholt: 0, gesendet: 0 });
    expect(g.schreibzugriffe).toBe(n);
  });

  it('Fehler 401 stoppt den Abgleich, lokale Daten bleiben unberührt', async () => {
    const g = new FakeGegenstelle();
    g.fehler = new AbgleichFehler('token', 'abgelaufen', 401);
    const pc = neueDb();
    await ersterStart(pc);
    const vorher = await pc.rubriken.count();
    await expect(gleicheAb(pc, g)).rejects.toMatchObject({ art: 'token' });
    expect(await pc.rubriken.count()).toBe(vorher);
  });

  it('Änderungen der Datenbank melden sich beim Abgleich, der Abgleich selbst nicht', async () => {
    const g = new FakeGegenstelle();
    const pc = neueDb();
    await ersterStart(pc);
    const meldungen: string[] = [];
    pc.beiAenderung = (t) => meldungen.push(t);
    await setzeMeta(pc, 'artikel-sortierung:y', 1);
    expect(meldungen).toContain('meta');
    meldungen.length = 0;
    const handy = neueDb();
    await gleicheAb(pc, g);
    await uebernehmeVonGegenstelle(handy, g);
    handy.beiAenderung = (t) => meldungen.push(t);
    await gleicheAb(handy, g);
    expect(meldungen).toEqual([]);
  });
});

describe('Neue Tabellen im Abgleich', () => {
  it('Abos, Anbieter und Zahlungsarten gehen mit, auch die Prüfung des Monats', async () => {
    const g = new FakeGegenstelle();
    const pc = neueDb();
    await ersterStart(pc);
    await stelleStandardSicher(pc);
    const r = (await ladeRubriken(pc))[0]!;
    await legeAboAn(pc, r.id, { name: 'Spotify', betrag: 13.9, rhythmus: 'monatlich', tag: 5, monat: null, zahlungsartId: 'zahlungsart-debit', automatisch: true, notiz: null });
    await setzeMeta(pc, 'monat-pruefung:2026-12:zahlungsart-debit', { rechnung: 13.9, geprueft: true });
    await gleicheAb(pc, g);
    expect(g.dateien.has('daten/abos.json') && g.dateien.has('daten/anbieter.json') && g.dateien.has('daten/zahlungsarten.json')).toBe(true);
    const handy = neueDb();
    await uebernehmeVonGegenstelle(handy, g);
    expect((await handy.abos.toArray()).map((a) => a.name)).toEqual(['Spotify']);
    expect(await handy.zahlungsarten.count()).toBe(4);
    expect(await holeMeta(handy, 'monat-pruefung:2026-12:zahlungsart-debit')).toEqual({ rechnung: 13.9, geprueft: true });
    // Beide Geräte legen die Vorgaben an: dank fester Ids entsteht nichts doppelt
    await stelleStandardSicher(handy);
    await gleicheAb(handy, g);
    await gleicheAb(pc, g);
    expect(await pc.anbieter.count()).toBe(5);
    expect(await pc.zahlungsarten.count()).toBe(4);
  });
});

describe('GitHub-Schnittstelle (nachgebaute Antworten)', () => {
  const antwort = (status: number, body: unknown = {}, kopf: Record<string, string> = {}) =>
    new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: kopf });
  const mit = (f: (url: string, init?: RequestInit) => Response | Promise<Response>) => new GitHubGegenstelle('wanu/daten', 'GEHEIM', async (u, i) => f(u, i));

  it('Fehlercodes werden übersetzt', async () => {
    await expect(mit(() => antwort(401, { message: 'Bad credentials' })).pruefe()).rejects.toMatchObject({ art: 'token' });
    await expect(mit(() => antwort(403, { message: 'Resource not accessible' })).pruefe()).rejects.toMatchObject({ art: 'rechte' });
    await expect(mit(() => antwort(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-remaining': '0' })).pruefe()).rejects.toMatchObject({ art: 'limit' });
    await expect(mit(() => antwort(404)).pruefe()).rejects.toMatchObject({ art: 'nichtGefunden' });
    await expect(mit(() => antwort(409)).schreibe('daten/a.json', '[]', 'x', 'm')).rejects.toMatchObject({ art: 'konflikt' });
    await expect(mit(() => { throw new TypeError('offline'); }).pruefe()).rejects.toMatchObject({ art: 'netz' });
    await expect(mit(() => antwort(200)).pruefe()).resolves.toBeUndefined();
  });
  it('fehlender Ordner ist leer, fehlendes Repo ein Fehler', async () => {
    const g = mit((u) => (u.includes('/contents/') ? antwort(404) : antwort(200)));
    expect((await g.liste('daten')).size).toBe(0);
    await expect(mit(() => antwort(404)).liste('daten')).rejects.toMatchObject({ art: 'nichtGefunden' });
  });
  it('Schreiben sendet Base64 und sha, der Token steht nur im Kopf', async () => {
    let gesehen: { url: string; init?: RequestInit } | null = null;
    const g = mit((u, i) => {
      gesehen = { url: u, init: i };
      return antwort(200, { content: { sha: 'neu' } });
    });
    expect(await g.schreibe('daten/a.json', 'Würz', 'alt', 'Abgleich')).toBe('neu');
    const body = JSON.parse(String(gesehen!.init!.body));
    expect(body.sha).toBe('alt');
    expect(atob(body.content).length).toBeGreaterThan(4);
    expect(gesehen!.url).not.toContain('GEHEIM');
    expect(String(gesehen!.init!.body)).not.toContain('GEHEIM');
  });
});
