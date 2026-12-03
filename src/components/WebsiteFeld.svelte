<script lang="ts">
  import { normalisiereWebsite } from '../lib/abosIcon';
  import AboIcon from './AboIcon.svelte';

  // Feld «Website (für das Symbol)» mit Vorschau. Die Vorschau holt das Symbol erst, wenn das Feld kurz ruht und eine ganze Adresse da steht.
  let { id, name, website = $bindable(''), onTippen }: { id: string; name: string; website: string; onTippen: () => void } = $props();

  let vorschau = $state<string | null>(null);
  $effect(() => {
    const eingabe = website;
    const t = setTimeout(() => {
      try {
        const w = normalisiereWebsite(eingabe);
        vorschau = w && /\.[a-z]{2,}$/.test(w) ? w : null;
      } catch {
        vorschau = null;
      }
    }, 600);
    return () => clearTimeout(t);
  });
</script>

<label class="lbl" for={id}>Website (für das Symbol)</label>
<div class="websitezeile">
  <AboIcon {name} website={vorschau} groesse={44} />
  <input {id} class="field" inputmode="url" bind:value={website} placeholder="z.B. migros.ch" maxlength="100" autocomplete="off" autocapitalize="off" spellcheck="false" oninput={onTippen} />
</div>
<p class="muted" style="margin-top:4px">Das Symbol holt die App dort. Ohne Website steht der Anfangsbuchstabe.</p>
