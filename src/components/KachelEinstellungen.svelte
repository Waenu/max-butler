<script lang="ts">
  import { untrack } from 'svelte';
  import { eigeneFarbe, farbStil, farbton, leseEigeneFarbe, standardAlsHsv, type Hsv } from '../lib/farben';
  import { thema } from '../lib/thema.svelte';
  import Farbmischer from './Farbmischer.svelte';
  import type { Rubrik } from '../lib/types';
  import Icon from './Icon.svelte';
  import WertKnopf from './WertKnopf.svelte';

  // Alles zu einer Kachel an einem Ort: wählen, Probekachel ansehen, Name, Sichtbarkeit, Farbe und Reiter (im Bearbeiten-Fenster), Löschen.
  let {
    rubriken,
    zahlen,
    onAendern,
    onBearbeiten,
  }: {
    rubriken: Rubrik[];
    zahlen: Record<string, number>;
    onAendern: (id: string, aenderung: { name?: string; versteckt?: boolean; farbe?: string }) => Promise<void>;
    onBearbeiten: (id: string) => void;
  } = $props();

  let gewaehlt = $state(untrack(() => rubriken[0]?.id ?? ''));
  const rubrik = $derived(rubriken.find((r) => r.id === gewaehlt) ?? rubriken[0]);
  let name = $state('');
  let fehler = $state('');
  $effect(() => {
    name = rubrik?.name ?? '';
    fehler = '';
  });

  // Farbe: der Entwurf zeigt sich sofort in der Probekachel, gespeichert wird beim Loslassen.
  let entwurf = $state<Hsv | null>(null);
  $effect(() => {
    void gewaehlt;
    entwurf = null;
  });
  const aktuelleFarbe = $derived(entwurf ? eigeneFarbe(entwurf) : (rubrik?.farbe ?? null));
  const mischerWert = $derived(entwurf ?? leseEigeneFarbe(rubrik?.farbe) ?? standardAlsHsv(farbton(rubrik?.farbe), thema.dunkel));
  const GEMERKT = 'mb-gemerkte-farben';
  let gemerkt = $state<string[]>([]);
  try {
    const roh = JSON.parse(localStorage.getItem(GEMERKT) ?? '[]');
    if (Array.isArray(roh)) gemerkt = roh.filter((x) => typeof x === 'string' && leseEigeneFarbe(x)).slice(0, 12);
  } catch {
    /* ohne gemerkte Farben weiter */
  }
  function speichereGemerkt() {
    try {
      localStorage.setItem(GEMERKT, JSON.stringify(gemerkt));
    } catch {
      /* nicht kritisch */
    }
  }
  async function setzeFarbe(farbe: string) {
    if (!rubrik) return;
    fehler = '';
    try {
      await onAendern(rubrik.id, { farbe });
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das hat nicht geklappt.';
    }
    entwurf = null;
  }
  const merkeFarbe = () => {
    const f = aktuelleFarbe;
    if (f && leseEigeneFarbe(f) && !gemerkt.includes(f)) {
      gemerkt = [f, ...gemerkt].slice(0, 12);
      speichereGemerkt();
    }
  };
  const entferneGemerkte = (f: string) => {
    gemerkt = gemerkt.filter((x) => x !== f);
    speichereGemerkt();
  };

  async function benenne() {
    if (!rubrik || name.trim() === rubrik.name) return;
    fehler = '';
    try {
      await onAendern(rubrik.id, { name });
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das hat nicht geklappt.';
      name = rubrik.name;
    }
  }
  const text = (r: Rubrik) => {
    const n = zahlen[r.id] ?? 0;
    return r.typ === 'abos' ? (n > 0 ? `${n} ${n === 1 ? 'Abo' : 'Abos'}` : 'Noch keine Abos') : n > 0 ? `${n} Artikel` : 'Noch leer';
  };
</script>

{#if rubrik}
  <p class="muted" style="margin-top:0">Tippe eine Kachel an, dann änderst du sie hier. Auf dem Startbildschirm hält man eine Kachel nur noch zum Verschieben.</p>
  <div class="kachelwahl" role="listbox" aria-label="Kachel wählen">
    {#each rubriken as r (r.id)}
      <button type="button" class="mini" class:an={r.id === rubrik.id} class:aus={r.versteckt} role="option" aria-selected={r.id === rubrik.id} aria-label={r.name} style={farbStil(r.farbe)} onclick={() => (gewaehlt = r.id)}>
        <Icon name={r.symbol === 'bag' ? 'cart' : r.symbol} size={22} />
      </button>
    {/each}
  </div>

  <div class="probe-kachel">
    <div class="tile" class:versteckt={rubrik.versteckt} style={farbStil(aktuelleFarbe)} aria-label="Probekachel {rubrik.name}">
      <Icon name={rubrik.symbol === 'bag' ? 'cart' : rubrik.symbol} size={44} />
      <span class="tb"><span class="tn">{rubrik.name}</span><span class="tc">{text(rubrik)}</span></span>
    </div>
  </div>

  <p class="lbl">Farbe</p>
  <Farbmischer wert={mischerWert} onAendern={(c) => (entwurf = c)} onFertig={(c) => setzeFarbe(eigeneFarbe(c))} />
  <div class="mknoepfe">
    <button type="button" class="btn zweit" onclick={() => setzeFarbe(String(farbton(rubrik.farbe)))}>Standard</button>
    <button type="button" class="btn zweit" onclick={merkeFarbe}>+ Farbe merken</button>
  </div>
  {#if gemerkt.length}
    <div class="gemerkt" aria-label="Gemerkte Farben">
      {#each gemerkt as f (f)}
        <span class="gm">
          <button type="button" class="gmfarbe" style={farbStil(f)} aria-label="Gemerkte Farbe {f} verwenden" aria-pressed={aktuelleFarbe === f} onclick={() => setzeFarbe(f)}>{#if aktuelleFarbe === f}✓{/if}</button>
          <button type="button" class="gmx" aria-label="Gemerkte Farbe {f} entfernen" onclick={() => entferneGemerkte(f)}>×</button>
        </span>
      {/each}
    </div>
  {/if}

  <label class="lbl" for="kachelname">Name</label>
  <input id="kachelname" class="field" bind:value={name} maxlength="40" autocomplete="off" onchange={benenne} />
  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}

  <WertKnopf titel="Auf der Startseite" text="Ausgeblendet: die Kachel steht nicht mehr auf dem Startbildschirm, die Rubrik bleibt aber erhalten und über die Suche erreichbar." optionen={[{ id: 'aus', text: 'Versteckt' }, { id: 'ein', text: 'Sichtbar' }]} wert={rubrik.versteckt ? 'aus' : 'ein'} onWahl={(id) => onAendern(rubrik.id, { versteckt: id === 'aus' })} />

  <button class="btn zweit" type="button" onclick={() => onBearbeiten(rubrik.id)}>Farbe, Reiter und Löschen …</button>
{:else}
  <p class="muted">Es gibt noch keine Rubrik.</p>
{/if}
