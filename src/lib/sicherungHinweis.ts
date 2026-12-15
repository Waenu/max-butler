import { erstelleSicherung, sicherungsDateiname } from './backup';
import type { ButlerDB } from './db';

/** Wie oft die App an eine Sicherung erinnert (Tage) und wie lange ein Abgleich höchstens her sein darf, damit er als Kopie gilt. */
export const SICHERUNG_TAGE = 7;
export const ABGLEICH_TAGE = 2;
const KEY_SICHERUNG = 'mb-letzte-sicherung';
const KEY_SPAETER = 'mb-sicherung-spaeter';

const tageSeit = (iso: string | null, jetzt: Date): number | null => {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : (jetzt.getTime() - t) / 86_400_000;
};

export interface HinweisEingabe {
  hatDaten: boolean;
  /** Abgleich mit GitHub eingerichtet und mit den Daten verbunden. */
  verbunden: boolean;
  letzterAbgleich: string | null;
  letzteSicherung: string | null;
  /** Nicht vor diesem Zeitpunkt erneut zeigen (Tipp auf «Später»). */
  spaeterBis: string | null;
  jetzt?: Date;
}

/**
 * Erinnerung, wenn die Daten nur auf diesem Gerät liegen: Weder ein frischer Abgleich (höchstens 2 Tage) noch eine Sicherung (höchstens 7 Tage).
 * Gibt den Text zurück oder null, wenn alles gedeckt ist (oder noch keine Daten da sind).
 */
export function sicherungsHinweis(e: HinweisEingabe): string | null {
  const jetzt = e.jetzt ?? new Date();
  if (!e.hatDaten) return null;
  if (e.spaeterBis && new Date(e.spaeterBis).getTime() > jetzt.getTime()) return null;
  const sicherung = tageSeit(e.letzteSicherung, jetzt);
  if (sicherung !== null && sicherung <= SICHERUNG_TAGE) return null;
  const wann = sicherung === null ? 'noch nie' : `vor ${Math.floor(sicherung)} ${Math.floor(sicherung) === 1 ? 'Tag' : 'Tagen'}`;
  const abgleich = e.verbunden ? tageSeit(e.letzterAbgleich, jetzt) : null;
  // Mit frischem Abgleich liegt eine Kopie auf GitHub, aber der Abgleich kopiert auch Fehler und Löschungen. Die Sicherungsdatei schützt davor.
  if (abgleich !== null && abgleich <= ABGLEICH_TAGE) return `Zeit für die wöchentliche Sicherung. Der Abgleich ist eine Kopie und schützt nicht vor Fehlern oder Löschungen. Letzte Sicherung: ${wann}.`;
  return `Deine Daten liegen nur auf diesem Gerät. Wenn der Browser die Websitedaten löscht, sind sie weg. Letzte Sicherung: ${wann}.`;
}

/** Merkt sich, dass jetzt eine Sicherung gemacht wurde (Datei oder Hub). Der Wochenhinweis zählt beides. */
export function merkeSicherungJetzt(jetzt: Date = new Date()): void {
  try {
    localStorage.setItem(KEY_SICHERUNG, jetzt.toISOString());
  } catch {
    /* nur Erinnerung */
  }
}

export function ladeLetzteSicherung(): string | null {
  try {
    return localStorage.getItem(KEY_SICHERUNG);
  } catch {
    return null;
  }
}
export function ladeSpaeter(): string | null {
  try {
    return localStorage.getItem(KEY_SPAETER);
  } catch {
    return null;
  }
}
export function vertageHinweis(tage = 1, jetzt = new Date()): string {
  const bis = new Date(jetzt.getTime() + tage * 86_400_000).toISOString();
  try {
    localStorage.setItem(KEY_SPAETER, bis);
  } catch {
    /* nur Komfort */
  }
  return bis;
}

/**
 * So lange bleibt die Download-Adresse der Sicherungsdatei gültig. Mit 1 Sekunde brach der Download
 * auf dem Handy ab und es entstanden 0-Byte-Dateien (der Browser liest die Datei erst nach dem Klick).
 */
export const FREIGABE_MS = 120_000;

/** Lädt die Sicherung als Datei herunter (im Ordner «Downloads») und merkt sich den Zeitpunkt. */
export async function ladeSicherungHerunter(db: ButlerDB, version: string): Promise<void> {
  const s = await erstelleSicherung(db, version);
  const blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = sicherungsDateiname();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), FREIGABE_MS);
  try {
    localStorage.setItem(KEY_SICHERUNG, new Date().toISOString());
  } catch {
    /* nur Erinnerung */
  }
}
