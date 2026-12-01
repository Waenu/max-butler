<script lang="ts">
  import type { Liste, Rubrik } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // Wie bei rShopping: eine Liste mit Häkchen. Gespeichert wird erst im Artikel selbst.
  let {
    bloecke,
    gewaehlt,
    onSchalten,
    onSchliessen,
  }: {
    bloecke: { rubrik: Rubrik; listen: Liste[] }[];
    gewaehlt: string[];
    onSchalten: (id: string) => void;
    onSchliessen: () => void;
  } = $props();
</script>

<Sheet titel="Wo gibt es den Artikel?" {onSchliessen}>
  <div class="laedenwahl">
    {#each bloecke as b (b.rubrik.id)}
      <div class="cglabel">{b.rubrik.name} · {b.rubrik.bezeichnungListe}</div>
      {#each b.listen as l (l.id)}
        <label class="chkzeile">
          <input type="checkbox" checked={gewaehlt.includes(l.id)} onchange={() => onSchalten(l.id)} />
          <span>{l.name}</span>
        </label>
      {/each}
    {/each}
    {#if bloecke.length === 0}<p class="muted">Lege zuerst einen Laden oder eine Liste an.</p>{/if}
  </div>
  <button class="btn" type="button" onclick={onSchliessen}>Fertig</button>
</Sheet>
