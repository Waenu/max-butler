import { SICHERUNG_FORMAT, erstelleSicherung, pruefeSicherung, spieleSicherungEin, type Sicherung } from '../backup';
import { ButlerDB } from '../db';
import { hubLatest, hubPush, type HubVerbindung, type PushAntwort } from './hubClient';
import { HUB_APP_NAME, type HubEinstellung } from './hubEinstellung';

export const verbindung = (e: HubEinstellung): HubVerbindung => ({ url: e.url, token: e.token, app: HUB_APP_NAME });

/** Zahl der Artikel ohne gelöschte: damit erkennt das Hub einen Einbruch der Daten. */
export async function zaehleArtikel(db: ButlerDB): Promise<number> {
  return (await db.artikel.toArray()).filter((a) => !a.geloeschtAm).length;
}

/**
 * Schickt die Sicherung (dasselbe Format wie die Sicherungsdatei, ohne Fotos) an das Hub.
 * Der Text ist 1:1 die Datei, die sich mit «Aus Sicherung wiederherstellen» einspielen lässt.
 */
export async function sendeAnHub(db: ButlerDB, e: HubEinstellung, version: string, opt: { force?: boolean; dirtySince?: number | null } = {}): Promise<PushAntwort> {
  const s = await erstelleSicherung(db, version);
  return hubPush(verbindung(e), {
    payload: JSON.stringify(s),
    itemCount: await zaehleArtikel(db),
    appVersion: version,
    schema: SICHERUNG_FORMAT,
    force: opt.force,
    dirtySince: opt.dirtySince ?? null,
  });
}

export interface HubSicherungInfo {
  name: string;
  ts: number;
  sicherung: Sicherung;
}

/** Holt den neuesten guten Stand aus dem Drive und prüft ihn wie eine Sicherungsdatei. Ändert nichts an den Daten. */
export async function holeNeuesteSicherung(e: HubEinstellung): Promise<HubSicherungInfo> {
  const st = await hubLatest(verbindung(e));
  let roh: unknown;
  try {
    roh = JSON.parse(st.payload);
  } catch {
    throw new Error('Der Stand im Drive ist keine gültige Sicherung.');
  }
  return { name: st.name, ts: st.ts, sicherung: pruefeSicherung(roh) };
}

export interface TestErgebnis {
  name: string;
  ts: number;
  artikel: number;
  listen: number;
  zeilen: number;
}

/**
 * Probe-Wiederherstellung: Spielt den neuesten Stand in eine kurzlebige Wegwerf-Datenbank ein und zählt nach.
 * Die echten Daten bleiben unberührt.
 */
export async function testeWiederherstellung(e: HubEinstellung): Promise<TestErgebnis> {
  const info = await holeNeuesteSicherung(e);
  const probe = new ButlerDB('hub-probe-' + crypto.randomUUID());
  try {
    const { zeilen } = await spieleSicherungEin(probe, info.sicherung);
    const artikel = (await probe.artikel.toArray()).filter((a) => !a.geloeschtAm).length;
    const listen = (await probe.listen.toArray()).filter((l) => !l.geloeschtAm).length;
    return { name: info.name, ts: info.ts, artikel, listen, zeilen };
  } finally {
    probe.close();
    await ButlerDB.delete(probe.name);
  }
}
