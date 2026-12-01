<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { legeArtikelUeberallAn } from '../lib/artikel';
  import { db } from '../lib/instanz';
  import { gruppiereKategorien, ladeKategorien, type KategorieGruppe } from '../lib/kategorien';
  import { ladeListen } from '../lib/listen';
  import { normalisiereName } from '../lib/normalisieren';
  import { ladeRubriken } from '../lib/rubriken';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { EinheitRecord, Liste, Rubrik } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // vorgabe: Rubrik (und Liste), die schon angehakt ist. Ohne Liste ist nichts vorgewählt.
  let {
    vorgabe,
    name: startName,
    onSchliessen,
    onFertig,
  }: { vorgabe: { rubrikId: string; listeId?: string }; name: string; onSchliessen: () => void; onFertig: () => Promise<void> } = $props();

  // Startwert bewusst nur einmal übernommen, danach gehört das Feld dem Benutzer.
  let name = $state(untrack(() => startName));
  let anzahl = $state<number | null>(1);
  let einheitId = $state('');
  let kategorieId = $state('');
  let gewaehlt = $state<string[]>([]);
  let gruppen = $state.raw<KategorieGruppe[]>([]);
  let bloecke = $state.raw<{ rubrik: Rubrik; listen: Liste[] }[]>([]);
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let fehler = $state('');
  let laeuft = $state(false);

  onMount(async () => {
    const k = await ladeKategorien(db);
    gruppen = gruppiereKategorien(k.ober, k.kategorien);
    const alleRubriken = await ladeRubriken(db);
    const geladen = await Promise.all(alleRubriken.map(async (r) => ({ rubrik: r, listen: await ladeListen(db, r.id) })));
    // Die Rubrik, aus der man kommt, steht zuoberst.
    bloecke = geladen.filter((b) => b.listen.length > 0).sort((a, b) => Number(b.rubrik.id === vorgabe.rubrikId) - Number(a.rubrik.id === vorgabe.rubrikId));
    einheiten = (await db.einheiten.toArray()).filter((e) => e.geloeschtAm === null).sort((a, b) => a.name.localeCompare(b.name, 'de-CH'));
    gewaehlt = vorgabe.listeId ? [vorgabe.listeId] : [];
  });

  const gueltig = $derived(name.trim().length > 0 && !!kategorieId && gewaehlt.length > 0 && !!anzahl && anzahl > 0);

  function umschalten(id: string) {
    gewaehlt = gewaehlt.includes(id) ? gewaehlt.filter((x) => x !== id) : [...gewaehlt, id];
  }

  async function speichern(e: SubmitEvent) {
    e.preventDefault();
    fehler = '';
    laeuft = true;
    try {
      await legeArtikelUeberallAn(db, {
        name,
        anzahl: Number(anzahl),
        einheitId: einheitId || null,
        kategorieId,
        ziele: bloecke.map((b) => ({ rubrikId: b.rubrik.id, listenIds: b.listen.filter((l) => gewaehlt.includes(l.id)).map((l) => l.id) })),
      });
      zeigeToast(`${normalisiereName(name)} hinzugefügt`);
      await onFertig();
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }
</script>

<Sheet titel="Neuer Artikel" {onSchliessen}>
  <form class="form" onsubmit={speichern}>
    <label class="lbl2" for="artname">Name</label>
    <input id="artname" class="field" bind:value={name} autocapitalize="sentences" autocomplete="off" />

    <div class="two">
      <div>
        <label class="lbl2" for="artanzahl">Anzahl</label>
        <input id="artanzahl" class="field" type="number" min="1" step="any" bind:value={anzahl} />
      </div>
      <div>
        <label class="lbl2" for="arteinheit">Einheit</label>
        <select id="arteinheit" class="field" bind:value={einheitId}>
          <option value="">keine</option>
          {#each einheiten as e (e.id)}<option value={e.id}>{e.name}</option>{/each}
        </select>
      </div>
    </div>

    <p class="lbl2">Kategorie (Pflicht)</p>
    {#each gruppen as g (g.ober.id)}
      <div class="cglabel">{g.ober.name}</div>
      <div class="cgroup">
        {#each g.kategorien as k (k.id)}
          <button type="button" class="cc" style="--ch:{k.farbe}" aria-pressed={kategorieId === k.id} onclick={() => (kategorieId = k.id)}>
            <i class="dot" style="--ch:{k.farbe}"></i>{k.name}
          </button>
        {/each}
      </div>
    {/each}

    <p class="lbl2">Wo gibt es den Artikel? (mindestens eine Auswahl)</p>
    {#each bloecke as b (b.rubrik.id)}
      <div class="cglabel">{b.rubrik.name} · {b.rubrik.bezeichnungListe}</div>
      {#each b.listen as l (l.id)}
        <label class="chkline">
          <input type="checkbox" checked={gewaehlt.includes(l.id)} onchange={() => umschalten(l.id)} />{l.name}
        </label>
      {/each}
    {/each}
    {#if bloecke.length === 0}<p class="muted">Lege zuerst einen Laden oder eine Liste an.</p>{/if}

    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    <button class="btn" type="submit" disabled={!gueltig || laeuft}>Speichern</button>
  </form>
</Sheet>
