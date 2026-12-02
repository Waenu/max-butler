<script lang="ts">
  import { holeSchrift, SCHRIFTEN, schriftStil } from '../lib/schriften';

  // Auswahl der Schrift für den Namen. Jede Schrift steht in sich selbst geschrieben.
  let { wert = $bindable(), beispiel }: { wert: string; beispiel: string } = $props();
</script>

<p class="lbl">Schrift</p>
<div class="schriften" role="radiogroup" aria-label="Schrift">
  {#each SCHRIFTEN as s (s.id)}
    <button type="button" class="schrift" role="radio" aria-checked={holeSchrift(wert).id === s.id} style={schriftStil(s.id)} onclick={() => (wert = s.id)}>
      {beispiel.trim() || s.name}
      <small>{s.name}</small>
    </button>
  {/each}
</div>
