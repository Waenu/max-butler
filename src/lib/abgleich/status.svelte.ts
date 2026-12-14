import type { ButlerDB } from '../db';
import { gleicheAb, uebernehmeVonGegenstelle } from './engine';
import { ladeEinstellung, LETZTE_KEY, speichereEinstellung, type AbgleichEinstellung } from './einstellung';
import { AbgleichFehler, GitHubGegenstelle, type Gegenstelle } from './github';
import { tageBisAblauf, textZuTabelle } from './kern';

export type Farbe = 'gruen' | 'gelb' | 'rot';
export interface StreifenInfo {
  farbe: Farbe;
  text: string;
  /** Knopf «Token erneuern» anzeigen. */
  erneuern: boolean;
}

export const VORWARNTAGE = 14;
/** Ist der letzte erfolgreiche Abgleich länger her, warnt der Streifen (die App gleicht sonst bei jedem Öffnen ab). */
export const STALE_TAGE = 2;
const INTERVALL_MS = 30_000;
const WARTEZEIT_MS = 4_000;

/** Reine Auswahl der Anzeige aus dem Zustand. Ohne Einrichtung gibt es keinen Streifen. */
export function waehleStreifen(a: {
  eingerichtet: boolean;
  verbunden?: boolean;
  fehler: AbgleichFehler | null;
  ablauf: string;
  letzte: string | null;
  ausstehend: boolean;
  jetzt?: Date;
}): StreifenInfo | null {
  if (!a.eingerichtet) return null;
  if (a.verbunden === false && !a.fehler) {
    return { farbe: 'gelb', text: 'Dieses Gerät ist noch nicht verbunden. Tippe hier und wähle, wie die Daten von GitHub dazukommen.', erneuern: false };
  }
  const tage = tageBisAblauf(a.ablauf, a.jetzt);
  if (a.fehler?.art === 'token' || (tage !== null && tage < 0)) {
    return { farbe: 'rot', text: 'Der Abgleich ist gestoppt: Dein Token ist abgelaufen. Tippe hier, um ihn zu erneuern.', erneuern: true };
  }
  if (a.fehler?.art === 'rechte') return { farbe: 'rot', text: 'Der Abgleich ist gestoppt: Dem Token fehlen die Rechte (Contents: Read and write).', erneuern: true };
  if (a.fehler?.art === 'nichtGefunden') return { farbe: 'rot', text: 'Der Abgleich ist gestoppt: Das Repo wurde nicht gefunden (Name oder Zugriff des Tokens prüfen).', erneuern: true };
  if (a.fehler) {
    const text = a.fehler.art === 'netz' ? 'Keine Verbindung. Änderungen warten und werden später gesendet.' : a.fehler.message;
    return { farbe: 'gelb', text, erneuern: false };
  }
  if (tage !== null && tage <= VORWARNTAGE) {
    return { farbe: 'gelb', text: `Dein Token läuft in ${tage} ${tage === 1 ? 'Tag' : 'Tagen'} ab.`, erneuern: true };
  }
  if (!a.ablauf) return { farbe: 'gelb', text: 'Trage das Ablaufdatum des Tokens ein, damit die App dich rechtzeitig warnt.', erneuern: true };
  if (a.letzte) {
    const alt = ((a.jetzt ?? new Date()).getTime() - new Date(a.letzte).getTime()) / 86_400_000;
    if (alt > STALE_TAGE) {
      const t = Math.floor(alt);
      return { farbe: 'gelb', text: `Der letzte Abgleich war vor ${t} Tagen. Prüfe die Verbindung und das Token, sonst gehen neue Änderungen bei einem Datenverlust verloren.`, erneuern: false };
    }
  }
  if (a.ausstehend) return { farbe: 'gruen', text: 'Änderungen warten auf die Übertragung.', erneuern: false };
  return { farbe: 'gruen', text: a.letzte ? `Abgeglichen: ${zeitText(a.letzte)}` : 'Eingerichtet, noch nicht abgeglichen.', erneuern: false };
}

export function zeitText(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('de-CH', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
}

class AbgleichZustand {
  einstellung = $state<AbgleichEinstellung | null>(null);
  fehler = $state<AbgleichFehler | null>(null);
  letzte = $state<string | null>(null);
  ausstehend = $state(false);
  laeuft = $state(false);
  tick = $state(0);
  /** Einstellungen sollen beim Öffnen den Reiter «Abgleich» zeigen (Tipp auf den Streifen). */
  zeigeReiter = $state(false);

  get streifen(): StreifenInfo | null {
    // `tick` hält die Tage-Anzeige beim Wiederkehren aktuell.
    void this.tick;
    return waehleStreifen({
      eingerichtet: !!this.einstellung,
      verbunden: this.einstellung?.verbunden,
      fehler: this.fehler,
      ablauf: this.einstellung?.ablauf ?? '',
      letzte: this.letzte,
      ausstehend: this.ausstehend,
    });
  }
}

export const abgleich = new AbgleichZustand();

let aktuelleDb: ButlerDB | null = null;
let nachGeholt: (() => void) | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let gegenstelleFabrik: (e: AbgleichEinstellung) => Gegenstelle = (e) => new GitHubGegenstelle(e.repo, e.token);

/** Für Tests: Gegenstelle austauschen. */
export function setzeGegenstelleFabrik(f: (e: AbgleichEinstellung) => Gegenstelle) {
  gegenstelleFabrik = f;
}

export function ladeZustand() {
  abgleich.einstellung = ladeEinstellung();
  try {
    abgleich.letzte = localStorage.getItem(LETZTE_KEY);
  } catch {
    abgleich.letzte = null;
  }
}

function merkeLetzte(iso: string) {
  abgleich.letzte = iso;
  try {
    localStorage.setItem(LETZTE_KEY, iso);
  } catch {
    /* nur Anzeige */
  }
}

/** Ein Abgleich, nie zwei gleichzeitig. Wirft nie: Fehler landen im Zustand, die App arbeitet lokal weiter. */
export async function gleicheJetzt(): Promise<void> {
  const e = abgleich.einstellung;
  if (!aktuelleDb || !e || !e.verbunden || abgleich.laeuft) return;
  abgleich.laeuft = true;
  try {
    const g = gegenstelleFabrik(e);
    const r = await gleicheAb(aktuelleDb, g);
    abgleich.fehler = null;
    abgleich.ausstehend = false;
    merkeLetzte(new Date().toISOString());
    if (r.geholt > 0) nachGeholt?.();
  } catch (x) {
    abgleich.fehler = x instanceof AbgleichFehler ? x : new AbgleichFehler('andere', x instanceof Error ? x.message : 'Unbekannter Fehler beim Abgleich.');
  } finally {
    abgleich.laeuft = false;
    abgleich.tick++;
  }
}

/** Zweites Gerät: lokale Daten durch den Stand von GitHub ersetzen. */
export async function uebernehmeJetzt(): Promise<number> {
  const e = abgleich.einstellung;
  if (!aktuelleDb || !e) throw new AbgleichFehler('andere', 'Der Abgleich ist nicht eingerichtet.');
  abgleich.laeuft = true;
  try {
    const n = await uebernehmeVonGegenstelle(aktuelleDb, gegenstelleFabrik(e));
    markiereVerbunden(e);
    abgleich.fehler = null;
    abgleich.ausstehend = false;
    merkeLetzte(new Date().toISOString());
    nachGeholt?.();
    return n;
  } catch (x) {
    abgleich.fehler = x instanceof AbgleichFehler ? x : null;
    throw x;
  } finally {
    abgleich.laeuft = false;
  }
}

function markiereVerbunden(e: AbgleichEinstellung) {
  const neu = { ...e, verbunden: true };
  speichereEinstellung(neu);
  abgleich.einstellung = neu;
}

/** Verbindet dieses Gerät und führt beide Seiten zusammen (nichts wird ersetzt). */
export async function verbindeZusammenfuehren(): Promise<void> {
  const e = abgleich.einstellung;
  if (!e) return;
  markiereVerbunden(e);
  await gleicheJetzt();
}

/** Zahlen für die Entscheidung beim Verbinden: Artikel und Läden auf GitHub und auf diesem Gerät (ohne gelöschte). */
export async function vergleichsZahlen(e: AbgleichEinstellung, db: ButlerDB | null = aktuelleDb): Promise<{ githubArtikel: number; githubLaeden: number; lokalArtikel: number; lokalLaeden: number }> {
  const g = gegenstelleFabrik(e);
  const vorhanden = await g.liste('daten');
  const zaehle = async (name: string) =>
    vorhanden.has(`${name}.json`) ? textZuTabelle(await g.lies(`daten/${name}.json`)).filter((z) => !(z as { geloeschtAm?: string | null }).geloeschtAm).length : 0;
  const lokal = async (t: 'artikel' | 'listen') => (db ? (await db.table(t).toArray()).filter((z: { geloeschtAm?: string | null }) => !z.geloeschtAm).length : 0);
  return { githubArtikel: await zaehle('artikel'), githubLaeden: await zaehle('listen'), lokalArtikel: await lokal('artikel'), lokalLaeden: await lokal('listen') };
}

/** Liegen auf GitHub schon Daten? */
export async function hatDatenAufGitHub(e: AbgleichEinstellung): Promise<boolean> {
  return (await gegenstelleFabrik(e).liste('daten')).size > 0;
}

/** Prüft Token und Repo mit einer billigen Leseanfrage. Wirft einen AbgleichFehler. */
export async function pruefeZugang(e: AbgleichEinstellung): Promise<void> {
  await gegenstelleFabrik(e).pruefe();
}

function geplant() {
  if (!abgleich.einstellung) return;
  abgleich.ausstehend = true;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void gleicheJetzt(), WARTEZEIT_MS);
}

/** Startet die Auslöser: App-Start, Rückkehr in die App, Netz zurück, alle 30 s bei offener App, nach Änderungen. */
export function starteAbgleich(db: ButlerDB, beiGeholt: () => void): () => void {
  aktuelleDb = db;
  nachGeholt = beiGeholt;
  ladeZustand();
  db.beiAenderung = geplant;
  const sichtbar = () => {
    if (document.visibilityState === 'visible') {
      abgleich.tick++;
      void gleicheJetzt();
    }
  };
  const online = () => void gleicheJetzt();
  document.addEventListener('visibilitychange', sichtbar);
  window.addEventListener('online', online);
  const iv = setInterval(() => document.visibilityState === 'visible' && void gleicheJetzt(), INTERVALL_MS);
  void gleicheJetzt();
  return () => {
    document.removeEventListener('visibilitychange', sichtbar);
    window.removeEventListener('online', online);
    clearInterval(iv);
    if (timer) clearTimeout(timer);
    db.beiAenderung = null;
    aktuelleDb = null;
  };
}
