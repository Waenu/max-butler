<script lang="ts">
  import { holeSchrift, SCHRIFTEN, schriftStil } from '../lib/schriften';

  // Auswahl einer Schrift. Jede Schrift steht in sich selbst geschrieben.
  let { titel, wert, onWahl }: { titel: string; wert: string; onWahl: (id: string) => void } = $props();
</script>

<p class="lbl">{titel}</p>
<div class="schriften" role="radiogroup" aria-label={titel}>
  {#each SCHRIFTEN as s (s.id)}
    <button type="button" class="schrift" role="radio" aria-checked={holeSchrift(wert).id === s.id} style={schriftStil(s.id)} onclick={() => onWahl(s.id)}>{s.name}</button>
  {/each}
</div>
