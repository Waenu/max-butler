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
  // Artikel, die nicht umbenannt werden sollen (mit ✕ in der Vorschau); sie werden nicht gelöscht, nur nicht geändert.
  let ausgenommen = $state<Set<string>>(new Set());
  const hatEingabe = $derived(!!alt.trim() && !!neu.trim());
  /** Alles, was ohne Ausnahmen umbenannt würde (für die Anzeige der Vorschau). */
  const planAlle = $derived(hatEingabe ? planeErsetzen(alle, alt, neu) : { aenderungen: [], uebersprungen: [] });
  /** Was wirklich umbenannt wird. */
  const plan = $derived(hatEingabe ? planeErsetzen(alle, alt, neu, ausgenommen) : { aenderungen: [], uebersprungen: [] });
  const zeigen = $derived(planAlle.aenderungen.slice(0, 40));
  // Ändern sich die Wörter, gelten frühere Ausnahmen nicht mehr.
  $effect(() => {
    void alt;
    void neu;
    ausgenommen = new Set();
  });
  function umschalten(id: string) {
    const n = new Set(ausgenommen);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    ausgenommen = n;
  }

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
    <p class="lbl" id="ersetzenvorschau">Vorschau · {plan.aenderungen.length} {plan.aenderungen.length === 1 ? 'Artikel' : 'Artikel'}{ausgenommen.size ? ` (${ausgenommen.size} ausgenommen)` : ''}</p>
    {#if planAlle.aenderungen.length === 0 && planAlle.uebersprungen.length === 0}
      <p class="muted">Kein Artikel enthält «{alt.trim()}» als ganzes Wort.</p>
    {/if}
    <div class="ersetzliste">
      {#each zeigen as a (a.id)}
        {@const aus = ausgenommen.has(a.id)}
        <div class="ersetzzeile" class:ausgenommen={aus}>
          <span class="ez">{#if aus}<b class="behalten">{a.alt}</b> <small>bleibt</small>{:else}<s>{a.alt}</s> → <b>{a.neu}</b>{/if}</span>
          <button type="button" class="ezx" aria-label={aus ? `${a.alt} doch umbenennen` : `${a.alt} nicht umbenennen`} aria-pressed={aus} onclick={() => umschalten(a.id)}>{aus ? '↺' : '✕'}</button>
        </div>
      {/each}
      {#if planAlle.aenderungen.length > zeigen.length}<div class="muted ersetzzeile">… {planAlle.aenderungen.length - zeigen.length} weitere (werden umbenannt)</div>{/if}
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
  .ersetzzeile { padding: 6px 0; border-bottom: 1px solid var(--line); font-size: 0.92rem; display: flex; align-items: center; gap: 8px; }
  .ez { flex: 1; min-width: 0; }
  .ezx { flex: none; width: 34px; height: 34px; border-radius: 50%; border: 1px solid var(--accent); color: var(--accent); background: transparent; font-size: 1rem; }
  .ausgenommen { opacity: 0.7; }
  .ausgenommen .behalten { color: var(--fg); }
  .ersetzzeile s { color: var(--muted); }
  .ersetzzeile b { color: var(--accent); }
</style>
