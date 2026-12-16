<script lang="ts">
  import { onMount } from 'svelte';
  import { csvDateiname, exportiereArtikelCsv, ladeCsvHerunter } from '../lib/artikelCsv';
  import { db } from '../lib/instanz';
  import { zeigeToast } from '../lib/toast.svelte';
  import Sheet from './Sheet.svelte';

  // Exportiert Artikel als CSV (Excel): alle, nur eine Rubrik oder nur die Treffer einer Suche.
  let { onSchliessen, trefferIds = undefined, suchtext = '' }: { onSchliessen: () => void; /** Treffer der Suche; ohne Angabe gibt es nur «Alle Artikel». */ trefferIds?: string[]; suchtext?: string } = $props();

  let rubriken = $state.raw<{ id: string; name: string }[]>([]);
  // svelte-ignore state_referenced_locally
  let umfang = $state<'treffer' | 'alle'>(trefferIds ? 'treffer' : 'alle');
  let rubrikId = $state('');
  let mitCodes = $state(false);
  let fehler = $state('');

  onMount(async () => {
    rubriken = (await db.rubriken.toArray()).filter((r) => r.geloeschtAm === null).sort((a, b) => a.position - b.position).map((r) => ({ id: r.id, name: r.name }));
  });

  async function exportieren() {
    fehler = '';
    try {
      const r = await exportiereArtikelCsv(db, { artikelIds: umfang === 'treffer' && trefferIds ? new Set(trefferIds) : null, rubrikId: rubrikId || null, mitCodes });
      ladeCsvHerunter(r.text, csvDateiname(umfang === 'treffer' ? suchtext : rubriken.find((x) => x.id === rubrikId)?.name ?? ''));
      zeigeToast(`${r.anzahl} Artikel exportiert`);
      onSchliessen();
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Der Export ist fehlgeschlagen.';
    }
  }
</script>

<Sheet titel="Artikel exportieren (CSV)" {onSchliessen}>
  <p class="muted" style="margin-top:0">Eine Zeile pro Artikel, mit Kategorie, Rubriken, Läden, Status, Anzahl und Preisen. Mehrere Werte in einer Zelle stehen mit «;» getrennt. Die Datei öffnet sich in Excel und lässt sich nach dem Bearbeiten wieder importieren.</p>
  {#if trefferIds}
    <div class="bereichwahl" role="group" aria-label="Umfang">
      <button type="button" class="wchip" class:an={umfang === 'treffer'} aria-pressed={umfang === 'treffer'} onclick={() => (umfang = 'treffer')}>Treffer der Suche ({trefferIds.length})</button>
      <button type="button" class="wchip" class:an={umfang === 'alle'} aria-pressed={umfang === 'alle'} onclick={() => (umfang = 'alle')}>Alle Artikel</button>
    </div>
  {/if}
  <label class="lbl" for="csvrubrik">Rubrik</label>
  <select id="csvrubrik" class="field" bind:value={rubrikId}>
    <option value="">Alle Rubriken</option>
    {#each rubriken as r (r.id)}<option value={r.id}>Nur {r.name}</option>{/each}
  </select>
  <label style="display:flex;gap:.5rem;align-items:center;margin:.6rem 0"><input id="csvcodes" type="checkbox" bind:checked={mitCodes} /> Strichcodes mitexportieren</label>
  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
  <button id="csvexportlos" class="btn export" onclick={exportieren}>CSV herunterladen</button>
</Sheet>
