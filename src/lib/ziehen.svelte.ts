/**
 * Halten und Ziehen für Listen von Elementen (Kategorien, Läden).
 * 1 Sekunde halten hebt das Element an. Loslassen ohne Bewegung ruft `onHalten`, Ziehen verschiebt:
 * ein Platzhalter hält den Platz, die Nachbarn weichen aus, sobald etwa ein Drittel überdeckt ist.
 * Verschoben wird nur innerhalb derselben Gruppe (Attribut `data-gruppe` am Element).
 *
 * Die Elemente müssen `data-id` und `data-gruppe` haben und per CSS `order` bekommen (`platz(id)`).
 */
export interface ZiehenOptionen {
  /** CSS-Selektor der Elemente dieser Liste. */
  elemente: string;
  /** Alle Ids in der aktuellen Reihenfolge. */
  ids: () => string[];
  /** Neue Reihenfolge aller Ids, nach dem Loslassen. */
  onAbsetzen: (ids: string[]) => void;
  /** Gehalten und losgelassen, ohne zu ziehen. */
  onHalten: (id: string) => void;
  dauerMs?: number;
}

export class Ziehen {
  gehobenId = $state<string | null>(null);
  vorschau = $state<string[] | null>(null);
  schwebe = $state({ x: 0, y: 0, w: 0, h: 0 });

  private opt: ZiehenOptionen;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private schluckeKlick = false;
  private start = { x: 0, y: 0 };
  private griff = { x: 0, y: 0 };
  private bewegt = false;
  private gemiedenId: string | null = null;
  private gruppe = '';

  constructor(opt: ZiehenOptionen) {
    this.opt = opt;
  }

  /** Reihenfolge, wie sie gerade angezeigt wird (während des Ziehens die Vorschau). */
  reihenfolge = (): string[] => this.vorschau ?? this.opt.ids();
  platz = (id: string): number => this.reihenfolge().indexOf(id);

  /** Inline-Stil für das gehobene Element, sonst nur die Reihenfolge. */
  stil = (id: string): string =>
    `order:${this.platz(id)};` +
    (this.gehobenId === id ? `position:fixed;left:${this.schwebe.x}px;top:${this.schwebe.y}px;width:${this.schwebe.w}px;height:${this.schwebe.h}px;margin:0;z-index:60;` : '');

  private sperreScrollen = (e: TouchEvent) => {
    if (this.gehobenId && e.cancelable) e.preventDefault();
  };

  private aufraeumen() {
    window.removeEventListener('touchmove', this.sperreScrollen);
    clearTimeout(this.timer);
    this.gehobenId = null;
    this.vorschau = null;
    this.gemiedenId = null;
  }

  beginn = (e: PointerEvent, id: string) => {
    this.schluckeKlick = false;
    this.bewegt = false;
    this.start = { x: e.clientX, y: e.clientY };
    clearTimeout(this.timer);
    // Vor dem ersten Berühren anmelden, sonst darf der Browser das Scrollen nicht mehr stoppen.
    window.addEventListener('touchmove', this.sperreScrollen, { passive: false });
    const el = e.currentTarget as HTMLElement;
    // Das bewegte Element ist das, was `data-id` trägt (kann ein Elternelement des berührten Knopfes sein).
    const host = el.closest<HTMLElement>('[data-id]') ?? el;
    const pid = e.pointerId;
    this.timer = setTimeout(() => {
      const r = host.getBoundingClientRect();
      this.griff = { x: this.start.x - r.left, y: this.start.y - r.top };
      this.schwebe = { x: r.left, y: r.top, w: r.width, h: r.height };
      this.gruppe = host.dataset.gruppe ?? '';
      this.vorschau = [...this.opt.ids()];
      this.gehobenId = id;
      this.schluckeKlick = true;
      navigator.vibrate?.(30);
      try {
        el.setPointerCapture(pid);
      } catch {
        /* nicht kritisch */
      }
    }, this.opt.dauerMs ?? 1000);
  };

  bewegen = (e: PointerEvent) => {
    const mx = e.clientX - this.start.x;
    const my = e.clientY - this.start.y;
    if (!this.gehobenId) {
      if (Math.abs(mx) > 10 || Math.abs(my) > 10) {
        clearTimeout(this.timer);
        window.removeEventListener('touchmove', this.sperreScrollen);
      }
      return;
    }
    if (Math.abs(mx) > 12 || Math.abs(my) > 12) this.bewegt = true;
    this.schwebe = { ...this.schwebe, x: e.clientX - this.griff.x, y: e.clientY - this.griff.y };
    let bestId: string | null = null;
    let bestAnteil = 0;
    const s = this.schwebe;
    for (const el of document.querySelectorAll<HTMLElement>(this.opt.elemente)) {
      const id = el.dataset.id as string;
      if (id === this.gehobenId || (el.dataset.gruppe ?? '') !== this.gruppe) continue;
      const r = el.getBoundingClientRect();
      const bx = Math.max(0, Math.min(s.x + s.w, r.right) - Math.max(s.x, r.left));
      const by = Math.max(0, Math.min(s.y + s.h, r.bottom) - Math.max(s.y, r.top));
      // Anteil der Überdeckung, gemessen am kleineren der beiden Elemente (ein kleiner Kopf kann auch ein hohes Ziel treffen).
      const anteil = (bx * by) / Math.min(r.width * r.height, s.w * s.h);
      if (id === this.gemiedenId && anteil < 0.15) this.gemiedenId = null;
      // Das eben verdrängte Element springt nicht gleich zurück, sondern erst bei deutlicher Überdeckung.
      const schwelle = id === this.gemiedenId ? 0.66 : 1 / 3;
      if (anteil >= schwelle && anteil > bestAnteil) {
        bestAnteil = anteil;
        bestId = id;
      }
    }
    if (bestId && this.vorschau) {
      const ids = this.vorschau.filter((x) => x !== this.gehobenId);
      ids.splice(this.vorschau.indexOf(bestId), 0, this.gehobenId);
      this.vorschau = ids;
      this.gemiedenId = bestId;
    }
  };

  private absetzen() {
    const id = this.gehobenId;
    const neu = this.vorschau;
    const alt = this.opt.ids();
    this.aufraeumen();
    if (!id || !neu) return;
    if (neu.join() !== alt.join()) this.opt.onAbsetzen(neu);
    else if (!this.bewegt) this.opt.onHalten(id);
    // Der Klick nach dem Loslassen kommt sofort; danach darf wieder normal getippt werden.
    setTimeout(() => (this.schluckeKlick = false), 50);
  }

  ende = () => {
    if (this.gehobenId) this.absetzen();
    else this.aufraeumen();
  };
  /** Nimmt der Browser die Berührung doch an sich, gilt die bisherige Vorschau als abgesetzt. */
  abbruch = () => this.ende();
  verlassen = () => {
    if (!this.gehobenId) clearTimeout(this.timer);
  };

  /** Für `onclick`: schluckt den Klick nach einem langen Druck, sonst ruft `aktion`. */
  klick = (aktion: () => void) => {
    if (this.schluckeKlick) {
      this.schluckeKlick = false;
      return;
    }
    aktion();
  };
}
