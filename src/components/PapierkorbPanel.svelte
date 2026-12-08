<script lang="ts">
  import { onMount } from 'svelte';
  import { anzeige, setzeAnzeige } from '../lib/anzeige.svelte';
  import { db } from '../lib/instanz';
  import { ladePapierkorb, leerePapierkorb, loescheEndgueltig, PAPIERKORB_ARTEN, stelleAusPapierkorbWiederHer, type PapierkorbEintrag } from '../lib/papierkorb';
  import WertKnopf from './WertKnopf.svelte';

  // Papierkorb: Gelöschtes zurückholen oder endgültig löschen. Endgültig und «Leeren» fragen immer nach.
  let { onGeaendert }: { onGeaendert: () => void } = $props();

  let eintraege = $state.raw<PapierkorbEintrag[]>([]);
  let fehler = $state('');
  let meldung = $state('');
  let frage = $state<string | null>(null);
  let leerenFrage = $state(false);
  const TAGE = [{ id: '0', text: 'Nie' }, { id: '7', text: '7 Tage' }, { id: '30', text: '30 Tage' }, { id: '90', text: '90 Tage' }];

  async function lade() {
    eintraege = await ladePapierkorb(db);
  }
  onMount(lade);
  const schluessel = (e: PapierkorbEintrag) => `${e.art}:${e.id}`;
  const datum = (iso: string) => new Date(iso).toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric' });

  async function holeZurueck(e: PapierkorbEintrag) {
    fehler = '';
    meldung = '';
    try {
      await stelleAusPapierkorbWiederHer(db, e.art, e.id);
      meldung = `«${e.titel}» ist wieder da.`;
      onGeaendert();
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Zurückholen hat nicht geklappt.';
    }
    await lade();
  }
  async function endgueltig(e: PapierkorbEintrag) {
    fehler = '';
    meldung = '';
    frage = null;
    await loescheEndgueltig(db, e.art, e.id);
    meldung = 'Endgültig gelöscht.';
    onGeaendert();
    await lade();
  }
  async function leeren() {
    leerenFrage = false;
    const n = await leerePapierkorb(db);
    meldung = n === 1 ? '1 Eintrag endgültig gelöscht.' : `${n} Einträge endgültig gelöscht.`;
    onGeaendert();
    await lade();
  }
</script>

<p class="muted" style="margin-top:0">Gelöschtes bleibt hier liegen und lässt sich zurückholen. Endgültig gelöscht ist es erst, wenn du es hier löschst oder der Papierkorb sich selbst leert. Eine Spur (ohne Inhalt) bleibt für den Abgleich zwischen Geräten.</p>

<WertKnopf titel="Automatisch leeren nach" text="Was länger im Papierkorb liegt, wird beim Start der App endgültig gelöscht." optionen={TAGE} wert={String(anzeige.papierkorbTage)} onWahl={(id) => setzeAnzeige(db, 'papierkorbTage', Number(id) as 0 | 7 | 30 | 90)} />

{#if meldung}<p class="ok">{meldung}</p>{/if}
{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}

{#if eintraege.length === 0}
  <p class="muted">Der Papierkorb ist leer.</p>
{:else}
  {#each PAPIERKORB_ARTEN as g (g.art)}
    {@const liste = eintraege.filter((e) => e.art === g.art)}
    {#if liste.length}
      <p class="lbl">{g.titel} ({liste.length})</p>
      {#each liste as e (schluessel(e))}
        <div class="pkrow">
          <span class="pkt"><b>{e.titel}</b><span>{e.zusatz ? e.zusatz + ' · ' : ''}gelöscht am {datum(e.geloeschtAm)}</span></span>
          {#if frage === schluessel(e)}
            <span class="pkfrage" role="alert">Endgültig?
              <button type="button" class="btn danger" onclick={() => endgueltig(e)}>Ja</button>
              <button type="button" class="btn zweit" onclick={() => (frage = null)}>Nein</button>
            </span>
          {:else}
            <button type="button" class="btn zweit" aria-label="{e.titel} wiederherstellen" onclick={() => holeZurueck(e)}>Zurückholen</button>
            <button type="button" class="btn zweit" aria-label="{e.titel} endgültig löschen" onclick={() => (frage = schluessel(e))}>Löschen …</button>
          {/if}
        </div>
      {/each}
    {/if}
  {/each}

  {#if !leerenFrage}
    <button class="btn danger" type="button" onclick={() => (leerenFrage = true)}>Papierkorb leeren …</button>
  {:else}
    <div class="warnbox" role="alert">
      Alle {eintraege.length} Einträge endgültig löschen? Das lässt sich nicht rückgängig machen.
      <button class="btn danger" type="button" onclick={leeren}>Ja, alles löschen</button>
      <button class="btn zweit" type="button" onclick={() => (leerenFrage = false)}>Abbrechen</button>
    </div>
  {/if}
{/if}
