<script lang="ts">
  import { db } from '../lib/instanz';
  import type { Sicherung } from '../lib/backup';
  import { spieleSicherungEin } from '../lib/backup';
  import { HUB_APP_NAME, normalisiereHubUrl } from '../lib/hub/hubEinstellung';
  import { holeNeuesteSicherung, testeWiederherstellung } from '../lib/hub/hubSicherung';
  import { hub, hubStreifen, pruefeHub, pruefeHubZugang, sichereJetzt, schalteHubAus, speichereHub } from '../lib/hub/hubStatus.svelte';

  let { onEingespielt }: { onEingespielt: () => void } = $props();

  let url = $state('');
  let token = $state('');
  let meldung = $state('');
  let fehlertext = $state('');
  let arbeitet = $state(false);
  let ausFrage = $state(false);
  // $state.raw: kein Proxy (IndexedDB kann Proxy-Objekte nicht speichern).
  let wartet = $state.raw<{ name: string; ts: number; sicherung: Sicherung } | null>(null);

  const streifen = $derived(hub.einstellung ? hubStreifen() : null);
  const datum = (ms: number) => new Date(ms).toLocaleString('de-CH');

  const fehlerVon = (e: unknown, sonst: string) => (e instanceof Error ? e.message : sonst);

  async function einschalten(ev: SubmitEvent) {
    ev.preventDefault();
    meldung = '';
    fehlertext = '';
    const u = normalisiereHubUrl(url);
    if (!u) return void (fehlertext = 'Die Adresse muss mit https://script.google.com/ beginnen und auf /exec enden.');
    const t = token.trim();
    if (!t) return void (fehlertext = 'Füge den Schlüssel ein.');
    arbeitet = true;
    try {
      const version = await pruefeHubZugang({ url: u, token: t });
      speichereHub({ url: u, token: t });
      url = '';
      token = '';
      meldung = `Das Hub antwortet (Version ${version}). Die erste Sicherung wird gesendet.`;
      void pruefeHub();
    } catch (e) {
      fehlertext = fehlerVon(e, 'Das Hub ist nicht erreichbar.');
    } finally {
      arbeitet = false;
    }
  }

  async function jetztSichern(force = false) {
    meldung = '';
    fehlertext = '';
    await sichereJetzt({ force });
    if (!hub.fehlerText && !hub.quarantaene) meldung = 'Gesichert.';
  }

  async function testen() {
    meldung = '';
    fehlertext = '';
    if (!hub.einstellung) return;
    arbeitet = true;
    try {
      const r = await testeWiederherstellung(hub.einstellung);
      meldung = `Test bestanden: Stand vom ${datum(r.ts)} lässt sich einspielen (${r.artikel} Artikel, ${r.listen} Listen). Deine Daten wurden nicht verändert.`;
    } catch (e) {
      fehlertext = fehlerVon(e, 'Der Test ist fehlgeschlagen.');
    } finally {
      arbeitet = false;
    }
  }

  async function holen() {
    meldung = '';
    fehlertext = '';
    wartet = null;
    if (!hub.einstellung) return;
    arbeitet = true;
    try {
      wartet = await holeNeuesteSicherung(hub.einstellung);
    } catch (e) {
      fehlertext = fehlerVon(e, 'Im Drive konnte nichts geholt werden.');
    } finally {
      arbeitet = false;
    }
  }

  async function einspielen() {
    if (!wartet) return;
    try {
      await spieleSicherungEin(db, wartet.sicherung);
      wartet = null;
      onEingespielt();
    } catch (e) {
      fehlertext = fehlerVon(e, 'Das Einspielen ist fehlgeschlagen.');
    }
  }

  function ausschalten() {
    schalteHubAus();
    ausFrage = false;
    meldung = 'Ausgeschaltet. Adresse und Schlüssel sind von diesem Gerät gelöscht. Im Drive bleiben die Dateien liegen.';
  }
</script>

<p class="lbl" style="margin-top:0">Backup im Drive</p>
<p class="muted" style="margin-top:0">
  Die App schickt deine Daten von selbst in dein Google Drive, ohne Fotos. Sie wartet nach einer Änderung eine Minute und sendet dann. Ohne Änderungen meldet sie sich nur ab und zu.
  Gespeichert wird unter dem Namen «{HUB_APP_NAME}».
</p>

{#if !hub.einstellung}
  <form onsubmit={einschalten}>
    <label class="lbl" for="hub-url">Adresse (Web-App-URL)</label>
    <input id="hub-url" class="field" bind:value={url} placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" autocapitalize="off" spellcheck="false" />
    <label class="lbl" for="hub-token">Schlüssel</label>
    <input id="hub-token" class="field" type="password" bind:value={token} placeholder="Einfügen, nicht abtippen" autocomplete="off" />
    <p class="muted">Beides steht in deinem Passwort-Manager. Es bleibt nur auf diesem Gerät, nie in der Sicherung.</p>
    <button class="btn" type="submit" disabled={arbeitet}>{arbeitet ? 'Prüfe …' : 'Prüfen und einschalten'}</button>
  </form>
{:else}
  {#if streifen}<p class="hubstreifen {streifen.farbe}" id="hubstreifen" role="status">{streifen.text}</p>{/if}
  <button class="btn" type="button" disabled={hub.laeuft || arbeitet} onclick={() => jetztSichern()}>{hub.laeuft ? 'Sende …' : 'Jetzt sichern'}</button>
  {#if hub.quarantaene}
    <button class="btn zweit" type="button" disabled={hub.laeuft} onclick={() => jetztSichern(true)}>Trotzdem sichern</button>
  {/if}
  <button class="btn zweit" type="button" disabled={arbeitet} onclick={testen}>Test-Wiederherstellung</button>
  <button class="btn zweit" type="button" disabled={arbeitet} onclick={holen}>Aus Drive wiederherstellen</button>
  {#if wartet}
    <div class="warnbox" role="alert">
      Der Stand vom {datum(wartet.ts)} (Version {wartet.sicherung.version}) ersetzt alle Daten auf diesem Gerät.
      <button class="btn" onclick={einspielen}>Ja, ersetzen</button>
      <button class="btn zweit" onclick={() => (wartet = null)}>Abbrechen</button>
    </div>
  {/if}
  {#if ausFrage}
    <div class="warnbox" role="alert">
      Das Backup im Drive wird auf diesem Gerät ausgeschaltet, Adresse und Schlüssel werden gelöscht. Im Drive bleiben die Dateien liegen.
      <button class="btn" onclick={ausschalten}>Ja, ausschalten</button>
      <button class="btn zweit" onclick={() => (ausFrage = false)}>Abbrechen</button>
    </div>
  {:else}
    <button class="btn zweit" type="button" onclick={() => (ausFrage = true)}>Ausschalten</button>
  {/if}
{/if}
{#if meldung}<p class="ok">{meldung}</p>{/if}
{#if fehlertext}<p class="fehler" role="alert">{fehlertext}</p>{/if}

<style>
  .hubstreifen { margin: 8px 0; padding: 10px 12px; border-radius: 12px; font-size: 0.9rem; }
  .gruen { background: color-mix(in srgb, var(--ok, #2e7d32) 16%, transparent); color: var(--ok, #2e7d32); }
  .gelb { background: var(--warn-bg); color: var(--warn); }
  .rot { background: color-mix(in srgb, var(--err) 18%, transparent); color: var(--err); }
</style>
