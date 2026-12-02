<script lang="ts">
  import { untrack } from 'svelte';
  import { KACHEL_FARBEN } from '../lib/rubriken';
  import type { Rubrik } from '../lib/types';
  import Sheet from './Sheet.svelte';

  let {
    rubrik,
    inhalt,
    onSchliessen,
    onSpeichern,
    onLoeschen,
  }: {
    rubrik: Rubrik;
    inhalt: { listen: number; artikel: number };
    onSchliessen: () => void;
    onSpeichern: (name: string, farbe: string) => Promise<void>;
    onLoeschen: () => Promise<void>;
  } = $props();

  // Startwerte bewusst nur einmal übernommen, danach gehören die Felder dem Benutzer.
  let name = $state(untrack(() => rubrik.name));
  let farbe = $state(untrack(() => rubrik.farbe ?? '40'));
  let fehler = $state('');
  let laeuft = $state(false);
  let frage = $state(false);

  async function sichere() {
    fehler = '';
    laeuft = true;
    try {
      await onSpeichern(name, farbe);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
      verwerfenAngeboten = true;
    } finally {
      laeuft = false;
    }
  }
  const zustand = () => JSON.stringify([name, farbe]);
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

<Sheet titel="Rubrik bearbeiten" onSchliessen={schliessen} speichert>
  <form onsubmit={absenden}>
    <label class="lbl" for="rubrikname2">Name</label>
    <input id="rubrikname2" class="field" bind:value={name} maxlength="40" autocomplete="off" />

    <p class="lbl">Farbe</p>
    <div class="farben">
      {#each KACHEL_FARBEN as f (f.farbe)}
        <button type="button" class="farbe" style="--th:{f.farbe}" aria-label={f.name} aria-pressed={farbe === f.farbe} onclick={() => (farbe = f.farbe)}></button>
      {/each}
    </div>

    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    {#if verwerfenAngeboten}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
  </form>

  <div class="gefahr">
    {#if !frage}
      <button class="btn danger" type="button" onclick={() => (frage = true)}>Rubrik löschen …</button>
    {:else}
      <div class="warnbox" role="alert">
        <p>
          «{rubrik.name}» löschen? Enthalten: {inhalt.listen} × {rubrik.bezeichnungListe}, {inhalt.artikel} Artikel auf den Listen.
          Die Artikel selbst bleiben erhalten, sie stehen nur nicht mehr in dieser Rubrik. Du kannst es gleich danach rückgängig machen.
        </p>
        <button class="btn danger" type="button" onclick={onLoeschen}>Ja, löschen</button>
        <button class="btn zweit" type="button" onclick={() => (frage = false)}>Abbrechen</button>
      </div>
    {/if}
  </div>
</Sheet>
