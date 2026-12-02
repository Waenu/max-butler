<script lang="ts">
  import { untrack } from 'svelte';
  import { istLoeschbar } from '../lib/einheitenVerwaltung';
  import type { EinheitRecord } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // Eine Einheit umbenennen oder (nur eigene) löschen. Speichert beim Schliessen automatisch.
  let {
    einheit,
    gebrauch,
    onSpeichern,
    onLoeschen,
    onSchliessen,
  }: {
    einheit: EinheitRecord;
    /** Wie viele Artikel diese Einheit brauchen. */
    gebrauch: number;
    onSpeichern: (name: string) => Promise<void>;
    onLoeschen: () => Promise<void>;
    onSchliessen: () => void;
  } = $props();

  let name = $state(untrack(() => einheit.name));
  const anfang = untrack(() => einheit.name);
  let fehler = $state('');
  let laeuft = $state(false);
  let frage = $state(false);
  const loeschbar = $derived(istLoeschbar(einheit));

  async function schliessen() {
    if (laeuft) return;
    if (name.trim() === anfang) {
      onSchliessen();
      return;
    }
    fehler = '';
    laeuft = true;
    try {
      await onSpeichern(name);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }
</script>

<Sheet titel="Einheit" onSchliessen={schliessen} speichert>
  <form class="form" onsubmit={(e) => { e.preventDefault(); void schliessen(); }}>
    <label class="lbl2" for="einheitname">Name</label>
    <input id="einheitname" class="field" bind:value={name} maxlength="20" autocomplete="off" autocapitalize="off" />
    <p class="muted">{gebrauch === 0 ? 'Keine Artikel brauchen sie.' : gebrauch === 1 ? 'Ein Artikel braucht sie.' : `${gebrauch} Artikel brauchen sie.`} Beim Umbenennen bleiben alle Artikel erhalten.</p>
    {#if fehler}
      <p class="fehler" role="alert">{fehler}</p>
      <button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>
    {/if}
  </form>
  <div class="gefahr">
    {#if !loeschbar}
      <p class="muted">Diese Einheit braucht der Preisvergleich. Sie lässt sich umbenennen und ordnen, aber nicht löschen.</p>
    {:else if !frage}
      <button class="btn danger" type="button" onclick={() => (frage = true)}>Einheit löschen …</button>
    {:else}
      <div class="warnbox" role="alert">
        <p>«{einheit.name}» löschen? {gebrauch === 0 ? '' : gebrauch === 1 ? 'Ein Artikel wechselt zu «keine».' : `${gebrauch} Artikel wechseln zu «keine».`}</p>
        <button class="btn danger" type="button" onclick={() => onLoeschen()}>Ja, löschen</button>
        <button class="btn zweit" type="button" onclick={() => (frage = false)}>Abbrechen</button>
      </div>
    {/if}
  </div>
</Sheet>
