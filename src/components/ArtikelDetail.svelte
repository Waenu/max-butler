<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { ladeVorkommen, speichereArtikel } from '../lib/artikel';
  import { db } from '../lib/instanz';
  import { gruppiereKategorien, ladeKategorien, type KategorieGruppe } from '../lib/kategorien';
  import { ladeListen } from '../lib/listen';
  import { ladeRubriken } from '../lib/rubriken';
  import type { Artikel, ArtikelRubrik, EinheitRecord, Liste, Rubrik } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // rubrik: Rubrik, aus der der Artikel geöffnet wurde (dort gilt die Menge).
  let {
    artikel,
    zeile,
    rubrik,
    onSchliessen,
    onFertig,
    onLoeschen,
  }: {
    artikel: Artikel;
    zeile: ArtikelRubrik;
    rubrik: Rubrik;
    onSchliessen: () => void;
    onFertig: () => Promise<void>;
    onLoeschen: (a: Artikel) => Promise<void>;
  } = $props();

  // Startwerte bewusst nur einmal übernommen, danach gehören die Felder dem Benutzer.
  let name = $state(untrack(() => artikel.name));
  let anzahl = $state<number | null>(untrack(() => zeile.anzahl));
  let einheitId = $state(untrack(() => zeile.einheitId ?? ''));
  let kategorieId = $state(untrack(() => artikel.kategorieId));
  let prioritaet = $state<number>(untrack(() => artikel.prioritaet));
  let notiz = $state(untrack(() => artikel.notiz ?? ''));
  let gewaehlt = $state<string[]>([]);
  let gruppen = $state.raw<KategorieGruppe[]>([]);
  let bloecke = $state.raw<{ rubrik: Rubrik; listen: Liste[] }[]>([]);
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let fehler = $state('');
  let laeuft = $state(false);
  let frage = $state(false);

  onMount(async () => {
    const k = await ladeKategorien(db);
    gruppen = gruppiereKategorien(k.ober, k.kategorien);
    const alle = await ladeRubriken(db);
    const geladen = await Promise.all(alle.map(async (r) => ({ rubrik: r, listen: await ladeListen(db, r.id) })));
    bloecke = geladen.filter((b) => b.listen.length > 0).sort((a, b) => Number(b.rubrik.id === rubrik.id) - Number(a.rubrik.id === rubrik.id));
    einheiten = (await db.einheiten.toArray()).filter((e) => e.geloeschtAm === null).sort((a, b) => a.name.localeCompare(b.name, 'de-CH'));
    gewaehlt = (await ladeVorkommen(db, artikel.id)).flatMap((v) => v.listen.map((l) => l.id));
  });

  const gueltig = $derived(name.trim().length > 0 && !!kategorieId && !!anzahl && anzahl > 0 && gewaehlt.length > 0);
  /** Rubriken, aus denen der Artikel beim Speichern verschwindet (vorher dabei, jetzt kein Laden mehr gewählt). */
  const entfernt = $derived(bloecke.filter((b) => b.listen.length > 0 && !b.listen.some((l) => gewaehlt.includes(l.id)) && b.rubrik.id === rubrik.id));

  function umschalten(id: string) {
    gewaehlt = gewaehlt.includes(id) ? gewaehlt.filter((x) => x !== id) : [...gewaehlt, id];
  }
  const stern = (n: number) => (prioritaet === n ? 0 : n);

  async function speichern(e: SubmitEvent) {
    e.preventDefault();
    fehler = '';
    laeuft = true;
    try {
      await speichereArtikel(db, artikel.id, rubrik.id, {
        name,
        kategorieId,
        prioritaet,
        notiz,
        anzahl: Number(anzahl),
        einheitId: einheitId || null,
        ziele: bloecke.map((b) => ({ rubrikId: b.rubrik.id, listenIds: b.listen.filter((l) => gewaehlt.includes(l.id)).map((l) => l.id) })),
      });
      await onFertig();
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }
</script>

<Sheet titel="Artikel" {onSchliessen}>
  <form class="form" onsubmit={speichern}>
    <label class="lbl2" for="detname">Name</label>
    <input id="detname" class="field" bind:value={name} autocapitalize="sentences" autocomplete="off" />

    <div class="two">
      <div>
        <label class="lbl2" for="detanzahl">Anzahl in {rubrik.name}</label>
        <input id="detanzahl" class="field" type="number" min="0" step="any" bind:value={anzahl} />
      </div>
      <div>
        <label class="lbl2" for="deteinheit">Einheit</label>
        <select id="deteinheit" class="field" bind:value={einheitId}>
          <option value="">keine</option>
          {#each einheiten as e (e.id)}<option value={e.id}>{e.name}</option>{/each}
        </select>
      </div>
    </div>

    <p class="lbl2">Priorität</p>
    <div class="sterne" role="group" aria-label="Priorität">
      {#each [1, 2, 3, 4, 5] as n (n)}
        <button type="button" class="stern" class:an={prioritaet >= n} aria-label="{n} {n === 1 ? 'Stern' : 'Sterne'}" aria-pressed={prioritaet >= n} onclick={() => (prioritaet = stern(n))}>★</button>
      {/each}
    </div>

    <p class="lbl2">Kategorie</p>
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

    <label class="lbl2" for="detnotiz">Notiz</label>
    <textarea id="detnotiz" class="field" rows="3" bind:value={notiz} placeholder="z.B. Marke, Grösse, Hinweis"></textarea>

    <p class="lbl2">Wo gibt es den Artikel? (mindestens eine Auswahl)</p>
    {#each bloecke as b (b.rubrik.id)}
      <div class="cglabel">{b.rubrik.name} · {b.rubrik.bezeichnungListe}</div>
      {#each b.listen as l (l.id)}
        <label class="chkline">
          <input type="checkbox" checked={gewaehlt.includes(l.id)} onchange={() => umschalten(l.id)} />{l.name}
        </label>
      {/each}
    {/each}
    {#if entfernt.length}<p class="muted">Ohne Auswahl in «{rubrik.name}» verschwindet der Artikel dort.</p>{/if}

    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    <button class="btn" type="submit" disabled={!gueltig || laeuft}>Speichern</button>
  </form>

  <div class="gefahr">
    {#if !frage}
      <button class="btn danger" type="button" onclick={() => (frage = true)}>Artikel löschen …</button>
    {:else}
      <div class="warnbox" role="alert">
        <p>«{artikel.name}» in allen Rubriken löschen? Du kannst es gleich danach rückgängig machen.</p>
        <button class="btn danger" type="button" onclick={() => onLoeschen(artikel)}>Ja, löschen</button>
        <button class="btn zweit" type="button" onclick={() => (frage = false)}>Abbrechen</button>
      </div>
    {/if}
  </div>
</Sheet>
