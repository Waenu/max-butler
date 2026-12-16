<script lang="ts">
  import { fuehreImportAus, pruefeImport, type ImportPlan } from '../lib/artikelCsv';
  import { db } from '../lib/instanz';
  import { zeigeToast } from '../lib/toast.svelte';
  import Sheet from './Sheet.svelte';

  // Importiert eine CSV mit Prüfung vorab: erst die Vorschau, dann «Übernehmen», danach «Rückgängig».
  let { onSchliessen, onFertig = undefined }: { onSchliessen: () => void; onFertig?: () => void | Promise<void> } = $props();

  let text = $state('');
  let dateiname = $state('');
  let neueLaeden = $state(false);
  let plan = $state.raw<ImportPlan | null>(null);
  let laeuft = $state(false);
  let fehler = $state('');

  async function pruefen() {
    fehler = '';
    try {
      plan = await pruefeImport(db, text, { neueLaeden });
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Die Datei konnte nicht gelesen werden.';
    }
  }
  async function dateiGewaehlt(ev: Event) {
    const f = (ev.target as HTMLInputElement).files?.[0];
    (ev.target as HTMLInputElement).value = '';
    if (!f) return;
    dateiname = f.name;
    text = await f.text();
    await pruefen();
  }
  const aenderungen = $derived(plan ? plan.zaehler.neu + plan.zaehler.neuInRubrik + plan.zaehler.geaendert : 0);

  async function uebernehmen() {
    if (!plan || laeuft) return;
    laeuft = true;
    fehler = '';
    try {
      const zurueck = await fuehreImportAus(db, plan);
      const n = aenderungen;
      await onFertig?.();
      onSchliessen();
      zeigeToast(`${n} Artikel übernommen`, async () => {
        await zurueck();
        await onFertig?.();
      });
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Der Import ist fehlgeschlagen.';
      laeuft = false;
    }
  }
</script>

<Sheet titel="Artikel importieren (CSV)" {onSchliessen}>
  <p class="muted" style="margin-top:0">Es wird nur geändert, was in der Datei steht. Leere Zellen lassen den Artikel unverändert, nichts wird gelöscht. Strichcodes, Fotos und Verlauf bleiben unberührt. Zuerst siehst du eine Vorschau.</p>
  <label class="btn zweit" style="cursor:pointer">
    CSV-Datei wählen
    <input id="csvdatei" type="file" accept=".csv,text/csv,text/plain" onchange={dateiGewaehlt} style="display:none" />
  </label>
  {#if dateiname}<p class="muted">{dateiname}</p>{/if}
  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
  {#if plan}
    {#if plan.fehlerKopf}
      <p class="fehler" role="alert">{plan.fehlerKopf}</p>
    {:else}
      <div id="csvvorschau" class="warnbox" style="background:var(--flaeche2,#f3f3f3)">
        <b>Vorschau</b>
        <ul style="margin:.3rem 0 0 1rem;padding:0">
          <li>{plan.zaehler.neu} neue Artikel</li>
          <li>{plan.zaehler.neuInRubrik} neu in einer Rubrik</li>
          <li>{plan.zaehler.geaendert} geändert</li>
          <li>{plan.zaehler.unveraendert} unverändert</li>
          <li>{plan.zaehler.nichtUebernommen} nicht übernommen</li>
        </ul>
        {#if plan.wegfallArtikel}<p style="margin:.4rem 0 0">Bei {plan.wegfallArtikel} Artikeln fällt ein Laden weg: {plan.wegfallLaeden.join(', ')}.</p>{/if}
      </div>
      {#if plan.unbekannteLaeden.length}
        <label style="display:flex;gap:.5rem;align-items:center;margin:.6rem 0"><input id="csvneueladen" type="checkbox" bind:checked={neueLaeden} onchange={pruefen} /> Neue Läden anlegen: {plan.unbekannteLaeden.map((l) => `${l.name} (${l.rubrikName})`).join(', ')}</label>
      {/if}
      {#if plan.probleme.length}
        <p class="lbl">Nicht übernommen</p>
        <ul id="csvprobleme" class="muted" style="margin:0 0 .5rem 1rem;padding:0;max-height:10rem;overflow:auto">
          {#each plan.probleme.slice(0, 50) as p, i (i)}<li>Zeile {p.zeile}: {p.text}</li>{/each}
          {#if plan.probleme.length > 50}<li>… und {plan.probleme.length - 50} weitere</li>{/if}
        </ul>
      {/if}
      <button id="csvuebernehmen" class="btn" disabled={aenderungen === 0 || laeuft} onclick={uebernehmen}>{aenderungen} Artikel übernehmen</button>
    {/if}
  {/if}
</Sheet>
