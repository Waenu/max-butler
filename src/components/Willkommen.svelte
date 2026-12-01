<script lang="ts">
  import Butler from './Butler.svelte';

  let { onFertig }: { onFertig: (name: string) => void | Promise<void> } = $props();
  let name = $state('');
  let laeuft = $state(false);

  async function weiter(e: SubmitEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n || laeuft) return;
    laeuft = true;
    await onFertig(n);
  }
</script>

<main class="welcome">
  <Butler />
  <h1 class="hello">Willkommen bei Max Butler.</h1>
  <p class="sub">Wie darf ich dich nennen?</p>
  <form onsubmit={weiter}>
    <label class="lbl" for="vorname">Dein Name</label>
    <input id="vorname" class="field" bind:value={name} autocomplete="given-name" maxlength="40" required />
    <button class="btn" type="submit" disabled={!name.trim() || laeuft}>Los geht's</button>
  </form>
  <p class="foot">Deine Daten bleiben auf diesem Gerät. Eine Sicherung kannst du jederzeit in den Einstellungen herunterladen.</p>
</main>
