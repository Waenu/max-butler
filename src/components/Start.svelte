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
    onBearbeiten,
    onSuche,
    onEinstellungen,
    dunkel,
    onDunkel,
    onSchrift,
    schriftStufe,
  }: {
    rubriken: Rubrik[];
    zahlen: Record<string, number>;
    name: string;
    begruessung: boolean;
    onOeffnen: (id: string) => void;
    onNeu: () => void;
    onBearbeiten: (id: string) => void;
    onSuche: () => void;
    onEinstellungen: () => void;
    dunkel: boolean;
    onDunkel: () => void;
    onSchrift: () => void;
    schriftStufe: string;
  } = $props();

  // Langer Druck (ca. 0,5 s) auf eine Kachel öffnet «Rubrik bearbeiten», kurzer Tipp öffnet die Rubrik.
  let druckTimer: ReturnType<typeof setTimeout> | undefined;
  let langerDruck = false;
  let start = { x: 0, y: 0 };
  function druckBeginn(e: PointerEvent, id: string) {
    langerDruck = false;
    start = { x: e.clientX, y: e.clientY };
    clearTimeout(druckTimer);
    druckTimer = setTimeout(() => {
      langerDruck = true;
      navigator.vibrate?.(30);
      onBearbeiten(id);
    }, 500);
  }
  function druckBewegt(e: PointerEvent) {
    if (Math.abs(e.clientX - start.x) > 10 || Math.abs(e.clientY - start.y) > 10) clearTimeout(druckTimer);
  }
  const druckEnde = () => clearTimeout(druckTimer);
  function tipp(id: string) {
    if (langerDruck) {
      langerDruck = false;
      return;
    }
    onOeffnen(id);
  }

  const stunde = new Date().getHours();
  const gruss = stunde < 11 ? 'Guten Morgen' : stunde < 17 ? 'Guten Tag' : 'Guten Abend';
  const datum = new Date().toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' });
</script>

<header class="bar">
  <span class="wordmark"><Icon name="bow" size={26} />Max Butler</span>
  <button class="aaa" onclick={onSchrift} aria-label="Schriftgrösse ändern, jetzt: {schriftStufe}"><i><span class="k">A</span><span>A</span><span class="g">A</span></i></button>
  <button class="iconbtn" onclick={onDunkel} aria-label={dunkel ? 'Hellen Modus einschalten' : 'Dunklen Modus einschalten'}><Icon name={dunkel ? 'sun' : 'moon'} /></button>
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
    <button
      class="tile"
      style="--th:{r.farbe ?? '40'}"
      onclick={() => tipp(r.id)}
      onpointerdown={(e) => druckBeginn(e, r.id)}
      onpointermove={druckBewegt}
      onpointerup={druckEnde}
      onpointercancel={druckEnde}
      onpointerleave={druckEnde}
      oncontextmenu={(e) => e.preventDefault()}
      aria-label="{r.name}, {n > 0 ? `${n} Artikel` : 'noch leer'}. Lang drücken zum Bearbeiten"
    >
      <Icon name={r.symbol === 'bag' ? 'cart' : r.symbol} size={52} />
      <span class="tb"><span class="tn">{r.name}</span><span class="tc">{n > 0 ? `${n} Artikel` : 'Noch leer'}</span></span>
    </button>
  {/each}
  <button class="tile add" onclick={onNeu}>
    <Icon name="plus" size={36} />
    <span>Rubrik hinzufügen</span>
  </button>
</div>
