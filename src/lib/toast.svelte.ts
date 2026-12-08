/** Kurze Meldung unten am Bildschirm, optional mit «Rückgängig». Fehler sind immer sichtbar, Hinweise und «Rückgängig» lassen sich in den Einstellungen ausschalten. */
export const toast = $state({
  text: '',
  sichtbar: false,
  art: 'info' as 'info' | 'fehler',
  rueckgaengig: null as null | (() => void | Promise<void>),
  /** Zählt hoch, bei jeder neuen Meldung (damit die Anzeige neu startet). */
  nummer: 0,
});

/** Wie lange der Rückgängig-Knopf steht, in Millisekunden. */
export const RUECKGAENGIG_MS = 6000;

let timer: ReturnType<typeof setTimeout> | undefined;

function zeige(text: string, art: 'info' | 'fehler', rueckgaengig: null | (() => void | Promise<void>), ms: number): void {
  toast.text = text;
  toast.art = art;
  toast.rueckgaengig = rueckgaengig;
  toast.sichtbar = true;
  toast.nummer++;
  clearTimeout(timer);
  timer = setTimeout(() => {
    toast.sichtbar = false;
  }, ms);
}

export function zeigeToast(text: string, rueckgaengig: null | (() => void | Promise<void>) = null): void {
  zeige(text, 'info', rueckgaengig, rueckgaengig ? RUECKGAENGIG_MS : 4000);
}

/** Fehlermeldung: immer sichtbar, auch wenn die Hinweise ausgeschaltet sind. */
export function zeigeFehlerToast(text: string): void {
  zeige(text, 'fehler', null, 6000);
}

export function schliesseToast(): void {
  clearTimeout(timer);
  toast.sichtbar = false;
}
