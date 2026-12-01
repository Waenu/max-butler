<script lang="ts">
  import Sheet from './Sheet.svelte';

  let { titel, onSchliessen, onErstellen }: { titel: string; onSchliessen: () => void; onErstellen: (name: string) => Promise<void> } = $props();

  let name = $state('');
  let fehler = $state('');
  let laeuft = $state(false);

  async function speichern(e: SubmitEvent) {
    e.preventDefault();
    fehler = '';
    laeuft = true;
    try {
      await onErstellen(name);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }
</script>

<Sheet {titel} {onSchliessen}>
  <form onsubmit={speichern}>
    <label class="lbl" for="listenname">Name</label>
    <input id="listenname" class="field" bind:value={name} maxlength="60" autocomplete="off" />
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    <button class="btn" type="submit" disabled={!name.trim() || laeuft}>Anlegen</button>
  </form>
</Sheet>
