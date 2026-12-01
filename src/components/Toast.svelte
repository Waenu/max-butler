<script lang="ts">
  import { schliesseToast, toast } from '../lib/toast.svelte';

  async function zurueck() {
    const f = toast.rueckgaengig;
    schliesseToast();
    if (f) await f();
  }
</script>

{#if toast.sichtbar}
  <div class="toast" role="status">
    <span>{toast.text}</span>
    {#if toast.rueckgaengig}<button onclick={zurueck}>Rückgängig</button>{/if}
  </div>
{/if}
