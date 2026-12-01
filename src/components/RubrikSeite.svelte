<script lang="ts">
  import { onMount } from 'svelte';
  import { ladeListenUebersicht, type ListenUebersicht } from '../lib/artikel';
  import { db } from '../lib/instanz';
  import {
    ladeSortierung,
    legeListeAn,
    MAX_PINS,
    naechsteSortierung,
    pinneListe,
    setzeListenReihenfolge,
    setzeSortierung,
    type Sortierung,
  } from '../lib/listen';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { Liste, Rubrik } from '../lib/types';
  import { Ziehen } from '../lib/ziehen.svelte';
  import Icon from './Icon.svelte';
  import NeueListe from './NeueListe.svelte';
  import Sheet from './Sheet.svelte';

  let { rubrik, onZurueck, onOeffne, onSuche }: { rubrik: Rubrik; onZurueck: () => void; onOeffne: (l: Liste) => void; onSuche: () => void } = $props();

  let uebersicht = $state.raw<ListenUebersicht[]>([]);
  let sortierung = $state<Sortierung>('haeufigkeit');
  let geladen = $state(false);
  let neu = $state(false);
  let bearbeite = $state.raw<null | ListenUebersicht>(null);
  let pinFehler = $state('');

  const SORT_TEXT: Record<Sortierung, string> = { handisch: 'eigene Reihenfolge', alphabet: 'A–Z', haeufigkeit: 'nach Häufigkeit' };
  const SORT_KURZ: Record<Sortierung, string> = { handisch: 'EIGENE', alphabet: 'A–Z', haeufigkeit: 'HÄUFIGKEIT' };

  async function laden() {
    const u = await ladeListenUebersicht(db, rubrik.id);
    sortierung = await ladeSortierung(db, rubrik.id);
    uebersicht = u;
    geladen = true;
  }
  onMount(laden);

  const anzahlPins = $derived(uebersicht.filter((u) => u.gepinnt).length);

  // 1 Sekunde halten: loslassen öffnet die Optionen (anheften), ziehen verschiebt. Verschoben wird nur innerhalb von
  // «oben angeheftet» bzw. «übrige».
  const z = new Ziehen({
    elemente: '.lliste .lrow[data-id]',
    ids: () => uebersicht.map((u) => u.liste.id),
    onAbsetzen: async (ids) => {
      try {
        await setzeListenReihenfolge(db, rubrik.id, ids);
        zeigeToast('Eigene Reihenfolge');
      } catch (e) {
        zeigeToast(e instanceof Error ? e.message : 'Verschieben hat nicht geklappt.');
      }
      await laden();
    },
    onHalten: (id) => {
      pinFehler = '';
      bearbeite = uebersicht.find((u) => u.liste.id === id) ?? null;
    },
  });

  async function sortierWeiter() {
    const n = naechsteSortierung(sortierung);
    await setzeSortierung(db, rubrik.id, n);
    await laden();
    zeigeToast(`Sortierung: ${SORT_TEXT[n]}`);
  }

  async function pinUmschalten() {
    if (!bearbeite) return;
    pinFehler = '';
    try {
      await pinneListe(db, rubrik.id, bearbeite.liste.id, !bearbeite.gepinnt);
      bearbeite = null;
      await laden();
    } catch (e) {
      pinFehler = e instanceof Error ? e.message : 'Das hat nicht geklappt.';
    }
  }

  async function erstellen(name: string) {
    await legeListeAn(db, rubrik.id, name);
    neu = false;
    await laden();
  }
</script>

<header class="bar">
  <button class="iconbtn" onclick={onZurueck} aria-label="Zurück"><Icon name="back" /></button>
  <div class="ttl">
    <div class="t1">{rubrik.name}</div>
    <div class="t2">{rubrik.bezeichnungListe.toUpperCase()} · {SORT_KURZ[sortierung]}</div>
  </div>
  <button class="iconbtn sortbtn" onclick={sortierWeiter} aria-label="Sortierung: {SORT_TEXT[sortierung]}. Tippen zum Wechseln">
    {#if sortierung === 'handisch'}<Icon name="lines" />{:else if sortierung === 'alphabet'}<span class="sorttext">A–Z</span>{:else}<span class="sorttext">123</span>{/if}
  </button>
  <button class="iconbtn" onclick={onSuche} aria-label="Suche überall"><Icon name="search" /></button>
  <button class="iconbtn" onclick={() => (neu = true)} aria-label="{rubrik.bezeichnungListe} hinzufügen"><Icon name="plus" /></button>
</header>

{#if geladen && uebersicht.length === 0}
  <div class="platz">
    <Icon name={rubrik.symbol} size={40} />
    <p>Noch keine {rubrik.bezeichnungListe}.</p>
    <button class="btn" onclick={() => (neu = true)}>{rubrik.bezeichnungListe} anlegen</button>
  </div>
{:else}
  <div class="lliste">
    {#each uebersicht as u (u.liste.id)}
      <button
        class="lrow"
        class:gepinnt={u.gepinnt}
        class:gehoben={z.gehobenId === u.liste.id}
        data-id={u.liste.id}
        data-gruppe={u.gepinnt ? 'pin' : 'normal'}
        style={z.stil(u.liste.id)}
        onclick={() => z.klick(() => onOeffne(u.liste))}
        onpointerdown={(e) => z.beginn(e, u.liste.id)}
        onpointermove={z.bewegen}
        onpointerup={z.ende}
        onpointercancel={z.abbruch}
        onpointerleave={z.verlassen}
        oncontextmenu={(e) => e.preventDefault()}
      >
        <span class="lmain">
          <span class="lname">{#if u.gepinnt}<span class="pinicon" aria-label="angeheftet"><Icon name="pin" size={15} /></span>{/if}{u.liste.name}</span>
          <span class="lprev">{u.vorschau.length ? u.vorschau.join(', ') + (u.anzahl > u.vorschau.length ? ' …' : '') : 'Nichts auf der Liste'}</span>
        </span>
        {#if u.summe > 0}<span class="lsum">{u.summe.toFixed(2)}</span>{/if}
        <span class="count" class:zero={u.anzahl === 0}>{u.anzahl}</span>
      </button>
    {/each}
    {#if z.gehobenId}
      <div class="lrow platzhalter" style="order:{z.platz(z.gehobenId)}" aria-hidden="true"></div>
    {/if}
  </div>
  <p class="hinweis">Halten: anheften oder verschieben. Oben können {MAX_PINS} angeheftet sein.</p>
{/if}

{#if neu}
  <NeueListe titel="{rubrik.bezeichnungListe} hinzufügen" onSchliessen={() => (neu = false)} onErstellen={erstellen} />
{/if}

{#if bearbeite}
  <Sheet titel={bearbeite.liste.name} onSchliessen={() => (bearbeite = null)}>
    <p class="muted">
      {bearbeite.gepinnt ? 'Dieser Eintrag ist oben angeheftet.' : 'Dieser Eintrag ist nicht angeheftet.'}
      {anzahlPins} von {MAX_PINS} sind oben angeheftet.
    </p>
    {#if pinFehler}<p class="fehler" role="alert">{pinFehler}</p>{/if}
    <button class="btn" type="button" onclick={pinUmschalten}>{bearbeite.gepinnt ? 'Nicht mehr oben anheften' : 'Oben anheften'}</button>
  </Sheet>
{/if}
