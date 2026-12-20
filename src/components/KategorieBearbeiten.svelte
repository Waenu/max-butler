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
    onSpeichern: (name: string, farbe: string, oberId: string, zusatz: string) => Promise<void>;
    onLoeschen: () => Promise<void>;
  } = $props();

  // Startwerte bewusst nur einmal übernommen, danach gehören die Felder dem Benutzer.
  let name = $state(untrack(() => kategorie?.name ?? ''));
  let zusatz = $state(untrack(() => kategorie?.zusatz ?? 'etc.'));
  let farbe = $state(untrack(() => kategorie?.farbe ?? '40'));
  let wahlOber = $state(untrack(() => kategorie?.oberkategorieId ?? oberId));
  let fehler = $state('');
  let laeuft = $state(false);
  let frage = $state(false);

  const fest = $derived(kategorie?.name === OHNE_KATEGORIE);
  const farben = $derived(
    KACHEL_FARBEN.some((f) => f.farbe === farbe) ? [...KACHEL_FARBEN] : [{ farbe, name: 'Bisherige Farbe' }, ...KACHEL_FARBEN],
  );

  async function sichere() {
    fehler = '';
    laeuft = true;
    try {
      await onSpeichern(name, farbe, wahlOber, zusatz);
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
      verwerfenAngeboten = true;
    } finally {
      laeuft = false;
    }
  }
  const zustand = () => JSON.stringify([name, farbe, wahlOber, zusatz]);
  const anfang = untrack(() => zustand());
  let verwerfenAngeboten = $state(false);

  // Automatisch speichern: Schliessen speichert, sobald etwas geändert ist.
  async function schliessen() {
    if (laeuft) return;
    if (zustand() === anfang || !name.trim()) {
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

<Sheet titel={kategorie ? 'Kategorie bearbeiten' : 'Neue Kategorie'} onSchliessen={schliessen} speichert>
  <form onsubmit={absenden}>
    <label class="lbl" for="katname">Name</label>
    <input id="katname" class="field" bind:value={name} maxlength="60" autocomplete="off" disabled={fest} />

    <label class="lbl" for="katzusatz">Zusatz hinter dem Namen</label>
    <input id="katzusatz" class="field" bind:value={zusatz} maxlength="30" autocomplete="off" placeholder="etc." />
    <p class="muted" style="margin:4px 0 0">Steht in den Feldern der Kategorie-Auswahl hinter dem Namen, zum Beispiel «{name || 'Backwaren'} {zusatz || '…'}». Leer lassen: kein Zusatz.</p>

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
    {#if verwerfenAngeboten}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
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
