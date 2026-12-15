/**
 * Backup-Hub Client 0.3.0.0, Protokoll v1 (siehe docs/STANDARD.md).
 * Ohne Abhängigkeiten, läuft im Browser und in Node. Für Apps mit eigener Oberfläche und eigenem Sicherungsformat
 * (Max Butler, Karten Butler): Die App liefert den fertigen Text ihrer Sicherung als `payload`.
 * Der Schlüssel (`token`) gehört nur in den Speicher des Geräts, nie in den Code, ins Repo oder ins Backup.
 */

export interface HubVerbindung {
  /** Adresse der Web-App, endet auf /exec */
  url: string;
  token: string;
  /** Fester App-Name, bestimmt den Ordner im Drive (Buchstaben, Ziffern, Leerzeichen, _ und -). */
  app: string;
  /** Zeitlimit je Aufruf in Millisekunden (Vorgabe 20000). */
  zeitlimitMs?: number;
}

export type HubFehlerCode =
  | 'network' | 'auth' | 'app' | 'payload' | 'checksum' | 'json' | 'too_large' | 'none' | 'server' | 'bad_request' | 'unknown_action' | 'antwort';

export class HubFehler extends Error {
  code: HubFehlerCode | string;
  constructor(code: HubFehlerCode | string, message: string) {
    super(message);
    this.name = 'HubFehler';
    this.code = code;
  }
}

export interface PushOptionen {
  /** Fertiger JSON-Text der Sicherung (genau so, wie er im Drive liegen soll). */
  payload: string;
  /** Zahl der Hauptdatensätze. Pflicht bei verschlüsselten Sicherungen, damit das Hub einen Einbruch erkennt. */
  itemCount?: number | null;
  appVersion?: string;
  schema?: number;
  /** Nach einer Quarantäne bewusst übernehmen. */
  force?: boolean;
  /** Seit wann ungesicherte Änderungen vorliegen (ms), für die Überfällig-Prüfung des Hubs. */
  dirtySince?: number | null;
}
export interface PushAntwort {
  status: 'saved' | 'unchanged' | 'quarantined';
  file?: string;
  at?: number;
  size?: number;
  reason?: string;
  repeat?: boolean;
}
export interface HubStand {
  name: string;
  ts: number;
  payload: string;
  size: number;
}
export interface HubDatei {
  name: string;
  ts: number;
  size: number;
  suspicious: boolean;
}

/** SHA-256 als Hex-Text (Prüfsumme, die das Hub gegenprüft). */
export async function sha256Hex(text: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
}

async function aufruf(v: HubVerbindung, action: string, extra: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), v.zeitlimitMs ?? 20000);
  let text: string;
  try {
    // Ohne eigene Kopfzeilen: so bleibt es eine einfache Anfrage ohne Vorabprüfung (wichtig für Google Apps Script).
    const r = await fetch(v.url, { method: 'POST', body: JSON.stringify({ token: v.token, action, app: v.app, ...extra }), signal: ctrl.signal });
    text = await r.text();
  } catch (e) {
    throw new HubFehler('network', (e as Error)?.name === 'AbortError' ? 'Zeitüberschreitung' : 'Keine Verbindung zum Hub');
  } finally {
    clearTimeout(timer);
  }
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new HubFehler('antwort', 'Antwort des Hubs nicht lesbar (Zugriff der Bereitstellung auf «Jeder» gestellt?)');
  }
  if (j.ok !== true) throw new HubFehler(String(j.error ?? 'server'), String(j.message ?? j.error ?? 'Fehler des Hubs'));
  return j;
}

export async function hubPing(v: HubVerbindung): Promise<{ version: string; time: number }> {
  const j = await aufruf(v, 'ping');
  return { version: String(j.version), time: Number(j.time) };
}

export async function hubPush(v: HubVerbindung, o: PushOptionen): Promise<PushAntwort> {
  const j = await aufruf(v, 'push', {
    payload: o.payload,
    sha256: await sha256Hex(o.payload),
    itemCount: o.itemCount ?? null,
    appVersion: o.appVersion,
    schema: o.schema,
    force: !!o.force,
    dirtySince: o.dirtySince ?? null,
  });
  return j as unknown as PushAntwort;
}

export async function hubHeartbeat(v: HubVerbindung, o: { appVersion?: string; dirtySince?: number | null } = {}): Promise<void> {
  await aufruf(v, 'heartbeat', { appVersion: o.appVersion, dirtySince: o.dirtySince ?? null });
}

async function stand(j: Record<string, unknown>): Promise<HubStand> {
  const payload = String(j.payload ?? '');
  const soll = String(j.sha256 ?? '');
  if (soll && (await sha256Hex(payload)) !== soll) throw new HubFehler('checksum', 'Prüfsumme stimmt nicht, Datei beschädigt');
  return { name: String(j.name), ts: Number(j.ts), payload, size: payload.length };
}

/** Neuester guter Stand (nie ein verdächtiger). Wirft `none`, wenn noch nichts da ist. */
export async function hubLatest(v: HubVerbindung): Promise<HubStand> {
  return stand(await aufruf(v, 'latest'));
}
export async function hubHole(v: HubVerbindung, name: string): Promise<HubStand> {
  return stand(await aufruf(v, 'get', { name }));
}
export async function hubListe(v: HubVerbindung): Promise<HubDatei[]> {
  const j = await aufruf(v, 'list');
  return (j.files as HubDatei[]) ?? [];
}
