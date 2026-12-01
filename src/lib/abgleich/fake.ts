import { AbgleichFehler, type Gegenstelle } from './github';

/** Nachbildung der GitHub-Ablage für Tests: gleiche Regeln wie die Contents API (Prüfsumme je Datei, Konflikt bei falscher Prüfsumme). */
export class FakeGegenstelle implements Gegenstelle {
  dateien = new Map<string, { text: string; sha: string }>();
  zaehler = 0;
  /** Beim nächsten Aufruf diesen Fehler werfen (zum Testen von 401, 403, Netz …). */
  fehler: AbgleichFehler | null = null;
  schreibzugriffe = 0;
  /** Einmalig: vor dem nächsten Schreiben ändert ein anderes Gerät die Datei (erzeugt einen Konflikt). */
  vorSchreiben: (() => void) | null = null;

  private pruefeFehler() {
    if (this.fehler) throw this.fehler;
  }
  async pruefe() {
    this.pruefeFehler();
  }
  async liste(ordner: string) {
    this.pruefeFehler();
    const m = new Map<string, string>();
    for (const [pfad, d] of this.dateien) if (pfad.startsWith(ordner + '/')) m.set(pfad.slice(ordner.length + 1), d.sha);
    return m;
  }
  async lies(pfad: string) {
    this.pruefeFehler();
    const d = this.dateien.get(pfad);
    if (!d) throw new AbgleichFehler('nichtGefunden', 'Datei fehlt', 404);
    return d.text;
  }
  async schreibe(pfad: string, text: string, sha: string | null) {
    this.pruefeFehler();
    if (this.vorSchreiben) {
      const f = this.vorSchreiben;
      this.vorSchreiben = null;
      f();
    }
    const alt = this.dateien.get(pfad);
    if ((alt?.sha ?? null) !== sha) throw new AbgleichFehler('konflikt', 'sha passt nicht', 409);
    const neu = `sha${++this.zaehler}`;
    this.dateien.set(pfad, { text, sha: neu });
    this.schreibzugriffe++;
    return neu;
  }
}
