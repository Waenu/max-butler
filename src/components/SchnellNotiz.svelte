<script lang="ts">
  import { untrack } from 'svelte';
  import Sheet from './Sheet.svelte';

  let {
    name,
    notiz: start,
    onSchliessen,
    onSpeichern,
  }: { name: string; notiz: string; onSchliessen: () => void; onSpeichern: (n: string) => Promise<void> } = $props();
  let notiz = $state(untrack(() => start));
  let fehler = $state('');

  async function fertig(e: SubmitEvent) {
    e.preventDefault();
    fehler = '';
    try {
      await onSpeichern(notiz);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    }
  }
</script>

<Sheet titel="Notiz · {name}" {onSchliessen}>
  <form onsubmit={fertig}>
    <textarea id="schnellnotiz" class="field" rows="4" bind:value={notiz} placeholder="z.B. Marke, Grösse, Hinweis"></textarea>
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    <button class="btn" type="submit">Fertig</button>
  </form>
</Sheet>
