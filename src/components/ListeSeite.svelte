<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { aendereArtikelFeld, ladeListenInhalt, loescheArtikel, setzePreis, setzeStatus, stelleArtikelWiederHer, type ArtikelAenderung, type ListenEintrag } from '../lib/artikel';
  import { db } from '../lib/instanz';
  import { gruppiereKategorien, ladeKategorien, type KategorieGruppe } from '../lib/kategorien';
  import { suchSchluessel } from '../lib/normalisieren';
  import { gesamtsumme } from '../lib/summe';
  import { LOKALER_BENUTZER } from '../lib/rubriken';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { Artikel, Liste, Rubrik } from '../lib/types';
  import ArtikelDetail from './ArtikelDetail.svelte';
  import ArtikelMenue, { type MenueAktion } from './ArtikelMenue.svelte';
  import Icon from './Icon.svelte';
  import KategorieWahl from './KategorieWahl.svelte';
  import Markiert from './Markiert.svelte';
  import NeuerArtikel from './NeuerArtikel.svelte';
  import PreisBlatt from './PreisBlatt.svelte';
  import SchnellAnzahl from './SchnellAnzahl.svelte';
  import SchnellLaeden from './SchnellLaeden.svelte';
  import SchnellNotiz from './SchnellNotiz.svelte';
  import SchnellPrio from './SchnellPrio.svelte';
  import SuchSheet from './SuchSheet.svelte';

  let { rubrik, liste, onZurueck }: { rubrik: Rubrik; liste: Liste; onZurueck: () => void } = $props();

  let tab = $state<'b' | 'v'>('b');
  let eintraege = $state.raw<ListenEintrag[]>([]);
  let gruppen = $state.raw<KategorieGruppe[]>([]);
  let einheiten = $state.raw<Map<string, string>>(new Map());
  let geladen = $state(false);
  let filterOffen = $state(false);
  let filter = $state('');
  let filterFeld: HTMLInputElement | undefined = $state();
  let sheet = $state<null | { typ: 'suche' } | { typ: 'neu'; name: string } | { typ: 'detail' | 'anzahl' | 'preis' | 'prio' | 'notiz' | 'laeden' | 'kat'; eintrag: ListenEintrag }>(null);
  let menue = $state.raw<null | { eintrag: ListenEintrag; x: number; y: number }>(null);

  async function laden() {
    eintraege = await ladeListenInhalt(db, rubrik.id, liste.id);
    const k = await ladeKategorien(db);
    gruppen = gruppiereKategorien(k.ober, k.kategorien);
    einheiten = new Map((await db.einheiten.toArray()).map((e) => [e.id, e.name]));
    geladen = true;
  }
  onMount(laden);

  async function filterUmschalten() {
    filterOffen = !filterOffen;
    filter = '';
    if (filterOffen) {
      await tick();
      filterFeld?.focus();
    }
  }

  const status = $derived(tab === 'b' ? 'benoetigt' : 'vorhanden');
  const schluessel = $derived(filterOffen ? suchSchluessel(filter) : '');
  // Die Lupe in der Liste sucht nur in dieser Liste (beide Reiter bleiben gezählt).
  const imFilter = $derived(schluessel ? eintraege.filter((e) => e.artikel.nameNorm.includes(schluessel)) : eintraege);
  const sichtbar = $derived(imFilter.filter((e) => e.zeile.status === status));
  const anzahlB = $derived(imFilter.filter((e) => e.zeile.status === 'benoetigt').length);
  const anzahlV = $derived(imFilter.filter((e) => e.zeile.status === 'vorhanden').length);
  const bekannt = $derived(new Set(gruppen.flatMap((g) => g.kategorien.map((k) => k.id))));
  const ohneZuordnung = $derived(sichtbar.filter((e) => !bekannt.has(e.artikel.kategorieId)));

  const name = (a: string, b: string) => a.localeCompare(b, 'de-CH');
  const inKategorie = (id: string) => sichtbar.filter((e) => e.artikel.kategorieId === id).sort((a, b) => name(a.artikel.name, b.artikel.name));
  const menge = (e: ListenEintrag) => {
    const einheit = e.zeile.einheitId ? einheiten.get(e.zeile.einheitId) : '';
    return `${e.zeile.anzahl}${einheit ? ' ' + einheit : ''}`;
  };

  function menueOeffnen(ev: MouseEvent, e: ListenEintrag) {
    const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
    menue = { eintrag: e, x: r.right, y: r.bottom };
  }
  function menueWahl(a: MenueAktion) {
    const e = menue?.eintrag;
    menue = null;
    if (!e) return;
    if (a === 'abhaken') void umschalten(e);
    else if (a === 'loeschen') void artikelLoeschen(e.artikel);
    else sheet = { typ: a === 'prioritaet' ? 'prio' : a === 'kategorie' ? 'kat' : a, eintrag: e };
  }

  /** Schnellmenü: ändert ein Feld, speichert sofort und bietet «Rückgängig» an. */
  async function schnell(e: ListenEintrag, teil: Partial<ArtikelAenderung>) {
    const zurueck = await aendereArtikelFeld(db, e.artikel.id, rubrik.id, teil);
    sheet = null;
    await laden();
    zeigeToast('Gespeichert', async () => {
      try {
        await zurueck();
      } catch (err) {
        zeigeToast(err instanceof Error ? err.message : 'Rückgängig hat nicht geklappt.');
      }
      await laden();
    });
  }
  async function preisSpeichern(e: ListenEintrag, preis: number | null) {
    await setzePreis(db, e.artikel.id, liste.id, preis);
    sheet = null;
    await laden();
    zeigeToast(preis === null ? 'Preis gelöscht' : `Preis gespeichert: ${preis.toFixed(2)} CHF`);
  }

  const summe = $derived(gesamtsumme(eintraege.filter((e) => e.zeile.status === 'benoetigt').map((e) => ({ preis: e.preis, anzahl: e.zeile.anzahl }))));
  const hatPreise = $derived(eintraege.some((e) => e.zeile.status === 'benoetigt' && e.preis !== null));

  async function artikelLoeschen(a: Artikel) {
    await loescheArtikel(db, a.id);
    sheet = null;
    await laden();
    zeigeToast(`${a.name} gelöscht`, async () => {
      try {
        await stelleArtikelWiederHer(db, a.id);
      } catch (e) {
        zeigeToast(e instanceof Error ? e.message : 'Wiederherstellen hat nicht geklappt.');
      }
      await laden();
    });
  }

  async function umschalten(e: ListenEintrag) {
    const vorher = e.zeile.status;
    const neu = vorher === 'benoetigt' ? 'vorhanden' : 'benoetigt';
    await setzeStatus(db, rubrik.id, e.artikel.id, neu, LOKALER_BENUTZER, undefined, liste.id);
    await laden();
    zeigeToast(neu === 'vorhanden' ? `${e.artikel.name} abgehakt` : `${e.artikel.name} steht auf der Liste`, async () => {
      await setzeStatus(db, rubrik.id, e.artikel.id, vorher, LOKALER_BENUTZER, 'rueckgaengig', liste.id);
      await laden();
    });
  }
</script>

<header class="bar">
  <button class="iconbtn" onclick={onZurueck} aria-label="Zurück"><Icon name="back" /></button>
  <div class="ttl">
    <div class="t1">{liste.name}</div>
    <div class="t2">{rubrik.name.toUpperCase()}</div>
  </div>
  <button class="iconbtn" onclick={filterUmschalten} aria-label="In dieser Liste suchen" aria-pressed={filterOffen}><Icon name={filterOffen ? 'close' : 'search'} /></button>
</header>

{#if filterOffen}
  <div class="filterzeile">
    <input bind:this={filterFeld} class="field" type="search" placeholder="Nur in {liste.name} suchen" autocomplete="off" aria-label="In dieser Liste suchen" bind:value={filter} />
  </div>
{/if}

<div class="tabs" role="tablist">
  <button role="tab" aria-selected={tab === 'b'} onclick={() => (tab = 'b')}>{rubrik.bezeichnungBenoetigt} <span class="n">{anzahlB}</span></button>
  <button role="tab" aria-selected={tab === 'v'} onclick={() => (tab = 'v')}>{rubrik.bezeichnungVorhanden} <span class="n">{anzahlV}</span></button>
</div>

{#snippet zeile(e: ListenEintrag)}
  <div class="row">
    {#if tab === 'b'}
      <button class="chk" aria-label="{e.artikel.name} abhaken" onclick={() => umschalten(e)}><Icon name="check" /></button>
    {:else}
      <button class="chk plus" aria-label="{e.artikel.name} auf die Liste setzen" onclick={() => umschalten(e)}><Icon name="plus" /></button>
    {/if}
    <button class="rmain rbtn" onclick={() => (sheet = { typ: 'detail', eintrag: e })} aria-label="{e.artikel.name} bearbeiten">
      <div class="rname"><Markiert text={e.artikel.name} suche={filterOffen ? filter : ''} /></div>
      <div class="rsub">{menge(e)}{#if e.artikel.prioritaet > 0}<span class="stars" aria-label="{e.artikel.prioritaet} Sterne"> · {'★'.repeat(e.artikel.prioritaet)}</span>{/if}{#if e.preis !== null}<span class="rpreis"> · {e.preis.toFixed(2)}</span>{/if}{#if e.artikel.notiz} · {e.artikel.notiz}{/if}</div>
    </button>
    <button class="rdots" aria-label="Menü für {e.artikel.name}" aria-haspopup="menu" onclick={(ev) => menueOeffnen(ev, e)}><Icon name="dots" size={20} /></button>
  </div>
{/snippet}

{#if geladen && sichtbar.length === 0}
  <p class="empty">
    {#if schluessel}Kein Treffer unter «{tab === 'b' ? rubrik.bezeichnungBenoetigt : rubrik.bezeichnungVorhanden}»{#if (tab === 'b' ? anzahlV : anzahlB) > 0}, aber {tab === 'b' ? anzahlV : anzahlB} unter «{tab === 'b' ? rubrik.bezeichnungVorhanden : rubrik.bezeichnungBenoetigt}»{/if}.{:else if eintraege.length === 0}Noch keine Artikel. Tippe auf «+», um den ersten anzulegen.{:else if tab === 'b'}Nichts auf der Liste.{:else}Hier ist nichts.{/if}
  </p>
{/if}

{#each gruppen as g (g.ober.id)}
  {@const mitInhalt = g.kategorien.filter((k) => sichtbar.some((e) => e.artikel.kategorieId === k.id))}
  {#if mitInhalt.length}
    <div class="ober">{g.ober.name}</div>
    {#each mitInhalt as k (k.id)}
      {@const eigene = inKategorie(k.id)}
      <div class="chead"><span class="ctog"><i class="dot" style="--ch:{k.farbe}"></i>{k.name} <span class="cn">{eigene.length}</span></span></div>
      {#each eigene as e (e.artikel.id)}{@render zeile(e)}{/each}
    {/each}
  {/if}
{/each}

{#if ohneZuordnung.length}
  <div class="ober">Weitere</div>
  {#each ohneZuordnung as e (e.artikel.id)}{@render zeile(e)}{/each}
{/if}

{#if tab === 'b' && hatPreise}
  <div class="summenbar">Summe: CHF {summe.summe.toFixed(2)}{#if summe.ohnePreis > 0}{' '}<span>· {summe.ohnePreis} ohne Preis</span>{/if}</div>
{/if}

<div class="fabwrap">
  <button class="fab" onclick={() => (sheet = { typ: 'suche' })} aria-label="Artikel hinzufügen"><Icon name="plus" size={28} /></button>
</div>

{#if menue}
  <ArtikelMenue x={menue.x} y={menue.y} abgehakt={menue.eintrag.zeile.status === 'vorhanden'} onWahl={menueWahl} onSchliessen={() => (menue = null)} />
{/if}

{#if sheet?.typ === 'suche'}
  <SuchSheet {rubrik} {liste} onSchliessen={() => (sheet = null)} onGeaendert={laden} onNeu={(n) => (sheet = { typ: 'neu', name: n })} />
{:else if sheet?.typ === 'detail'}
  <ArtikelDetail
    artikel={sheet.eintrag.artikel}
    zeile={sheet.eintrag.zeile}
    {rubrik}
    {liste}
    preis={sheet.eintrag.preis}
    onSchliessen={() => (sheet = null)}
    onFertig={async (rueckgaengig) => {
      sheet = null;
      await laden();
      if (rueckgaengig) {
        zeigeToast('Gespeichert', async () => {
          try {
            await rueckgaengig();
          } catch (e) {
            zeigeToast(e instanceof Error ? e.message : 'Rückgängig hat nicht geklappt.');
          }
          await laden();
        });
      }
    }}
    onLoeschen={artikelLoeschen}
  />
{:else if sheet?.typ === 'anzahl'}
  {@const e = sheet.eintrag}
  <SchnellAnzahl name={e.artikel.name} anzahl={e.zeile.anzahl} einheitId={e.zeile.einheitId} onSchliessen={() => (sheet = null)} onSpeichern={(anzahl, einheitId) => schnell(e, { anzahl, einheitId })} />
{:else if sheet?.typ === 'prio'}
  {@const e = sheet.eintrag}
  <SchnellPrio name={e.artikel.name} prioritaet={e.artikel.prioritaet} onSchliessen={() => (sheet = null)} onSpeichern={(prioritaet) => schnell(e, { prioritaet })} />
{:else if sheet?.typ === 'notiz'}
  {@const e = sheet.eintrag}
  <SchnellNotiz name={e.artikel.name} notiz={e.artikel.notiz ?? ''} onSchliessen={() => (sheet = null)} onSpeichern={(notiz) => schnell(e, { notiz })} />
{:else if sheet?.typ === 'preis'}
  {@const e = sheet.eintrag}
  <PreisBlatt name={e.artikel.name} {liste} preis={e.preis} einheitId={e.zeile.einheitId} onSchliessen={() => (sheet = null)} onSpeichern={(preis) => preisSpeichern(e, preis)} />
{:else if sheet?.typ === 'laeden'}
  {@const e = sheet.eintrag}
  <SchnellLaeden artikelId={e.artikel.id} rubrikId={rubrik.id} onSchliessen={() => (sheet = null)} onSpeichern={(ziele) => schnell(e, { ziele })} />
{:else if sheet?.typ === 'kat'}
  {@const e = sheet.eintrag}
  <KategorieWahl
    gewaehlt={e.artikel.kategorieId}
    onWaehlen={(id) => schnell(e, { kategorieId: id })}
    onSchliessen={() => {
      sheet = null;
      void laden();
    }}
    onGeloescht={() => {}}
  />
{:else if sheet?.typ === 'neu'}
  <NeuerArtikel
    vorgabe={{ rubrikId: rubrik.id, listeId: liste.id }}
    name={sheet.name}
    onSchliessen={() => (sheet = null)}
    onFertig={async () => {
      sheet = null;
      await laden();
    }}
  />
{/if}
