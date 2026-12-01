<script lang="ts">
  import { db } from '../lib/instanz';
  import { ladeFotoBlob } from '../lib/fotos';

  // Zeigt ein Foto aus der lokalen Datenbank. Die Adressen werden einmal je Foto angelegt und gemerkt.
  let { ref, groesse = 48, alt = '' }: { ref: string; groesse?: number; alt?: string } = $props();

  let url = $state('');
  const gemerkt = (globalThis as { __fotoUrls?: Map<string, string> }).__fotoUrls ?? ((globalThis as { __fotoUrls?: Map<string, string> }).__fotoUrls = new Map());

  $effect(() => {
    const r = ref;
    const alt = gemerkt.get(r);
    if (alt) {
      url = alt;
      return;
    }
    let aktuell = true;
    void ladeFotoBlob(db, r).then((blob) => {
      if (!blob || !aktuell) return;
      const u = URL.createObjectURL(blob);
      gemerkt.set(r, u);
      url = u;
    });
    return () => {
      aktuell = false;
    };
  });
</script>

{#if url}
  <img class="foto" src={url} {alt} width={groesse} height={groesse} style="width:{groesse}px;height:{groesse}px" />
{:else}
  <span class="foto leer" style="width:{groesse}px;height:{groesse}px" aria-hidden="true"></span>
{/if}
