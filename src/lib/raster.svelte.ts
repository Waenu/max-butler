import { verschiebePlatz, type Plaetze } from './plaetze';

/**
 * Halten und Ziehen für Knöpfe auf festen Plätzen (Knopfzeilen). Etwa 0,6 Sekunden halten hebt den Knopf an, die leeren Plätze zeigen sich;
 * Loslassen auf einem leeren Platz setzt ihn dorthin, auf einem Knopf tauscht die beiden. Ein Tipp ohne Halten bleibt ein Tipp.
 *
 * Die Plätze sind Elemente mit `data-platz="<Nummer>"`; das Element des Knopfes folgt dem Finger (`stil`).
 */
export interface RasterOptionen {
  /** CSS-Selektor der Plätze (Zellen). */
  zellen: string;
  plaetze: () => Plaetze;
  onAbsetzen: (neu: Plaetze) => void;
  dauerMs?: number;
}

export class RasterZiehen {
  gehobenId = $state<string | null>(null);
  ziel = $state<number | null>(null);
  schwebe = $state({ x: 0, y: 0, w: 0, h: 0 });

  private opt: RasterOptionen;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private schluckeKlick = false;
  private start = { x: 0, y: 0 };
  private griff = { x: 0, y: 0 };

  constructor(opt: RasterOptionen) {
    this.opt = opt;
  }

  /** Inline-Stil des Knopfes: beim Ziehen frei beweglich über allem. */
  stil = (id: string): string =>
    this.gehobenId === id ? `position:fixed;left:${this.schwebe.x}px;top:${this.schwebe.y}px;width:${this.schwebe.w}px;height:${this.schwebe.h}px;margin:0;z-index:60;` : '';

  private sperreScrollen = (e: TouchEvent) => {
    if (this.gehobenId && e.cancelable) e.preventDefault();
  };

  private aufraeumen() {
    window.removeEventListener('touchmove', this.sperreScrollen);
    clearTimeout(this.timer);
    this.gehobenId = null;
    this.ziel = null;
  }

  beginn = (e: PointerEvent, id: string) => {
    this.schluckeKlick = false;
    this.start = { x: e.clientX, y: e.clientY };
    clearTimeout(this.timer);
    window.addEventListener('touchmove', this.sperreScrollen, { passive: false });
    const el = e.currentTarget as HTMLElement;
    const pid = e.pointerId;
    this.timer = setTimeout(() => {
      const r = el.getBoundingClientRect();
      this.griff = { x: this.start.x - r.left, y: this.start.y - r.top };
      this.schwebe = { x: r.left, y: r.top, w: r.width, h: r.height };
      this.gehobenId = id;
      this.ziel = this.opt.plaetze().indexOf(id);
      this.schluckeKlick = true;
      navigator.vibrate?.(30);
      try {
        el.setPointerCapture(pid);
      } catch {
        /* nicht kritisch */
      }
    }, this.opt.dauerMs ?? 600);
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
    this.schwebe = { ...this.schwebe, x: e.clientX - this.griff.x, y: e.clientY - this.griff.y };
    // Der Platz unter der Mitte des Knopfes ist das Ziel.
    const cx = this.schwebe.x + this.schwebe.w / 2;
    const cy = this.schwebe.y + this.schwebe.h / 2;
    let neu: number | null = null;
    for (const el of document.querySelectorAll<HTMLElement>(this.opt.zellen)) {
      const r = el.getBoundingClientRect();
      if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) {
        neu = Number(el.dataset.platz);
        break;
      }
    }
    if (neu !== null) this.ziel = neu;
  };

  private absetzen() {
    const id = this.gehobenId;
    const ziel = this.ziel;
    const alt = this.opt.plaetze();
    this.aufraeumen();
    if (id && ziel !== null) {
      const von = alt.indexOf(id);
      const neu = verschiebePlatz(alt, von, ziel);
      if (neu.join('|') !== alt.join('|')) this.opt.onAbsetzen(neu);
    }
    // Der Klick nach dem Loslassen kommt sofort; danach darf wieder normal getippt werden.
    setTimeout(() => (this.schluckeKlick = false), 50);
  }

  ende = () => {
    if (this.gehobenId) this.absetzen();
    else this.aufraeumen();
  };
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
