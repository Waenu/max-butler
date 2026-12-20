<script lang="ts">
  import { db } from '../lib/instanz';
  import { istMehr, ladeEinheitenSortiert, legeEinheitAn, setzeEinheitenAnordnung } from '../lib/einheitenVerwaltung';
  import { einheitMitZahl } from '../lib/mehrzahl';
  import type { EinheitRecord } from '../lib/types';

  // Auswahl der Einheit mit «+ Neue Einheit …» am Ende: Die Einheit wird an Ort und Stelle angelegt und gleich gewählt.
  let {
    id,
    wert = $bindable(),
    einheiten = $bindable(),
    anzahl = null,
  }: { id: string; wert: string; einheiten: EinheitRecord[]; /** Mit der Anzahl steht die Einheit in der passenden Zahl (3 Packungen). */ anzahl?: number | string | null } = $props();
  const zahlWert = $derived(anzahl === null || anzahl === '' || !Number.isFinite(Number(anzahl)) ? 1 : Number(anzahl));

  const NEU = '__neu__';
  let neu = $state(false);
  let name = $state('');
  let fehler = $state('');
  let laeuft = $state(false);
  let wahl: string = $state(wert);

  // Gruppen: sofort sichtbar und unter «Mehr …». Die gewählte Einheit liegt sie nie versteckt.
  const normalListe = $derived(einheiten.filter((e) => !istMehr(e)));
  const mehrListe = $derived(einheiten.filter((e) => istMehr(e)));
  let mehrOffen = $state(false);
  $effect(() => {
    if (wert && mehrListe.some((e) => e.id === wert)) mehrOffen = true;
  });

  // Anordnen direkt hier: Einheit etwa 0,6 Sekunden halten und an eine andere Stelle ziehen (auch zwischen den Gruppen).
  let gehoben = $state<string | null>(null);
  let schwebe = $state({ x: 0, y: 0, w: 0, h: 0 });
  let ziel = $state<{ vor: string } | { mehr: boolean } | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let schluckeKlick = false;
  let start = { x: 0, y: 0 };
  let griff = { x: 0, y: 0 };
  const sperre = (e: TouchEvent) => {
    if (gehoben && e.cancelable) e.preventDefault();
  };
  function beginn(e: PointerEvent, eid: string) {
    schluckeKlick = false;
    start = { x: e.clientX, y: e.clientY };
    clearTimeout(timer);
    window.addEventListener('touchmove', sperre, { passive: false });
    const el = e.currentTarget as HTMLElement;
    timer = setTimeout(() => {
      const r = el.getBoundingClientRect();
      griff = { x: start.x - r.left, y: start.y - r.top };
      schwebe = { x: r.left, y: r.top, w: r.width, h: r.height };
      gehoben = eid;
      schluckeKlick = true;
      navigator.vibrate?.(30);
      window.addEventListener('pointermove', bewegen);
      window.addEventListener('pointerup', ende);
      window.addEventListener('pointercancel', ende);
    }, 600);
  }
  function vorLangemDruck(e: PointerEvent) {
    if (gehoben) return;
    if (Math.abs(e.clientX - start.x) > 10 || Math.abs(e.clientY - start.y) > 10) {
      clearTimeout(timer);
      window.removeEventListener('touchmove', sperre);
    }
  }
  /** Losgelassen oder abgebrochen, bevor die Einheit angehoben wurde: nichts anheben. */
  function abbruch() {
    if (gehoben) return;
    clearTimeout(timer);
    window.removeEventListener('touchmove', sperre);
  }
  function bewegen(e: PointerEvent) {
    if (!gehoben) return;
    schwebe = { ...schwebe, x: e.clientX - griff.x, y: e.clientY - griff.y };
    let neu: typeof ziel = null;
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      const chip = (el as HTMLElement).closest?.('[data-eid]') as HTMLElement | null;
      if (chip && chip.dataset.eid !== gehoben) {
        neu = { vor: chip.dataset.eid! };
        break;
      }
      const g = (el as HTMLElement).closest?.('[data-gruppe]') as HTMLElement | null;
      if (g) {
        neu = { mehr: g.dataset.gruppe === 'mehr' };
        if (g.dataset.gruppe === 'mehr') mehrOffen = true;
        break;
      }
    }
    ziel = neu;
  }
  async function ende() {
    window.removeEventListener('pointermove', bewegen);
    window.removeEventListener('pointerup', ende);
    window.removeEventListener('pointercancel', ende);
    window.removeEventListener('touchmove', sperre);
    clearTimeout(timer);
    const id = gehoben;
    const z = ziel;
    gehoben = null;
    ziel = null;
    setTimeout(() => (schluckeKlick = false), 50);
    if (!id || !z) return;
    const ohne = einheiten.filter((e) => e.id !== id);
    let normal = ohne.filter((e) => !istMehr(e)).map((e) => e.id);
    let mehr = ohne.filter((e) => istMehr(e)).map((e) => e.id);
    if ('vor' in z) {
      const ziegMehr = mehr.includes(z.vor);
      const liste = ziegMehr ? mehr : normal;
      liste.splice(liste.indexOf(z.vor), 0, id);
    } else if (z.mehr) mehr.push(id);
    else normal.push(id);
    await setzeEinheitenAnordnung(db, normal, mehr);
    einheiten = await ladeEinheitenSortiert(db, 'eigene');
  }
  function waehle(eid: string) {
    if (schluckeKlick) return;
    wert = eid;
    wahl = eid;
  }

  // Die Auswahl folgt dem Wert von aussen (zum Beispiel beim Vorbelegen).
  $effect(() => {
    if (!neu) wahl = wert;
  });

  function gewaehlt() {
    if (wahl === NEU) {
      neu = true;
      name = '';
      fehler = '';
      wahl = wert;
      queueMicrotask(() => document.getElementById(`${id}-neu`)?.focus());
    } else {
      wert = wahl;
    }
  }

  async function ergaenzen() {
    if (laeuft || !name.trim()) return;
    laeuft = true;
    fehler = '';
    try {
      const rec = await legeEinheitAn(db, name);
      einheiten = [...einheiten, rec];
      wert = rec.id;
      wahl = rec.id;
      neu = false;
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }
</script>

<div {id} class="einwahl" role="radiogroup" aria-label="Einheit">
  <div class="echips" data-gruppe="normal">
    <button type="button" class="echip" role="radio" aria-checked={wert === ''} class:an={wert === ''} onclick={() => waehle('')}>keine</button>
    {#each normalListe as e (e.id)}
      <button
        type="button"
        class="echip"
        class:an={wert === e.id}
        class:gehoben={gehoben === e.id}
        class:ziel={ziel && 'vor' in ziel && ziel.vor === e.id}
        role="radio"
        aria-checked={wert === e.id}
        data-eid={e.id}
        style={gehoben === e.id ? `position:fixed;left:${schwebe.x}px;top:${schwebe.y}px;width:${schwebe.w}px;height:${schwebe.h}px;margin:0;z-index:70;pointer-events:none;` : ''}
        onpointerdown={(ev) => beginn(ev, e.id)}
        onpointermove={vorLangemDruck}
        onpointerup={abbruch}
        onpointercancel={abbruch}
        onpointerleave={abbruch}
        onclick={() => waehle(e.id)}
        oncontextmenu={(ev) => ev.preventDefault()}>{einheitMitZahl(e.name, zahlWert)}</button>
    {/each}
  </div>
  <div class="emehrzeile">
    <button type="button" class="emehr" class:ziel={ziel && 'mehr' in ziel && ziel.mehr} aria-expanded={mehrOffen} onclick={() => (mehrOffen = !mehrOffen)}>{mehrOffen ? 'Weniger ▴' : `Mehr … (${mehrListe.length}) ▾`}</button>
    <button type="button" class="echip neu" onclick={() => { wahl = NEU; gewaehlt(); }}>+ Neue Einheit …</button>
  </div>
  {#if mehrOffen}
    <div class="echips" data-gruppe="mehr">
      {#each mehrListe as e (e.id)}
        <button
          type="button"
          class="echip"
          class:an={wert === e.id}
          class:gehoben={gehoben === e.id}
          class:ziel={ziel && 'vor' in ziel && ziel.vor === e.id}
          role="radio"
          aria-checked={wert === e.id}
          data-eid={e.id}
          style={gehoben === e.id ? `position:fixed;left:${schwebe.x}px;top:${schwebe.y}px;width:${schwebe.w}px;height:${schwebe.h}px;margin:0;z-index:70;pointer-events:none;` : ''}
          onpointerdown={(ev) => beginn(ev, e.id)}
          onpointermove={vorLangemDruck}
        onpointerup={abbruch}
        onpointercancel={abbruch}
        onpointerleave={abbruch}
          onclick={() => waehle(e.id)}
          oncontextmenu={(ev) => ev.preventDefault()}>{einheitMitZahl(e.name, zahlWert)}</button>
      {:else}
        <span class="muted" style="margin:0">Hierher ziehen, was seltener gebraucht wird.</span>
      {/each}
    </div>
  {/if}
  <p class="muted" style="margin:6px 0 0">Halten und ziehen: Reihenfolge ändern.</p>
</div>

{#if neu}
  <!-- Bewusst kein eigenes Formular: Das Fenster darum ist selbst ein Formular. -->
  <div class="neueeinheit">
    <input
      id="{id}-neu"
      class="field"
      bind:value={name}
      placeholder="Name, z. B. Rolle"
      aria-label="Neue Einheit"
      maxlength="20"
      autocomplete="off"
      onkeydown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          void ergaenzen();
        }
      }}
    />
    <button class="btn" type="button" disabled={!name.trim() || laeuft} onclick={ergaenzen}>Ergänzen</button>
    <button class="btn zweit" type="button" onclick={() => (neu = false)}>Abbrechen</button>
  </div>
  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
{/if}

<style>
  .einwahl { display: flex; flex-direction: column; gap: 6px; }
  .echips { display: flex; flex-wrap: wrap; gap: 6px; min-height: 44px; align-content: flex-start; }
  .echip { padding: 10px 14px; border-radius: 12px; background: var(--surface2); border: 2px solid transparent; font-weight: 600; touch-action: manipulation; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .echip.an { border-color: var(--accent); }
  .echip.neu { background: transparent; border: 2px dashed var(--line); color: var(--muted); }
  .echip.gehoben { box-shadow: 0 8px 20px rgb(0 0 0 / 0.35); background: var(--surface); touch-action: none; }
  .echip.ziel { border-left: 5px solid var(--accent); }
  .emehrzeile { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
  .emehr { padding: 10px 14px; border-radius: 12px; border: 2px solid var(--line); font-weight: 600; }
  .emehr.ziel { border-color: var(--accent); }
</style>
