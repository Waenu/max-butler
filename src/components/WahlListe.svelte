<script lang="ts">
  import Icon from './Icon.svelte';
  import Sheet from './Sheet.svelte';

  // Grosse Auswahlfelder, immer genau eines. Ein Tipp wählt und schliesst. Unten lässt sich ein neuer Eintrag ergänzen.
  let {
    titel,
    eintraege,
    gewaehlt,
    neuText,
    keineText = null,
    onWaehle,
    onNeu,
    onSchliessen,
  }: {
    titel: string;
    eintraege: { id: string; name: string }[];
    gewaehlt: string | null;
    /** Beschriftung des Knopfes zum Ergänzen, z. B. «Neuer Anbieter». */
    neuText: string;
    /** Wenn gesetzt, gibt es zuoberst eine Zeile «ohne Angabe». */
    keineText?: string | null;
    onWaehle: (id: string | null) => void;
    /** Legt den Eintrag an und liefert dessen Id. */
    onNeu: (name: string) => Promise<string>;
    onSchliessen: () => void;
  } = $props();

  let neu = $state('');
  let fehler = $state('');
  let laeuft = $state(false);

  async function ergaenzen(e: SubmitEvent) {
    e.preventDefault();
    fehler = '';
    if (!neu.trim()) return;
    laeuft = true;
    try {
      onWaehle(await onNeu(neu));
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }
</script>

<Sheet {titel} {onSchliessen}>
  <div class="wahlliste" role="radiogroup" aria-label={titel}>
    {#if keineText}
      <button type="button" class="wahlzeile" role="radio" aria-checked={gewaehlt === null} onclick={() => onWaehle(null)}>
        <span class="kasten">{#if gewaehlt === null}<Icon name="check" size={20} />{/if}</span><span class="wtext keine">{keineText}</span>
      </button>
    {/if}
    {#each eintraege as e (e.id)}
      <button type="button" class="wahlzeile" role="radio" aria-checked={gewaehlt === e.id} onclick={() => onWaehle(e.id)}>
        <span class="kasten">{#if gewaehlt === e.id}<Icon name="check" size={20} />{/if}</span><span class="wtext">{e.name}</span>
      </button>
    {/each}
  </div>
  <form class="neuzeile" onsubmit={ergaenzen}>
    <input class="field" bind:value={neu} placeholder={neuText} aria-label={neuText} maxlength="40" autocomplete="off" />
    <button class="btn" type="submit" disabled={!neu.trim() || laeuft}>Ergänzen</button>
  </form>
  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
</Sheet>
