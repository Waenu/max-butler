<script lang="ts">
  import { untrack } from 'svelte';
  import { NEU_SICHTBAR } from '../lib/variante';
  import { VORLAGEN, type VorlagenId } from '../lib/rubriken';
  import Sheet from './Sheet.svelte';

  let { onSchliessen, onErstellen }: { onSchliessen: () => void; onErstellen: (name: string, vorlage: VorlagenId) => Promise<void> } = $props();

  let name = $state('');
  let vorlage = $state<VorlagenId>('leer');
  let fehler = $state('');
  let laeuft = $state(false);

  async function sichere() {
    fehler = '';
    laeuft = true;
    try {
      await onErstellen(name, vorlage);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
      verwerfenAngeboten = true;
    } finally {
      laeuft = false;
    }
  }
  const zustand = () => JSON.stringify([name, vorlage]);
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

<Sheet titel="Neue Rubrik" onSchliessen={schliessen} speichert>
  <form onsubmit={absenden}>
    <label class="lbl" for="rubrikname">Name</label>
    <input id="rubrikname" class="field" bind:value={name} maxlength="40" autocomplete="off" />
    <p class="lbl">Vorlage</p>
    <div class="vorlagen">
      {#each VORLAGEN.filter((x) => NEU_SICHTBAR || x.id !== 'abos') as v (v.id)}
        <button type="button" class="vorlage" aria-pressed={vorlage === v.id} onclick={() => (vorlage = v.id)}>
          <b>{v.name}</b><span>{v.text}</span>
        </button>
      {/each}
    </div>
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    {#if verwerfenAngeboten}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
  </form>
</Sheet>
