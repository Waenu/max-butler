<script lang="ts">
  import { untrack } from 'svelte';
  import { KACHEL_FARBEN } from '../lib/kategorien';
  import type { Oberkategorie } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // Gruppe (Oberkategorie) bearbeiten: Name und eine Farbe, die für alle Kategorien der Gruppe gilt.
  let {
    ober,
    anzahl,
    onSchliessen,
    onSpeichern,
    onLoeschen = undefined,
  }: {
    /** null = neue Gruppe. */
    ober: Oberkategorie | null;
    anzahl: number;
    onSchliessen: () => void;
    onSpeichern: (name: string, farbe: string | null) => Promise<void>;
    /** Nur bei leeren Gruppen angeboten. */
    onLoeschen?: () => Promise<void>;
  } = $props();
  let frage = $state(false);

  let name = $state(untrack(() => ober?.name ?? ''));
  let farbe = $state<string | null>(untrack(() => ober?.farbe ?? null));
  let fehler = $state('');
  let laeuft = $state(false);
  const anfang = untrack(() => JSON.stringify([ober?.name ?? '', ober?.farbe ?? null]));

  async function schliessen() {
    if (laeuft) return;
    if (JSON.stringify([name, farbe]) === anfang || !name.trim()) {
      onSchliessen();
      return;
    }
    laeuft = true;
    fehler = '';
    try {
      await onSpeichern(name, farbe);
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das hat nicht geklappt.';
      laeuft = false;
    }
  }
</script>

<Sheet titel={ober ? 'Gruppe bearbeiten' : 'Neue Gruppe'} onSchliessen={schliessen} speichert>
  <label class="lbl" for="obername">Name der Gruppe</label>
  <input id="obername" class="field" bind:value={name} maxlength="60" autocomplete="off" />

  <p class="lbl">Farbe der Gruppe</p>
  <p class="muted" style="margin-top:0">Die Farbe gilt für alle {anzahl} {anzahl === 1 ? 'Kategorie' : 'Kategorien'} dieser Gruppe. In der Kategorie selbst lässt sie sich nicht ändern.</p>
  <div class="farben">
    {#each KACHEL_FARBEN as f (f.farbe)}
      <button type="button" class="farbe" style="--th:{f.farbe}" aria-label={f.name} aria-pressed={farbe === f.farbe} onclick={() => (farbe = f.farbe)}></button>
    {/each}
  </div>
  <button type="button" class="btn zweit" onclick={() => (farbe = null)} disabled={farbe === null}>Keine Gruppenfarbe (jede Kategorie behält ihre)</button>
  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
  {#if ober && onLoeschen}
    {#if anzahl > 0}
      <p class="muted">Zum Löschen muss die Gruppe leer sein: verschiebe oder lösche zuerst die {anzahl} {anzahl === 1 ? 'Kategorie' : 'Kategorien'}.</p>
    {:else if !frage}
      <button class="btn danger" type="button" onclick={() => (frage = true)}>Gruppe löschen …</button>
    {:else}
      <div class="warnbox" role="alert">Gruppe «{ober.name}» löschen?
        <button class="btn danger" type="button" onclick={() => onLoeschen?.()}>Ja, löschen</button>
        <button class="btn zweit" type="button" onclick={() => (frage = false)}>Abbrechen</button>
      </div>
    {/if}
  {/if}
</Sheet>
