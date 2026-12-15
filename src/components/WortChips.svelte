<script lang="ts">
  import type { WortChip } from '../lib/suche';
  import { CHIPS_SICHTBAR } from '../lib/variante';

  // Wörter aus den Treffern: ein Tipp hängt das Wort an die Suche an und engt die Treffer ein.
  // Gewählte Wörter bleiben vorne als gefüllte Chips mit ✕; ein Tipp darauf nimmt das Wort wieder aus der Suche.
  let { chips, aktiv = [], onWahl, onEntfernen, onErsetzen = undefined }: { chips: WortChip[]; aktiv?: string[]; onWahl: (wort: string) => void; onEntfernen: (wort: string) => void; /** Knopf «Wort ersetzen …» am Ende der Chips. */ onErsetzen?: () => void } = $props();
</script>

{#if CHIPS_SICHTBAR && (chips.length || aktiv.length)}
  <div class="wortchips" role="group" aria-label="Suche eingrenzen" id="wortchips">
    {#each aktiv as w (w)}
      <button type="button" class="wchip an" aria-pressed="true" aria-label="{w} entfernen" onclick={() => onEntfernen(w)}>{w} <b aria-hidden="true">✕</b></button>
    {/each}
    {#each chips as c (c.wort)}
      <button type="button" class="wchip" onclick={() => onWahl(c.wort)}>{c.wort} <small>{c.anzahl}</small></button>
    {/each}
    {#if onErsetzen}<button type="button" class="wchip ersetzknopf" id="ersetzeinstieg" onclick={onErsetzen}>Wort ersetzen …</button>{/if}
  </div>
{/if}
