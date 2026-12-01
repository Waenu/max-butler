<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { legeArtikelUeberallAn } from '../lib/artikel';
  import { db } from '../lib/instanz';
  import { ladeKategorien } from '../lib/kategorien';
  import { ladeListen } from '../lib/listen';
  import { normalisiereName } from '../lib/normalisieren';
  import { ladeRubriken } from '../lib/rubriken';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { EinheitRecord, Kategorie, Liste, Rubrik } from '../lib/types';
  import Icon from './Icon.svelte';
  import KategorieWahl from './KategorieWahl.svelte';
  import LaedenWahl from './LaedenWahl.svelte';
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
  let kategorien = $state.raw<Kategorie[]>([]);
  let wahl = $state<null | 'kategorie' | 'laeden'>(null);
  let bloecke = $state.raw<{ rubrik: Rubrik; listen: Liste[] }[]>([]);
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let fehler = $state('');
  let laeuft = $state(false);

  async function ladeKat() {
    kategorien = (await ladeKategorien(db)).kategorien;
  }
  const kategorie = $derived(kategorien.find((k) => k.id === kategorieId) ?? null);
  const alleListen = $derived(bloecke.flatMap((b) => b.listen));
  const laedenText = $derived.by(() => {
    const namen = alleListen.filter((l) => gewaehlt.includes(l.id)).map((l) => l.name);
    if (namen.length === 0) return 'Bitte wählen';
    return namen.length <= 2 ? namen.join(', ') : `${namen.slice(0, 2).join(', ')} +${namen.length - 2}`;
  });

  onMount(async () => {
    await ladeKat();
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
    <button type="button" class="wahlzeile" id="katbutton" onclick={() => (wahl = 'kategorie')}>
      <i class="dot" style="--ch:{kategorie?.farbe ?? '200'}"></i>
      <span class="wm"><span class="wv">{kategorie?.name ?? 'Bitte wählen'}</span></span>
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    <p class="lbl2">Läden (Pflicht, mindestens einer)</p>
    <button type="button" class="wahlzeile" id="laedenbutton" onclick={() => (wahl = 'laeden')}>
      <span class="wm"><span class="wv">{laedenText}</span></span>
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    <button class="btn" type="submit" disabled={!gueltig || laeuft}>Speichern</button>
  </form>
</Sheet>

{#if wahl === 'kategorie'}
  <KategorieWahl
    gewaehlt={kategorieId}
    onWaehlen={(id) => {
      kategorieId = id;
      wahl = null;
      void ladeKat();
    }}
    onSchliessen={() => {
      wahl = null;
      void ladeKat();
    }}
    onGeloescht={(id) => (kategorieId = id)}
  />
{:else if wahl === 'laeden'}
  <LaedenWahl {bloecke} {gewaehlt} onSchalten={umschalten} onSchliessen={() => (wahl = null)} />
{/if}
