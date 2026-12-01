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
    onReihenfolge,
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
    onReihenfolge: (ids: string[]) => void;
    onSuche: () => void;
    onEinstellungen: () => void;
    dunkel: boolean;
    onDunkel: () => void;
    onSchrift: () => void;
    schriftStufe: string;
  } = $props();

  // Kacheln: kurzer Tipp öffnet die Rubrik. 1 Sekunde halten hebt die Kachel an:
  // loslassen ohne Bewegung öffnet «Rubrik bearbeiten», ziehen und loslassen verschiebt sie.
  const LANGER_DRUCK_MS = 1000;
  let druckTimer: ReturnType<typeof setTimeout> | undefined;
  let schluckeKlick = false;
  let start = { x: 0, y: 0 };
  let gehobenId = $state<string | null>(null);
  let zielId = $state<string | null>(null);
  let dx = $state(0);
  let dy = $state(0);
  let bewegt = false;

  function kachelnImRaster(): { id: string; el: HTMLElement }[] {
    return [...document.querySelectorAll<HTMLElement>('.grid .tile[data-id]')].map((el) => ({ id: el.dataset.id as string, el }));
  }
  function druckBeginn(e: PointerEvent, id: string) {
    schluckeKlick = false;
    bewegt = false;
    start = { x: e.clientX, y: e.clientY };
    clearTimeout(druckTimer);
    const el = e.currentTarget as HTMLElement;
    const pid = e.pointerId;
    druckTimer = setTimeout(() => {
      gehobenId = id;
      zielId = id;
      dx = 0;
      dy = 0;
      schluckeKlick = true;
      navigator.vibrate?.(30);
      try {
        el.setPointerCapture(pid);
      } catch {
        /* nicht kritisch */
      }
    }, LANGER_DRUCK_MS);
  }
  function druckBewegt(e: PointerEvent) {
    const mx = e.clientX - start.x;
    const my = e.clientY - start.y;
    if (gehobenId) {
      dx = mx;
      dy = my;
      if (Math.abs(mx) > 12 || Math.abs(my) > 12) bewegt = true;
      // Ziel: die Kachel, deren Mitte dem Finger am nächsten ist.
      let best: string | null = gehobenId;
      let bestAbstand = Infinity;
      for (const k of kachelnImRaster()) {
        const r = k.el.getBoundingClientRect();
        const abstand = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        if (abstand < bestAbstand) {
          bestAbstand = abstand;
          best = k.id;
        }
      }
      zielId = best;
    } else if (Math.abs(mx) > 10 || Math.abs(my) > 10) {
      clearTimeout(druckTimer);
    }
  }
  function druckEnde() {
    clearTimeout(druckTimer);
    if (gehobenId) {
      const id = gehobenId;
      const ziel = zielId;
      gehobenId = null;
      zielId = null;
      dx = 0;
      dy = 0;
      if (bewegt && ziel && ziel !== id) {
        const ids = rubriken.map((r) => r.id).filter((x) => x !== id);
        const index = rubriken.findIndex((r) => r.id === ziel);
        ids.splice(index, 0, id);
        onReihenfolge(ids);
      } else if (!bewegt) {
        onBearbeiten(id);
      }
      // Der Klick nach dem Loslassen kommt sofort; danach darf wieder normal getippt werden.
      setTimeout(() => (schluckeKlick = false), 50);
    }
  }
  function druckAbbruch() {
    clearTimeout(druckTimer);
    gehobenId = null;
    zielId = null;
    dx = 0;
    dy = 0;
  }
  // Auf dem Handy würde der Browser sonst scrollen, sobald der Finger sich bewegt.
  function blockiereScrollen(node: HTMLElement) {
    const f = (e: TouchEvent) => {
      if (gehobenId) e.preventDefault();
    };
    node.addEventListener('touchmove', f, { passive: false });
    return { destroy: () => node.removeEventListener('touchmove', f) };
  }
  function tipp(id: string) {
    if (schluckeKlick) {
      schluckeKlick = false;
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
      class:gehoben={gehobenId === r.id}
      class:ziel={gehobenId !== null && zielId === r.id && gehobenId !== r.id}
      data-id={r.id}
      style="--th:{r.farbe ?? '40'};{gehobenId === r.id ? `transform: translate(${dx}px, ${dy}px) scale(1.05)` : ''}"
      use:blockiereScrollen
      onclick={() => tipp(r.id)}
      onpointerdown={(e) => druckBeginn(e, r.id)}
      onpointermove={druckBewegt}
      onpointerup={druckEnde}
      onpointercancel={druckAbbruch}
      onpointerleave={() => {
        if (!gehobenId) clearTimeout(druckTimer);
      }}
      oncontextmenu={(e) => e.preventDefault()}
      aria-label="{r.name}, {n > 0 ? `${n} Artikel` : 'noch leer'}. 1 Sekunde halten zum Bearbeiten oder Verschieben"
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
<p class="hinweis">Kachel 1 Sekunde halten: bearbeiten oder verschieben</p>
