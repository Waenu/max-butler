<script lang="ts">
  import { onMount } from 'svelte';
  import { ladeEinheitenSortiert } from '../lib/einheitenVerwaltung';
  import { db } from '../lib/instanz';
  import { istGeordnet, ordneNachGrundpreis, vergleiche } from '../lib/preisrechner';
  import type { EinheitRecord } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // Schneller Preisrechner ohne Artikel und Laden: Angebote untereinander, darunter der Preis pro 100 g, 100 ml oder Stück.
  // Beginnt mit zwei Zeilen. Ist die letzte Zeile ausgefüllt, kommt eine weitere dazu. Die Einheit steht zuerst auf «Stk»,
  // wählst du in einer Zeile eine andere, übernehmen die Zeilen darunter sie, solange du dort nicht selbst etwas gewählt hast.
  let { onSchliessen }: { onSchliessen: () => void } = $props();

  const MAX_ZEILEN = 10;
  type Angebot = { id: number; preis: string; menge: string; einheitId: string; einheitSelbst: boolean };
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let zeilen = $state<Angebot[]>([]);
  let zaehler = 0;
  let standardId = '';

  const neueZeile = (einheitId: string): Angebot => ({ id: ++zaehler, preis: '', menge: '', einheitId, einheitSelbst: false });
  const grundzustand = () => [neueZeile(standardId), neueZeile(standardId)];

  onMount(async () => {
    einheiten = await ladeEinheitenSortiert(db);
    standardId = (einheiten.find((e) => e.name === 'Stk') ?? einheiten[0])?.id ?? '';
    zeilen = grundzustand();
  });

  const gefuellt = (x: Angebot) => x.preis.trim() !== '' && x.menge.trim() !== '';
  const leer = (x: Angebot) => x.preis.trim() === '' && x.menge.trim() === '';
  const alsZeile = (x: Angebot) => {
    const e = einheiten.find((u) => u.id === x.einheitId);
    return e ? { menge: x.menge, preis: x.preis, einheit: { name: e.name, art: e.art, faktor: e.faktor } } : null;
  };

  // Ist die letzte Zeile ausgefüllt, kommt eine neue dazu (mit der Einheit der letzten). Zwei leere am Ende: die überzählige geht wieder.
  $effect(() => {
    const n = zeilen.length;
    if (n === 0) return;
    const letzte = zeilen[n - 1]!;
    if (gefuellt(letzte) && n < MAX_ZEILEN) zeilen.push(neueZeile(letzte.einheitId));
    else if (n > 2 && leer(letzte) && leer(zeilen[n - 2]!)) zeilen.pop();
  });

  function einheitGewaehlt(i: number, id: string) {
    const z = zeilen[i]!;
    z.einheitId = id;
    z.einheitSelbst = true;
    for (let j = i + 1; j < zeilen.length; j++) if (!zeilen[j]!.einheitSelbst) zeilen[j]!.einheitId = id;
  }

  const ergebnis = $derived.by(() => {
    const gef = zeilen.map((x, i) => ({ i, z: gefuellt(x) ? alsZeile(x) : null })).filter((r) => r.z);
    if (gef.length === 0) return null;
    const v = vergleiche(gef.map((r) => r.z!));
    if (!v.ok) return { fehler: v.fehler } as const;
    return { basis: v.basis, zeilen: gef.map((r, k) => ({ i: r.i, e: v.ergebnisse[k]! })), mehrere: gef.length > 1 } as const;
  });
  const proZeile = (i: number) => (ergebnis && 'zeilen' in ergebnis ? (ergebnis.zeilen ?? []).find((r) => r.i === i)?.e : undefined);

  // Grundpreis pro Zeile (null, wenn die Zeile noch nicht vollständig oder nicht vergleichbar ist).
  const preise = $derived(zeilen.map((_, i) => proZeile(i)?.grundpreis ?? null));
  const sortierbar = $derived(preise.filter((p) => p !== null).length >= 2);
  const aufsteigend = $derived(istGeordnet(preise, 'auf'));
  const absteigend = $derived(istGeordnet(preise, 'ab'));

  // Eine Zeile bewegt sich nur, wenn du auf den Pfeil tippst, nicht beim Tippen der Zahlen. Danach steht der günstigste (oder teuerste) in Zeile A.
  function sortiere(richtung: 'auf' | 'ab') {
    zeilen = ordneNachGrundpreis(preise, richtung).map((alt) => zeilen[alt]!);
  }

  const leeren = () => {
    zeilen = grundzustand();
  };
  const buchstabe = (i: number) => String.fromCharCode(65 + i);
</script>

<Sheet titel="Preisrechner" {onSchliessen}>
  <p class="muted" style="margin-top:0">Angebote eintragen, die App zeigt den Preis pro 100 g, 100 ml oder Stück und welches günstiger ist. Ist eine Zeile ausgefüllt, kommt die nächste dazu.</p>
  <div class="seg" role="group" aria-label="Sortieren">
    <button type="button" aria-label="Günstigste zuerst" aria-pressed={aufsteigend} disabled={!sortierbar} onclick={() => sortiere('auf')}>↑ günstigste</button>
    <button type="button" aria-label="Teuerste zuerst" aria-pressed={absteigend} disabled={!sortierbar} onclick={() => sortiere('ab')}>↓ teuerste</button>
  </div>
  {#each zeilen as zeile, i (zeile.id)}
    {@const r = proZeile(i)}
    <div class="angebot" class:best={r?.guenstigste && ergebnis && 'mehrere' in ergebnis && ergebnis.mehrere}>
      <span class="abuchstabe">{buchstabe(i)}</span>
      <input class="field" inputmode="decimal" placeholder="Preis" aria-label="Preis {buchstabe(i)}" bind:value={zeile.preis} autocomplete="off" />
      <span class="afuer">für</span>
      <input class="field" inputmode="decimal" placeholder="Menge" aria-label="Menge {buchstabe(i)}" bind:value={zeile.menge} autocomplete="off" />
      <select class="field" aria-label="Einheit {buchstabe(i)}" value={zeile.einheitId} onchange={(e) => einheitGewaehlt(i, e.currentTarget.value)}>
        {#each einheiten as e (e.id)}<option value={e.id}>{e.name}</option>{/each}
      </select>
    </div>
    {#if r && ergebnis && 'basis' in ergebnis}
      <p class="aergebnis" class:best={r.guenstigste && ergebnis.mehrere}>
        {r.grundpreisGerundet.toFixed(2)} CHF {ergebnis.basis}
        {#if ergebnis.mehrere}
          {#if r.guenstigste && r.ersparnisProzent !== null}· günstigste, {r.ersparnisProzent.toFixed(0)} % günstiger
          {:else if r.mehrpreisProzent !== null}· {r.mehrpreisProzent.toFixed(0)} % teurer{/if}
        {/if}
      </p>
    {/if}
  {/each}
  {#if ergebnis && 'fehler' in ergebnis}<p class="fehler" role="alert">{ergebnis.fehler}</p>{/if}
  <button class="btn zweit" type="button" onclick={leeren}>Felder leeren</button>
</Sheet>
