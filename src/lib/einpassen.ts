/**
 * Verkleinert die Schrift eines Elements, bis kein Wort mehr über den Rand ragt (Svelte-Aktion).
 * Dient den Kachelnamen: Lange Wörter wie «BESTAND» werden nicht mitten im Wort umbrochen,
 * sondern die Schrift wird so weit verkleinert, dass sie in die Kachel passt (Untergrenze 14 px).
 * Passt ein extrem langes Wort auch dann nicht, darf es zuletzt doch umbrochen werden.
 */
export function einpassen(node: HTMLElement, _abhaengigkeit?: unknown) {
  let raf = 0;
  const lauf = () => {
    node.style.fontSize = '';
    node.style.overflowWrap = '';
    let gr = parseFloat(getComputedStyle(node).fontSize);
    let n = 0;
    while (node.scrollWidth > node.clientWidth + 0.5 && gr - 0.5 >= 14 && n++ < 60) {
      gr -= 0.5;
      node.style.fontSize = `${gr}px`;
    }
    if (node.scrollWidth > node.clientWidth + 0.5) node.style.overflowWrap = 'anywhere';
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
