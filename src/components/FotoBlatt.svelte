<script lang="ts">
  import { db } from '../lib/instanz';
  import { entferneFoto, speichereFoto, verkleinereBild } from '../lib/fotos';
  import FotoBild from './FotoBild.svelte';
  import Sheet from './Sheet.svelte';

  // Foto eines Artikels ansehen, aufnehmen, aus der Galerie wählen oder entfernen. Gespeichert wird sofort.
  let {
    artikelId,
    name,
    fotoRef,
    onSchliessen,
    onGeaendert,
  }: { artikelId: string; name: string; fotoRef: string | null; onSchliessen: () => void; onGeaendert: (neueRef: string | null) => Promise<void> } = $props();

  let ref = $state<string | null>(null);
  let laeuft = $state(false);
  let fehler = $state('');
  $effect(() => {
    ref = fotoRef;
  });

  async function gewaehlt(ev: Event) {
    const input = ev.currentTarget as HTMLInputElement;
    const datei = input.files?.[0];
    input.value = '';
    if (!datei) return;
    fehler = '';
    laeuft = true;
    try {
      const bild = await verkleinereBild(datei);
      ref = await speichereFoto(db, artikelId, bild);
      await onGeaendert(ref);
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das Foto konnte nicht gespeichert werden.';
    } finally {
      laeuft = false;
    }
  }

  async function entfernen() {
    fehler = '';
    laeuft = true;
    try {
      await entferneFoto(db, artikelId);
      ref = null;
      await onGeaendert(null);
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das Foto konnte nicht entfernt werden.';
    } finally {
      laeuft = false;
    }
  }
</script>

<Sheet titel="Foto · {name}" {onSchliessen}>
  {#if ref}
    <div class="fotogross"><FotoBild {ref} groesse={300} alt="Foto von {name}" /></div>
  {:else}
    <p class="muted">Noch kein Foto.</p>
  {/if}
  <label class="btn" class:aus={laeuft}>
    Foto aufnehmen
    <input id="fotokamera" type="file" accept="image/*" capture="environment" onchange={gewaehlt} disabled={laeuft} hidden />
  </label>
  <label class="btn zweit" class:aus={laeuft}>
    Aus der Galerie wählen
    <input id="fotogalerie" type="file" accept="image/*" onchange={gewaehlt} disabled={laeuft} hidden />
  </label>
  {#if ref}<button class="btn zweit" type="button" disabled={laeuft} onclick={entfernen}>Foto entfernen</button>{/if}
  {#if laeuft}<p class="muted">Foto wird verkleinert und gespeichert …</p>{/if}
  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
</Sheet>
