<script module lang="ts">
  // Geöffnete Blätter von unten nach oben. Escape schliesst nur das oberste.
  const stapel: symbol[] = [];
</script>

<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  let { titel, onSchliessen, speichert = false, children }: { titel: string; onSchliessen: () => void; /** Das Fenster speichert beim Schliessen automatisch: statt des Kreuzes steht ein Häkchen. */ speichert?: boolean; children: Snippet } = $props();

  let kopfHoehe = $state(0);
  const ich = Symbol('blatt');
  onMount(() => {
    stapel.push(ich);
    return () => {
      const i = stapel.indexOf(ich);
      if (i !== -1) stapel.splice(i, 1);
    };
  });
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && stapel[stapel.length - 1] === ich) onSchliessen(); }} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="scrim" onclick={(e) => { if (e.target === e.currentTarget) onSchliessen(); }}>
  <div class="sheet" role="dialog" aria-modal="true" aria-label={titel} style="--shh:{kopfHoehe}px">
    <div class="sh-head" bind:clientHeight={kopfHoehe}>
      <h2>{titel}</h2>
      <button class="iconbtn" class:haken={speichert} onclick={onSchliessen} aria-label="Schliessen" title={speichert ? 'Speichert automatisch und schliesst' : undefined}><Icon name={speichert ? 'check' : 'close'} /></button>
    </div>
    {@render children()}
  </div>
</div>
