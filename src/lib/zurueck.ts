/**
 * Android-Zurück-Knopf (und Zurück-Geste) in der App abfangen. Die App legt einen Verlaufseintrag als Puffer an:
 * «Zurück» löst dann nur ein popstate-Ereignis aus. `schritt` geht in der App einen Schritt zurück und meldet, ob etwas geschah.
 * Geschah nichts (Startbildschirm), erscheint ein Hinweis, und erst das zweite Zurück innerhalb von 2 Sekunden verlässt die App.
 */
export function aktiviereZurueck(schritt: () => boolean, hinweis: () => void, fensterMs = 2000): () => void {
  history.replaceState({ mb: 'basis' }, '');
  history.pushState({ mb: 'app' }, '');
  let letzter = 0;
  const bei = () => {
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
    // Puffer wieder abbauen, damit «Zurück» danach wie bisher die App verlässt (kein zusätzlicher Tipp nötig).
    if (history.state?.mb === 'app') history.back();
  };
}
