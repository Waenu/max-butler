<script lang="ts">
  import { db } from '../lib/instanz';
  import { alleFotoIds, entferneEinzelFoto, fuegeFotoHinzu, MAX_FOTOS, setzeHauptfoto, verkleinereBild } from '../lib/fotos';
  import FotoBild from './FotoBild.svelte';
  import Sheet from './Sheet.svelte';

  // Fotos eines Artikels ansehen, aufnehmen, aus der Galerie wählen, als Hauptfoto bestimmen oder entfernen. Gespeichert wird sofort.
  // Das Hauptfoto ist das, das in der Liste erscheint.
  let {
    artikelId,
    name,
    fotoRef,
    onSchliessen,
    onGeaendert,
  }: { artikelId: string; name: string; fotoRef: string | null; onSchliessen: () => void; onGeaendert: (neueRef: string | null) => Promise<void> } = $props();

  let ids = $state<string[]>([]);
  let gezeigt = $state<string | null>(null);
  let laeuft = $state(false);
  let fehler = $state('');
  let frageEntfernen = $state(false);

  async function lade(zeige?: string | null) {
    const a = await db.artikel.get(artikelId);
    ids = a ? alleFotoIds(a) : [];
    gezeigt = zeige && ids.includes(zeige) ? zeige : ids.includes(gezeigt ?? '') ? gezeigt : (ids[0] ?? null);
  }
  $effect(() => {
    void fotoRef;
    void lade(fotoRef);
  });

  const haupt = $derived(ids[0] ?? null);

  async function gewaehlt(ev: Event) {
    const input = ev.currentTarget as HTMLInputElement;
    const dateien = Array.from(input.files ?? []);
    input.value = '';
    if (!dateien.length) return;
    fehler = '';
    laeuft = true;
    try {
      let neu: string | null = null;
      let zuViele = false;
      for (const datei of dateien) {
        if (ids.length >= MAX_FOTOS) {
          zuViele = true;
          break;
        }
        neu = await fuegeFotoHinzu(db, artikelId, await verkleinereBild(datei));
        await lade(neu);
      }
      await onGeaendert(ids[0] ?? null);
      if (zuViele) fehler = `Mehr als ${MAX_FOTOS} Fotos pro Artikel gehen nicht, der Rest wurde nicht übernommen.`;
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das Foto konnte nicht gespeichert werden.';
    } finally {
      laeuft = false;
    }
  }

  async function alsHaupt() {
    if (!gezeigt) return;
    fehler = '';
    laeuft = true;
    try {
      await setzeHauptfoto(db, artikelId, gezeigt);
      await lade(gezeigt);
      await onGeaendert(ids[0] ?? null);
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }

  async function entfernen() {
    if (!gezeigt) return;
    fehler = '';
    frageEntfernen = false;
    laeuft = true;
    try {
      await entferneEinzelFoto(db, artikelId, gezeigt);
      gezeigt = null;
      await lade(null);
      await onGeaendert(ids[0] ?? null);
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das Foto konnte nicht entfernt werden.';
    } finally {
      laeuft = false;
    }
  }
</script>

<Sheet titel="Fotos · {name}" {onSchliessen}>
  {#if gezeigt}
    <div class="fotogross"><FotoBild ref={gezeigt} groesse={300} alt="Foto von {name}" /></div>
    {#if ids.length > 1}
      <p class="muted" id="fotozaehler">{ids.indexOf(gezeigt) + 1} von {ids.length}{gezeigt === haupt ? ' · Hauptfoto (erscheint in der Liste)' : ''}</p>
    {/if}
  {:else}
    <p class="muted">Noch kein Foto.</p>
  {/if}
  {#if ids.length > 1}
    <div class="fotoreihe" role="group" aria-label="Alle Fotos">
      {#each ids as id, i (id)}
        <button type="button" class="fotoklein" class:aktiv={id === gezeigt} aria-label="Foto {i + 1}{i === 0 ? ' (Hauptfoto)' : ''}" onclick={() => { gezeigt = id; frageEntfernen = false; }}>
          <FotoBild ref={id} groesse={52} alt="" />
        </button>
      {/each}
    </div>
  {/if}
  {#if ids.length < MAX_FOTOS}
    <label class="btn" class:aus={laeuft}>
      {ids.length ? 'Weiteres Foto aufnehmen' : 'Foto aufnehmen'}
      <input id="fotokamera" type="file" accept="image/*" capture="environment" onchange={gewaehlt} disabled={laeuft} hidden />
    </label>
    <label class="btn zweit" class:aus={laeuft}>
      Aus der Galerie wählen
      <input id="fotogalerie" type="file" accept="image/*" multiple onchange={gewaehlt} disabled={laeuft} hidden />
    </label>
  {:else}
    <p class="muted">Höchstens {MAX_FOTOS} Fotos pro Artikel.</p>
  {/if}
  {#if gezeigt && gezeigt !== haupt}
    <button class="btn zweit" type="button" id="fotohaupt" disabled={laeuft} onclick={alsHaupt}>Als Hauptfoto verwenden</button>
  {/if}
  {#if gezeigt}
    {#if frageEntfernen}
      <div class="warnbox" role="alert">
        <p>Dieses Foto entfernen?</p>
        <div class="mknoepfe">
          <button type="button" class="btn" id="fotoja" onclick={entfernen}>Ja, entfernen</button>
          <button type="button" class="btn zweit" onclick={() => (frageEntfernen = false)}>Nein</button>
        </div>
      </div>
    {:else}
      <button class="btn zweit" type="button" id="fotoweg" disabled={laeuft} onclick={() => (frageEntfernen = true)}>Foto entfernen</button>
    {/if}
  {/if}
  {#if laeuft}<p class="muted">Foto wird verkleinert und gespeichert …</p>{/if}
  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
</Sheet>
