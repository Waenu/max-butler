<script lang="ts">
  import type { Rubrik } from '../lib/types';
  import { einpassenGruppe } from '../lib/einpassen';
  import { farbStil } from '../lib/farben';
  import { anzeige, setzeAnzeige } from '../lib/anzeige.svelte';
  import AbgleichStreifen from './AbgleichStreifen.svelte';
  import SicherungsHinweis from './SicherungsHinweis.svelte';
  import { mitName } from '../lib/begruessung';
  import Butler from './Butler.svelte';
  import Icon from './Icon.svelte';
  import { FUNKTIONEN_SICHTBAR } from '../lib/variante';
  import { startPlaetze, type KnopfId } from '../lib/anzeigeKern';
  import type { Plaetze } from '../lib/plaetze';
  import KnopfRaster, { type Def } from './KnopfRaster.svelte';
  import { db } from '../lib/instanz';

  let {
    rubriken: alleRubriken,
    zahlen,
    abosOffen,
    name,
    begruessung,
    spruch,
    onOeffnen,
    onNeu,
    onBearbeiten,
    onReihenfolge,
    onSuche,
    onScan,
    onEinstellungen,
    dunkel,
    onDunkel,
    onSchrift,
    onRechner,
    onSpalten,
    schriftStufe,
  }: {
    rubriken: Rubrik[];
    zahlen: Record<string, number>;
    /** Pro Abo-Rubrik: wie viele Zahlungen gerade offen sind. */
    abosOffen: Record<string, number>;
    name: string;
    begruessung: boolean;
    /** Spruch der Begrüssung, wird bei jedem App-Start neu gewählt. */
    spruch: string;
    onOeffnen: (id: string) => void;
    onNeu: () => void;
    onBearbeiten: (id: string) => void;
    onReihenfolge: (ids: string[]) => void;
    onSuche: () => void;
    onScan: () => void;
    onEinstellungen: () => void;
    dunkel: boolean;
    onDunkel: () => void;
    onSchrift: () => void;
    onRechner: () => void;
    onSpalten: () => void;
    schriftStufe: string;
  } = $props();

  const rubriken = $derived(alleRubriken.filter((r) => !r.versteckt));
  // Kacheln: kurzer Tipp öffnet die Rubrik. 1 Sekunde halten hebt die Kachel an:
  // loslassen ohne Bewegung öffnet «Rubrik bearbeiten», ziehen verschiebt sie.
  // Beim Ziehen machen die anderen Kacheln Platz, sobald etwa ein Drittel überdeckt ist.
  const LANGER_DRUCK_MS = 1000;
  const UEBERDECKUNG = 1 / 3;
  let druckTimer: ReturnType<typeof setTimeout> | undefined;
  let schluckeKlick = false;
  let start = { x: 0, y: 0 };
  let gehobenId = $state<string | null>(null);
  let vorschau = $state<string[] | null>(null);
  let schwebe = $state({ x: 0, y: 0, w: 0, h: 0 });
  let griff = { x: 0, y: 0 };
  let bewegt = false;
  let gemiedenId: string | null = null;

  const reihenfolge = $derived(vorschau ?? rubriken.map((r) => r.id));
  const platz = (id: string) => reihenfolge.indexOf(id);

  function sperreScrollen(e: TouchEvent) {
    if (gehobenId && e.cancelable) e.preventDefault();
  }
  function aufraeumen() {
    window.removeEventListener('touchmove', sperreScrollen);
    clearTimeout(druckTimer);
    gehobenId = null;
    vorschau = null;
    gemiedenId = null;
  }

  function druckBeginn(e: PointerEvent, id: string) {
    schluckeKlick = false;
    bewegt = false;
    start = { x: e.clientX, y: e.clientY };
    clearTimeout(druckTimer);
    // Vor dem ersten Berühren anmelden, sonst darf der Browser das Scrollen nicht mehr stoppen.
    window.addEventListener('touchmove', sperreScrollen, { passive: false });
    const el = e.currentTarget as HTMLElement;
    const pid = e.pointerId;
    druckTimer = setTimeout(() => {
      const r = el.getBoundingClientRect();
      griff = { x: start.x - r.left, y: start.y - r.top };
      schwebe = { x: r.left, y: r.top, w: r.width, h: r.height };
      vorschau = rubriken.map((x) => x.id);
      gehobenId = id;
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
    if (!gehobenId) {
      if (Math.abs(mx) > 10 || Math.abs(my) > 10) {
        clearTimeout(druckTimer);
        window.removeEventListener('touchmove', sperreScrollen);
      }
      return;
    }
    if (Math.abs(mx) > 12 || Math.abs(my) > 12) bewegt = true;
    schwebe = { ...schwebe, x: e.clientX - griff.x, y: e.clientY - griff.y };
    // Welche andere Kachel ist am stärksten überdeckt?
    let bestId: string | null = null;
    let bestAnteil = 0;
    for (const el of document.querySelectorAll<HTMLElement>('.grid .tile[data-id]')) {
      const id = el.dataset.id as string;
      if (id === gehobenId) continue;
      const r = el.getBoundingClientRect();
      const bx = Math.max(0, Math.min(schwebe.x + schwebe.w, r.right) - Math.max(schwebe.x, r.left));
      const by = Math.max(0, Math.min(schwebe.y + schwebe.h, r.bottom) - Math.max(schwebe.y, r.top));
      const anteil = (bx * by) / (r.width * r.height);
      if (id === gemiedenId && anteil < 0.15) gemiedenId = null;
      // Die eben verdrängte Kachel springt nicht gleich zurück, sondern erst bei deutlicher Überdeckung.
      const schwelle = id === gemiedenId ? 0.66 : UEBERDECKUNG;
      if (anteil >= schwelle && anteil > bestAnteil) {
        bestAnteil = anteil;
        bestId = id;
      }
    }
    if (bestId && vorschau) {
      const ids = vorschau.filter((x) => x !== gehobenId);
      ids.splice(vorschau.indexOf(bestId), 0, gehobenId);
      vorschau = ids;
      gemiedenId = bestId;
    }
  }

  function absetzen() {
    const id = gehobenId;
    const neu = vorschau;
    const alt = rubriken.map((r) => r.id);
    aufraeumen();
    if (!id || !neu) return;
    if (neu.join() !== alt.join()) onReihenfolge(neu);
    else if (!bewegt && !FUNKTIONEN_SICHTBAR) onBearbeiten(id);
    // Der Klick nach dem Loslassen kommt sofort; danach darf wieder normal getippt werden.
    setTimeout(() => (schluckeKlick = false), 50);
  }
  function druckEnde() {
    if (gehobenId) absetzen();
    else aufraeumen();
  }
  // Nimmt der Browser die Berührung doch an sich (Scrollen), gilt die bisherige Vorschau als abgesetzt.
  function druckAbbruch() {
    if (gehobenId) absetzen();
    else aufraeumen();
  }
  function tipp(id: string) {
    if (schluckeKlick) {
      schluckeKlick = false;
      return;
    }
    onOeffnen(id);
  }

  // Knopfzeile auf festen Plätzen: leere Plätze bleiben Lücken; Knopf etwa 0,6 Sekunden halten und auf einen Platz ziehen.
  const plaetze = $derived(startPlaetze(anzeige));
  const proReihe = $derived(anzeige.knopfLage === 'unten' || anzeige.knopfReihen === 2 ? 6 : 4);
  function plaetzeAendern(neu: Plaetze) {
    anzeige.knopfPlaetze = neu as KnopfId[];
    void setzeAnzeige(db, 'knopfPlaetze', [...neu]);
  }
  const startDefs = $derived<Record<string, Def>>({
    schrift: { label: `Schriftgrösse ändern, jetzt: ${schriftStufe}`, klasse: 'aaa', onclick: onSchrift, inhalt: aaaInhalt },
    dunkel: { label: dunkel ? 'Hellen Modus einschalten' : 'Dunklen Modus einschalten', icon: dunkel ? 'sun' : 'moon', onclick: onDunkel },
    suche: { label: 'Suche überall', icon: 'search', onclick: onSuche },
    scan: { label: 'Strichcode scannen', icon: 'scan', onclick: onScan },
    rechner: { label: 'Preisrechner', icon: 'calc', onclick: onRechner },
    spalten: { label: anzeige.spalten === 2 ? '3 Spalten einschalten' : '2 Spalten einschalten', icon: anzeige.spalten === 2 ? 'spalten3' : 'spalten2', klasse: 'spaltenknopf', onclick: onSpalten },
    einstellungen: { label: 'Einstellungen', icon: 'sliders', onclick: onEinstellungen },
  });
  // Seiten (zuerst nur Testversion): 3 Zeilen pro Seite, die Kachel «Rubrik hinzufügen» steht als letzte. Verschieben geht innerhalb der Seite.
  const NEU_ID = '__neu';
  const proSeite = $derived(anzeige.spalten * 3);
  const seitenListe = $derived.by(() => {
    const ids = [...reihenfolge, NEU_ID];
    const aus: string[][] = [];
    for (let i = 0; i < ids.length; i += proSeite) aus.push(ids.slice(i, i + proSeite));
    return aus;
  });
  let seitenEl: HTMLElement | undefined = $state();
  let seite = $state(0);
  function seitenScroll() {
    if (seitenEl) seite = Math.round(seitenEl.scrollLeft / Math.max(1, seitenEl.clientWidth));
  }
  function gehZuSeite(i: number) {
    seitenEl?.scrollTo({ left: i * (seitenEl?.clientWidth ?? 0), behavior: 'smooth' });
  }
  const stunde = new Date().getHours();
  const datum = new Date().toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' });
</script>

{#snippet aaaInhalt()}
  <span class="a1" class:an={schriftStufe === 'klein'}>A</span><span class="a2" class:an={schriftStufe === 'mittel'}>A</span><span class="a3" class:an={schriftStufe === 'gross'}>A</span>
{/snippet}

{#snippet leiste(spalten: number)}
  <KnopfRaster {plaetze} {spalten} knoepfe={startDefs} onAendern={plaetzeAendern} kennung="start" />
{/snippet}

<header class="bar">
  <span class="wordmark"><Icon name="bow" size={26} />Max Butler</span>
  {#if anzeige.knopfLage === 'oben' && anzeige.knopfReihen === 1}
    <div class="startraster">{@render leiste(proReihe)}</div>
  {/if}
</header>
{#if anzeige.knopfLage === 'oben' && anzeige.knopfReihen === 2}
  <nav class="knopfzeile" aria-label="Knöpfe">{@render leiste(proReihe)}</nav>
{/if}
<AbgleichStreifen onTippen={onEinstellungen} />
<SicherungsHinweis {onEinstellungen} />

{#if begruessung}
  <div class="hero">
    <div class="hl">
      <p class="eyebrow">{datum}</p>
      <h1 class="hello">{mitName(spruch, name)}</h1>
      <p class="sub">Max Butler zu Diensten.</p>
    </div>
    <Butler />
  </div>
{:else}
  <h1 class="hello">Rubriken</h1>
{/if}

{#snippet kachel(r: Rubrik)}
    {@const n = zahlen[r.id] ?? 0}
    {@const kachelText = r.typ === 'abos' ? (n > 0 ? `${n} ${n === 1 ? 'Abo' : 'Abos'}${(abosOffen[r.id] ?? 0) > 0 ? ` · ${abosOffen[r.id]} offen` : ''}` : 'Noch keine Abos') : n > 0 ? `${n} Artikel` : 'Noch leer'}
    <button
      class="tile"
      class:gehoben={gehobenId === r.id}
      data-id={r.id}
      style="{farbStil(r.farbe)}{anzeige.kachelSymbol === 'weiss' ? ';--kt-ic:#fff' : anzeige.kachelSymbol === 'schwarz' ? ';--kt-ic:#111' : ''};order:{platz(r.id)};{gehobenId === r.id ? `position:fixed;left:${schwebe.x}px;top:${schwebe.y}px;width:${schwebe.w}px;height:${schwebe.h}px;margin:0` : ''}"
      onclick={() => tipp(r.id)}
      onpointerdown={(e) => druckBeginn(e, r.id)}
      onpointermove={druckBewegt}
      onpointerup={druckEnde}
      onpointercancel={druckAbbruch}
      onpointerleave={() => {
        if (!gehobenId) clearTimeout(druckTimer);
      }}
      oncontextmenu={(e) => e.preventDefault()}
      aria-label="{r.name}, {kachelText}. {FUNKTIONEN_SICHTBAR ? '1 Sekunde halten zum Verschieben' : '1 Sekunde halten zum Bearbeiten oder Verschieben'}"
    >
      <Icon name={r.symbol === 'bag' ? 'cart' : r.symbol} size={anzeige.spalten === 3 ? 36 : 52} />
      <span class="tb"><span class="tn">{r.name}</span><span class="tc">{kachelText}</span></span>
    </button>
  {#if gehobenId === r.id}
    <div class="tile platzhalter" style="order:{platz(r.id)}" aria-hidden="true"></div>
  {/if}
{/snippet}

{#snippet neuKachel()}
  <button class="tile add" style="order:1000" onclick={onNeu}>
    <Icon name="plus" size={36} />
    <span>Rubrik hinzufügen</span>
  </button>
{/snippet}

{#if anzeige.seiten}
  <div class="seiten" bind:this={seitenEl} onscroll={seitenScroll}>
    {#each seitenListe as seite, si (si)}
      <div class="seite">
        <div class="grid" class:drei={anzeige.spalten === 3} use:einpassenGruppe={`${schriftStufe}|${anzeige.skalaNormal}|${anzeige.skalaGross}|${anzeige.skalaSehrgross}|${anzeige.schriftKachel}|${rubriken.map((x) => x.name).join(',')}`}>
          {#each seite as id (id)}
            {#if id === NEU_ID}{@render neuKachel()}{:else}{@const r = rubriken.find((x) => x.id === id)}{#if r}{@render kachel(r)}{/if}{/if}
          {/each}
        </div>
      </div>
    {/each}
  </div>
  {#if seitenListe.length > 1}
    <div class="punkte" role="tablist" aria-label="Seiten">
      {#each seitenListe as _, si (si)}
        <button role="tab" class="punkt" class:an={si === seite} aria-selected={si === seite} aria-label="Seite {si + 1} von {seitenListe.length}" onclick={() => gehZuSeite(si)}></button>
      {/each}
    </div>
  {/if}
{:else}
<div class="grid" class:drei={anzeige.spalten === 3} use:einpassenGruppe={`${schriftStufe}|${anzeige.skalaNormal}|${anzeige.skalaGross}|${anzeige.skalaSehrgross}|${anzeige.schriftKachel}|${rubriken.map((x) => x.name).join(',')}`}>
  {#each rubriken as r (r.id)}
    {@render kachel(r)}
  {/each}
  <button class="tile add" style="order:1000" onclick={onNeu}>
    <Icon name="plus" size={36} />
    <span>Rubrik hinzufügen</span>
  </button>
</div>
{/if}
{#if anzeige.knopfLage === 'unten'}
  <div class="knopfplatz" aria-hidden="true"></div>
  <nav class="knopfzeile unten" aria-label="Knöpfe">{@render leiste(proReihe)}</nav>
{/if}
<p class="hinweis">{FUNKTIONEN_SICHTBAR ? 'Kachel 1 Sekunde halten: verschieben. Name, Farbe und Löschen: Einstellungen → Kacheln' : 'Kachel 1 Sekunde halten: bearbeiten oder verschieben'}</p>
