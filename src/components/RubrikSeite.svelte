<script lang="ts">
  import { farbStil } from '../lib/farben';
  import { ladenWebsite } from '../lib/abosIcon';
  import AboIcon from './AboIcon.svelte';
  import { onMount } from 'svelte';
  import { ladeListenUebersicht, type ListenUebersicht } from '../lib/artikel';
  import { anzeige } from '../lib/anzeige.svelte';
  import { db } from '../lib/instanz';
  import { einzahlListe, ladeRubriken } from '../lib/rubriken';
  import {
    ladeSortierung,
    aendereListe,
    legeListeAn,
    loescheListe,
    naechsteSortierung,
    pinneListe,
    setzeListenReihenfolge,
    setzeSortierung,
    stelleListeWiederHer,
    verschiebeListe,
    verschiebeListeZurueck,
    zaehleListeInhalt,
    type Sortierung,
  } from '../lib/listen';
  import { zeigeFehlerToast, zeigeToast } from '../lib/toast.svelte';
  import type { Liste, Rubrik } from '../lib/types';
  import { Ziehen } from '../lib/ziehen.svelte';
  import Icon from './Icon.svelte';
  import { wischen } from '../lib/wischen';
  import LadenOptionen from './LadenOptionen.svelte';
  import NeueListe from './NeueListe.svelte';
  import Vorschau from './Vorschau.svelte';

  let {
    rubrik,
    onZurueck,
    onOeffne,
    onSuche,
    onHome,
    onRechner,
  }: { rubrik: Rubrik; onZurueck: () => void; onOeffne: (l: Liste) => void; onSuche: () => void; onHome: () => void; onRechner: () => void } = $props();

  let uebersicht = $state.raw<ListenUebersicht[]>([]);
  let sortierung = $state<Sortierung>('haeufigkeit');
  let geladen = $state(false);
  let neu = $state(false);
  let ziele = $state.raw<Rubrik[]>([]);
  let bearbeite = $state.raw<null | { u: ListenUebersicht; inhalt: { artikel: number; nurHier: number } }>(null);

  const SORT_TEXT: Record<Sortierung, string> = { handisch: 'eigene Reihenfolge', alphabet: 'A–Z', haeufigkeit: 'nach Häufigkeit' };
  const SORT_KURZ: Record<Sortierung, string> = { handisch: 'EIGENE', alphabet: 'A–Z', haeufigkeit: 'HÄUFIGKEIT' };

  async function laden() {
    // Die Id vorher festhalten: Verlässt man die Seite während des Ladens, ist `rubrik` schon weg.
    const rubrikId = rubrik.id;
    const u = await ladeListenUebersicht(db, rubrikId);
    sortierung = await ladeSortierung(db, rubrikId);
    uebersicht = u;
    ziele = (await ladeRubriken(db)).filter((r) => r.id !== rubrikId && r.typ !== 'abos');
    geladen = true;
  }
  onMount(laden);

  // Wischen: einen Laden nach links wegwischen öffnet ihn.
  $effect(() => {
    if (!anzeige.wischen) return;
    return wischen({
      zeilen: '.lrow[data-id]',
      // Nach rechts wischen führt eine Ebene zurück, hier zum Startbildschirm mit den Rubriken.
      rechts: () => onZurueck(),
      links: (el) => {
        const u = uebersicht.find((x) => x.liste.id === el?.dataset.id);
        if (u) onOeffne(u.liste);
      },
    });
  });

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
        zeigeFehlerToast(e instanceof Error ? e.message : 'Verschieben hat nicht geklappt.');
      }
      await laden();
    },
    onHalten: async (id) => {
      const u = uebersicht.find((x) => x.liste.id === id);
      if (u) bearbeite = { u, inhalt: await zaehleListeInhalt(db, id) };
    },
  });

  async function sortierWeiter() {
    const n = naechsteSortierung(sortierung);
    await setzeSortierung(db, rubrik.id, n);
    await laden();
    zeigeToast(`Sortierung: ${SORT_TEXT[n]}`);
  }

  async function ladenSpeichern(name: string, farbe: string | null, website: string) {
    if (!bearbeite) return;
    await aendereListe(db, bearbeite.u.liste.id, { name, farbe, website });
    bearbeite = null;
    await laden();
  }
  async function pinUmschalten() {
    if (!bearbeite) return;
    await pinneListe(db, rubrik.id, bearbeite.u.liste.id, !bearbeite.u.gepinnt);
    bearbeite = null;
    await laden();
  }
  async function ladenVerschieben(zielId: string) {
    if (!bearbeite) return;
    const { liste } = bearbeite.u;
    const ziel = ziele.find((r) => r.id === zielId);
    const spur = await verschiebeListe(db, liste.id, zielId);
    bearbeite = null;
    await laden();
    zeigeToast(`«${liste.name}» ist jetzt in «${ziel?.name ?? 'der Rubrik'}»`, async () => {
      try {
        await verschiebeListeZurueck(db, spur);
      } catch (e) {
        zeigeFehlerToast(e instanceof Error ? e.message : 'Rückgängig hat nicht geklappt.');
      }
      await laden();
    });
  }
  async function ladenLoeschen() {
    if (!bearbeite) return;
    const { liste } = bearbeite.u;
    const info = await loescheListe(db, liste.id);
    bearbeite = null;
    await laden();
    zeigeToast(`«${liste.name}» gelöscht`, async () => {
      try {
        await stelleListeWiederHer(db, liste.id, info.rubrikZeilenIds);
      } catch (e) {
        zeigeFehlerToast(e instanceof Error ? e.message : 'Wiederherstellen hat nicht geklappt.');
      }
      await laden();
    });
  }

  async function erstellen(name: string, website: string) {
    await legeListeAn(db, rubrik.id, name, { website });
    neu = false;
    await laden();
  }
</script>

<header class="bar bar2">
  <div class="bz1">
    <div class="ttl">
      <div class="t1 kachelname"><i class="lquad" style={farbStil(rubrik.farbe, 'ch')} aria-hidden="true"></i>{rubrik.name}</div>
      <div class="t2">{rubrik.bezeichnungListe.toUpperCase()} · {SORT_KURZ[sortierung]}</div>
    </div>
  </div>
  <div class="bz2">
    <div class="bz2links">
      <button class="iconbtn" onclick={onZurueck} aria-label="Zurück"><Icon name="back" /></button>
    {#if anzeige.knopfHome}
      <button class="iconbtn" onclick={onHome} aria-label="Zum Startbildschirm"><Icon name="home" /></button>
    {/if}
    </div>
    {#if anzeige.knopfSortieren}
    <button class="iconbtn sortbtn" onclick={sortierWeiter} aria-label="Sortierung: {SORT_TEXT[sortierung]}. Tippen zum Wechseln">
      {#if sortierung === 'handisch'}<Icon name="lines" />{:else if sortierung === 'alphabet'}<span class="sorttext">A–Z</span>{:else}<span class="sorttext">123</span>{/if}
    </button>
    {/if}
    {#if anzeige.knopfSucheUeberall}
    <button class="iconbtn" onclick={onSuche} aria-label="Suche überall"><Icon name="search" /></button>
    {/if}
    {#if anzeige.knopfRechner}
      <button class="iconbtn" onclick={onRechner} aria-label="Preisrechner"><Icon name="calc" /></button>
    {/if}
    <button class="iconbtn" onclick={() => (neu = true)} aria-label="{einzahlListe(rubrik.bezeichnungListe)} hinzufügen"><Icon name="plus" /></button>
  </div>
</header>

{#if geladen && uebersicht.length === 0}
  <div class="platz">
    <Icon name={rubrik.symbol} size={40} />
    <p>Noch keine {rubrik.bezeichnungListe}.</p>
    <button class="btn" onclick={() => (neu = true)}>{einzahlListe(rubrik.bezeichnungListe)} anlegen</button>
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
          <span class="lname ladenname"><AboIcon name={u.liste.name} website={ladenWebsite(u.liste)} farbton={u.liste.farbe ?? null} groesse={28} />{#if u.gepinnt}<span class="pinicon" aria-label="angeheftet"><Icon name="pin" size={15} /></span>{/if}{u.liste.name}</span>
          {#if anzeige.vorschau !== 'aus'}<Vorschau namen={u.namen} modus={anzeige.vorschau} />{/if}
        </span>
        {#if anzeige.ladenSumme && u.summe > 0}<span class="lsum">CHF {u.summe.toFixed(2)}</span>{/if}
        {#if anzeige.ladenSummeKorb && u.korbAnzahl > 0}<span class="lsum lkorb" title="Summe im Warenkorb"><Icon name="cart" size={14} /> CHF {u.korbSumme.toFixed(2)}{u.korbOhnePreis > 0 ? ` (${u.korbOhnePreis} ohne Preis)` : ''}</span>{/if}
        {#if anzeige.zaehler}<span class="count" class:zero={u.anzahl === 0}>{u.anzahl}</span>{/if}
      </button>
    {/each}
    {#if z.gehobenId}
      <div class="lrow platzhalter" style="order:{z.platz(z.gehobenId)}" aria-hidden="true"></div>
    {/if}
  </div>
  <p class="hinweis">Halten: bearbeiten oder verschieben. Oben können 3 angeheftet sein.</p>
{/if}

{#if neu}
  <NeueListe titel="{einzahlListe(rubrik.bezeichnungListe)} hinzufügen" onSchliessen={() => (neu = false)} onErstellen={erstellen} />
{/if}

{#if bearbeite}
  <LadenOptionen
    liste={bearbeite.u.liste}
    gepinnt={bearbeite.u.gepinnt}
    anzahlPins={anzahlPins}
    bezeichnung={rubrik.bezeichnungListe}
    inhalt={bearbeite.inhalt}
    onSchliessen={() => (bearbeite = null)}
    onSpeichern={ladenSpeichern}
    onPin={pinUmschalten}
    {ziele}
    onVerschieben={ladenVerschieben}
    onLoeschen={ladenLoeschen}
  />
{/if}
