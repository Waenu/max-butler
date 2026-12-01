import { nachBase64 } from './kern';

export type FehlerArt = 'token' | 'rechte' | 'limit' | 'nichtGefunden' | 'konflikt' | 'netz' | 'andere';

/** Fehler des Abgleichs mit einer verständlichen Meldung. `art` steuert die Anzeige (zum Beispiel roter Streifen bei «token»). */
export class AbgleichFehler extends Error {
  constructor(
    public readonly art: FehlerArt,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'AbgleichFehler';
  }
}

/** Was der Abgleich von der Gegenstelle braucht. Echt ist es GitHub, in den Tests eine Nachbildung. */
export interface Gegenstelle {
  /** Prüft Token und Repo. Wirft einen AbgleichFehler. */
  pruefe(): Promise<void>;
  /** Dateien eines Ordners mit ihrer Prüfsumme (sha). Ein fehlender Ordner ist leer. */
  liste(ordner: string): Promise<Map<string, string>>;
  lies(pfad: string): Promise<string>;
  /** Schreibt eine Datei. `sha` ist die bekannte Prüfsumme (null für eine neue Datei). Gibt die neue Prüfsumme zurück. */
  schreibe(pfad: string, text: string, sha: string | null, nachricht: string): Promise<string>;
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

/** Die GitHub-Schnittstelle (Contents API) für ein privates Daten-Repo, mit einem Token nur für dieses Repo. */
export class GitHubGegenstelle implements Gegenstelle {
  constructor(
    private readonly repo: string,
    private readonly token: string,
    private readonly fetchFn: FetchFn = (url, init) => fetch(url, init),
  ) {}

  private url(pfad = ''): string {
    const sauber = pfad.split('/').map(encodeURIComponent).join('/');
    return `https://api.github.com/repos/${this.repo}${pfad ? '/contents/' + sauber : ''}`;
  }

  private kopf(accept = 'application/vnd.github+json'): Record<string, string> {
    return { Accept: accept, Authorization: `Bearer ${this.token}` };
  }

  private async anfrage(url: string, init: RequestInit): Promise<Response> {
    try {
      return await this.fetchFn(url, init);
    } catch {
      throw new AbgleichFehler('netz', 'Keine Verbindung zu GitHub.');
    }
  }

  /** Übersetzt eine Fehlerantwort. */
  private async fehler(r: Response): Promise<AbgleichFehler> {
    let text = '';
    try {
      text = ((await r.json()) as { message?: string }).message ?? '';
    } catch {
      /* keine Meldung */
    }
    if (r.status === 401) return new AbgleichFehler('token', 'Der Token ist abgelaufen, gelöscht oder falsch.', 401);
    if (r.status === 403) {
      const limit = r.headers.get('x-ratelimit-remaining') === '0' || /rate limit/i.test(text);
      return limit
        ? new AbgleichFehler('limit', 'GitHub hat das Anfragelimit erreicht. Später nochmals versuchen.', 403)
        : new AbgleichFehler('rechte', 'Dem Token fehlen die Rechte (Contents: Read and write).', 403);
    }
    if (r.status === 404) return new AbgleichFehler('nichtGefunden', 'Repo nicht gefunden: Name falsch oder der Token hat keinen Zugriff auf dieses Repo.', 404);
    if (r.status === 409 || (r.status === 422 && /sha/i.test(text))) return new AbgleichFehler('konflikt', 'Gleichzeitig vom anderen Gerät geändert.', r.status);
    return new AbgleichFehler('andere', `GitHub antwortet mit ${r.status}${text ? ': ' + text : ''}.`, r.status);
  }

  async pruefe(): Promise<void> {
    const r = await this.anfrage(this.url(), { headers: this.kopf() });
    if (!r.ok) throw await this.fehler(r);
  }

  async liste(ordner: string): Promise<Map<string, string>> {
    const r = await this.anfrage(this.url(ordner), { headers: this.kopf() });
    if (r.status === 404) {
      // Ein fehlender Ordner ist normal (noch nichts hochgeladen), ein fehlendes Repo nicht.
      const repo = await this.anfrage(this.url(), { headers: this.kopf() });
      if (!repo.ok) throw await this.fehler(repo);
      return new Map();
    }
    if (!r.ok) throw await this.fehler(r);
    const eintraege = (await r.json()) as { name: string; sha: string; type: string }[];
    return new Map(eintraege.filter((e) => e.type === 'file').map((e) => [e.name, e.sha]));
  }

  async lies(pfad: string): Promise<string> {
    const r = await this.anfrage(this.url(pfad), { headers: this.kopf('application/vnd.github.raw+json') });
    if (!r.ok) throw await this.fehler(r);
    return r.text();
  }

  async schreibe(pfad: string, text: string, sha: string | null, nachricht: string): Promise<string> {
    const r = await this.anfrage(this.url(pfad), {
      method: 'PUT',
      headers: { ...this.kopf(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: nachricht, content: nachBase64(text), ...(sha ? { sha } : {}) }),
    });
    if (!r.ok) throw await this.fehler(r);
    return ((await r.json()) as { content: { sha: string } }).content.sha;
  }
}
