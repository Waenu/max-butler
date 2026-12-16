<script lang="ts">
  import { db } from '../lib/instanz';
  import { anzeige, setzeAnzeige } from '../lib/anzeige.svelte';
  import { leistenKnoepfe, ordneNeu, type Ebene } from '../lib/knoepfe';
  import { Ziehen } from '../lib/ziehen.svelte';
  import Icon from './Icon.svelte';

  // Knopfzeile einer Ebene (Rubrik oder Laden): Reihenfolge und Auswahl aus den Einstellungen.
  // Ein Knopf lässt sich durch langes Halten (etwa 0,6 Sekunden) anheben und an eine andere Stelle ziehen.
  type Def = { label: string; icon?: string; text?: string; onclick: () => void; pressed?: boolean; moeglich?: boolean };
  let { ebene, knoepfe }: { ebene: Ebene; knoepfe: Record<string, Def> } = $props();

  const key = $derived(ebene === 'rubrik' ? ('knoepfeRubrik' as const) : ('knoepfeLaden' as const));
  const cfg = $derived(anzeige[key]);
  const ids = $derived(leistenKnoepfe(cfg, (id) => !!knoepfe[id] && knoepfe[id]!.moeglich !== false));

  const gz = new Ziehen({
    elemente: '.knopfleiste .kbtn[data-id]',
    ids: () => ids,
    dauerMs: 600,
    onAbsetzen: (neu) => {
      const c = anzeige[key];
      const ordnung = ordneNeu(c, ids, neu);
      anzeige[key] = { ordnung, aus: c.aus };
      void setzeAnzeige(db, key, { ordnung, aus: [...c.aus] } as never);
    },
    onHalten: () => {},
  });
</script>

<!-- data-kein-wischen: ein Zug nach rechts in der Leiste ist kein Wisch «eine Ebene zurück». -->
<div class="bz2 knopfleiste" role="toolbar" aria-label="Knopfzeile" data-ebene={ebene} data-kein-wischen>
  {#each ids as id (id)}
    {@const k = knoepfe[id]!}
    <button
      class="iconbtn kbtn"
      class:sortbtn={id === 'sortieren'}
      class:gehoben={gz.gehobenId === id}
      data-id={id}
      data-gruppe="leiste"
      style={gz.stil(id)}
      aria-label={k.label}
      aria-pressed={k.pressed}
      onclick={() => gz.klick(k.onclick)}
      onpointerdown={(e) => gz.beginn(e, id)}
      onpointermove={gz.bewegen}
      onpointerup={gz.ende}
      onpointercancel={gz.abbruch}
      onpointerleave={gz.verlassen}
    >
      {#if k.text}<span class="sorttext">{k.text}</span>{:else if k.icon}<Icon name={k.icon} />{/if}
    </button>
  {/each}
  {#if gz.gehobenId}<span class="kbtn platzhalter" style="order:{gz.platz(gz.gehobenId)}" aria-hidden="true"></span>{/if}
</div>

<style>
  .knopfleiste { justify-content: space-between !important; }
  .kbtn { touch-action: manipulation; }
  .kbtn.gehoben { z-index: 60; box-shadow: 0 10px 24px rgb(0 0 0 / 0.35); background: var(--surface); touch-action: none; transform: scale(1.08); }
  .platzhalter { display: inline-block; width: 44px; height: 44px; border: 1.5px dashed var(--line); border-radius: 12px; }
</style>
