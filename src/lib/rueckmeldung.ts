import { anzeige } from './anzeige.svelte';
import type { TastenRueckmeldung } from './anzeigeKern';

// Rückmeldung beim Antippen: kurzes Vibrieren, ein selbst erzeugter Klick oder beides.
// Den Klickton von Android kann eine Web-App nicht abspielen.

export const VIBRATION_MS = 15;
const KLICK_S = 0.012;

export interface Geber {
  vibriere: (ms: number) => void;
  klicke: () => void;
}

let ton: AudioContext | null = null;

const geraet: Geber = {
  vibriere: (ms) => void navigator.vibrate?.(ms),
  klicke: () => {
    if (typeof AudioContext === 'undefined') return;
    ton ??= new AudioContext();
    if (ton.state === 'suspended') void ton.resume();
    // Sehr kurzes, rasch abklingendes Rauschen klingt wie ein Klick.
    const n = Math.ceil(ton.sampleRate * KLICK_S);
    const puffer = ton.createBuffer(1, n, ton.sampleRate);
    const d = puffer.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
    const quelle = ton.createBufferSource();
    const laut = ton.createGain();
    laut.gain.value = 0.35;
    quelle.buffer = puffer;
    quelle.connect(laut).connect(ton.destination);
    quelle.start();
  },
};

export function gibRueckmeldung(modus: TastenRueckmeldung, g: Geber = geraet): void {
  try {
    if (modus === 'vibration' || modus === 'beides') g.vibriere(VIBRATION_MS);
    if (modus === 'ton' || modus === 'beides') g.klicke();
  } catch {
    /* Die Rückmeldung ist nur ein Zusatz und darf nie stören. */
  }
}

const TASTEN = 'button, summary, select, label, [role=button], [role=switch], [role=tab], [role=menuitem], [role=option], input[type=checkbox], input[type=radio]';

/** Zählt das angetippte Element als Taste? Beschriftungen von Textfeldern nicht. */
function istTaste(ziel: EventTarget | null): boolean {
  const el = ziel instanceof Element ? ziel.closest(TASTEN) : null;
  if (!el) return false;
  if (el instanceof HTMLLabelElement) return el.classList.contains('btn') || ['checkbox', 'radio', 'file'].includes((el.control as HTMLInputElement | null)?.type ?? '');
  return true;
}

export function starteRueckmeldung(): void {
  // In der Fangphase, weil viele Knöpfe die Weitergabe anhalten.
  // `detail` 0 heisst Tastatur oder vom Programm ausgelöst: dort keine Rückmeldung.
  document.addEventListener(
    'click',
    (e) => {
      if (!e.isTrusted || e.detail === 0 || !istTaste(e.target)) return;
      // Erst danach lesen, damit der Umschalter in den Einstellungen schon die neue Stufe gibt.
      setTimeout(() => gibRueckmeldung(anzeige.tastenRueckmeldung), 0);
    },
    { capture: true },
  );
}
