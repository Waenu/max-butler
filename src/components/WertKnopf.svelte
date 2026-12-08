<script lang="ts">
  // Ein Knopf für mehrere Möglichkeiten: jeder Tipp schaltet zur nächsten (Ein/Aus, Hell/Dunkel/System ...).
  // Bei mehr als GRENZE Möglichkeiten steht stattdessen eine Auswahlliste.
  const GRENZE = 6;
  let { titel, text = '', optionen, wert, onWahl }: { titel: string; text?: string; optionen: { id: string; text: string }[]; wert: string; onWahl: (id: string) => void } = $props();
  const schalter = $derived(optionen.length === 2 && optionen[0]!.id === 'aus' && optionen[1]!.id === 'ein');
  const aktuell = $derived(optionen.find((o) => o.id === wert) ?? optionen[0]!);
  const weiter = () => onWahl(optionen[(optionen.indexOf(aktuell) + 1) % optionen.length]!.id);
</script>

<div class="einrow">
  <span class="et"><b>{titel}</b>{#if text}<span>{text}</span>{/if}</span>
  {#if optionen.length > GRENZE}
    <select class="wertwahl" aria-label={titel} value={wert} onchange={(e) => onWahl(e.currentTarget.value)}>
      {#each optionen as o (o.id)}<option value={o.id}>{o.text}</option>{/each}
    </select>
  {:else}
    <button type="button" class="wertknopf" class:ein={schalter && wert === 'ein'} role={schalter ? 'switch' : undefined} aria-checked={schalter ? wert === 'ein' : undefined} aria-label={titel} title="Tippen für die nächste Möglichkeit" onclick={weiter}>{aktuell.text}</button>
  {/if}
</div>
