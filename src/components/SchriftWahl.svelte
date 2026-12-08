<script lang="ts">
  import { holeSchrift, SCHRIFTEN, schriftStil } from '../lib/schriften';

  // Auswahl einer Schrift mit einem Knopf: jeder Tipp schaltet zur nächsten, der Name steht in der Schrift selbst.
  // Bei mehr als 6 Schriften steht eine Auswahlliste da.
  let { titel, wert, onWahl }: { titel: string; wert: string; onWahl: (id: string) => void } = $props();
  const aktuell = $derived(holeSchrift(wert));
  const weiter = () => onWahl(SCHRIFTEN[(SCHRIFTEN.findIndex((s) => s.id === aktuell.id) + 1) % SCHRIFTEN.length]!.id);
</script>

<div class="einrow">
  <span class="et"><b>{titel}</b></span>
  {#if SCHRIFTEN.length > 6}
    <select class="wertwahl" aria-label={titel} value={aktuell.id} onchange={(e) => onWahl(e.currentTarget.value)}>
      {#each SCHRIFTEN as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
    </select>
  {:else}
    <button type="button" class="wertknopf" aria-label={titel} title="Tippen für die nächste Schrift" style={schriftStil(aktuell.id)} onclick={weiter}>{aktuell.name}</button>
  {/if}
</div>
