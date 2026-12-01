<script lang="ts">
  import { onMount } from 'svelte';
  import { ladeListenUebersicht, type ListenUebersicht } from '../lib/artikel';
  import { db } from '../lib/instanz';
  import { legeListeAn } from '../lib/listen';
  import type { Liste, Rubrik } from '../lib/types';
  import Icon from './Icon.svelte';
  import NeueListe from './NeueListe.svelte';

  let { rubrik, onZurueck, onOeffne, onSuche }: { rubrik: Rubrik; onZurueck: () => void; onOeffne: (l: Liste) => void; onSuche: () => void } = $props();

  let uebersicht = $state.raw<ListenUebersicht[]>([]);
  let geladen = $state(false);
  let neu = $state(false);

  async function laden() {
    uebersicht = await ladeListenUebersicht(db, rubrik.id);
    geladen = true;
  }
  onMount(laden);

  async function erstellen(name: string) {
    await legeListeAn(db, rubrik.id, name);
    neu = false;
    await laden();
  }
</script>

<header class="bar">
  <button class="iconbtn" onclick={onZurueck} aria-label="Zurück"><Icon name="back" /></button>
  <div class="ttl">
    <div class="t1">{rubrik.name}</div>
    <div class="t2">{rubrik.bezeichnungListe.toUpperCase()}</div>
  </div>
  <button class="iconbtn" onclick={onSuche} aria-label="Suche überall"><Icon name="search" /></button>
  <button class="iconbtn" onclick={() => (neu = true)} aria-label="{rubrik.bezeichnungListe} hinzufügen"><Icon name="plus" /></button>
</header>

{#if geladen && uebersicht.length === 0}
  <div class="platz">
    <Icon name={rubrik.symbol} size={40} />
    <p>Noch keine {rubrik.bezeichnungListe}.</p>
    <button class="btn" onclick={() => (neu = true)}>{rubrik.bezeichnungListe} anlegen</button>
  </div>
{:else}
  {#each uebersicht as u (u.liste.id)}
    <button class="lrow" onclick={() => onOeffne(u.liste)}>
      <span class="lmain">
        <span class="lname">{u.liste.name}</span>
        <span class="lprev">{u.vorschau.length ? u.vorschau.join(', ') + (u.anzahl > u.vorschau.length ? ' …' : '') : 'Nichts auf der Liste'}</span>
      </span>
      <span class="count" class:zero={u.anzahl === 0}>{u.anzahl}</span>
    </button>
  {/each}
{/if}

{#if neu}
  <NeueListe titel="{rubrik.bezeichnungListe} hinzufügen" onSchliessen={() => (neu = false)} onErstellen={erstellen} />
{/if}
