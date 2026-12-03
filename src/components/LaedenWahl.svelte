<script lang="ts">
  import { onMount } from 'svelte';
  import { holeMeta, setzeMeta } from '../lib/db';
  import { db } from '../lib/instanz';
  import { ZULETZT_PRAEFIX } from '../lib/listen';
  import type { Liste, Rubrik } from '../lib/types';
  import { ladenWebsite } from '../lib/abosIcon';
  import AboIcon from './AboIcon.svelte';
  import Sheet from './Sheet.svelte';

  // Wie bei rShopping: eine Liste mit Häkchen. Gespeichert wird erst im Artikel selbst.
  // Die Läden lassen sich sortieren: in der eigenen Reihenfolge, nach A bis Z oder nach «zuletzt benutzt» (zuletzt geöffnet).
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

  type Sort = 'eigene' | 'alphabet' | 'zuletzt';
  const SORT: [Sort, string][] = [
    ['eigene', 'Wie in der Läden-Liste'],
    ['alphabet', 'A–Z'],
    ['zuletzt', 'Zuletzt benutzt'],
  ];
  const SORT_KEY = 'laedenwahl-sortierung';
  let sort = $state<Sort>('eigene');
  let zuletzt = $state.raw<Map<string, string>>(new Map());

  onMount(async () => {
    const s = await holeMeta<string>(db, SORT_KEY);
    if (s === 'alphabet' || s === 'zuletzt' || s === 'eigene') sort = s;
    zuletzt = new Map((await db.meta.toArray()).filter((m) => m.key.startsWith(ZULETZT_PRAEFIX)).map((m) => [m.key.slice(ZULETZT_PRAEFIX.length), String(m.value)]));
  });

  async function waehle(s: Sort) {
    sort = s;
    await setzeMeta(db, SORT_KEY, s);
  }

  function sortiert(listen: Liste[]): Liste[] {
    if (sort === 'alphabet') return [...listen].sort((a, b) => a.name.localeCompare(b.name, 'de-CH'));
    if (sort === 'zuletzt') {
      // Zuletzt geöffnete zuerst, nie geöffnete am Schluss in der eigenen Reihenfolge.
      return [...listen].sort((a, b) => (zuletzt.get(b.id) ?? '').localeCompare(zuletzt.get(a.id) ?? ''));
    }
    return listen;
  }
</script>

<Sheet titel="Wo gibt es den Artikel?" {onSchliessen} speichert>
  <div class="seg" role="group" aria-label="Läden sortieren">
    {#each SORT as [id, text] (id)}
      <button type="button" aria-pressed={sort === id} onclick={() => waehle(id)}>{text}</button>
    {/each}
  </div>
  <div class="laedenwahl">
    {#each bloecke as b (b.rubrik.id)}
      <div class="cglabel">{b.rubrik.name} · {b.rubrik.bezeichnungListe}</div>
      {#each sortiert(b.listen) as l (l.id)}
        <label class="chkzeile">
          <input type="checkbox" checked={gewaehlt.includes(l.id)} onchange={() => onSchalten(l.id)} />
          <AboIcon name={l.name} website={ladenWebsite(l)} farbton={l.farbe ?? null} groesse={28} />
          <span>{l.name}</span>
        </label>
      {/each}
    {/each}
    {#if bloecke.length === 0}<p class="muted">Lege zuerst einen Laden oder eine Liste an.</p>{/if}
  </div>
</Sheet>
