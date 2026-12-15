<script module lang="ts">
  export type MenueAktion = 'abhaken' | 'vorhanden' | 'zurueck' | 'anzahl' | 'preis' | 'prioritaet' | 'kategorie' | 'laeden' | 'notiz' | 'foto' | 'verbergen' | 'anzeigen' | 'variante' | 'loeschen';
</script>

<script lang="ts">
  import { onMount, untrack } from 'svelte';

  // Kleines Menü am rechten Rand, direkt unter dem ⋮ (oder darüber, wenn unten kein Platz ist).
  let {
    x,
    y,
    ersterText,
    zusatz = [],
    mitFoto = false,
    onWahl,
    onSchliessen,
  }: {
    /** Rechte Kante und Unterkante des ⋮-Knopfes. */
    x: number;
    y: number;
    /** Text des ersten Eintrags (je nach Reiter: «In den Warenkorb», «Abhaken», «Auf die Liste setzen»). */
    ersterText: string;
    /** Weitere Einträge direkt nach dem ersten (zum Beispiel «Als vorhanden abhaken»). */
    zusatz?: { id: MenueAktion; text: string }[];
    /** Eintrag «Foto …» anzeigen (nur wenn Fotos in den Einstellungen an sind). */
    mitFoto?: boolean;
    onWahl: (a: MenueAktion) => void;
    onSchliessen: () => void;
  } = $props();

  const EINTRAEGE: { id: MenueAktion; text: string }[] = [
    { id: 'abhaken', text: '' },
    { id: 'anzahl', text: 'Anzahl …' },
    { id: 'preis', text: 'Preis …' },
    { id: 'prioritaet', text: 'Priorität …' },
    { id: 'kategorie', text: 'Kategorie …' },
    { id: 'laeden', text: 'Verfügbar bei …' },
    { id: 'variante', text: 'Variante hinzufügen …' },
    { id: 'notiz', text: 'Notiz …' },
    { id: 'foto', text: 'Foto …' },
    { id: 'loeschen', text: 'Artikel löschen' },
  ];

  let menue: HTMLDivElement | undefined = $state();
  // Die Stelle wird einmal beim Öffnen festgelegt.
  let oben = $state(untrack(() => y));
  let links = $state(untrack(() => Math.max(8, x - 230)));

  onMount(() => {
    if (!menue) return;
    const h = menue.offsetHeight;
    if (y + h > window.innerHeight - 8) oben = Math.max(8, y - 44 - h);
    menue.querySelector<HTMLButtonElement>('button')?.focus();
  });
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') onSchliessen(); }} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="menuescrim" onclick={onSchliessen}>
  <div bind:this={menue} class="menue" role="menu" tabindex="-1" style="top:{oben}px;left:{links}px" onclick={(e) => e.stopPropagation()}>
    {#each [...EINTRAEGE.slice(0, 1), ...zusatz.map((z) => ({ id: z.id, text: z.text })), ...EINTRAEGE.slice(1).filter((x) => x.id !== 'foto' || mitFoto)] as e (e.id)}
      <button role="menuitem" class="mi" class:rot={e.id === 'loeschen'} onclick={() => onWahl(e.id)}>
        {e.id === 'abhaken' ? ersterText : e.text}
      </button>
    {/each}
  </div>
</div>
