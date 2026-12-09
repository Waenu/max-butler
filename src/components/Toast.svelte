<script lang="ts">
  import { anzeige } from '../lib/anzeige.svelte';
  import { RUECKGAENGIG_MS, schliesseToast, toast } from '../lib/toast.svelte';
  import { FUNKTIONEN_SICHTBAR } from '../lib/variante';
  import Icon from './Icon.svelte';

  // Alt (normale App): Meldung unten mit «Rückgängig». Neu (Testversion): ist «Rückgängig» ein, steht ein kleiner runder Knopf,
  // den man verschieben kann (die Stelle merkt sich das Gerät). Aus: keine Hinweise und kein Rückgängig, nur Fehler bleiben sichtbar.
  const neu = FUNKTIONEN_SICHTBAR;
  const POS = 'mb-rueckgaengig-pos';
  let pos = $state<{ x: number; y: number } | null>(null);
  try {
    const roh = JSON.parse(localStorage.getItem(POS) ?? 'null');
    if (roh && typeof roh.x === 'number' && typeof roh.y === 'number') pos = { x: roh.x, y: roh.y };
  } catch {
    /* Standardstelle */
  }
  const BREITE = 52;
  const klemme = (x: number, y: number) => ({ x: Math.min(innerWidth - BREITE, Math.max(0, x)), y: Math.min(innerHeight - BREITE, Math.max(0, y)) });
  const stelle = $derived(pos ? klemme(pos.x, pos.y) : { x: innerWidth - BREITE - 16, y: innerHeight - BREITE - 96 });

  let start: { px: number; py: number; x: number; y: number } | null = null;
  let bewegt = false;
  function runter(e: PointerEvent) {
    start = { px: e.clientX, py: e.clientY, x: stelle.x, y: stelle.y };
    bewegt = false;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function bewegtZu(e: PointerEvent) {
    if (!start) return;
    const dx = e.clientX - start.px;
    const dy = e.clientY - start.py;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) bewegt = true;
    if (bewegt) pos = klemme(start.x + dx, start.y + dy);
  }
  async function hoch() {
    const war = bewegt;
    start = null;
    if (war) {
      try {
        localStorage.setItem(POS, JSON.stringify(pos));
      } catch {
        /* nicht kritisch */
      }
      return;
    }
    const f = toast.rueckgaengig;
    schliesseToast();
    if (f) await f();
  }

  async function zurueck() {
    const f = toast.rueckgaengig;
    schliesseToast();
    if (f) await f();
  }
  const zeigeKnopf = $derived(neu && toast.sichtbar && toast.art === 'info' && toast.rueckgaengig !== null && anzeige.rueckgaengig);
  const zeigeZeile = $derived(toast.sichtbar && (!neu || toast.art === 'fehler' || (anzeige.rueckgaengig && toast.rueckgaengig === null)));
</script>

{#if !neu}
  {#if toast.sichtbar}
    <div class="toast" role="status">
      <span>{toast.text}</span>
      {#if toast.rueckgaengig}<button onclick={zurueck}>Rückgängig</button>{/if}
    </div>
  {/if}
{:else}
  {#if zeigeKnopf}
    {#key toast.nummer}
      <button
        class="rueckknopf"
        style="left:{stelle.x}px;top:{stelle.y}px;--dauer:{RUECKGAENGIG_MS}ms"
        aria-label="Rückgängig: {toast.text}"
        title="{toast.text} · Tippen macht es rückgängig, ziehen verschiebt den Knopf"
        onpointerdown={runter}
        onpointermove={bewegtZu}
        onpointerup={hoch}
        onpointercancel={() => (start = null)}
      ><Icon name="undo" size={24} /></button>
    {/key}
  {/if}
  {#if zeigeZeile}
    <div class="toast kurz" class:fehler={toast.art === 'fehler'} role={toast.art === 'fehler' ? 'alert' : 'status'}>{toast.text}</div>
  {/if}
{/if}
