<script lang="ts">
  import type { WortChip } from '../lib/suche';
  import { CHIPS_SICHTBAR } from '../lib/variante';

  // Wörter aus den Treffern: ein Tipp hängt das Wort an die Suche an und engt die Treffer ein.
  let { chips, onWahl }: { chips: WortChip[]; onWahl: (wort: string) => void } = $props();
</script>

{#if CHIPS_SICHTBAR && chips.length}
  <div class="wortchips" role="group" aria-label="Suche eingrenzen" id="wortchips">
    {#each chips as c (c.wort)}
      <button type="button" class="wchip" onclick={() => onWahl(c.wort)}>{c.wort} <small>{c.anzahl}</small></button>
    {/each}
  </div>
{/if}
