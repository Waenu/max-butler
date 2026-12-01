<script lang="ts">
  import Sheet from './Sheet.svelte';

  // Ein Tipp auf einen Stern speichert und schliesst. Nochmals auf den gewählten Stern: keine Priorität.
  let {
    name,
    prioritaet,
    onSchliessen,
    onSpeichern,
  }: { name: string; prioritaet: number; onSchliessen: () => void; onSpeichern: (p: number) => Promise<void> } = $props();
  let fehler = $state('');

  async function waehle(n: number) {
    fehler = '';
    try {
      await onSpeichern(prioritaet === n ? 0 : n);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    }
  }
</script>

<Sheet titel="Priorität · {name}" {onSchliessen}>
  <div class="sterne gross" role="group" aria-label="Priorität">
    {#each [1, 2, 3, 4, 5] as n (n)}
      <button type="button" class="stern" class:an={prioritaet >= n} aria-label="{n} {n === 1 ? 'Stern' : 'Sterne'}" onclick={() => waehle(n)}>★</button>
    {/each}
  </div>
  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
  <button class="btn zweit" type="button" onclick={() => waehle(prioritaet)}>{prioritaet > 0 ? 'Keine Priorität' : 'Abbrechen'}</button>
</Sheet>
