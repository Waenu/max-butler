<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import type { VorschauModus } from '../lib/anzeigeKern';

  // Zeile unter dem Laden-Namen: «laufschrift» lässt alle benötigten Artikel durchlaufen,
  // «wechselnd» zeigt einen nach dem anderen. Läuft nur, solange die Zeile im Bild ist, und nicht bei «weniger Bewegung».
  let { namen, modus }: { namen: string[]; modus: Exclude<VorschauModus, 'aus'> } = $props();

  let host: HTMLSpanElement | undefined = $state();
  let erste: HTMLSpanElement | undefined = $state();
  // Passt der ganze Text in die Zeile, bleibt er stehen (ohne Wiederholung).
  let passt = $state(false);
  let imBild = $state(false);
  let index = $state(0);
  let timer: ReturnType<typeof setInterval> | undefined;
  let beobachter: IntersectionObserver | undefined;

  const text = $derived(namen.join(' · '));
  // Laufzeit nach Textlänge, damit die Geschwindigkeit etwa gleich bleibt (ca. 5 Zeichen pro Sekunde).
  const dauer = $derived(Math.max(10, Math.round(text.length / 5)));

  $effect(() => {
    void text;
    void imBild;
    if (modus !== 'laufschrift' || !host || !erste) return;
    const messe = () => (passt = (erste?.scrollWidth ?? 0) - 40 <= (host?.clientWidth ?? 0));
    messe();
    const ro = new ResizeObserver(messe);
    ro.observe(host);
    return () => ro.disconnect();
  });

  onMount(() => {
    beobachter = new IntersectionObserver(([e]) => (imBild = !!e?.isIntersecting), { threshold: 0.1 });
    if (host) beobachter.observe(host);
    // Versetzt starten, damit nicht alle Zeilen gleichzeitig wechseln.
    index = Math.floor(Math.random() * Math.max(1, namen.length));
    timer = setInterval(() => {
      if (imBild && namen.length > 1) index = (index + 1) % namen.length;
    }, 2000);
  });
  onDestroy(() => {
    clearInterval(timer);
    beobachter?.disconnect();
  });
</script>

<span class="lprev vorschau" bind:this={host} data-modus={modus}>
  {#if namen.length === 0}
    Nichts auf der Liste
  {:else if modus === 'laufschrift'}
    <span class="lauf" class:an={imBild && !passt} class:passt style="--dauer:{dauer}s"><span bind:this={erste}>{text}</span>{#if !passt}<span aria-hidden="true">{text}</span>{/if}</span>
  {:else}
    {#key index}<span class="wechsel">{namen[index % namen.length]}</span>{/key}
  {/if}
</span>
