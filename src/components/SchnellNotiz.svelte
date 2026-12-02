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

  let laeuft = $state(false);
  async function sichere() {
    fehler = '';
    laeuft = true;
    try {
      await onSpeichern(notiz);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
      verwerfenAngeboten = true;
    } finally {
      laeuft = false;
    }
  }
  const zustand = () => JSON.stringify([notiz]);
  const anfang = untrack(() => zustand());
  let verwerfenAngeboten = $state(false);

  // Automatisch speichern: Schliessen speichert, sobald etwas geändert ist.
  async function schliessen() {
    if (laeuft) return;
    if (zustand() === anfang || false) {
      onSchliessen();
      return;
    }
    await sichere();
  }
  async function absenden(e: SubmitEvent) {
    e.preventDefault();
    await schliessen();
  }

</script>

<Sheet titel="Notiz · {name}" onSchliessen={schliessen} speichert>
  <form onsubmit={absenden}>
    <textarea id="schnellnotiz" class="field notiztext" rows="4" bind:value={notiz} placeholder="z.B. Marke, Grösse, Hinweis"></textarea>
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    {#if verwerfenAngeboten}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
  </form>
</Sheet>
