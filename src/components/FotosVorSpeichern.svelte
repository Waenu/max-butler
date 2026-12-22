<script lang="ts">
  import Sheet from './Sheet.svelte';
  import { MAX_FOTOS } from '../lib/fotos';

  // Fotos eines noch nicht gespeicherten Artikels: aufnehmen, aus der Galerie wählen, Hauptfoto bestimmen, entfernen.
  // Gespeichert wird erst mit dem Artikel. Das erste Foto ist das Hauptfoto (das in der Liste erscheint).
  let { fotos = $bindable(), name, onSchliessen }: { fotos: Blob[]; name: string; onSchliessen: () => void } = $props();

  let gezeigt = $state(0);
  let frage = $state(false);
  const urls = $derived(fotos.map((b) => URL.createObjectURL(b)));
  $effect(() => {
    const u = urls;
    return () => u.forEach((x) => URL.revokeObjectURL(x));
  });
  const index = $derived(Math.min(gezeigt, Math.max(0, fotos.length - 1)));

  function gewaehlt(ev: Event) {
    const input = ev.currentTarget as HTMLInputElement;
    const neu = Array.from(input.files ?? []);
    input.value = '';
    if (!neu.length || fotos.length >= MAX_FOTOS) return;
    fotos = [...fotos, ...neu].slice(0, MAX_FOTOS);
    gezeigt = fotos.length - 1;
  }
  function alsHaupt() {
    const f = fotos[index];
    if (!f) return;
    fotos = [f, ...fotos.filter((_, i) => i !== index)];
    gezeigt = 0;
  }
  function entfernen() {
    fotos = fotos.filter((_, i) => i !== index);
    frage = false;
    gezeigt = 0;
  }
</script>

<Sheet titel="Fotos · {name || 'Neuer Artikel'}" {onSchliessen}>
  {#if fotos.length}
    <div class="fotogross"><img src={urls[index]} alt="Foto {index + 1}" style="max-width:100%;max-height:300px;border-radius:12px" /></div>
    {#if fotos.length > 1}<p class="muted" id="fotozaehler">{index + 1} von {fotos.length}{index === 0 ? ' · Hauptfoto (erscheint in der Liste)' : ''}</p>{/if}
  {:else}
    <p class="muted">Noch kein Foto.</p>
  {/if}
  {#if fotos.length > 1}
    <div class="fotoreihe" role="group" aria-label="Alle Fotos">
      {#each urls as u, i (u)}
        <button type="button" class="fotoklein" class:aktiv={i === index} aria-label="Foto {i + 1}{i === 0 ? ' (Hauptfoto)' : ''}" onclick={() => { gezeigt = i; frage = false; }}><img src={u} alt="" style="width:100%;height:100%;object-fit:cover" /></button>
      {/each}
    </div>
  {/if}
  {#if fotos.length < MAX_FOTOS}
    <label class="btn">
      {fotos.length ? 'Weiteres Foto aufnehmen' : 'Foto aufnehmen'}
      <input id="entwurfkamera" type="file" accept="image/*" capture="environment" onchange={gewaehlt} hidden />
    </label>
    <label class="btn zweit">
      Aus der Galerie wählen
      <input id="entwurfgalerie" type="file" accept="image/*" multiple onchange={gewaehlt} hidden />
    </label>
  {:else}
    <p class="muted">Höchstens {MAX_FOTOS} Fotos pro Artikel.</p>
  {/if}
  {#if fotos.length > 1 && index !== 0}<button class="btn zweit" type="button" id="entwurfhaupt" onclick={alsHaupt}>Als Hauptfoto verwenden</button>{/if}
  {#if fotos.length}
    {#if frage}
      <div class="warnbox" role="alert">
        <p>Dieses Foto entfernen?</p>
        <div class="mknoepfe">
          <button type="button" class="btn" id="entwurfja" onclick={entfernen}>Ja, entfernen</button>
          <button type="button" class="btn zweit" onclick={() => (frage = false)}>Nein</button>
        </div>
      </div>
    {:else}
      <button class="btn zweit" type="button" id="entwurfweg" onclick={() => (frage = true)}>Foto entfernen</button>
    {/if}
  {/if}
</Sheet>
