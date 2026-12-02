<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { ladeEinheitenSortiert } from '../lib/einheitenVerwaltung';
  import { db } from '../lib/instanz';
  import { parseZahl } from '../lib/zahlen';
  import { berechneGrundpreis, vergleiche } from '../lib/preisrechner';
  import type { EinheitRecord, Liste } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // Preis in einem Laden und Vergleichsrechner (Grundpreis): Wie bei rShopping stehen zwei Angebote untereinander,
  // darunter der Preis pro 100 g / 100 ml / Stück. Mit «Übernehmen» wird der Preis eines Angebots ins Feld gesetzt.
  let {
    name,
    liste,
    preis: start,
    einheitId: startEinheit,
    pack: startPack = null,
    onSchliessen,
    onSpeichern,
  }: {
    name: string;
    liste: Liste;
    preis: number | null;
    einheitId: string | null;
    /** Packungsgrösse zum Preis (zum Beispiel 12 Stk), falls schon erfasst. */
    pack?: { menge: number; einheitId: string | null } | null;
    onSchliessen: () => void;
    onSpeichern: (preis: number | null, pack: { menge: number; einheitId: string } | null) => Promise<void>;
  } = $props();

  type Angebot = { preis: string; menge: string; einheitId: string };
  let preisText = $state(untrack(() => (start === null ? '' : start.toFixed(2))));
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let packMenge = $state(untrack(() => (startPack ? String(startPack.menge) : '')));
  let packEinheit = $state(untrack(() => startPack?.einheitId ?? ''));
  let a = $state<Angebot>({ preis: untrack(() => (start === null ? '' : start.toFixed(2))), menge: '', einheitId: '' });
  let b = $state<Angebot>({ preis: '', menge: '', einheitId: '' });
  let fehler = $state('');
  let laeuft = $state(false);

  onMount(async () => {
    einheiten = (await ladeEinheitenSortiert(db));
    // Messbare Einheiten des Artikels (g, kg, ml, l …) übernehmen, sonst «Stk» (eine «Packung» lässt sich nicht umrechnen).
    const eigene = einheiten.find((e) => e.id === startEinheit);
    const standard = (eigene && eigene.art !== 'sonstige' ? eigene : undefined) ?? einheiten.find((e) => e.name === 'Stk') ?? einheiten[0];
    if (standard) {
      a.einheitId = standard.id;
      b.einheitId = standard.id;
    }
    // Packung: bereits erfasste Einheit behalten, sonst «Stk» vorschlagen.
    if (!packEinheit) packEinheit = einheiten.find((e) => e.name === 'Stk')?.id ?? '';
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
    // Menge und Einheit des Angebots werden als Packungsgrösse mitgenommen.
    const m = parseZahl(x.menge);
    if (m !== null && m > 0) {
      packMenge = String(m);
      packEinheit = x.einheitId;
    }
  };

  const grundpreis = $derived.by(() => {
    const preis = parseZahl(preisText);
    const menge = parseZahl(packMenge);
    const e = einheiten.find((u) => u.id === packEinheit);
    if (preis === null || menge === null || !e) return null;
    return berechneGrundpreis(preis, menge, { name: e.name, art: e.art, faktor: e.faktor });
  });

  async function sichere() {
    fehler = '';
    const t = preisText.trim();
    const wert = t === '' ? null : parseZahl(t);
    if (t !== '' && (wert === null || wert < 0)) {
      fehler = 'Der Preis ist ungültig.';
      return;
    }
    let pack: { menge: number; einheitId: string } | null = null;
    if (packMenge.trim() !== '') {
      const m = parseZahl(packMenge);
      if (m === null || m <= 0) {
        fehler = 'Die Menge in der Packung ist ungültig.';
        return;
      }
      if (wert === null) {
        fehler = 'Für die Packungsgrösse braucht es einen Preis.';
        return;
      }
      pack = { menge: m, einheitId: packEinheit };
    }
    laeuft = true;
    try {
      await onSpeichern(wert, pack);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }

  const zustand = () => JSON.stringify([preisText.trim(), packMenge.trim(), packEinheit]);
  const anfang = untrack(() => zustand());
  // Automatisch speichern: Schliessen speichert, sobald etwas geändert ist.
  async function schliessen() {
    if (laeuft) return;
    if (zustand() === anfang) {
      onSchliessen();
      return;
    }
    await sichere();
  }
  async function absenden(e: SubmitEvent) {
    e.preventDefault();
    await schliessen();
  }
</script>

<Sheet titel="Preis · {name}" onSchliessen={schliessen} speichert>
  <form class="form" onsubmit={absenden}>
    <label class="lbl" for="preisfeld">Preis in {liste.name} (CHF)</label>
    <input id="preisfeld" class="field" inputmode="decimal" placeholder="z.B. 7.50" bind:value={preisText} autocomplete="off" />

    <label class="lbl" for="packmenge">Packung enthält (freiwillig)</label>
    <div class="packzeile">
      <input id="packmenge" class="field" inputmode="decimal" placeholder="z.B. 12" aria-label="Menge in der Packung" bind:value={packMenge} autocomplete="off" />
      <select id="packeinheit" class="field" aria-label="Einheit der Packung" bind:value={packEinheit}>
        {#each einheiten as e (e.id)}<option value={e.id}>{e.name}</option>{/each}
      </select>
    </div>
    {#if grundpreis}<p class="muted grundpreis">= {grundpreis.wert.toFixed(2)} CHF {grundpreis.basis}</p>{/if}
    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    {#if fehler}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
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
