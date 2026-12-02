<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { aendereBestellung, ladeBestellungen, legeBestellungAn, loescheBestellung, markiereBestellungErhalten, stelleBestellungWiederHer, type BestellungEingabe, type BestellungMitPositionen } from '../lib/bestellungen';
  import { db } from '../lib/instanz';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { Anbieter, Liste, Rubrik, Zahlungsart } from '../lib/types';
  import { ladeAnbieter, ladeZahlungsarten, legeAnbieterAn, legeZahlungsartAn, stelleStandardSicher } from '../lib/zahlung';
  import BestellungBlatt from './BestellungBlatt.svelte';
  import MonatsUebersicht from './MonatsUebersicht.svelte';

  // Inhalt des Reiters «Bestellungen» in einem Online-Laden: nicht erhaltene Bestellungen stehen rot, neueste zuerst.
  let { rubrik, liste, neuSignal, onAenderung }: { rubrik: Rubrik; liste: Liste; neuSignal: number; onAenderung: () => void } = $props();

  let eintraege = $state.raw<BestellungMitPositionen[]>([]);
  let anbieter = $state.raw<Anbieter[]>([]);
  let zahlungsarten = $state.raw<Zahlungsart[]>([]);
  let geladen = $state(false);
  let sheet = $state<null | { typ: 'blatt'; eintrag: BestellungMitPositionen | null } | { typ: 'uebersicht' }>(null);

  async function laden() {
    await stelleStandardSicher(db);
    [anbieter, zahlungsarten, eintraege] = await Promise.all([ladeAnbieter(db), ladeZahlungsarten(db), ladeBestellungen(db, liste.id)]);
    geladen = true;
    onAenderung();
  }
  onMount(laden);

  // «+» in der Kopfzeile öffnet eine neue Bestellung.
  let letzterSignal = untrack(() => neuSignal);
  $effect(() => {
    if (neuSignal !== letzterSignal) {
      letzterSignal = neuSignal;
      sheet = { typ: 'blatt', eintrag: null };
    }
  });

  const aName = (id: string | null | undefined) => anbieter.find((a) => a.id === id)?.name ?? 'Ohne Anbieter';
  const zName = (id: string | null | undefined) => zahlungsarten.find((z) => z.id === id)?.name ?? null;
  const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(2, 4)}`;
  const monatsname = (m: string) => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1, 1).toLocaleDateString('de-CH', { month: 'long', year: 'numeric' });
  const offen = $derived(eintraege.filter((e) => e.bestellung.status !== 'erhalten').length);
  const gruppen = $derived.by(() => {
    const m = new Map<string, BestellungMitPositionen[]>();
    for (const e of eintraege) {
      const k = e.bestellung.bestelldatum.slice(0, 7);
      m.set(k, [...(m.get(k) ?? []), e]);
    }
    return [...m.entries()].map(([monat, zeilen]) => ({ monat, zeilen, summe: zeilen.reduce((s, z) => s + Math.round((z.bestellung.betrag ?? 0) * 100), 0) / 100 }));
  });
  const titelDerPositionen = (e: BestellungMitPositionen) => e.positionen.map((p) => p.text || p.url?.replace(/^https?:\/\/(www\.)?/, '') || 'Artikel').join(', ');

  async function speichern(eingabe: BestellungEingabe) {
    const aktuell = sheet?.typ === 'blatt' ? sheet.eintrag : null;
    if (aktuell) await aendereBestellung(db, aktuell.bestellung.id, eingabe);
    else await legeBestellungAn(db, rubrik.id, liste.id, eingabe);
    sheet = null;
    await laden();
  }
  async function loeschen() {
    const aktuell = sheet?.typ === 'blatt' ? sheet.eintrag : null;
    if (!aktuell) return;
    const id = aktuell.bestellung.id;
    await loescheBestellung(db, id);
    sheet = null;
    await laden();
    zeigeToast('Bestellung gelöscht', async () => {
      await stelleBestellungWiederHer(db, id);
      await laden();
    });
  }
  async function erhalten(e: BestellungMitPositionen) {
    await markiereBestellungErhalten(db, e.bestellung.id);
    await laden();
    zeigeToast('Als erhalten abgehakt');
  }
  const neuerAnbieter = async (n: string) => {
    const a = await legeAnbieterAn(db, n);
    anbieter = await ladeAnbieter(db);
    return a.id;
  };
  const neueZahlungsart = async (n: string) => {
    const z = await legeZahlungsartAn(db, n);
    zahlungsarten = await ladeZahlungsarten(db);
    return z.id;
  };
</script>

<div class="bkopf">
  <span class="bstatus" class:rot={offen > 0}>{offen === 0 ? 'Alles erhalten' : `${offen} noch nicht erhalten`}</span>
  <button type="button" class="btn zweit bklein" onclick={() => (sheet = { typ: 'uebersicht' })}>Monatsübersicht</button>
</div>

{#if geladen && eintraege.length === 0}
  <p class="empty">Noch keine Bestellungen. Tippe auf «+», um die erste einzutragen.</p>
{/if}

{#each gruppen as g (g.monat)}
  <div class="bmonat"><span>{monatsname(g.monat)}</span><span>CHF {g.summe.toFixed(2)}</span></div>
  {#each g.zeilen as e (e.bestellung.id)}
    {@const rot = e.bestellung.status !== 'erhalten'}
    <div class="bzeile" class:rot data-bestellung={e.bestellung.id}>
      <button type="button" class="bmain" onclick={() => (sheet = { typ: 'blatt', eintrag: e })} aria-label="Bestellung bei {aName(e.bestellung.anbieterId)} bearbeiten">
        <span class="bname">{aName(e.bestellung.anbieterId)}</span>
        <span class="bsub">{datumKurz(e.bestellung.bestelldatum)}{#if e.bestellung.betrag !== null}{' · '}CHF {e.bestellung.betrag.toFixed(2)}{/if}{#if zName(e.bestellung.zahlungsartId)}{' · '}{zName(e.bestellung.zahlungsartId)}{/if}</span>
        {#if e.positionen.length}<span class="bpos">{titelDerPositionen(e)}</span>{/if}
      </button>
      <div class="baktion">
        {#if rot}
          <span class="bchip">nicht erhalten</span>
          <button type="button" class="btn bklein" onclick={() => erhalten(e)}>Erhalten</button>
        {:else}
          <span class="bchip gut">erhalten</span>
        {/if}
      </div>
      {#if e.positionen.some((p) => p.url)}
        <div class="blinks">
          {#each e.positionen.filter((p) => p.url) as p (p.id)}
            <a href={p.url} target="_blank" rel="noopener noreferrer">{p.text || p.url?.replace(/^https?:\/\/(www\.)?/, '')} ↗</a>
          {/each}
        </div>
      {/if}
    </div>
  {/each}
{/each}

{#if sheet?.typ === 'blatt'}
  <BestellungBlatt eintrag={sheet.eintrag} {anbieter} {zahlungsarten} onSpeichern={speichern} onLoeschen={sheet.eintrag ? loeschen : undefined} onNeuerAnbieter={neuerAnbieter} onNeueZahlungsart={neueZahlungsart} onSchliessen={() => (sheet = null)} />
{:else if sheet?.typ === 'uebersicht'}
  <MonatsUebersicht onSchliessen={() => (sheet = null)} />
{/if}
