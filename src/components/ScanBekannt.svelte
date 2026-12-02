<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { ladeEinheitenSortiert } from '../lib/einheitenVerwaltung';
  import { db } from '../lib/instanz';
  import type { Artikel, EinheitRecord, Liste } from '../lib/types';
  import FotoBild from './FotoBild.svelte';
  import Sheet from './Sheet.svelte';

  // Ein Artikel, den die App an seinem Strichcode erkannt hat: nur noch Anzahl und Einheit einstellen.
  // Schliessen (Häkchen) setzt ihn auf die Liste dieses Ladens.
  let {
    artikel,
    liste,
    anzahl: startAnzahl,
    einheitId: startEinheit,
    schonAufListe,
    onSpeichern,
    onSchliessen,
  }: {
    artikel: Artikel;
    liste: Liste;
    anzahl: number;
    einheitId: string | null;
    /** Der Artikel steht in diesem Laden schon auf der Liste. */
    schonAufListe: boolean;
    onSpeichern: (anzahl: number, einheitId: string | null) => Promise<void>;
    onSchliessen: () => void;
  } = $props();

  let anzahl = $state<number | null>(untrack(() => startAnzahl));
  let einheitId = $state(untrack(() => startEinheit ?? ''));
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let fehler = $state('');
  let laeuft = $state(false);
  onMount(async () => {
    einheiten = await ladeEinheitenSortiert(db);
  });

  async function schliessen() {
    if (laeuft) return;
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

<Sheet titel="Gefunden" onSchliessen={schliessen} speichert>
  <form class="form" onsubmit={(e) => { e.preventDefault(); void schliessen(); }}>
    <div class="gefunden">
      {#if artikel.fotoRef}<FotoBild ref={artikel.fotoRef} groesse={64} alt="" />{/if}
      <div>
        <b id="gefundenname">{artikel.name}</b>
        <p class="muted" style="margin:2px 0 0">{schonAufListe ? `Steht schon auf der Liste von ${liste.name}.` : `Kommt auf die Liste von ${liste.name}.`}</p>
      </div>
    </div>
    <div class="two">
      <div>
        <label class="lbl2" for="scananzahl">Anzahl</label>
        <input id="scananzahl" class="field" type="number" min="0" step="any" inputmode="decimal" bind:value={anzahl} />
      </div>
      <div>
        <label class="lbl2" for="scaneinheit">Einheit</label>
        <select id="scaneinheit" class="field" bind:value={einheitId}>
          <option value="">keine</option>
          {#each einheiten as e (e.id)}<option value={e.id}>{e.name}</option>{/each}
        </select>
      </div>
    </div>
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    <button class="btn zweit" type="button" onclick={onSchliessen}>Nicht auf die Liste setzen</button>
  </form>
</Sheet>
