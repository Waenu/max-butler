import type { ButlerDB } from '../db';
import { abgleich } from '../abgleich/status.svelte';
import { merkeSicherungJetzt } from '../sicherungHinweis';
import { APP_VERSION } from '../version';
import { HubFehler, hubHeartbeat, hubPing } from './hubClient';
import {
  ladeHubEinstellung,
  ladeHubZustand,
  loescheHubEinstellung,
  speichereHubEinstellung,
  speichereHubZustand,
  type HubEinstellung,
} from './hubEinstellung';
import { sendeAnHub, verbindung } from './hubSicherung';
import { waehleHubStreifen } from './hubStreifen';

/** So lange nach der letzten Änderung wartet die App, bevor sie sendet (viele Tipper werden ein Stand). */
export const RUHE_MS = 60_000;
/** Ohne Änderungen meldet sich die App höchstens so oft beim Hub (Lebenszeichen). */
export const HEARTBEAT_MS = 6 * 3_600_000;
const PRUEFINTERVALL_MS = 5 * 60_000;
const ABGLEICH_WARTEN_MS = 15_000;

const z0 = ladeHubZustand();
export const hub = $state({
  einstellung: ladeHubEinstellung() as HubEinstellung | null,
  laeuft: false,
  letzterErfolg: z0.letzterErfolg as string | null,
  wartetSeit: z0.wartetSeit as number | null,
  letzterHeartbeat: z0.letzterHeartbeat as number | null,
  fehlerCode: null as string | null,
  fehlerText: null as string | null,
  quarantaene: false,
  tick: 0,
  /** Einstellungen sollen beim Öffnen den Reiter «Drive» zeigen (Knopf im Sicherungs-Hinweis). */
  zeigeReiter: false,
});

export const hubStreifen = () =>
  waehleHubStreifen({
    eingerichtet: !!hub.einstellung,
    letzterErfolg: hub.letzterErfolg,
    wartetSeit: hub.wartetSeit,
    fehlerCode: hub.fehlerCode,
    fehlerText: hub.fehlerText,
    quarantaene: hub.quarantaene,
  });

function merkeZustand() {
  speichereHubZustand({ letzterErfolg: hub.letzterErfolg, wartetSeit: hub.wartetSeit, letzterHeartbeat: hub.letzterHeartbeat });
}

const meldungZu = (e: unknown): { code: string; text: string } => {
  if (e instanceof HubFehler) {
    const t: Record<string, string> = {
      network: 'Keine Verbindung zum Hub.',
      auth: 'Der Schlüssel stimmt nicht.',
      app: 'Der App-Name ist beim Hub nicht erlaubt.',
      too_large: 'Der Stand ist zu gross für das Hub.',
      antwort: 'Das Hub antwortet nicht richtig (Zugriff der Bereitstellung auf «Jeder»?).',
    };
    return { code: e.code, text: t[e.code] ?? e.message };
  }
  return { code: 'unknown', text: e instanceof Error ? e.message : 'Unbekannter Fehler.' };
};

/** Prüft Adresse und Schlüssel mit einem Ping. Wirft bei Fehler. Speichert nichts. */
export async function pruefeHubZugang(e: HubEinstellung): Promise<string> {
  const r = await hubPing(verbindung(e));
  return r.version;
}

export function speichereHub(e: HubEinstellung) {
  speichereHubEinstellung(e);
  hub.einstellung = e;
  hub.fehlerCode = null;
  hub.fehlerText = null;
  hub.quarantaene = false;
  hub.tick++;
}

/** Schaltet das Backup im Drive aus und löscht Adresse und Schlüssel von diesem Gerät. Im Drive bleibt alles liegen. */
export function schalteHubAus() {
  loescheHubEinstellung();
  hub.einstellung = null;
  hub.letzterErfolg = null;
  hub.wartetSeit = null;
  hub.letzterHeartbeat = null;
  hub.fehlerCode = null;
  hub.fehlerText = null;
  hub.quarantaene = false;
}

let aktuelleDb: ButlerDB | null = null;
let zaehler = 0;
let timer: ReturnType<typeof setTimeout> | null = null;

/** Sendet jetzt (manuell oder nach Ruhezeit). `force` übernimmt einen verdächtigen Stand bewusst. */
export async function sichereJetzt(opt: { force?: boolean } = {}): Promise<void> {
  const db = aktuelleDb;
  const e = hub.einstellung;
  if (!db || !e || hub.laeuft) return;
  hub.laeuft = true;
  const vorher = zaehler;
  try {
    const wartetSeit = hub.wartetSeit;
    const r = await sendeAnHub(db, e, APP_VERSION, { force: opt.force, dirtySince: wartetSeit });
    hub.fehlerCode = null;
    hub.fehlerText = null;
    if (r.status === 'quarantined') {
      hub.quarantaene = true;
      return;
    }
    hub.quarantaene = false;
    hub.letzterErfolg = new Date().toISOString();
    hub.letzterHeartbeat = Date.now();
    // Kamen während des Sendens neue Änderungen, bleiben sie als wartend markiert.
    if (zaehler === vorher) hub.wartetSeit = null;
    merkeSicherungJetzt();
  } catch (x) {
    const m = meldungZu(x);
    hub.fehlerCode = m.code;
    hub.fehlerText = m.text;
  } finally {
    hub.laeuft = false;
    merkeZustand();
    // Änderungen, die während des Sendens kamen, gehen nach der Ruhezeit hinaus.
    if (zaehler !== vorher && hub.einstellung) planeSenden(RUHE_MS);
  }
}

async function lebenszeichen() {
  const e = hub.einstellung;
  if (!e) return;
  try {
    await hubHeartbeat(verbindung(e), { appVersion: APP_VERSION, dirtySince: hub.wartetSeit });
    hub.letzterHeartbeat = Date.now();
    merkeZustand();
  } catch {
    /* ein verpasstes Lebenszeichen ist nicht schlimm */
  }
}

/** Entscheidet, was jetzt fällig ist: Stand senden, Lebenszeichen senden oder nichts. */
export async function pruefeHub(): Promise<void> {
  if (!hub.einstellung || hub.laeuft || hub.quarantaene) return;
  // Mit eingeschaltetem Abgleich erst senden, wenn er fertig ist (sonst fehlt vielleicht, was vom anderen Gerät kommt).
  if (abgleich.einstellung && (abgleich.laeuft || abgleich.ausstehend)) {
    planeSenden(ABGLEICH_WARTEN_MS);
    return;
  }
  if (hub.wartetSeit !== null || !hub.letzterErfolg) return void (await sichereJetzt());
  if (!hub.letzterHeartbeat || Date.now() - hub.letzterHeartbeat > HEARTBEAT_MS) await lebenszeichen();
}

function planeSenden(ms: number) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void pruefeHub(), ms);
}

/** Startet die Auslöser: Änderung (nach Ruhezeit), App-Start, Rückkehr in die App, Netz zurück, alle 5 Minuten bei offener App. */
export function starteHub(db: ButlerDB): () => void {
  aktuelleDb = db;
  db.beiAenderungHub = () => {
    zaehler++;
    if (!hub.einstellung) return;
    if (hub.wartetSeit === null) hub.wartetSeit = Date.now();
    merkeZustand();
    planeSenden(RUHE_MS);
  };
  const sichtbar = () => document.visibilityState === 'visible' && void pruefeHub();
  const online = () => void pruefeHub();
  document.addEventListener('visibilitychange', sichtbar);
  window.addEventListener('online', online);
  const iv = setInterval(() => document.visibilityState === 'visible' && void pruefeHub(), PRUEFINTERVALL_MS);
  // Kurz nach dem Start, damit die App zuerst fertig lädt.
  planeSenden(5_000);
  return () => {
    document.removeEventListener('visibilitychange', sichtbar);
    window.removeEventListener('online', online);
    clearInterval(iv);
    if (timer) clearTimeout(timer);
    db.beiAenderungHub = null;
    aktuelleDb = null;
  };
}
