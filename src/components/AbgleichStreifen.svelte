<script lang="ts">
  import { abgleich } from '../lib/abgleich/status.svelte';

  let { onTippen }: { onTippen: () => void } = $props();
  const s = $derived(abgleich.streifen);
</script>

<!-- Nur bei Problemen oder Vorwarnung. Ist alles grün, sieht man nur den kleinen Punkt in der Kopfzeile. -->
{#if s && s.farbe !== 'gruen'}
  <button class="streifen {s.farbe}" type="button" onclick={() => { abgleich.zeigeReiter = true; onTippen(); }}>
    <span>{s.text}</span>{#if s.erneuern}<b>Token erneuern</b>{/if}
  </button>
{/if}

<style>
  .streifen { display: flex; justify-content: space-between; gap: 10px; align-items: center; width: calc(100% - 24px); margin: 6px 12px; padding: 10px 12px; border: 0; border-radius: 12px; text-align: left; font: inherit; font-size: 0.9rem; cursor: pointer; }
  .streifen b { white-space: nowrap; text-decoration: underline; }
  .gelb { background: var(--warn-bg); color: var(--warn); }
  .rot { background: color-mix(in srgb, var(--err) 18%, transparent); color: var(--err); }
</style>
