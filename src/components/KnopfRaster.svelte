<script lang="ts">
  import type { Snippet } from 'svelte';
  import { RasterZiehen } from '../lib/raster.svelte';
  import type { Plaetze } from '../lib/plaetze';
  import Icon from './Icon.svelte';

  // Knopfzeile auf festen Plätzen. Leere Plätze sind unsichtbar, ausser beim Verschieben (Knopf etwa 0,6 Sekunden halten und ziehen).
  export type Def = { label: string; icon?: string; text?: string; inhalt?: Snippet; onclick: () => void; pressed?: boolean; klasse?: string };
  let { plaetze, spalten, knoepfe, onAendern, kennung, gross = false }: { plaetze: Plaetze; spalten: number; knoepfe: Record<string, Def>; onAendern: (neu: Plaetze) => void; kennung: string; /** Grosse Knöpfe (Startseite): zweite Reihe nur, wenn dort etwas steht oder beim Verschieben. */ gross?: boolean } = $props();

  const rz = new RasterZiehen({ zellen: '.knopfraster .zelle', plaetze: () => plaetze, onAbsetzen: (neu) => onAendern(neu) });
  // Sichtbare Plätze: bei grossen Knöpfen nur die Reihen bis zum letzten belegten Platz (mindestens eine); beim Verschieben alle.
  const sichtbar = $derived.by(() => {
    if (!gross || rz.gehobenId !== null) return plaetze.length;
    const letzter = plaetze.reduce((m, id, i) => (id ? i : m), -1);
    return Math.max(spalten, Math.ceil((letzter + 1) / spalten) * spalten);
  });
  // Beim Ziehen laufen die Wisch-Gesten der Seite nicht mit (data-kein-wischen).
</script>

<div class="knopfraster" role="toolbar" aria-label="Knopfzeile" data-raster={kennung} data-kein-wischen class:gross style="--sp:{spalten}">
  {#each plaetze as id, i (i)}
    {#if i < sichtbar}
    {@const k = id ? knoepfe[id] : undefined}
    <div class="zelle" data-platz={i} class:frei={!id} class:zieht={rz.gehobenId !== null && (!id || id === rz.gehobenId)} class:ziel={rz.gehobenId !== null && rz.ziel === i}>
      {#if id && k}
        <button
          class="iconbtn kbtn {k.klasse ?? ''}"
          class:gehoben={rz.gehobenId === id}
          data-id={id}
          style={rz.stil(id)}
          aria-label={k.label}
          aria-pressed={k.pressed}
          onclick={() => rz.klick(k.onclick)}
          onpointerdown={(e) => rz.beginn(e, id)}
          onpointermove={rz.bewegen}
          onpointerup={rz.ende}
          onpointercancel={rz.abbruch}
          onpointerleave={rz.verlassen}
        >
          {#if k.inhalt}{@render k.inhalt()}{:else if k.text}<span class="sorttext">{k.text}</span>{:else if k.icon}<Icon name={k.icon} />{/if}
        </button>
      {/if}
    </div>
    {/if}
  {/each}
</div>

<style>
  .knopfraster { display: grid; grid-template-columns: repeat(var(--sp), 1fr); gap: 4px; align-items: center; justify-items: center; width: 100%; }
  .zelle { width: 100%; min-height: 44px; display: grid; place-items: center; border-radius: 12px; border: 1.5px solid transparent; }
  .zelle.zieht { border: 1.5px dashed var(--line); }
  .zelle.ziel { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); }
  .kbtn { touch-action: manipulation; }
  /* Grosse Knöpfe wie in Zeit Butler: fast quadratisch, grosse Rundung, Symbole in der Akzentfarbe, Luft zwischen den Knöpfen. */
  .gross { gap: 12px; padding-inline: 6px; box-sizing: border-box; }
  .gross .zelle { min-height: 72px; border-radius: 22px; }
  .gross .kbtn { width: 100%; height: 72px; border-radius: 22px; background: var(--surface2); color: var(--accent); }
  .gross :global(.kbtn svg) { width: 32px; height: 32px; }
  .gross :global(.kbtn.aaa span.an) { color: var(--accent); }
</style>
