<script lang="ts">
  import { untrack } from 'svelte';
  import { bestellungenName, KACHEL_FARBEN, warenkorbName } from '../lib/rubriken';
  import { farbStil } from '../lib/farben';
  import type { Rubrik } from '../lib/types';
  import Sheet from './Sheet.svelte';

  let {
    rubrik,
    inhalt,
    belegt = new Map<string, string>(),
    onSchliessen,
    onSpeichern,
    onLoeschen,
  }: {
    rubrik: Rubrik;
    inhalt: { listen: number; artikel: number };
    /** Farben, die eine andere Rubrik schon hat (Farbton → Rubrikname). Leer, wo es keine Sperre gibt. */
    belegt?: Map<string, string>;
    onSchliessen: () => void;
    onSpeichern: (name: string, farbe: string, woerter: { benoetigt: string; warenkorb: string; vorhanden: string; bestellungen: string } | null) => Promise<void>;
    onLoeschen: () => Promise<void>;
  } = $props();

  // Startwerte bewusst nur einmal übernommen, danach gehören die Felder dem Benutzer.
  let name = $state(untrack(() => rubrik.name));
  let farbe = $state(untrack(() => rubrik.farbe ?? '40'));
  const istAbos = untrack(() => rubrik.typ === 'abos');
  let benoetigt = $state(untrack(() => rubrik.bezeichnungBenoetigt));
  let warenkorb = $state(untrack(() => warenkorbName(rubrik)));
  let vorhanden = $state(untrack(() => rubrik.bezeichnungVorhanden));
  let bestellungen = $state(untrack(() => bestellungenName(rubrik)));
  // Hat die Rubrik eine Farbe, die es in der Auswahl nicht mehr gibt, bleibt sie als «Bisherige Farbe» wählbar.
  const farbenListe = untrack(() => (!rubrik.farbe || KACHEL_FARBEN.some((f) => f.farbe === rubrik.farbe) ? [...KACHEL_FARBEN] : [{ farbe: rubrik.farbe, name: 'Bisherige Farbe' }, ...KACHEL_FARBEN]));
  let fehler = $state('');
  let laeuft = $state(false);
  let frage = $state(false);

  async function sichere() {
    fehler = '';
    laeuft = true;
    try {
      await onSpeichern(name, farbe, istAbos ? null : { benoetigt, warenkorb, vorhanden, bestellungen });
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
      verwerfenAngeboten = true;
    } finally {
      laeuft = false;
    }
  }
  const zustand = () => JSON.stringify([name, farbe, benoetigt, warenkorb, vorhanden, bestellungen]);
  const anfang = untrack(() => zustand());
  let verwerfenAngeboten = $state(false);

  // Automatisch speichern: Schliessen speichert, sobald etwas geändert ist.
  async function schliessen() {
    if (laeuft) return;
    if (zustand() === anfang || !name.trim() || (!istAbos && !(benoetigt.trim() && warenkorb.trim() && vorhanden.trim()))) {
      onSchliessen();
      return;
    }
    await sichere();
  }
  async function absenden(e: SubmitEvent) {
    e.preventDefault();
    await schliessen();
  }

</script>

<Sheet titel="Rubrik bearbeiten" onSchliessen={schliessen} speichert>
  <form onsubmit={absenden}>
    <label class="lbl" for="rubrikname2">Name</label>
    <input id="rubrikname2" class="field" bind:value={name} maxlength="40" autocomplete="off" />

    <p class="lbl">Farbe</p>
    {#if belegt.size > 0}<p class="muted" style="margin-top:0">Ausgegraute Farben hat schon eine andere Rubrik.</p>{/if}
    <div class="farben">
      {#each farbenListe as f (f.farbe)}
        <button type="button" class="farbe" style={farbStil(f.farbe)} aria-label={belegt.has(f.farbe) ? `${f.name}, belegt von ${belegt.get(f.farbe)}` : f.name} aria-pressed={farbe === f.farbe} disabled={belegt.has(f.farbe)} onclick={() => (farbe = f.farbe)}></button>
      {/each}
    </div>

    {#if !istAbos}
      <p class="lbl">Reiter</p>
      <p class="muted">So heissen die drei Reiter in den Listen dieser Rubrik.</p>
      <div class="reiterfelder">
        <input class="field" aria-label="Erster Reiter" bind:value={benoetigt} maxlength="20" autocomplete="off" />
        <input class="field" aria-label="Mittlerer Reiter" bind:value={warenkorb} maxlength="20" autocomplete="off" />
        <input class="field" aria-label="Letzter Reiter" bind:value={vorhanden} maxlength="20" autocomplete="off" />
      </div>
      <label class="lbl2" for="reiterbestellungen">Reiter der Online-Läden</label>
      <p class="muted" style="margin-top:0">Der vierte Reiter in Läden, die als Online-Händler markiert sind.</p>
      <input id="reiterbestellungen" class="field" bind:value={bestellungen} maxlength="20" autocomplete="off" />
    {/if}

    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    {#if verwerfenAngeboten}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
  </form>

  <div class="gefahr">
    {#if !frage}
      <button class="btn danger" type="button" onclick={() => (frage = true)}>Rubrik löschen …</button>
    {:else}
      <div class="warnbox" role="alert">
        <p>
          «{rubrik.name}» löschen? Enthalten: {inhalt.listen} × {rubrik.bezeichnungListe}, {inhalt.artikel} Artikel auf den Listen.
          Die Artikel selbst bleiben erhalten, sie stehen nur nicht mehr in dieser Rubrik. Du kannst es gleich danach rückgängig machen.
        </p>
        <button class="btn danger" type="button" onclick={onLoeschen}>Ja, löschen</button>
        <button class="btn zweit" type="button" onclick={() => (frage = false)}>Abbrechen</button>
      </div>
    {/if}
  </div>
</Sheet>
