<script lang="ts">
  import { anfangsbuchstabe, farbtonAusName, MIN_BREITE, symbolUrl, symbolUrl2 } from '../lib/abosIcon';

  // Symbol eines Abos: das Bild der Website, sonst ein Kreis mit dem Anfangsbuchstaben. Zuerst fragt die App die erste Quelle.
  // Liefert sie nichts oder nur ein winziges Bild (Weltkugel), kommt die zweite. Hat auch sie nichts, steht der Buchstabe.
  let { name, website = null, groesse = 40, farbton = null }: { name: string; website?: string | null; groesse?: number; farbton?: string | null } = $props();

  let quelle = $state(0);
  const urls = $derived(website ? [symbolUrl(website), symbolUrl2(website)] : []);
  const url = $derived(urls[quelle] ?? null);
  $effect(() => {
    void website;
    quelle = 0;
  });

  function weiter() {
    quelle += 1;
  }
  function geladen(e: Event) {
    if ((e.currentTarget as HTMLImageElement).naturalWidth < (MIN_BREITE[quelle] ?? 16)) weiter();
  }
</script>

<span class="aboicon" class:buchstabe={!url} style="--g:{groesse}px;--h:{farbton ?? farbtonAusName(name)}" data-b={url ? null : anfangsbuchstabe(name)} aria-hidden="true">
  {#if url}
    {#key url}
      <img src={url} alt="" width={groesse} height={groesse} loading="lazy" decoding="async" referrerpolicy="no-referrer" onload={geladen} onerror={weiter} />
    {/key}
  {/if}
</span>
