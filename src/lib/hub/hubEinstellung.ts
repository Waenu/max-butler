import { TESTVERSION } from '../variante';

/**
 * Adresse und Schlüssel des Backup-Hubs. Sie liegen nur im Speicher dieses Geräts (localStorage),
 * nie in der Datenbank, nie in der Sicherung, nie im Protokoll. Die Testversion hat eigene Schlüssel
 * und sendet unter einem eigenen Ordnernamen, damit Testdaten die echte Sicherung nicht berühren.
 */
export const HUB_APP_NAME = TESTVERSION ? 'Max Butler Test' : 'Max Butler';
const KEY_EINSTELLUNG = TESTVERSION ? 'mb-hub-test' : 'mb-hub';
const KEY_ZUSTAND = TESTVERSION ? 'mb-hub-zustand-test' : 'mb-hub-zustand';

export interface HubEinstellung {
  url: string;
  token: string;
}

/** Zustand zwischen zwei App-Starts (kein Geheimnis): letzter Erfolg, ungesicherte Änderungen. */
export interface HubZustand {
  letzterErfolg: string | null;
  /** Seit wann Änderungen ungesichert sind (ms), sonst null. */
  wartetSeit: number | null;
  letzterHeartbeat: number | null;
}
export const LEERER_ZUSTAND: HubZustand = { letzterErfolg: null, wartetSeit: null, letzterHeartbeat: null };

const URL_MUSTER = /^https:\/\/script\.google\.com\/(?:a\/[A-Za-z0-9.-]+\/)?macros\/s\/[A-Za-z0-9_-]+\/exec$/;

/** Prüft die Adresse der Web-App. Gibt sie bereinigt zurück oder null. */
export function normalisiereHubUrl(roh: string): string | null {
  const s = roh.trim();
  return URL_MUSTER.test(s) ? s : null;
}

export function ladeHubEinstellung(): HubEinstellung | null {
  try {
    const j = JSON.parse(localStorage.getItem(KEY_EINSTELLUNG) ?? 'null');
    if (j && typeof j.url === 'string' && typeof j.token === 'string' && j.url && j.token) return { url: j.url, token: j.token };
  } catch {
    /* leer oder kaputt */
  }
  return null;
}
export function speichereHubEinstellung(e: HubEinstellung): void {
  localStorage.setItem(KEY_EINSTELLUNG, JSON.stringify({ url: e.url, token: e.token }));
}
export function loescheHubEinstellung(): void {
  try {
    localStorage.removeItem(KEY_EINSTELLUNG);
    localStorage.removeItem(KEY_ZUSTAND);
  } catch {
    /* nur Komfort */
  }
}

export function ladeHubZustand(): HubZustand {
  try {
    const j = JSON.parse(localStorage.getItem(KEY_ZUSTAND) ?? 'null');
    if (j && typeof j === 'object') {
      return {
        letzterErfolg: typeof j.letzterErfolg === 'string' ? j.letzterErfolg : null,
        wartetSeit: typeof j.wartetSeit === 'number' ? j.wartetSeit : null,
        letzterHeartbeat: typeof j.letzterHeartbeat === 'number' ? j.letzterHeartbeat : null,
      };
    }
  } catch {
    /* leer oder kaputt */
  }
  return { ...LEERER_ZUSTAND };
}
export function speichereHubZustand(z: HubZustand): void {
  try {
    localStorage.setItem(KEY_ZUSTAND, JSON.stringify(z));
  } catch {
    /* nur Komfort */
  }
}
