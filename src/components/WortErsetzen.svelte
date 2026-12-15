<script lang="ts">
  import { onMount } from 'svelte';
  import { db } from '../lib/instanz';
  import { fuehreErsetzenAus, ladeNamen, planeErsetzen } from '../lib/ersetzen';
  import { zaehleWoerter, type WortChip } from '../lib/suche';
  import { zeigeToast } from '../lib/toast.svelte';
  import Sheet from './Sheet.svelte';

  // Ersetzt ein Wort im Namen aller Artikel (alle Rubriken): mit Vorschau, ohne doppelte Namen und mit «Rückgängig».
  let { namen, onSchliessen, onFertig }: { namen: string[]; onSchliessen: () => void; onFertig: () => void | Promise<void> } = $props();

  let alt = $state('');
  let neu = $state('');
  let alle = $state.raw<{ id: string; name: string }[]>([]);
  let laeuft = $state(false);
  let fehler = $state('');
  // Die Varianten kommen aus den Treffern der Suche.
  const varianten = $derived<WortChip[]>(zaehleWoerter(namen, 16));
  const plan = $derived(alt.trim() && neu.trim() ? planeErsetzen(alle, alt, neu) : { aenderungen: [], uebersprungen: [] });
  const zeigen = $derived(plan.aenderungen.slice(0, 40));

  onMount(async () => {
    alle = await ladeNamen(db);
  });

  async function ersetzen() {
    if (plan.aenderungen.length === 0 || laeuft) return;
    laeuft = true;
    fehler = '';
    try {
      const n = plan.aenderungen.length;
      const zurueck = await fuehreErsetzenAus(db, plan.aenderungen);
      await onFertig();
      zeigeToast(`${n} ${n === 1 ? 'Artikel' : 'Artikel'} umbenannt`, async () => {
        const k = await zurueck();
        zeigeToast(`${k} ${k === 1 ? 'Name' : 'Namen'} wiederhergestellt`);
        await onFertig();
      });
      onSchliessen();
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }
</script>

<Sheet titel="Wort ersetzen" {onSchliessen}>
  <p class="muted" style="margin-top:0">Ersetzt ein Wort im Namen aller Artikel, in allen Rubriken. Es zählt das ganze Wort, nicht ein Teil davon.</p>

  <label class="lbl" for="ersetzenalt">Ersetzen</label>
  <input id="ersetzenalt" class="field" bind:value={alt} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="z.B. Senkschrauben" />
  {#if varianten.length}
    <div class="wortchips ersetzchips" role="group" aria-label="Wort zum Ersetzen wählen">
      {#each varianten as c (c.wort)}
        <button type="button" class="wchip" class:an={alt.trim().toLowerCase() === c.wort.toLowerCase()} onclick={() => (alt = c.wort)}>{c.wort} <small>{c.anzahl}</small></button>
      {/each}
    </div>
  {/if}

  <label class="lbl" for="ersetzenneu">Durch</label>
  <input id="ersetzenneu" class="field" bind:value={neu} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="z.B. Senkkopfschrauben" />
  {#if varianten.length}
    <div class="wortchips ersetzchips" role="group" aria-label="Neues Wort wählen">
      {#each varianten as c (c.wort)}
        <button type="button" class="wchip" class:an={neu.trim().toLowerCase() === c.wort.toLowerCase()} onclick={() => (neu = c.wort)}>{c.wort} <small>{c.anzahl}</small></button>
      {/each}
    </div>
  {/if}

  {#if alt.trim() && neu.trim()}
    <p class="lbl" id="ersetzenvorschau">Vorschau · {plan.aenderungen.length} {plan.aenderungen.length === 1 ? 'Artikel' : 'Artikel'}</p>
    {#if plan.aenderungen.length === 0 && plan.uebersprungen.length === 0}
      <p class="muted">Kein Artikel enthält «{alt.trim()}» als ganzes Wort.</p>
    {/if}
    <div class="ersetzliste">
      {#each zeigen as a (a.id)}
        <div class="ersetzzeile"><s>{a.alt}</s> → <b>{a.neu}</b></div>
      {/each}
      {#if plan.aenderungen.length > zeigen.length}<div class="muted ersetzzeile">… {plan.aenderungen.length - zeigen.length} weitere</div>{/if}
    </div>
    {#if plan.uebersprungen.length}
      <div class="warnbox" role="status" id="ersetzenskip">
        {plan.uebersprungen.length} {plan.uebersprungen.length === 1 ? 'Artikel wird' : 'Artikel werden'} übersprungen, weil der neue Name schon vergeben ist:
        {plan.uebersprungen.slice(0, 3).map((u) => `«${u.neuName}»`).join(', ')}{plan.uebersprungen.length > 3 ? ' …' : ''}
      </div>
    {/if}
  {/if}

  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
  <button class="btn" id="ersetzenknopf" type="button" disabled={plan.aenderungen.length === 0 || laeuft} onclick={ersetzen}>
    {plan.aenderungen.length === 0 ? 'Nichts zu ersetzen' : `${plan.aenderungen.length} ${plan.aenderungen.length === 1 ? 'Artikel' : 'Artikel'} umbenennen`}
  </button>
  <button class="btn zweit" type="button" onclick={onSchliessen}>Abbrechen</button>
</Sheet>

<style>
  .ersetzchips { padding: 6px 0 2px; }
  .ersetzliste { max-height: 30vh; overflow-y: auto; }
  .ersetzzeile { padding: 6px 0; border-bottom: 1px solid var(--line); font-size: 0.92rem; }
  .ersetzzeile s { color: var(--muted); }
  .ersetzzeile b { color: var(--accent); }
</style>
