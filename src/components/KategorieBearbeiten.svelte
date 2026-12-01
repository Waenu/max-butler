<script lang="ts">
  import { untrack } from 'svelte';
  import { KACHEL_FARBEN, OHNE_KATEGORIE } from '../lib/kategorien';
  import type { Kategorie, Oberkategorie } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // kategorie = null: neue Kategorie in der Oberkategorie `oberId`.
  let {
    kategorie,
    oberId,
    ober,
    artikelAnzahl,
    onSchliessen,
    onSpeichern,
    onLoeschen,
  }: {
    kategorie: Kategorie | null;
    oberId: string;
    ober: Oberkategorie[];
    artikelAnzahl: number;
    onSchliessen: () => void;
    onSpeichern: (name: string, farbe: string, oberId: string) => Promise<void>;
    onLoeschen: () => Promise<void>;
  } = $props();

  // Startwerte bewusst nur einmal übernommen, danach gehören die Felder dem Benutzer.
  let name = $state(untrack(() => kategorie?.name ?? ''));
  let farbe = $state(untrack(() => kategorie?.farbe ?? '40'));
  let wahlOber = $state(untrack(() => kategorie?.oberkategorieId ?? oberId));
  let fehler = $state('');
  let laeuft = $state(false);
  let frage = $state(false);

  const fest = $derived(kategorie?.name === OHNE_KATEGORIE);
  const farben = $derived(
    KACHEL_FARBEN.some((f) => f.farbe === farbe) ? [...KACHEL_FARBEN] : [{ farbe, name: 'Bisherige Farbe' }, ...KACHEL_FARBEN],
  );

  async function speichern(e: SubmitEvent) {
    e.preventDefault();
    fehler = '';
    laeuft = true;
    try {
      await onSpeichern(name, farbe, wahlOber);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }
</script>

<Sheet titel={kategorie ? 'Kategorie bearbeiten' : 'Neue Kategorie'} {onSchliessen}>
  <form onsubmit={speichern}>
    <label class="lbl" for="katname">Name</label>
    <input id="katname" class="field" bind:value={name} maxlength="60" autocomplete="off" disabled={fest} />

    <p class="lbl">Farbe</p>
    <div class="farben">
      {#each farben as f (f.farbe)}
        <button type="button" class="farbe" style="--th:{f.farbe}" aria-label={f.name} aria-pressed={farbe === f.farbe} onclick={() => (farbe = f.farbe)}></button>
      {/each}
    </div>

    <label class="lbl" for="katober">Oberkategorie</label>
    <select id="katober" class="field" bind:value={wahlOber} disabled={fest}>
      {#each ober as o (o.id)}<option value={o.id}>{o.name}</option>{/each}
    </select>
    {#if fest}<p class="muted">Diese Kategorie ist fest vorgegeben, nur die Farbe lässt sich ändern.</p>{/if}

    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    <button class="btn" type="submit" disabled={!name.trim() || laeuft}>{kategorie ? 'Speichern' : 'Anlegen'}</button>
  </form>

  {#if kategorie && !fest}
    <div class="gefahr">
      {#if !frage}
        <button class="btn danger" type="button" onclick={() => (frage = true)}>Kategorie löschen …</button>
      {:else}
        <div class="warnbox" role="alert">
          <p>
            «{kategorie.name}» löschen? {artikelAnzahl} {artikelAnzahl === 1 ? 'Artikel wechselt' : 'Artikel wechseln'} nach «Ohne Kategorie».
            Du kannst es gleich danach rückgängig machen.
          </p>
          <button class="btn danger" type="button" onclick={onLoeschen}>Ja, löschen</button>
          <button class="btn zweit" type="button" onclick={() => (frage = false)}>Abbrechen</button>
        </div>
      {/if}
    </div>
  {/if}
</Sheet>
