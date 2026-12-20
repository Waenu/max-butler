<script lang="ts">
  import { untrack } from 'svelte';
  import { MAX_PINS } from '../lib/listen';
  import { einzahlListe, KACHEL_FARBEN } from '../lib/rubriken';
  import { farbStil } from '../lib/farben';
  import { ladenWebsite, schlageLadenWebsiteVor } from '../lib/abosIcon';
  import WebsiteFeld from './WebsiteFeld.svelte';
  import type { Liste, Rubrik } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // Optionen eines Ladens (halten und loslassen): Name, Farbe, anheften, löschen.
  let {
    liste,
    gepinnt,
    anzahlPins,
    bezeichnung,
    inhalt,
    onSchliessen,
    onSpeichern,
    onPin,
    ziele,
    onVerschieben,
    onVerbergen = undefined,
    onLoeschen,
  }: {
    liste: Liste;
    gepinnt: boolean;
    anzahlPins: number;
    /** Wie die Listen dieser Rubrik heissen («Läden», «Listen» …). */
    bezeichnung: string;
    inhalt: { artikel: number; nurHier: number };
    onSchliessen: () => void;
    onSpeichern: (name: string, farbe: string | null, website: string) => Promise<void>;
    onPin: () => Promise<void>;
    /** Rubriken, in die sich die Liste verschieben lässt (ohne die eigene und ohne Abos). */
    ziele: Rubrik[];
    onVerschieben: (rubrikId: string) => Promise<void>;
    /** Blendet den Laden aus der Liste der Rubrik aus. */
    onVerbergen?: () => Promise<void>;
    onLoeschen: () => Promise<void>;
  } = $props();

  // Startwerte bewusst nur einmal übernommen, danach gehören die Felder dem Benutzer.
  let name = $state(untrack(() => liste.name));
  let farbe = $state<string | null>(untrack(() => liste.farbe ?? null));
  // Gespeichert oder, wenn es nichts gibt, der Vorschlag aus dem Namen. Der Vorschlag wird erst gespeichert, wenn du etwas änderst.
  let website = $state(untrack(() => ladenWebsite(liste) ?? ''));
  let websiteSelbst = $state(untrack(() => !!liste.website));
  const farbenListe = untrack(() => (!liste.farbe || KACHEL_FARBEN.some((f) => f.farbe === liste.farbe) ? [...KACHEL_FARBEN] : [{ farbe: liste.farbe, name: 'Bisherige Farbe' }, ...KACHEL_FARBEN]));
  let fehler = $state('');
  let laeuft = $state(false);
  let frage = $state(false);
  let waehleZiel = $state(false);

  async function ausfuehren(f: () => Promise<void>) {
    fehler = '';
    laeuft = true;
    try {
      await f();
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }
  async function sichere() {
    await ausfuehren(() => onSpeichern(name, farbe, website));
    if (fehler) verwerfenAngeboten = true;
  }
  const zustand = () => JSON.stringify([name, farbe, website]);
  const anfang = untrack(() => zustand());
  let verwerfenAngeboten = $state(false);

  // Automatisch speichern: Schliessen speichert, sobald etwas geändert ist.
  async function schliessen() {
    if (laeuft) return;
    if (zustand() === anfang || !name.trim()) {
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

<Sheet titel={liste.name} onSchliessen={schliessen} speichert>
  <form onsubmit={absenden}>
    <label class="lbl" for="ladenname">Name</label>
    <input id="ladenname" class="field" bind:value={name} maxlength="60" autocomplete="off" oninput={() => { if (!websiteSelbst) website = schlageLadenWebsiteVor(name) ?? ''; }} />

    <WebsiteFeld id="ladenwebsite" {name} bind:website onTippen={() => (websiteSelbst = true)} />

    <p class="lbl">Farbe</p>
    <div class="farben">
      <button type="button" class="farbe keine" aria-label="Keine Farbe" aria-pressed={farbe === null} onclick={() => (farbe = null)}>–</button>
      {#each farbenListe as f (f.farbe)}
        <button type="button" class="farbe" style={farbStil(f.farbe)} aria-label={f.name} aria-pressed={farbe === f.farbe} onclick={() => (farbe = f.farbe)}></button>
      {/each}
    </div>

    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    {#if verwerfenAngeboten}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
  </form>

  <div class="gefahr">
    <p class="muted">{gepinnt ? 'Oben angeheftet.' : 'Nicht angeheftet.'} {anzahlPins} von {MAX_PINS} sind oben angeheftet.</p>
    <button class="btn zweit" type="button" disabled={laeuft} onclick={() => ausfuehren(onPin)}>{gepinnt ? 'Nicht mehr oben anheften' : 'Oben anheften'}</button>
  </div>

  {#if onVerbergen}
    <div class="gefahr">
      <p class="muted">Ausgeblendet steht der Laden nicht mehr in der Liste. Seine Artikel bleiben und die Suche findet sie weiter. Einblenden: ganz unten in der Liste unter «Ausgeblendet» oder in den Einstellungen → Läden.</p>
      <button id="ladenausblenden" class="btn zweit" type="button" disabled={laeuft} onclick={() => ausfuehren(onVerbergen)}>{einzahlListe(bezeichnung)} ausblenden</button>
    </div>
  {/if}

  {#if ziele.length > 0}
    <div class="gefahr">
      {#if !waehleZiel}
        <button class="btn zweit" type="button" disabled={laeuft} onclick={() => (waehleZiel = true)}>In andere Rubrik verschieben …</button>
      {:else}
        <p class="lbl">Verschieben nach</p>
        <p class="muted">Status, Anzahl und Preise ziehen mit. Du kannst es gleich danach rückgängig machen.</p>
        {#each ziele as r (r.id)}
          <button class="btn zweit" type="button" disabled={laeuft} onclick={() => ausfuehren(() => onVerschieben(r.id))}>{r.name}</button>
        {/each}
        <button class="btn zweit" type="button" onclick={() => (waehleZiel = false)}>Abbrechen</button>
      {/if}
    </div>
  {/if}

  <div class="gefahr">
    {#if !frage}
      <button class="btn danger" type="button" onclick={() => (frage = true)}>{einzahlListe(bezeichnung)} löschen …</button>
    {:else}
      <div class="warnbox" role="alert">
        <p>
          «{liste.name}» löschen? Darin stehen {inhalt.artikel} {inhalt.artikel === 1 ? 'Artikel' : 'Artikel'}.
          {#if inhalt.nurHier > 0}{inhalt.nurHier} davon {inhalt.nurHier === 1 ? 'gibt' : 'geben'} es in dieser Rubrik nirgends sonst und {inhalt.nurHier === 1 ? 'verschwindet' : 'verschwinden'} hier.{:else}Alle stehen auch in anderen Läden.{/if}
          Die Artikel selbst bleiben erhalten. Du kannst es gleich danach rückgängig machen.
        </p>
        <button class="btn danger" type="button" disabled={laeuft} onclick={() => ausfuehren(onLoeschen)}>Ja, löschen</button>
        <button class="btn zweit" type="button" onclick={() => (frage = false)}>Abbrechen</button>
      </div>
    {/if}
  </div>
</Sheet>
