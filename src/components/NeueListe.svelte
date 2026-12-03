<script lang="ts">
  import { untrack } from 'svelte';
  import { schlageLadenWebsiteVor } from '../lib/abosIcon';
  import Sheet from './Sheet.svelte';
  import WebsiteFeld from './WebsiteFeld.svelte';

  let { titel, onSchliessen, onErstellen }: { titel: string; onSchliessen: () => void; onErstellen: (name: string, website: string) => Promise<void> } = $props();

  let name = $state('');
  let website = $state('');
  let websiteSelbst = $state(false);
  let fehler = $state('');
  let laeuft = $state(false);

  async function sichere() {
    fehler = '';
    laeuft = true;
    try {
      await onErstellen(name, website);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
      verwerfenAngeboten = true;
    } finally {
      laeuft = false;
    }
  }
  const zustand = () => JSON.stringify([name, website]);
  const anfang = untrack(() => zustand());
  let verwerfenAngeboten = $state(false);

  // Automatisch speichern: Schliessen speichert, sobald etwas geändert ist.
  async function schliessen() {
    if (laeuft) return;
    if (zustand() === anfang || !name.trim()) {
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

<Sheet {titel} onSchliessen={schliessen} speichert>
  <form onsubmit={absenden}>
    <label class="lbl" for="listenname">Name</label>
    <input id="listenname" class="field" bind:value={name} maxlength="60" autocomplete="off" oninput={() => { if (!websiteSelbst) website = schlageLadenWebsiteVor(name) ?? ''; }} />
    <WebsiteFeld id="listenwebsite" {name} bind:website onTippen={() => (websiteSelbst = true)} />
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    {#if verwerfenAngeboten}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
  </form>
</Sheet>
