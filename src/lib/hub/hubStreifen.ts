export type HubFarbe = 'gruen' | 'gelb' | 'rot';
export interface HubStreifen {
  farbe: HubFarbe;
  text: string;
}
export interface HubStreifenEingabe {
  eingerichtet: boolean;
  letzterErfolg: string | null;
  /** Seit wann Änderungen ungesichert sind (ms). */
  wartetSeit: number | null;
  fehlerCode: string | null;
  fehlerText: string | null;
  /** Das Hub hat den letzten Stand nicht übernommen (verdächtig). */
  quarantaene: boolean;
  jetzt?: Date;
}

const STUNDE = 3_600_000;

export function wannText(iso: string | null, jetzt: Date): string {
  if (!iso) return 'noch nie';
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return 'noch nie';
  const uhr = t.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
  const tage = Math.floor((jetzt.getTime() - t.getTime()) / 86_400_000);
  const gleicherTag = t.toDateString() === jetzt.toDateString();
  if (gleicherTag) return `heute ${uhr}`;
  if (tage <= 1 && new Date(jetzt.getTime() - 86_400_000).toDateString() === t.toDateString()) return `gestern ${uhr}`;
  return `vor ${Math.max(tage, 2)} Tagen`;
}

/** Wählt Farbe und Text des Streifens zum Backup im Drive. Gibt null zurück, wenn das Hub nicht eingerichtet ist. */
export function waehleHubStreifen(e: HubStreifenEingabe): HubStreifen | null {
  if (!e.eingerichtet) return null;
  const jetzt = e.jetzt ?? new Date();
  const wartetMs = e.wartetSeit === null ? 0 : Math.max(0, jetzt.getTime() - e.wartetSeit);
  if (e.quarantaene) {
    return { farbe: 'rot', text: 'Der letzte Stand wurde nicht übernommen, er sieht verdächtig aus (viel weniger Daten als vorher). Prüfe deine Daten. Stimmt alles, tippe auf «Trotzdem sichern».' };
  }
  if (e.fehlerCode === 'auth' || e.fehlerCode === 'app') {
    return { farbe: 'rot', text: 'Der Hub-Schlüssel oder der App-Name stimmt nicht. Trage den Schlüssel neu ein.' };
  }
  if (e.wartetSeit !== null && wartetMs > 24 * STUNDE) {
    const tage = Math.floor(wartetMs / (24 * STUNDE));
    return { farbe: 'rot', text: `Seit ${tage} ${tage === 1 ? 'Tag' : 'Tagen'} nicht gesichert.${e.fehlerText ? ' ' + e.fehlerText : ''}` };
  }
  if (e.fehlerText) {
    return { farbe: 'gelb', text: `Nicht gesichert: ${e.fehlerText} Die App versucht es später wieder.` };
  }
  if (!e.letzterErfolg) return { farbe: 'gelb', text: 'Noch keine Sicherung im Drive.' };
  if (e.wartetSeit !== null && wartetMs > STUNDE / 2) {
    return { farbe: 'gelb', text: `Änderungen warten seit mehr als 30 Minuten. Letzte Sicherung: ${wannText(e.letzterErfolg, jetzt)}.` };
  }
  return { farbe: 'gruen', text: `Im Drive gesichert: ${wannText(e.letzterErfolg, jetzt)}.${e.wartetSeit !== null ? ' Neue Änderungen werden gleich gesendet.' : ''}` };
}
