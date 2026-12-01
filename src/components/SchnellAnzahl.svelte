<script lang="ts">
  import { onMount, untrack } from 'svelte';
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
    einheiten = (await db.einheiten.toArray()).filter((e) => e.geloeschtAm === null).sort((a, b) => a.name.localeCompare(b.name, 'de-CH'));
  });

  const schritt = (d: number) => (anzahl = Math.max(0, Math.round(((anzahl ?? 0) + d) * 100) / 100));

  async function fertig(e: SubmitEvent) {
    e.preventDefault();
    fehler = '';
    laeuft = true;
    try {
      await onSpeichern(Number(anzahl), einheitId || null);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }
</script>

<Sheet titel="Anzahl · {name}" {onSchliessen}>
  <form onsubmit={fertig}>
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
    <button class="btn" type="submit" disabled={laeuft || !anzahl || anzahl <= 0}>Fertig</button>
  </form>
</Sheet>
