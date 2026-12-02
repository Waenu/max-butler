/**
 * Wischen mit dem Finger: nach links oder nach rechts, senkrecht bleibt normales Scrollen.
 * Gilt nur für Touch und Stift. Die äussersten Pixel am Rand bleiben frei (Androids eigene Zurück-Geste).
 * Eine Geste zählt als Wischen, wenn sie überwiegend waagrecht ist und weit genug geht.
 */
export type Richtung = 'links' | 'rechts';

export interface Verlauf {
  dx: number;
  dy: number;
}

/** Noch offen, senkrecht (Scrollen) oder waagrecht (Wischen)? */
export function erkenneAchse(v: Verlauf, start = 10): 'offen' | 'senkrecht' | 'waagrecht' {
  const ax = Math.abs(v.dx);
  const ay = Math.abs(v.dy);
  if (ax < start && ay < start) return 'offen';
  return ax > ay * 1.5 ? 'waagrecht' : 'senkrecht';
}

/** Ergebnis beim Loslassen: Richtung, wenn weit genug und überwiegend waagrecht, sonst null. */
export function wischErgebnis(v: Verlauf, schwelle = 60): Richtung | null {
  if (Math.abs(v.dx) < schwelle || Math.abs(v.dx) < Math.abs(v.dy) * 1.5) return null;
  return v.dx < 0 ? 'links' : 'rechts';
}

export interface WischOptionen {
  /** Wird nach einem Wisch nach links gerufen. `zeile` ist das berührte Element (falls `zeilen` gesetzt). */
  links?: (zeile: HTMLElement | null) => void;
  rechts?: (zeile: HTMLElement | null) => void;
  /** CSS-Selektor der Elemente, die mitgleiten und Ziel der Geste sind. Ohne Angabe gilt die ganze Seite. */
  zeilen?: string;
  schwelle?: number;
  /** Breite des freien Randes in Pixel. */
  rand?: number;
}

const GESPERRT = '.scrim, .sheet, .menue, .toast, input, textarea, select, [data-kein-wischen]';

/** Meldet die Geste an. Gibt die Funktion zum Abmelden zurück. */
export function wischen(opt: WischOptionen): () => void {
  const schwelle = opt.schwelle ?? 60;
  const rand = opt.rand ?? 24;
  let aktiv: { id: number; x: number; y: number; ziel: HTMLElement | null; achse: 'offen' | 'waagrecht' } | null = null;
  const vorher = document.body.style.touchAction;
  // Waagrechte Bewegungen gehören der App, senkrechte dem Browser (Scrollen).
  document.body.style.touchAction = 'pan-y';

  const gleiteAuf = (el: HTMLElement | null, dx: number) => {
    const ziel = el ?? document.body;
    const wert = el ? Math.max(-140, Math.min(140, dx)) : Math.max(-80, Math.min(80, dx * 0.4));
    ziel.style.transition = 'none';
    ziel.style.transform = `translateX(${wert}px)`;
  };
  const zurueck = (el: HTMLElement | null) => {
    const ziel = el ?? document.body;
    ziel.style.transition = 'transform 0.18s ease-out';
    ziel.style.transform = '';
    setTimeout(() => {
      ziel.style.transition = '';
    }, 200);
  };

  const unten = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    if (e.clientX < rand || e.clientX > window.innerWidth - rand) return;
    const t = e.target as HTMLElement | null;
    if (!t || t.closest(GESPERRT)) return;
    if (document.querySelector('.gehoben')) return;
    let ziel: HTMLElement | null = null;
    if (opt.zeilen) {
      ziel = t.closest<HTMLElement>(opt.zeilen);
      // Mit Zeilen gilt «links» nur auf einer Zeile. «Rechts» (eine Ebene zurück) gilt überall.
      if (!ziel && !opt.rechts) return;
    }
    aktiv = { id: e.pointerId, x: e.clientX, y: e.clientY, ziel, achse: 'offen' };
  };

  const bewegt = (e: PointerEvent) => {
    if (!aktiv || e.pointerId !== aktiv.id) return;
    const v = { dx: e.clientX - aktiv.x, dy: e.clientY - aktiv.y };
    if (aktiv.achse === 'offen') {
      const a = erkenneAchse(v);
      if (a === 'senkrecht') {
        aktiv = null;
        return;
      }
      if (a === 'waagrecht') aktiv.achse = 'waagrecht';
      else return;
    }
    // Nur in eine Richtung mitgleiten, in die es auch eine Aktion gibt.
    const erlaubt = (v.dx < 0 && opt.links && (!opt.zeilen || aktiv.ziel)) || (v.dx > 0 && opt.rechts);
    // Nach links gleitet die Zeile mit, nach rechts (zurück) die ganze Seite.
    gleiteAuf(v.dx < 0 ? aktiv.ziel : null, erlaubt ? v.dx : 0);
  };

  const schluckeKlick = (ev: Event) => {
    ev.stopPropagation();
    ev.preventDefault();
  };

  const oben = (e: PointerEvent) => {
    if (!aktiv || e.pointerId !== aktiv.id) return;
    const a = aktiv;
    aktiv = null;
    if (a.achse !== 'waagrecht') return;
    zurueck(null);
    zurueck(a.ziel);
    // Nach einem Wisch soll kein Tipp daraus werden.
    window.addEventListener('click', schluckeKlick, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', schluckeKlick, { capture: true }), 120);
    const r = wischErgebnis({ dx: e.clientX - a.x, dy: e.clientY - a.y }, schwelle);
    if (r === 'links') {
      if (!opt.zeilen || a.ziel) opt.links?.(a.ziel);
    } else if (r === 'rechts') opt.rechts?.(null);
  };

  const abbruch = (e: PointerEvent) => {
    if (!aktiv || e.pointerId !== aktiv.id) return;
    if (aktiv.achse === 'waagrecht') {
      zurueck(null);
      zurueck(aktiv.ziel);
    }
    aktiv = null;
  };

  document.addEventListener('pointerdown', unten);
  document.addEventListener('pointermove', bewegt);
  document.addEventListener('pointerup', oben);
  document.addEventListener('pointercancel', abbruch);
  return () => {
    document.removeEventListener('pointerdown', unten);
    document.removeEventListener('pointermove', bewegt);
    document.removeEventListener('pointerup', oben);
    document.removeEventListener('pointercancel', abbruch);
    document.body.style.touchAction = vorher;
    document.body.style.transform = '';
    aktiv = null;
  };
}
