/** Kurze Meldung unten am Bildschirm, optional mit «Rückgängig». */
export const toast = $state({
  text: '',
  sichtbar: false,
  rueckgaengig: null as null | (() => void | Promise<void>),
});

let timer: ReturnType<typeof setTimeout> | undefined;

export function zeigeToast(text: string, rueckgaengig: null | (() => void | Promise<void>) = null): void {
  toast.text = text;
  toast.rueckgaengig = rueckgaengig;
  toast.sichtbar = true;
  clearTimeout(timer);
  timer = setTimeout(() => {
    toast.sichtbar = false;
  }, 5000);
}

export function schliesseToast(): void {
  clearTimeout(timer);
  toast.sichtbar = false;
}
