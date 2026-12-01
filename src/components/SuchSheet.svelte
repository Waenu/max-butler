<script lang="ts">
  import { onMount } from 'svelte';
  import { fuegeZuRubrikHinzu, ladeRubrikZeilen, ladeSuchArtikel, ordneListeZu, setzeStatus, type SuchEintrag } from '../lib/artikel';
  import { db } from '../lib/instanz';
  import { normalisiereName } from '../lib/normalisieren';
  import { LOKALER_BENUTZER } from '../lib/rubriken';
  import { kannNeuAnlegen, sucheArtikel } from '../lib/suche';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { ArtikelRubrik, Liste, Rubrik } from '../lib/types';
  import Icon from './Icon.svelte';
  import Markiert from './Markiert.svelte';
  import Sheet from './Sheet.svelte';

  let {
    rubrik,
    liste,
    onSchliessen,
    onGeaendert,
    onNeu,
  }: {
    rubrik: Rubrik;
    liste: Liste;
    onSchliessen: () => void;
    onGeaendert: () => Promise<void>;
    onNeu: (name: string) => void;
  } = $props();

  let alle = $state.raw<SuchEintrag[]>([]);
  let zeilen = $state.raw<Map<string, ArtikelRubrik>>(new Map());
  let eingabe = $state('');
  let frage = $state<null | { artikelId: string; name: string }>(null);
  let feld: HTMLInputElement | undefined = $state();

  async function laden() {
    alle = await ladeSuchArtikel(db);
    zeilen = await ladeRubrikZeilen(db, rubrik.id);
  }
  onMount(async () => {
    await laden();
    feld?.focus();
  });

  const treffer = $derived(sucheArtikel(alle, eingabe, 12));
  const neuMoeglich = $derived(kannNeuAnlegen(alle, eingabe));
  const sauber = $derived(normalisiereName(eingabe));

  async function aufDieListe(t: SuchEintrag) {
    const z = zeilen.get(t.id);
    if (!z) {
      await fuegeZuRubrikHinzu(db, t.id, rubrik.id, [liste.id]);
    } else {
      await setzeStatus(db, rubrik.id, t.id, 'benoetigt', LOKALER_BENUTZER, undefined, liste.id);
      const inListe = await db.artikelListen.where('[artikelId+listeId]').equals([t.id, liste.id]).count();
      if (!inListe) frage = { artikelId: t.id, name: t.name };
    }
    zeigeToast(`${t.name} steht auf der Liste`);
    await laden();
    await onGeaendert();
  }

  async function zuordnen() {
    if (!frage) return;
    await ordneListeZu(db, frage.artikelId, rubrik.id, liste.id);
    frage = null;
    await onGeaendert();
  }
</script>

<Sheet titel="Artikel suchen" {onSchliessen}>
  <input bind:this={feld} class="field" type="search" placeholder="Artikel eingeben, z.B. «sc»" autocomplete="off" autocapitalize="sentences" aria-label="Artikel suchen" bind:value={eingabe} />
  <p class="muted">{rubrik.name} · {liste.name}</p>

  {#if frage}
    <div class="ask">
      <span>«{frage.name}» gehört noch nicht zu {liste.name}. Auch zuordnen?</span>
      <button onclick={zuordnen}>Ja</button>
      <button onclick={() => (frage = null)}>Nein</button>
    </div>
  {/if}

  {#if !eingabe.trim()}
    <p class="muted">Tippe los. Treffer erscheinen sofort, z.B. «sc».</p>
  {:else}
    {#each treffer as t (t.artikel.id)}
      {@const z = zeilen.get(t.artikel.id)}
      <div class="res">
        <div class="rmain">
          <div class="rname"><Markiert text={t.artikel.name} suche={eingabe} /></div>
          <div class="rsub">{!z ? 'in dieser Rubrik noch nicht' : z.status === 'benoetigt' ? 'schon auf der Liste' : z.status === 'imWarenkorb' ? 'schon im Warenkorb' : z.status === 'bestellt' ? 'unterwegs' : 'nicht auf der Liste'}</div>
        </div>
        {#if !z}
          <button class="mini" onclick={() => aufDieListe(t.artikel)}>In {rubrik.name}</button>
        {:else if z.status === 'vorhanden'}
          <button class="mini" onclick={() => aufDieListe(t.artikel)}>Auf die Liste</button>
        {/if}
      </div>
    {/each}
    {#if neuMoeglich}
      <button class="addrow" onclick={() => onNeu(sauber)}><Icon name="plus" />«{sauber}» hinzufügen</button>
    {:else if treffer.length === 0}
      <p class="muted">Keine Treffer.</p>
    {/if}
  {/if}
</Sheet>
