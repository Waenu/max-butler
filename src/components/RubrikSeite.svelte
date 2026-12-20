<script lang="ts">
  import Knopfleiste from './Knopfleiste.svelte';
  import { farbStil } from '../lib/farben';
  import { ladenWebsite } from '../lib/abosIcon';
  import AboIcon from './AboIcon.svelte';
  import { onMount } from 'svelte';
  import { ladeListenUebersicht, leereLaden, planeLadenLeeren, type LadenLeeren, type ListenUebersicht } from '../lib/artikel';
  import { anzeige, setzeAnzeige } from '../lib/anzeige.svelte';
  import { db } from '../lib/instanz';
  import { einzahlListe, ladeRubriken } from '../lib/rubriken';
  import {
    ladeSortierung,
    aendereListe,
    legeListeAn,
    loescheListe,
    naechsteSortierung,
    pinneListe,
    ladeVerborgeneListen,
    setzeListeVerborgen,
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
  import Sheet from './Sheet.svelte';

  let {
    rubrik,
    onZurueck,
    onOeffne,
    onSuche,
    onHome,
    onRechner,
    onEinstellungen,
  }: { rubrik: Rubrik; onZurueck: () => void; onOeffne: (l: Liste) => void; onSuche: () => void; onHome: () => void; onRechner: () => void; onEinstellungen: () => void } = $props();

  let uebersicht = $state.raw<ListenUebersicht[]>([]);
  let sortierung = $state<Sortierung>('haeufigkeit');
  let geladen = $state(false);
  let neu = $state(false);
  // «Laden leeren»: Tipp aufs Laden-Icon, danach eine Frage mit Zahl der betroffenen Artikel.
  let leeren = $state<{ liste: Liste; plan: LadenLeeren } | null>(null);
  async function frageLeeren(liste: Liste) {
    leeren = { liste, plan: await planeLadenLeeren(db, rubrik.id, liste.id) };
  }
  async function leerenAusfuehren() {
    if (!leeren) return;
    const { liste, plan } = leeren;
    leeren = null;
    const zurueck = await leereLaden(db, rubrik.id, liste.id, plan.artikelIds);
    await laden();
    zeigeToast(`${plan.artikelIds.length} Artikel zurück im Sortiment (${liste.name})`, async () => {
      await zurueck();
      await laden();
    });
  }
  let ziele = $state.raw<Rubrik[]>([]);
  let verborgene = $state.raw<Liste[]>([]);
  let verborgeneOffen = $state(false);
  let bearbeite = $state.raw<null | { u: ListenUebersicht; inhalt: { artikel: number; nurHier: number } }>(null);

  const SORT_TEXT: Record<Sortierung, string> = { handisch: 'eigene Reihenfolge', alphabet: 'A–Z', haeufigkeit: 'nach Häufigkeit' };
  const SORT_KURZ: Record<Sortierung, string> = { handisch: 'EIGENE', alphabet: 'A–Z', haeufigkeit: 'HÄUFIGKEIT' };

  async function laden() {
    // Die Id vorher festhalten: Verlässt man die Seite während des Ladens, ist `rubrik` schon weg.
    const rubrikId = rubrik.id;
    const u = await ladeListenUebersicht(db, rubrikId);
    sortierung = await ladeSortierung(db, rubrikId);
    uebersicht = u;
    verborgene = await ladeVerborgeneListen(db, rubrikId);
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
  async function ladenVerbergen() {
    if (!bearbeite) return;
    const { liste } = bearbeite.u;
    await setzeListeVerborgen(db, liste.id, true);
    bearbeite = null;
    await laden();
    zeigeToast(`«${liste.name}» ausgeblendet`, async () => {
      await setzeListeVerborgen(db, liste.id, false);
      await laden();
    });
  }
  async function ladenEinblenden(l: Liste) {
    await setzeListeVerborgen(db, l.id, false);
    await laden();
    zeigeToast(`«${l.name}» wieder eingeblendet`);
  }
  async function oeffneOptionen(u: ListenUebersicht) {
    bearbeite = { u, inhalt: await zaehleListeInhalt(db, u.liste.id) };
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
  <Knopfleiste
    ebene="rubrik"
    knoepfe={{
      zurueck: { label: 'Zurück', icon: 'back', onclick: onZurueck },
      home: { label: 'Zum Startbildschirm', icon: 'home', onclick: onHome },
      sortieren: { label: `Sortierung: ${SORT_TEXT[sortierung]}. Tippen zum Wechseln`, icon: sortierung === 'handisch' ? 'lines' : undefined, text: sortierung === 'handisch' ? undefined : sortierung === 'alphabet' ? 'A–Z' : '123', onclick: sortierWeiter },
      suche: { label: 'Suche in dieser Rubrik', icon: 'search', onclick: onSuche },
      rechner: { label: 'Preisrechner', icon: 'calc', onclick: onRechner },
      einstellungen: { label: 'Einstellungen', icon: 'sliders', onclick: onEinstellungen },
      plus: { label: `${einzahlListe(rubrik.bezeichnungListe)} hinzufügen`, icon: 'plus', onclick: () => (neu = true) },
      zaehler: { label: 'Zähler hinter den Läden', icon: 'zaehler', pressed: anzeige.zaehler, onclick: () => void setzeAnzeige(db, 'zaehler', !anzeige.zaehler) },
      summe: { label: 'Summe je Laden (Einkauf)', text: 'CHF', pressed: anzeige.ladenSumme, onclick: () => void setzeAnzeige(db, 'ladenSumme', !anzeige.ladenSumme) },
      summeKorb: { label: 'Summe je Laden (Warenkorb)', icon: 'cart', pressed: anzeige.ladenSummeKorb, onclick: () => void setzeAnzeige(db, 'ladenSummeKorb', !anzeige.ladenSummeKorb) },
      vorschau: { label: `Vorschauzeile: ${anzeige.vorschau}. Tippen zum Wechseln`, icon: 'laufschrift', pressed: anzeige.vorschau !== 'aus', onclick: () => void setzeAnzeige(db, 'vorschau', anzeige.vorschau === 'aus' ? 'laufschrift' : anzeige.vorschau === 'laufschrift' ? 'wechselnd' : 'aus') },
    }}
  />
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
          <span class="lname ladenname flexname"><span class="ladenicon" role="button" tabindex="-1" aria-label="Laden leeren: {u.liste.name}" onclick={(e) => { e.stopPropagation(); frageLeeren(u.liste); }} onpointerdown={(e) => e.stopPropagation()} onkeydown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); frageLeeren(u.liste); } }}><AboIcon name={u.liste.name} website={ladenWebsite(u.liste)} farbton={u.liste.farbe ?? null} groesse={42} /></span>{#if u.gepinnt}<span class="pinicon" aria-label="angeheftet"><Icon name="pin" size={15} /></span>{/if}<span class="lntext">{u.liste.name}</span></span>
          {#if anzeige.vorschau !== 'aus'}<Vorschau namen={u.namen} modus={anzeige.vorschau} />{/if}
        </span>
        {#if anzeige.ladenSumme && u.summe > 0}<span class="lsum">CHF {u.summe.toFixed(2)}</span>{/if}
        {#if anzeige.ladenSummeKorb && u.korbAnzahl > 0}<span class="lsum lkorb" title="Summe im Warenkorb"><Icon name="cart" size={14} /> CHF {u.korbSumme.toFixed(2)}{u.korbOhnePreis > 0 ? ` (${u.korbOhnePreis} ohne Preis)` : ''}</span>{/if}
        {#if anzeige.zaehler}<span class="count" class:zero={u.anzahl === 0}>{u.anzahl}</span>{/if}
        <span class="lmenue" role="button" tabindex="-1" aria-label="Optionen: {u.liste.name}" onclick={(e) => { e.stopPropagation(); void oeffneOptionen(u); }} onpointerdown={(e) => e.stopPropagation()} onkeydown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); void oeffneOptionen(u); } }}>⋮</span>
      </button>
    {/each}
    {#if z.gehobenId}
      <div class="lrow platzhalter" style="order:{z.platz(z.gehobenId)}" aria-hidden="true"></div>
    {/if}
  </div>
  <p class="hinweis">Halten oder ⋮: bearbeiten, verschieben, ausblenden. Oben können 3 angeheftet sein.</p>
{/if}
{#if verborgene.length > 0}
  <button id="ausgeblendet" type="button" class="verborgenkopf" aria-expanded={verborgeneOffen} onclick={() => (verborgeneOffen = !verborgeneOffen)}>
    Ausgeblendet ({verborgene.length}) {verborgeneOffen ? '▴' : '▾'}
  </button>
  {#if verborgeneOffen}
    <div class="verborgenliste">
      {#each verborgene as l (l.id)}
        <div class="verborgenzeile"><span>{l.name}</span><button type="button" class="btn zweit" onclick={() => ladenEinblenden(l)}>Einblenden</button></div>
      {/each}
    </div>
  {/if}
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
    onVerbergen={ladenVerbergen}
  />
{/if}

{#if leeren}
  <Sheet titel="{leeren.liste.name} leeren" onSchliessen={() => (leeren = null)}>
    {#if leeren.plan.artikelIds.length === 0}
      <p id="leerenfrage">Hier ist nichts zu leeren{': es sind keine Artikel benötigt'}.</p>
      <button class="btn zweit" onclick={() => (leeren = null)}>Schliessen</button>
    {:else}
      <p id="leerenfrage">Sind Sie sicher? {leeren.plan.proListe ? `${leeren.plan.artikelIds.length === 1 ? '1 Artikel wird' : `${leeren.plan.artikelIds.length} Artikel werden`} nur aus «${leeren.liste.name}» aus «benötigt» entfernt. Andere Listen ändern sich nicht.` : `${leeren.plan.artikelIds.length === 1 ? '1 benötigter Artikel verschwindet' : `${leeren.plan.artikelIds.length} benötigte Artikel verschwinden`} in allen Läden dieser Rubrik aus «benötigt».`}</p>
      {#if leeren.plan.auchAnderswo}<p class="muted">{leeren.plan.auchAnderswo} {leeren.plan.auchAnderswo === 1 ? 'davon steht' : 'davon stehen'} auch in einem anderen Laden. In anderen Rubriken ändert sich nichts.</p>{/if}
      <button id="leerenja" class="btn" onclick={leerenAusfuehren}>Ja, entfernen</button>
      <button class="btn zweit" onclick={() => (leeren = null)}>Abbrechen</button>
    {/if}
  </Sheet>
{/if}
