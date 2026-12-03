<script lang="ts">
  import { anfangsbuchstabe, farbtonAusName, symbolUrl } from '../lib/abosIcon';

  // Symbol eines Abos: das Bild der Website, sonst ein Kreis mit dem Anfangsbuchstaben. Sehr kleine Bilder (unter 24 px, zum Beispiel
  // das Weltkugel-Symbol, das Google liefert, wenn es nichts findet) zeigt die App nicht, dann steht der Buchstabe.
  let { name, website = null, groesse = 40 }: { name: string; website?: string | null; groesse?: number } = $props();

  let fehlt = $state(false);
  const url = $derived(website ? symbolUrl(website) : null);
  $effect(() => {
    void url;
    fehlt = false;
  });

  function geladen(e: Event) {
    if ((e.currentTarget as HTMLImageElement).naturalWidth < 24) fehlt = true;
  }
</script>

<span class="aboicon" class:buchstabe={!url || fehlt} style="--g:{groesse}px;--h:{farbtonAusName(name)}" aria-hidden="true">
  {#if url && !fehlt}
    <img src={url} alt="" width={groesse} height={groesse} loading="lazy" decoding="async" referrerpolicy="no-referrer" onload={geladen} onerror={() => (fehlt = true)} />
  {:else}
    <b>{anfangsbuchstabe(name)}</b>
  {/if}
</span>
