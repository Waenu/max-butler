<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { ladeEinheitenSortiert } from '../lib/einheitenVerwaltung';
  import { db } from '../lib/instanz';
  import type { EinheitRecord } from '../lib/types';
  import Sheet from './Sheet.svelte';

  let {
    name,
    anzahl: startAnzahl,
    einheitId: startEinheit,
    onSchliessen,
    onSpeichern,
  }: {
    name: string;
    anzahl: number;
    einheitId: string | null;
    onSchliessen: () => void;
    onSpeichern: (anzahl: number, einheitId: string | null) => Promise<void>;
  } = $props();

  let anzahl = $state<number | null>(untrack(() => startAnzahl));
  let einheitId = $state(untrack(() => startEinheit ?? ''));
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let fehler = $state('');
  let laeuft = $state(false);

  onMount(async () => {
    einheiten = (await ladeEinheitenSortiert(db));
  });

  const schritt = (d: number) => (anzahl = Math.max(0, Math.round(((anzahl ?? 0) + d) * 100) / 100));

  async function sichere() {
    fehler = '';
    if (!anzahl || anzahl <= 0) {
      fehler = 'Die Anzahl muss grösser als 0 sein.';
      verwerfenAngeboten = true;
      return;
    }
    laeuft = true;
    try {
      await onSpeichern(Number(anzahl), einheitId || null);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
      verwerfenAngeboten = true;
    } finally {
      laeuft = false;
    }
  }
  const zustand = () => JSON.stringify([anzahl, einheitId]);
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

<Sheet titel="Anzahl · {name}" onSchliessen={schliessen} speichert>
  <form onsubmit={absenden}>
    <div class="stepper">
      <button type="button" class="iconbtn" aria-label="Eins weniger" onclick={() => schritt(-1)}>−</button>
      <input id="schnellanzahl" class="field" type="number" min="0" step="any" inputmode="decimal" bind:value={anzahl} aria-label="Anzahl" />
      <button type="button" class="iconbtn" aria-label="Eins mehr" onclick={() => schritt(1)}>+</button>
    </div>
    <label class="lbl" for="schnelleinheit">Einheit</label>
    <select id="schnelleinheit" class="field" bind:value={einheitId}>
      <option value="">keine</option>
      {#each einheiten as e (e.id)}<option value={e.id}>{e.name}</option>{/each}
    </select>
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    {#if verwerfenAngeboten}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
  </form>
</Sheet>
