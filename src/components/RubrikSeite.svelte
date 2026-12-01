<script lang="ts">
  import type { Rubrik } from '../lib/types';
  import Icon from './Icon.svelte';

  let { rubrik, onZurueck }: { rubrik: Rubrik; onZurueck: () => void } = $props();
</script>

<header class="bar">
  <button class="iconbtn" onclick={onZurueck} aria-label="Zurück"><Icon name="back" /></button>
  <div class="ttl">
    <div class="t1">{rubrik.name}</div>
    <div class="t2">{rubrik.bezeichnungListe.toUpperCase()}</div>
  </div>
</header>

<div class="platz">
  <Icon name={rubrik.symbol} size={40} />
  <p>Hier erscheinen bald deine {rubrik.bezeichnungListe}.</p>
  <p class="muted">Die Reiter heissen in dieser Rubrik «{rubrik.bezeichnungBenoetigt}» und «{rubrik.bezeichnungVorhanden}».</p>
  <p class="muted">Das kommt in einer der nächsten Versionen.</p>
</div>
