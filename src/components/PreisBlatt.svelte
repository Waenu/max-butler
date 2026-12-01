<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { db } from '../lib/instanz';
  import { parseZahl } from '../lib/zahlen';
  import { vergleiche } from '../lib/preisrechner';
  import type { EinheitRecord, Liste } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // Preis in einem Laden und Vergleichsrechner (Grundpreis): Wie bei rShopping stehen zwei Angebote untereinander,
  // darunter der Preis pro 100 g / 100 ml / Stück. Mit «Übernehmen» wird der Preis eines Angebots ins Feld gesetzt.
  let {
    name,
    liste,
    preis: start,
    einheitId: startEinheit,
    onSchliessen,
    onSpeichern,
  }: {
    name: string;
    liste: Liste;
    preis: number | null;
    einheitId: string | null;
    onSchliessen: () => void;
    onSpeichern: (preis: number | null) => Promise<void>;
  } = $props();

  type Angebot = { preis: string; menge: string; einheitId: string };
  let preisText = $state(untrack(() => (start === null ? '' : start.toFixed(2))));
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let a = $state<Angebot>({ preis: untrack(() => (start === null ? '' : start.toFixed(2))), menge: '', einheitId: '' });
  let b = $state<Angebot>({ preis: '', menge: '', einheitId: '' });
  let fehler = $state('');
  let laeuft = $state(false);

  onMount(async () => {
    einheiten = (await db.einheiten.toArray()).filter((e) => e.geloeschtAm === null).sort((x, y) => x.name.localeCompare(y.name, 'de-CH'));
    const standard = einheiten.find((e) => e.id === startEinheit) ?? einheiten.find((e) => e.name === 'Stk') ?? einheiten[0];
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
    const zeilen = [a, b].map((x, i) => ({ i, x, z: gefuellt(x) ? alsZeile(x) : null })).filter((r) => r.z);
    if (zeilen.length === 0) return null;
    const v = vergleiche(zeilen.map((r) => r.z!));
    if (!v.ok) return { fehler: v.fehler } as const;
    return { basis: v.basis, zeilen: zeilen.map((r, k) => ({ i: r.i, e: v.ergebnisse[k]! })), mehrere: zeilen.length > 1 } as const;
  });

  const proZeile = (i: number) => (ergebnis && 'zeilen' in ergebnis ? (ergebnis.zeilen ?? []).find((r) => r.i === i)?.e : undefined);
  const uebernehmen = (x: Angebot) => {
    const z = parseZahl(x.preis);
    if (z !== null && z >= 0) preisText = z.toFixed(2);
  };

  async function speichern(e: SubmitEvent) {
    e.preventDefault();
    fehler = '';
    const t = preisText.trim();
    const wert = t === '' ? null : parseZahl(t);
    if (t !== '' && (wert === null || wert < 0)) {
      fehler = 'Der Preis ist ungültig.';
      return;
    }
    laeuft = true;
    try {
      await onSpeichern(wert);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }
</script>

<Sheet titel="Preis · {name}" {onSchliessen}>
  <form onsubmit={speichern}>
    <label class="lbl" for="preisfeld">Preis in {liste.name} (CHF)</label>
    <input id="preisfeld" class="field" inputmode="decimal" placeholder="z.B. 7.50" bind:value={preisText} autocomplete="off" />
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    <button class="btn" type="submit" disabled={laeuft}>Speichern</button>
  </form>

  <p class="lbl">Preise vergleichen</p>
  <p class="muted">Zwei Angebote eintragen, die App zeigt den Preis pro 100 g, 100 ml oder Stück.</p>
  {#each [{ k: 'A', v: a }, { k: 'B', v: b }] as zeile, i (zeile.k)}
    {@const r = proZeile(i)}
    <div class="angebot" class:best={r?.guenstigste && ergebnis && 'mehrere' in ergebnis && ergebnis.mehrere}>
      <span class="abuchstabe">{zeile.k}</span>
      <input class="field" inputmode="decimal" placeholder="Preis" aria-label="Preis {zeile.k}" bind:value={zeile.v.preis} />
      <span class="afuer">für</span>
      <input class="field" inputmode="decimal" placeholder="Menge" aria-label="Menge {zeile.k}" bind:value={zeile.v.menge} />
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
        <button type="button" class="link" onclick={() => uebernehmen(zeile.v)}>Preis übernehmen</button>
      </p>
    {/if}
  {/each}
  {#if ergebnis && 'fehler' in ergebnis}<p class="fehler" role="alert">{ergebnis.fehler}</p>{/if}
</Sheet>
