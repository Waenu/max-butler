<script lang="ts">
  import { db } from '../lib/instanz';
  import { legeEinheitAn } from '../lib/einheitenVerwaltung';
  import type { EinheitRecord } from '../lib/types';

  // Auswahl der Einheit mit «+ Neue Einheit …» am Ende: Die Einheit wird an Ort und Stelle angelegt und gleich gewählt.
  let {
    id,
    wert = $bindable(),
    einheiten = $bindable(),
  }: { id: string; wert: string; einheiten: EinheitRecord[] } = $props();

  const NEU = '__neu__';
  let neu = $state(false);
  let name = $state('');
  let fehler = $state('');
  let laeuft = $state(false);
  let wahl: string = $state(wert);

  // Die Auswahl folgt dem Wert von aussen (zum Beispiel beim Vorbelegen).
  $effect(() => {
    if (!neu) wahl = wert;
  });

  function gewaehlt() {
    if (wahl === NEU) {
      neu = true;
      name = '';
      fehler = '';
      wahl = wert;
      queueMicrotask(() => document.getElementById(`${id}-neu`)?.focus());
    } else {
      wert = wahl;
    }
  }

  async function ergaenzen() {
    if (laeuft || !name.trim()) return;
    laeuft = true;
    fehler = '';
    try {
      const rec = await legeEinheitAn(db, name);
      einheiten = [...einheiten, rec];
      wert = rec.id;
      wahl = rec.id;
      neu = false;
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }
</script>

<select {id} class="field" bind:value={wahl} onchange={gewaehlt}>
  <option value="">keine</option>
  {#each einheiten as e (e.id)}<option value={e.id}>{e.name}</option>{/each}
  <option value={NEU}>+ Neue Einheit …</option>
</select>

{#if neu}
  <!-- Bewusst kein eigenes Formular: Das Fenster darum ist selbst ein Formular. -->
  <div class="neueeinheit">
    <input
      id="{id}-neu"
      class="field"
      bind:value={name}
      placeholder="Name, z. B. Rolle"
      aria-label="Neue Einheit"
      maxlength="20"
      autocomplete="off"
      onkeydown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          void ergaenzen();
        }
      }}
    />
    <button class="btn" type="button" disabled={!name.trim() || laeuft} onclick={ergaenzen}>Ergänzen</button>
    <button class="btn zweit" type="button" onclick={() => (neu = false)}>Abbrechen</button>
  </div>
  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
{/if}
