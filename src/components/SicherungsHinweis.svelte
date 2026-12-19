<script lang="ts">
  import { onMount } from 'svelte';
  import { liveQuery } from 'dexie';
  import { abgleich } from '../lib/abgleich/status.svelte';
  import { db } from '../lib/instanz';
  import { APP_VERSION } from '../lib/version';
  import { HUB_SICHTBAR, TESTVERSION } from '../lib/variante';
  import { hub, sichereJetzt } from '../lib/hub/hubStatus.svelte';
  import Sheet from './Sheet.svelte';
  import Icon from './Icon.svelte';
  import { ladeLetzteSicherung, ladeSicherungHerunter, ladeSpaeter, sicherungsHinweis, vertageHinweis } from '../lib/sicherungHinweis';

  let { onEinstellungen }: { onEinstellungen: () => void } = $props();

  let hatDaten = $state(false);
  let letzteSicherung = $state<string | null>(ladeLetzteSicherung());
  let spaeterBis = $state<string | null>(ladeSpaeter());
  let meldung = $state('');
  let offen = $state(false);
  // Beobachtet die Zahl der Artikel: Der Hinweis erscheint, sobald es Daten gibt (auch nach einem Import).
  onMount(() => {
    const abo = liveQuery(() => db.artikel.count()).subscribe({ next: (n) => (hatDaten = n > 0), error: () => {} });
    return () => abo.unsubscribe();
  });

  const text = $derived(
    sicherungsHinweis({
      hatDaten,
      verbunden: !!abgleich.einstellung?.verbunden && !abgleich.fehler,
      letzterAbgleich: abgleich.letzte,
      letzteSicherung,
      spaeterBis,
    }),
  );

  async function sichern() {
    meldung = '';
    try {
      await ladeSicherungHerunter(db, APP_VERSION);
      letzteSicherung = ladeLetzteSicherung();
    } catch (e) {
      meldung = e instanceof Error ? e.message : 'Die Sicherung ist fehlgeschlagen.';
    }
  }
  const einrichten = () => {
    abgleich.zeigeReiter = true;
    onEinstellungen();
  };
  const hubEinrichten = () => {
    hub.zeigeReiter = true;
    onEinstellungen();
  };
  // Backup im Drive: Ist es eingerichtet, sendet der Knopf jetzt; sonst führt er zur Einrichtung.
  const hubDa = $derived(HUB_SICHTBAR && !!hub.einstellung);
  async function insDrive() {
    meldung = '';
    await sichereJetzt({ force: true });
    letzteSicherung = ladeLetzteSicherung();
    if (hub.fehlerText) meldung = hub.fehlerText;
  }
</script>

{#if text}
  <!-- Auf der Startseite nur eine schmale Zeile, damit nichts verrutscht. Die Erklärung und die Knöpfe stehen im Fenster. -->
  <button type="button" class="sichband" id="sicherungshinweis" onclick={() => (offen = true)}>
    <Icon name="glocke" size={18} /><span>Sicherung fehlt oder ist alt: tippen</span>
  </button>
  {#if offen}
    <Sheet titel="Sicherung" onSchliessen={() => (offen = false)}>
      <div class="sichhinweis" role="status">
        <p>{text}</p>
        <div class="sh-knoepfe">
          {#if hubDa}
            <button type="button" class="btn" id="insdrive" disabled={hub.laeuft} onclick={insDrive}>{hub.laeuft ? 'Sichert …' : 'Jetzt ins Drive sichern'}</button>
            <button type="button" class="btn zweit" onclick={sichern}>Als Datei herunterladen</button>
          {:else if HUB_SICHTBAR}
            <button type="button" class="btn" id="drivesetup" onclick={hubEinrichten}>Backup im Drive einrichten</button>
            <button type="button" class="btn zweit" onclick={sichern}>Als Datei herunterladen</button>
          {:else}
            <button type="button" class="btn" onclick={sichern}>Sicherung herunterladen</button>
          {/if}
          {#if !TESTVERSION && !abgleich.einstellung?.verbunden}<button type="button" class="btn zweit" onclick={einrichten}>Abgleich einrichten</button>{/if}
          <button type="button" class="btn zweit" onclick={() => { spaeterBis = vertageHinweis(); offen = false; }}>Später</button>
        </div>
        {#if meldung}<p class="fehler" role="alert">{meldung}</p>{/if}
      </div>
    </Sheet>
  {/if}
{/if}

<style>
  .sichband { display: flex; align-items: center; gap: 8px; width: 100%; margin: 4px 0; padding: 8px 12px; border-radius: 12px; background: var(--warn-bg); color: var(--warn); font-weight: 600; font-size: 0.9rem; text-align: left; }
  .sichhinweis { margin: 0; color: var(--fg); }
  .sichhinweis p { margin: 0 0 8px; }
  .sh-knoepfe { display: flex; flex-wrap: wrap; gap: 8px; }
</style>
