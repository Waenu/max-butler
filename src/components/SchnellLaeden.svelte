<script lang="ts">
  import { onMount } from 'svelte';
  import { ladeVorkommen } from '../lib/artikel';
  import { db } from '../lib/instanz';
  import { ladeListen } from '../lib/listen';
  import { ladeRubriken } from '../lib/rubriken';
  import { zeigeFehlerToast, zeigeToast } from '../lib/toast.svelte';
  import type { Liste, Rubrik } from '../lib/types';
  import LaedenWahl from './LaedenWahl.svelte';

  // «Verfügbar bei …»: Läden-Auswahl direkt aus dem Schnellmenü. Gespeichert wird beim Schliessen.
  let {
    artikelId,
    rubrikId,
    onSchliessen,
    onSpeichern,
  }: {
    artikelId: string;
    rubrikId: string;
    onSchliessen: () => void;
    onSpeichern: (ziele: { rubrikId: string; listenIds: string[] }[]) => Promise<void>;
  } = $props();

  let bloecke = $state.raw<{ rubrik: Rubrik; listen: Liste[] }[]>([]);
  let gewaehlt = $state<string[]>([]);
  let anfang: string[] | null = null;

  onMount(async () => {
    const alle = await ladeRubriken(db);
    const g = await Promise.all(alle.map(async (r) => ({ rubrik: r, listen: await ladeListen(db, r.id) })));
    bloecke = g.filter((b) => b.listen.length > 0).sort((a, b) => Number(b.rubrik.id === rubrikId) - Number(a.rubrik.id === rubrikId));
    gewaehlt = (await ladeVorkommen(db, artikelId)).flatMap((v) => v.listen.map((l) => l.id));
    anfang = [...gewaehlt].sort();
  });

  function umschalten(id: string) {
    gewaehlt = gewaehlt.includes(id) ? gewaehlt.filter((x) => x !== id) : [...gewaehlt, id];
  }

  async function schliessen() {
    if (!anfang || JSON.stringify([...gewaehlt].sort()) === JSON.stringify(anfang)) {
      onSchliessen();
      return;
    }
    try {
      await onSpeichern(bloecke.map((b) => ({ rubrikId: b.rubrik.id, listenIds: b.listen.filter((l) => gewaehlt.includes(l.id)).map((l) => l.id) })));
    } catch (err) {
      zeigeFehlerToast(err instanceof Error ? err.message : 'Das hat nicht geklappt.');
    }
  }
</script>

<LaedenWahl {bloecke} {gewaehlt} onSchalten={umschalten} onSchliessen={schliessen} />
