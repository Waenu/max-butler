<script lang="ts">
  import { onMount } from 'svelte';
  import { db } from '../lib/instanz';
  import { vergleiche } from '../lib/preisrechner';
  import type { EinheitRecord } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // Schneller Preisrechner ohne Artikel und Laden: zwei Angebote untereinander, darunter der Preis pro 100 g, 100 ml oder Stück.
  let { onSchliessen }: { onSchliessen: () => void } = $props();

  type Angebot = { preis: string; menge: string; einheitId: string };
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let a = $state<Angebot>({ preis: '', menge: '', einheitId: '' });
  let b = $state<Angebot>({ preis: '', menge: '', einheitId: '' });

  onMount(async () => {
    einheiten = (await db.einheiten.toArray()).filter((e) => e.geloeschtAm === null).sort((x, y) => x.name.localeCompare(y.name, 'de-CH'));
    const standard = einheiten.find((e) => e.name === 'g') ?? einheiten.find((e) => e.name === 'Stk') ?? einheiten[0];
    if (standard) {
      a.einheitId = standard.id;
      b.einheitId = standard.id;
    }
  });

  const gefuellt = (x: Angebot) => x.preis.trim() !== '' && x.menge.trim() !== '';
  const alsZeile = (x: Angebot) => {
    const e = einheiten.find((u) => u.id === x.einheitId);
    return e ? { menge: x.menge, preis: x.preis, einheit: { name: e.name, art: e.art, faktor: e.faktor } } : null;
  };

  const ergebnis = $derived.by(() => {
    const zeilen = [a, b].map((x, i) => ({ i, z: gefuellt(x) ? alsZeile(x) : null })).filter((r) => r.z);
    if (zeilen.length === 0) return null;
    const v = vergleiche(zeilen.map((r) => r.z!));
    if (!v.ok) return { fehler: v.fehler } as const;
    return { basis: v.basis, zeilen: zeilen.map((r, k) => ({ i: r.i, e: v.ergebnisse[k]! })), mehrere: zeilen.length > 1 } as const;
  });
  const proZeile = (i: number) => (ergebnis && 'zeilen' in ergebnis ? (ergebnis.zeilen ?? []).find((r) => r.i === i)?.e : undefined);
  const leeren = () => {
    a.preis = a.menge = b.preis = b.menge = '';
  };
</script>

<Sheet titel="Preisrechner" {onSchliessen}>
  <p class="muted" style="margin-top:0">Zwei Angebote eintragen, die App zeigt den Preis pro 100 g, 100 ml oder Stück und welches günstiger ist.</p>
  {#each [{ k: 'A', v: a }, { k: 'B', v: b }] as zeile, i (zeile.k)}
    {@const r = proZeile(i)}
    <div class="angebot" class:best={r?.guenstigste && ergebnis && 'mehrere' in ergebnis && ergebnis.mehrere}>
      <span class="abuchstabe">{zeile.k}</span>
      <input class="field" inputmode="decimal" placeholder="Preis" aria-label="Preis {zeile.k}" bind:value={zeile.v.preis} autocomplete="off" />
      <span class="afuer">für</span>
      <input class="field" inputmode="decimal" placeholder="Menge" aria-label="Menge {zeile.k}" bind:value={zeile.v.menge} autocomplete="off" />
      <select class="field" aria-label="Einheit {zeile.k}" bind:value={zeile.v.einheitId}>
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
