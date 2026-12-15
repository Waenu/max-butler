import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { legeArtikelAn, loescheArtikel } from '../artikel';
import { erstelleSicherung, pruefeSicherung, spieleSicherungEin } from '../backup';
import { ButlerDB } from '../db';
import { legeListeAn } from '../listen';
import { ladeKategorien } from '../kategorien';
import { ladeRubriken } from '../rubriken';
import { ersterStart } from '../seed';
import { normalisiereHubUrl } from './hubEinstellung';
import { sendeAnHub, testeWiederherstellung, zaehleArtikel } from './hubSicherung';
import { wannText, waehleHubStreifen } from './hubStreifen';

const echtSetTimeout = globalThis.setTimeout;
const pause = (ms: number) => new Promise<void>((r) => echtSetTimeout(r, ms));
const URL_OK = 'https://script.google.com/macros/s/AKfycbxTEST_abc-123/exec';
const TOKEN = 'GEHEIMER-SCHLUESSEL-NUR-IM-TEST';

type Modus = 'ok' | 'netz' | 'auth' | 'verdacht';
/** Nachbildung des Hubs: prüft Schlüssel und Prüfsumme, merkt sich den neuesten Stand. */
function nachbauHub() {
  const st = {
    modus: 'ok' as Modus,
    aufrufe: [] as Record<string, unknown>[],
    stand: null as null | { payload: string; sha256: string; ts: number },
  };
  const antwort = (o: unknown) => ({ text: async () => JSON.stringify(o) });
  const fetchFn = async (_url: string, init: { body: string }) => {
    const b = JSON.parse(init.body) as Record<string, unknown>;
    if (st.modus === 'netz') throw new TypeError('Failed to fetch');
    st.aufrufe.push(b);
    if (st.modus === 'auth' || b.token !== TOKEN) return antwort({ ok: false, error: 'auth', message: 'Schlüssel falsch' });
    if (b.action === 'ping') return antwort({ ok: true, version: '0.3.1.0', time: 1 });
    if (b.action === 'heartbeat') return antwort({ ok: true });
    if (b.action === 'push') {
      if (st.modus === 'verdacht' && !b.force) return antwort({ ok: true, status: 'quarantined', reason: 'itemCount' });
      st.stand = { payload: String(b.payload), sha256: String(b.sha256), ts: 1_700_000_000_000 };
      return antwort({ ok: true, status: 'saved', file: '2026_12_15_1400_Max Butler.json', at: st.stand.ts, size: String(b.payload).length });
    }
    if (b.action === 'latest') {
      if (!st.stand) return antwort({ ok: false, error: 'none', message: 'Noch kein Stand' });
      return antwort({ ok: true, name: '2026_12_15_1400_Max Butler.json', ts: st.stand.ts, payload: st.stand.payload, sha256: st.stand.sha256 });
    }
    return antwort({ ok: false, error: 'unknown_action', message: 'x' });
  };
  return { st, fetchFn, pushes: () => st.aufrufe.filter((a) => a.action === 'push'), heartbeats: () => st.aufrufe.filter((a) => a.action === 'heartbeat') };
}

async function aufgebaut() {
  const db = new ButlerDB('test-' + crypto.randomUUID());
  await ersterStart(db);
  const shoppen = (await ladeRubriken(db))[0]!;
  const migros = await legeListeAn(db, shoppen.id, 'migros');
  const kategorieId = (await ladeKategorien(db)).kategorien.find((k) => k.name.startsWith('Milchprodukte'))!.id;
  const neu = (name: string) => legeArtikelAn(db, { name, anzahl: 1, einheitId: null, kategorieId, rubrikId: shoppen.id, listenIds: [migros.id] });
  return { db, neu };
}

const einstellung = { url: URL_OK, token: TOKEN };

describe('Adresse des Hubs', () => {
  it('nimmt die Web-App-Adresse an, lehnt anderes ab', () => {
    expect(normalisiereHubUrl(`  ${URL_OK} `)).toBe(URL_OK);
    expect(normalisiereHubUrl('https://script.google.com/macros/s/AKfy/dev')).toBeNull();
    expect(normalisiereHubUrl('http://script.google.com/macros/s/AKfy/exec')).toBeNull();
    expect(normalisiereHubUrl('https://evil.example.com/macros/s/AKfy/exec')).toBeNull();
    expect(normalisiereHubUrl('')).toBeNull();
  });
});

describe('Streifen', () => {
  const jetzt = new Date('2026-12-15T15:00:00');
  const basis = { eingerichtet: true, letzterErfolg: '2026-12-15T14:30:00', wartetSeit: null, fehlerCode: null, fehlerText: null, quarantaene: false, jetzt };
  it('nicht eingerichtet: kein Streifen', () => expect(waehleHubStreifen({ ...basis, eingerichtet: false })).toBeNull());
  it('frisch gesichert: grün', () => expect(waehleHubStreifen(basis)?.farbe).toBe('gruen'));
  it('noch nie gesichert: gelb', () => expect(waehleHubStreifen({ ...basis, letzterErfolg: null })?.farbe).toBe('gelb'));
  it('Änderungen warten kurz: grün, nach 30 Minuten: gelb, nach 24 Stunden: rot', () => {
    expect(waehleHubStreifen({ ...basis, wartetSeit: jetzt.getTime() - 5 * 60_000 })?.farbe).toBe('gruen');
    expect(waehleHubStreifen({ ...basis, wartetSeit: jetzt.getTime() - 40 * 60_000 })?.farbe).toBe('gelb');
    expect(waehleHubStreifen({ ...basis, wartetSeit: jetzt.getTime() - 25 * 3_600_000 })?.farbe).toBe('rot');
  });
  it('Netzfehler: gelb. Falscher Schlüssel und Quarantäne: rot', () => {
    expect(waehleHubStreifen({ ...basis, fehlerCode: 'network', fehlerText: 'Keine Verbindung zum Hub.' })?.farbe).toBe('gelb');
    expect(waehleHubStreifen({ ...basis, fehlerCode: 'auth', fehlerText: 'x' })?.farbe).toBe('rot');
    expect(waehleHubStreifen({ ...basis, quarantaene: true })?.farbe).toBe('rot');
  });
  it('Zeitangaben', () => {
    expect(wannText('2026-12-15T14:30:00', jetzt)).toMatch(/^heute 14[:.]30$/);
    expect(wannText('2026-12-14T09:00:00', jetzt)).toMatch(/^gestern /);
    expect(wannText('2026-12-10T09:00:00', jetzt)).toBe('vor 5 Tagen');
    expect(wannText(null, jetzt)).toBe('noch nie');
  });
});

describe('Senden und Wiederherstellen', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('schickt die Sicherung 1:1, ohne Fotos, ohne Schlüssel, mit Artikelzahl ohne gelöschte', async () => {
    const hub = nachbauHub();
    vi.stubGlobal('fetch', hub.fetchFn);
    const { db, neu } = await aufgebaut();
    await neu('milch');
    const brot = await neu('brot');
    await neu('käse');
    await loescheArtikel(db, brot.id);
    expect(await zaehleArtikel(db)).toBe(2);
    const r = await sendeAnHub(db, einstellung, '0.62.0.0', { dirtySince: 123 });
    expect(r.status).toBe('saved');
    const p = hub.pushes()[0]!;
    expect(p.app).toBe('Max Butler');
    expect(p.itemCount).toBe(2);
    expect(p.appVersion).toBe('0.62.0.0');
    expect(p.dirtySince).toBe(123);
    const s = pruefeSicherung(JSON.parse(String(p.payload)));
    expect(Object.keys(s.tabellen)).not.toContain('fotos');
    expect(String(p.payload)).not.toContain(TOKEN);
    expect(String(p.payload)).not.toContain('script.google.com');
  });

  it('Rundlauf: Stand aus dem Hub lässt sich in eine leere App einspielen, Zahlen stimmen', async () => {
    const hub = nachbauHub();
    vi.stubGlobal('fetch', hub.fetchFn);
    const { db, neu } = await aufgebaut();
    await neu('milch');
    await neu('brot');
    await sendeAnHub(db, einstellung, '0.62.0.0');
    const t = await testeWiederherstellung(einstellung);
    expect(t.artikel).toBe(2);
    expect(t.listen).toBe(1);
    // Die Wegwerf-Datenbank ist wieder weg.
    const namen = await indexedDB.databases();
    expect(namen.some((d) => d.name?.startsWith('hub-probe-'))).toBe(false);
    // Echte Wiederherstellung in eine zweite, leere App.
    const zwei = new ButlerDB('test-' + crypto.randomUUID());
    await spieleSicherungEin(zwei, JSON.parse(hub.st.stand!.payload));
    expect((await zwei.artikel.toArray()).map((a) => a.name).sort()).toEqual(['Brot', 'Milch']);
    // Tabellen und Inhalt gleich wie in der Quelle (ohne Zeitstempel der Sicherung).
    const a = await erstelleSicherung(db, 'x');
    const b = await erstelleSicherung(zwei, 'x');
    expect(b.tabellen).toEqual(a.tabellen);
  });

  it('Test-Wiederherstellung ohne Stand im Hub: verständlicher Fehler', async () => {
    const hub = nachbauHub();
    vi.stubGlobal('fetch', hub.fetchFn);
    await expect(testeWiederherstellung(einstellung)).rejects.toThrow();
  });

  it('beschädigter Stand im Hub wird abgelehnt', async () => {
    const hub = nachbauHub();
    vi.stubGlobal('fetch', hub.fetchFn);
    const kaputt = '{"nicht":"von max butler"}';
    const sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(kaputt))), (x) => x.toString(16).padStart(2, '0')).join('');
    hub.st.stand = { payload: kaputt, sha256: sha, ts: 1 };
    await expect(testeWiederherstellung(einstellung)).rejects.toThrow(/keine Sicherung von Max Butler/);
  });
});

describe('Zeitplan der App', () => {
  let speicher: Map<string, string>;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.resetModules();
    speicher = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => speicher.get(k) ?? null,
      setItem: (k: string, v: string) => void speicher.set(k, v),
      removeItem: (k: string) => void speicher.delete(k),
    });
    vi.stubGlobal('document', { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function start(eingerichtet = true) {
    const hubFake = nachbauHub();
    vi.stubGlobal('fetch', hubFake.fetchFn);
    if (eingerichtet) speicher.set('mb-hub', JSON.stringify(einstellung));
    const modul = await import('./hubStatus.svelte');
    const { db, neu } = await aufgebaut();
    const stop = modul.starteHub(db);
    const vor = async (ms: number) => {
      await vi.advanceTimersByTimeAsync(ms);
      await pause(80);
    };
    return { ...modul, hubFake, db, neu, stop, vor };
  }

  it('nicht eingerichtet: sendet nie etwas', async () => {
    const t = await start(false);
    await t.neu('milch');
    await t.vor(10 * 60_000);
    expect(t.hubFake.st.aufrufe).toHaveLength(0);
    t.stop();
  });

  it('erste Sicherung kurz nach dem Start, danach nur noch bei Änderungen', async () => {
    const t = await start();
    await t.vor(5_000);
    expect(t.hubFake.pushes()).toHaveLength(1);
    expect(t.hub.letzterErfolg).not.toBeNull();
    expect(t.hub.wartetSeit).toBeNull();
    await t.vor(30 * 60_000);
    expect(t.hubFake.pushes()).toHaveLength(1);
    t.stop();
  });

  it('viele Änderungen kurz hintereinander werden ein Stand, gesendet nach einer Minute Ruhe', async () => {
    const t = await start();
    await t.vor(5_000);
    expect(t.hubFake.pushes()).toHaveLength(1);
    await t.neu('milch');
    expect(t.hub.wartetSeit).not.toBeNull();
    await t.vor(30_000);
    await t.neu('brot');
    await t.vor(30_000);
    await t.neu('käse');
    await t.vor(59_000);
    expect(t.hubFake.pushes()).toHaveLength(1);
    await t.vor(1_000);
    expect(t.hubFake.pushes()).toHaveLength(2);
    const s = JSON.parse(String(t.hubFake.pushes()[1]!.payload));
    expect(s.tabellen.artikel).toHaveLength(3);
    expect(t.hub.wartetSeit).toBeNull();
    t.stop();
  });

  it('Netzfehler: Änderung bleibt als wartend, später klappt es', async () => {
    const t = await start();
    await t.vor(5_000);
    t.hubFake.st.modus = 'netz';
    await t.neu('milch');
    const seit = t.hub.wartetSeit;
    await t.vor(60_000);
    expect(t.hub.fehlerCode).toBe('network');
    expect(t.hub.wartetSeit).toBe(seit);
    expect(t.hubStreifen()?.farbe).toBe('gelb');
    t.hubFake.st.modus = 'ok';
    await t.pruefeHub();
    await pause(80);
    expect(t.hub.fehlerCode).toBeNull();
    expect(t.hub.wartetSeit).toBeNull();
    expect(t.hubFake.pushes().length).toBeGreaterThanOrEqual(2);
    t.stop();
  });

  it('falscher Schlüssel: roter Streifen, Änderung bleibt wartend', async () => {
    const t = await start();
    await t.vor(5_000);
    t.hubFake.st.modus = 'auth';
    await t.neu('milch');
    await t.vor(60_000);
    expect(t.hub.fehlerCode).toBe('auth');
    expect(t.hubStreifen()?.farbe).toBe('rot');
    expect(t.hub.wartetSeit).not.toBeNull();
    t.stop();
  });

  it('verdächtiger Stand: nicht übernommen, kein Dauerfeuer, «Trotzdem sichern» übernimmt', async () => {
    const t = await start();
    await t.vor(5_000);
    t.hubFake.st.modus = 'verdacht';
    await t.neu('milch');
    await t.vor(60_000);
    expect(t.hub.quarantaene).toBe(true);
    expect(t.hubStreifen()?.farbe).toBe('rot');
    const n = t.hubFake.pushes().length;
    await t.pruefeHub();
    await t.vor(10 * 60_000);
    expect(t.hubFake.pushes()).toHaveLength(n);
    await t.sichereJetzt({ force: true });
    expect(t.hub.quarantaene).toBe(false);
    expect(t.hubFake.pushes().at(-1)!.force).toBe(true);
    t.stop();
  });

  it('ohne Änderungen nur ein Lebenszeichen, kein neuer Stand', async () => {
    const t = await start();
    await t.vor(5_000);
    expect(t.hubFake.heartbeats()).toHaveLength(0);
    t.hub.letzterHeartbeat = Date.now() - t.HEARTBEAT_MS - 1_000;
    await t.pruefeHub();
    expect(t.hubFake.heartbeats()).toHaveLength(1);
    expect(t.hubFake.pushes()).toHaveLength(1);
    // Direkt danach kein zweites.
    await t.pruefeHub();
    expect(t.hubFake.heartbeats()).toHaveLength(1);
    t.stop();
  });

  it('Zustand überlebt einen Neustart der App, der Schlüssel steht nur im eigenen Eintrag', async () => {
    const t = await start();
    await t.vor(5_000);
    t.hubFake.st.modus = 'netz';
    await t.neu('milch');
    t.stop();
    const zustand = speicher.get('mb-hub-zustand')!;
    expect(JSON.parse(zustand).wartetSeit).not.toBeNull();
    expect(zustand).not.toContain(TOKEN);
    // Aus.
    t.schalteHubAus();
    expect(speicher.has('mb-hub')).toBe(false);
    expect(speicher.has('mb-hub-zustand')).toBe(false);
  });
});
