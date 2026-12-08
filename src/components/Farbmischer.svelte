<script lang="ts">
  import { eigeneFarbe, hsvZuRgb, leseEigeneFarbe, MIN_HELLIGKEIT, type Hsv } from '../lib/farben';

  // Farbmischer wie in Zeit Butler: Feld mit Farbton (waagrecht) und Sättigung (senkrecht), darunter die Helligkeit (mindestens 15 %).
  // `wert` ist «H:S:V» (siehe farben.ts). `onAendern` kommt laufend, `onFertig` beim Loslassen.
  let { wert, onAendern, onFertig }: { wert: Hsv; onAendern: (c: Hsv) => void; onFertig: (c: Hsv) => void } = $props();

  let feld: HTMLElement | undefined = $state();
  let zieht = false;

  function ausPunkt(e: PointerEvent): Hsv {
    const r = feld!.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    return { h: Math.min(359, x * 360), s: (1 - y) * 100, v: wert.v };
  }
  function runter(e: PointerEvent) {
    zieht = true;
    feld!.setPointerCapture(e.pointerId);
    onAendern(ausPunkt(e));
  }
  function bewegt(e: PointerEvent) {
    if (zieht) onAendern(ausPunkt(e));
  }
  function hoch(e: PointerEvent) {
    if (!zieht) return;
    zieht = false;
    onFertig(ausPunkt(e));
  }
  const rgb = $derived(hsvZuRgb({ h: wert.h, s: wert.s, v: 100 }).map(Math.round).join(' '));
</script>

<div class="mischer">
  <div
    bind:this={feld}
    class="mfeld"
    role="slider"
    tabindex="0"
    aria-label="Farbton und Sättigung"
    aria-valuetext="Farbton {Math.round(wert.h)} Grad, Sättigung {Math.round(wert.s)} Prozent"
    aria-valuenow={Math.round(wert.h)}
    style="filter:brightness({wert.v / 100})"
    onpointerdown={runter}
    onpointermove={bewegt}
    onpointerup={hoch}
    onpointercancel={hoch}
  >
    <span class="mpunkt" style="left:{(wert.h / 360) * 100}%;top:{(1 - wert.s / 100) * 100}%;background:rgb({rgb})"></span>
  </div>
  <label class="lbl2" for="mhell">Helligkeit {Math.round(wert.v)} %</label>
  <input id="mhell" class="mhell" type="range" min={MIN_HELLIGKEIT} max="100" step="1" value={Math.round(wert.v)} aria-label="Helligkeit" oninput={(e) => onAendern({ ...wert, v: Number(e.currentTarget.value) })} onchange={(e) => onFertig({ ...wert, v: Number(e.currentTarget.value) })} />
</div>

<style>
  .mischer { margin: 8px 0 12px; }
  .mfeld {
    position: relative;
    height: 150px;
    border-radius: 14px;
    touch-action: none;
    cursor: crosshair;
    background: linear-gradient(to top, #fff, rgba(255, 255, 255, 0)), linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
  }
  .mpunkt { position: absolute; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 0 0 1.5px #000; pointer-events: none; }
  .mhell { width: 100%; accent-color: var(--accent); height: 36px; }
</style>
