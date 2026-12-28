<script lang="ts">
  import AboIcon from './AboIcon.svelte';
  import { farbStil } from '../lib/farben';
  import { onMount, untrack } from 'svelte';
  import { aendereAbo, heute, ladeAbos, legeAboAn, loescheAbo, markiereAboBezahlt, naechsteZahlung, offeneFaelligkeit, proJahr, proMonat, stelleAboWiederHer, type AboEingabe } from '../lib/abos';
  import { anzeige } from '../lib/anzeige.svelte';
  import { wischen } from '../lib/wischen';
  import { db } from '../lib/instanz';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { Abo, Rubrik, Zahlungsart } from '../lib/types';
  import { ladeZahlungsarten, legeZahlungsartAn, stelleStandardSicher } from '../lib/zahlung';
  import AboBlatt from './AboBlatt.svelte';
  import AboMonatsliste from './AboMonatsliste.svelte';
  import Icon from './Icon.svelte';
  import MonatsUebersicht from './MonatsUebersicht.svelte';

  // Rubrik für wiederkehrende Zahlungen. Nicht automatisch bezahlte Abos werden rot, sobald sie fällig sind.
  let { rubrik, onZurueck, onHome, onRechner, onAenderung }: { rubrik: Rubrik; onZurueck: () => void; onHome: () => void; onRechner: () => void; onAenderung: () => void } = $props();

  let abos = $state.raw<Abo[]>([]);
  let zahlungsarten = $state.raw<Zahlungsart[]>([]);
  let geladen = $state(false);
  let sheet = $state<null | { typ: 'abo'; abo: Abo | null } | { typ: 'uebersicht' } | { typ: 'liste' }>(null);
  const rubrikId = untrack(() => rubrik.id);

  async function laden() {
    await stelleStandardSicher(db);
    [abos, zahlungsarten] = await Promise.all([ladeAbos(db, rubrikId), ladeZahlungsarten(db)]);
    geladen = true;
    onAenderung();
  }
  onMount(laden);

  // Nach rechts wischen führt zum Startbildschirm.
  $effect(() => {
    if (!anzeige.wischen) return;
    return wischen({ rechts: () => onZurueck() });
  });

  const tag = heute();
  const zeilen = $derived(
    abos
      .map((a) => ({ abo: a, offen: offeneFaelligkeit(a, tag), naechste: naechsteZahlung(a, tag) }))
      .sort((x, y) => Number(!!y.offen) - Number(!!x.offen) || x.naechste.localeCompare(y.naechste) || x.abo.name.localeCompare(y.abo.name, 'de-CH')),
  );
  const offene = $derived(zeilen.filter((z) => z.offen).length);
  const monatSumme = $derived(Math.round(abos.reduce((s, a) => s + proMonat(a) * 100, 0)) / 100);
  const jahrSumme = $derived(Math.round(abos.reduce((s, a) => s + proJahr(a) * 100, 0)) / 100);
  const zName = (id: string | null) => zahlungsarten.find((z) => z.id === id)?.name ?? null;
  const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

  async function speichern(e: AboEingabe) {
    const a = sheet?.typ === 'abo' ? sheet.abo : null;
    if (a) await aendereAbo(db, a.id, e);
    else await legeAboAn(db, rubrikId, e);
    sheet = null;
    await laden();
  }
  async function loeschen() {
    const a = sheet?.typ === 'abo' ? sheet.abo : null;
    if (!a) return;
    await loescheAbo(db, a.id);
    sheet = null;
    await laden();
    zeigeToast(`«${a.name}» gelöscht`, async () => {
      await stelleAboWiederHer(db, a.id);
      await laden();
    });
  }
  async function bezahlt(a: Abo) {
    await markiereAboBezahlt(db, a.id);
    await laden();
    zeigeToast('Als bezahlt abgehakt');
  }
  const neueZahlungsart = async (n: string) => {
    const z = await legeZahlungsartAn(db, n);
    zahlungsarten = await ladeZahlungsarten(db);
    return z.id;
  };
</script>

<header class="bar bar2">
  <div class="bz1">
    <div class="ttl">
      <div class="t1 kachelname"><i class="lquad" style={farbStil(rubrik.farbe, 'ch')} aria-hidden="true"></i>{rubrik.name}</div>
      <div class="t2">{offene > 0 ? `${offene} OFFEN` : 'WIEDERKEHRENDE ZAHLUNGEN'}</div>
    </div>
  </div>
  <div class="bz2">
    <div class="bz2links">
      <button class="iconbtn" onclick={onZurueck} aria-label="Zurück"><Icon name="back" /></button>
      {#if anzeige.knopfHome}<button class="iconbtn" onclick={onHome} aria-label="Zum Startbildschirm"><Icon name="home" /></button>{/if}
    </div>
    <button class="iconbtn" onclick={() => (sheet = { typ: 'abo', abo: null })} aria-label="Abo hinzufügen"><Icon name="plus" /></button>
  </div>
</header>

{#if geladen && abos.length === 0}
  <div class="platz">
    <Icon name="repeat" size={40} />
    <p>Noch keine wiederkehrenden Zahlungen.</p>
    <button class="btn" onclick={() => (sheet = { typ: 'abo', abo: null })}>Abo anlegen</button>
  </div>
{:else}
  <div class="asumme" aria-label="Summen">
    <span>Pro Monat<b>CHF {monatSumme.toFixed(2)}</b></span>
    <span>Pro Jahr<b>CHF {jahrSumme.toFixed(2)}</b></span>
  </div>
  <div class="abuttons">
    <button type="button" class="btn zweit" onclick={() => (sheet = { typ: 'liste' })}>Liste pro Monat</button>
    <button type="button" class="btn zweit" onclick={() => (sheet = { typ: 'uebersicht' })}>Rechnung vergleichen</button>
  </div>
  {#each zeilen as z (z.abo.id)}
    <div class="azeile" class:rot={!!z.offen} data-abo={z.abo.id}>
      <button type="button" class="bmain" onclick={() => (sheet = { typ: 'abo', abo: z.abo })} aria-label="{z.abo.name} bearbeiten">
        <AboIcon name={z.abo.name} website={z.abo.website ?? null} groesse={44} />
        <span class="btext">
          <span class="bname">{z.abo.name}</span>
          <span class="bsub">CHF {z.abo.betrag.toFixed(2)} · {z.abo.rhythmus === 'monatlich' ? 'monatlich' : 'jährlich'}{#if zName(z.abo.zahlungsartId)}{' · '}{zName(z.abo.zahlungsartId)}{/if}</span>
        </span>
      </button>
      <div class="baktion">
        {#if z.abo.automatisch}<span class="achip auto">automatisch</span>{/if}
        {#if z.offen}<button type="button" class="btn bklein" onclick={() => bezahlt(z.abo)}>Bezahlt</button>{/if}
      </div>
      <span class="afaellig" class:rot={!!z.offen}>{z.offen ? `Fällig seit ${datumKurz(z.offen)}` : `Nächste Zahlung ${datumKurz(z.naechste)}`}</span>
    </div>
  {/each}
{/if}

{#if sheet?.typ === 'abo'}
  <AboBlatt abo={sheet.abo} {zahlungsarten} onSpeichern={speichern} onLoeschen={sheet.abo ? loeschen : undefined} onNeueZahlungsart={neueZahlungsart} onSchliessen={() => (sheet = null)} />
{:else if sheet?.typ === 'liste'}
  <AboMonatsliste {rubrikId} onSchliessen={() => (sheet = null)} />
{:else if sheet?.typ === 'uebersicht'}
  <MonatsUebersicht onSchliessen={() => (sheet = null)} onGeaendert={laden} />
{/if}
