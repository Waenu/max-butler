/**
 * Android-Zurück-Knopf (und Zurück-Geste) in der App abfangen. Die App legt einen Verlaufseintrag als Puffer an:
 * «Zurück» löst dann nur ein popstate-Ereignis aus. `schritt` geht in der App einen Schritt zurück und meldet, ob etwas geschah.
 * Geschah nichts (Startbildschirm), erscheint ein Hinweis, und erst das zweite Zurück innerhalb von 2 Sekunden verlässt die App.
 */
export function aktiviereZurueck(schritt: () => boolean, hinweis: () => void, fensterMs = 2000): () => void {
  history.replaceState({ mb: 'basis' }, '');
  // Chrome überspringt Verlaufseinträge, die ohne Bedienung der Seite entstanden (auch der Zurück-Knopf). Darum wird der Puffer erst bei der ersten Berührung angelegt.
  let bereit = false;
  const lege = () => {
    if (bereit) return;
    bereit = true;
    history.pushState({ mb: 'app' }, '');
  };
  const ereignisse = ['pointerup', 'keydown', 'touchend', 'click'] as const;
  const einmal = () => {
    lege();
    for (const e of ereignisse) window.removeEventListener(e, einmal, true);
  };
  if (navigator.userActivation?.hasBeenActive) lege();
  else for (const e of ereignisse) window.addEventListener(e, einmal, true);
  let letzter = 0;
  const bei = () => {
    if (!bereit) return;
    if (schritt()) {
      history.pushState({ mb: 'app' }, '');
      return;
    }
    if (Date.now() - letzter < fensterMs) {
      history.back();
      return;
    }
    letzter = Date.now();
    hinweis();
    history.pushState({ mb: 'app' }, '');
  };
  window.addEventListener('popstate', bei);
  return () => {
    window.removeEventListener('popstate', bei);
    for (const e of ereignisse) window.removeEventListener(e, einmal, true);
    // Puffer wieder abbauen, damit «Zurück» danach wie bisher die App verlässt (kein zusätzlicher Tipp nötig).
    if (bereit && history.state?.mb === 'app') history.back();
  };
}
