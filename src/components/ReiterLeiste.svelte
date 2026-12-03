<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  // Reiterleiste mit Pfeilen links und rechts, wo sie nicht ganz ins Fenster passt. Am PC kann man nicht wischen:
  // Pfeile und Mausrad schieben die Leiste, und die Pfeile zeigen, dass es weitergeht.
  let { klasse = '', children }: { klasse?: string; children: Snippet } = $props();

  let leiste: HTMLDivElement | undefined = $state();
  let links = $state(false);
  let rechts = $state(false);

  function messen() {
    if (!leiste) return;
    links = leiste.scrollLeft > 1;
    rechts = leiste.scrollLeft + leiste.clientWidth < leiste.scrollWidth - 1;
  }

  function schieben(richtung: -1 | 1) {
    leiste?.scrollBy({ left: richtung * Math.max(120, leiste.clientWidth * 0.6), behavior: 'smooth' });
  }

  onMount(() => {
    if (!leiste) return;
    const el = leiste;
    // Mausrad über der Leiste schiebt sie seitlich, aber nur, wenn sie überläuft (sonst läuft die Seite normal weiter).
    const rad = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 1 || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener('wheel', rad, { passive: false });
    const gr = new ResizeObserver(messen);
    gr.observe(el);
    const inhalt = new MutationObserver(messen);
    inhalt.observe(el, { childList: true, subtree: true, characterData: true });
    window.addEventListener('resize', messen);
    messen();
    return () => {
      el.removeEventListener('wheel', rad);
      gr.disconnect();
      inhalt.disconnect();
      window.removeEventListener('resize', messen);
    };
  });
</script>

<div class="tabwrap">
  {#if links}
    <button type="button" class="tabpfeil l" tabindex="-1" aria-label="Reiter nach links" onclick={() => schieben(-1)}><Icon name="chevron" size={18} /></button>
  {/if}
  <div class="tabs {klasse}" role="tablist" bind:this={leiste} onscroll={messen}>
    {@render children()}
  </div>
  {#if rechts}
    <button type="button" class="tabpfeil r" tabindex="-1" aria-label="Reiter nach rechts" onclick={() => schieben(1)}><Icon name="chevron" size={18} /></button>
  {/if}
</div>
