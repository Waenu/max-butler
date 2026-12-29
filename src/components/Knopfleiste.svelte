<script lang="ts">
  import { db } from '../lib/instanz';
  import { anzeige, setzeAnzeige } from '../lib/anzeige.svelte';
  import { EBENE_PRO_REIHE, MAX_EBENE, type Ebene } from '../lib/knoepfe';
  import { ordnePlaetze, type Plaetze } from '../lib/plaetze';
  import KnopfRaster, { type Def } from './KnopfRaster.svelte';

  // Knopfzeile einer Ebene (Rubrik oder Laden) auf festen Plätzen (8, 4 pro Reihe). Ein Knopf lässt sich durch langes Halten anheben und auf einen
  // leeren Platz oder auf einen anderen Knopf (tauscht) ziehen. Welche Knöpfe es gibt, stellt man in den Einstellungen ein.
  type Eintrag = Def & { moeglich?: boolean };
  let { ebene, knoepfe }: { ebene: Ebene; knoepfe: Record<string, Eintrag> } = $props();

  const key = $derived(ebene === 'rubrik' ? ('knoepfeRubrik' as const) : ('knoepfeLaden' as const));
  const cfg = $derived(anzeige[key]);
  const plaetze = $derived(ordnePlaetze(cfg.plaetze, (id) => !cfg.aus.includes(id), cfg.ordnung, MAX_EBENE));
  // Jetzt nicht mögliche Knöpfe (zum Beispiel «Scannen» bei den Bestellungen) lassen ihren Platz frei.
  const sichtbar = $derived(Object.fromEntries(Object.entries(knoepfe).filter(([, k]) => k.moeglich !== false)) as Record<string, Def>);

  // Sitzt die Leiste unten, braucht die Seite darunter so viel Platz, wie sie hoch ist (eine oder zwei Reihen): als --knopfh melden.
  function messeHoehe(el: HTMLElement) {
    const wurzel = document.documentElement;
    const setze = () => wurzel.style.setProperty('--knopfh', `${el.offsetHeight}px`);
    setze();
    const ro = new ResizeObserver(setze);
    ro.observe(el);
    return {
      destroy() {
        ro.disconnect();
        wurzel.style.removeProperty('--knopfh');
      },
    };
  }

  function aendern(neu: Plaetze) {
    const c = anzeige[key];
    anzeige[key] = { ...c, plaetze: neu };
    void setzeAnzeige(db, key, { ordnung: [...c.ordnung], aus: [...c.aus], plaetze: [...neu] } as never);
  }
</script>

<div class="bz2 knopfleiste" data-ebene={ebene} use:messeHoehe>
  <KnopfRaster {plaetze} spalten={EBENE_PRO_REIHE} knoepfe={sichtbar} onAendern={aendern} kennung={ebene} gross />
</div>
