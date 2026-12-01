<script lang="ts">
  import { markiere } from '../lib/suche';

  let { text, suche }: { text: string; suche: string } = $props();
  const teile = $derived(markiere(text, suche));
</script>

<span>{#each teile as t, i (i)}{#if t.treffer}<mark>{t.text}</mark>{:else}{t.text}{/if}{/each}</span>
