<script lang="ts">
  import type { Rubrik } from '../lib/types';
  import Butler from './Butler.svelte';
  import Icon from './Icon.svelte';

  let {
    rubriken,
    zahlen,
    name,
    begruessung,
    onOeffnen,
    onNeu,
    onSuche,
    onEinstellungen,
  }: {
    rubriken: Rubrik[];
    zahlen: Record<string, number>;
    name: string;
    begruessung: boolean;
    onOeffnen: (id: string) => void;
    onNeu: () => void;
    onSuche: () => void;
    onEinstellungen: () => void;
  } = $props();

  const stunde = new Date().getHours();
  const gruss = stunde < 11 ? 'Guten Morgen' : stunde < 17 ? 'Guten Tag' : 'Guten Abend';
  const datum = new Date().toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' });
</script>

<header class="bar">
  <span class="wordmark"><Icon name="bow" size={26} />Max Butler</span>
  <button class="iconbtn" onclick={onSuche} aria-label="Suche überall"><Icon name="search" /></button>
  <button class="iconbtn" onclick={onEinstellungen} aria-label="Einstellungen"><Icon name="sliders" /></button>
</header>

{#if begruessung}
  <div class="hero">
    <div class="hl">
      <p class="eyebrow">{datum}</p>
      <h1 class="hello">{gruss}, {name}.</h1>
      <p class="sub">Max Butler zu Diensten.</p>
    </div>
    <Butler />
  </div>
{:else}
  <h1 class="hello">Rubriken</h1>
{/if}

<div class="grid">
  {#each rubriken as r (r.id)}
    {@const n = zahlen[r.id] ?? 0}
    <button class="tile" style="--th:{r.farbe ?? '40'}" onclick={() => onOeffnen(r.id)}>
      <Icon name={r.symbol} size={36} />
      <span class="tb"><span class="tn">{r.name}</span><span class="tc">{n > 0 ? `${n} Artikel` : 'Noch leer'}</span></span>
    </button>
  {/each}
  <button class="tile add" onclick={onNeu}>
    <Icon name="plus" size={36} />
    <span>Rubrik hinzufügen</span>
  </button>
</div>
