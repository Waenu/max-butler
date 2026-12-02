/**
 * Passt die Namen aller Kacheln einer Gruppe (Elemente mit Klasse `tn`) gemeinsam ein (Svelte-Aktion).
 * Jeder Name wird so weit verkleinert, dass kein Wort über den Rand ragt (Untergrenze 14 px). Danach bekommen alle Kacheln
 * die kleinste dieser Grössen, damit die Schrift überall gleich gross wirkt. Lange Wörter wie «BESTAND» werden so nicht mitten im Wort umbrochen.
 * Passt ein extrem langes Wort auch dann nicht, darf es zuletzt doch umbrochen werden.
 */
export function einpassenGruppe(node: HTMLElement, _abhaengigkeit?: unknown) {
  let raf = 0;
  const passt = (el: HTMLElement) => el.scrollWidth <= el.clientWidth + 0.5;
  const lauf = () => {
    const namen = [...node.querySelectorAll<HTMLElement>('.tn')];
    let kleinste = Infinity;
    for (const el of namen) {
      el.style.fontSize = '';
      el.style.overflowWrap = '';
      let gr = parseFloat(getComputedStyle(el).fontSize);
      let n = 0;
      while (!passt(el) && gr - 0.5 >= 14 && n++ < 60) {
        gr -= 0.5;
        el.style.fontSize = `${gr}px`;
      }
      kleinste = Math.min(kleinste, gr);
    }
    if (!Number.isFinite(kleinste)) return;
    for (const el of namen) {
      el.style.fontSize = `${kleinste}px`;
      if (!passt(el)) el.style.overflowWrap = 'anywhere';
    }
  };
  const planen = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(lauf);
  };
  planen();
  window.addEventListener('resize', planen);
  void document.fonts?.ready.then(planen);
  return {
    update: planen,
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', planen);
    },
  };
}
