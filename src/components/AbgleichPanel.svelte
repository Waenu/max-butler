<script lang="ts">
  import { abgleich, gleicheJetzt, hatDatenAufGitHub, ladeZustand, pruefeZugang, uebernehmeJetzt, vergleichsZahlen, verbindeZusammenfuehren, zeitText } from '../lib/abgleich/status.svelte';
  import { loescheEinstellung, normalisiereAblauf, normalisiereRepo, speichereEinstellung } from '../lib/abgleich/einstellung';
  import { AbgleichFehler } from '../lib/abgleich/github';

  let repo = $state(abgleich.einstellung?.repo ?? '');
  let token = $state('');
  let ablauf = $state(abgleich.einstellung?.ablauf ?? '');
  let meldung = $state('');
  let fehlertext = $state('');
  let arbeitet = $state(false);
  let ersetzenFrage = $state(false);
  let neuerToken = $state(false);

  const eingerichtet = $derived(!!abgleich.einstellung);
  // Beim Verbinden: wie viel liegt auf GitHub, wie viel auf diesem Gerät (zur Entscheidung «Übernehmen» oder «Zusammenführen»).
  let zahlen = $state<{ githubArtikel: number; githubLaeden: number; lokalArtikel: number; lokalLaeden: number } | null>(null);
  $effect(() => {
    const e = abgleich.einstellung;
    if (!e || e.verbunden) {
      zahlen = null;
      return;
    }
    let aktuell = true;
    void vergleichsZahlen(e).then((z) => aktuell && (zahlen = z)).catch(() => aktuell && (zahlen = null));
    return () => {
      aktuell = false;
    };
  });
  const farbe = $derived(abgleich.streifen?.farbe ?? 'gruen');

  async function speichern(e: SubmitEvent) {
    e.preventDefault();
    meldung = '';
    fehlertext = '';
    const r = normalisiereRepo(repo);
    if (!r) return void (fehlertext = 'Der Repo-Name muss so aussehen: besitzer/max-butler-daten.');
    const t = token.trim() || abgleich.einstellung?.token || '';
    if (!t) return void (fehlertext = 'Füge den Token ein.');
    const a = normalisiereAblauf(ablauf);
    if (a === null) return void (fehlertext = 'Das Ablaufdatum bitte als TT.MM.JJJJ eintragen.');
    arbeitet = true;
    try {
      const e = { repo: r, token: t, ablauf: a, verbunden: false };
      await pruefeZugang(e);
      // Gleiches Repo wie bisher (Token erneuern): bleibt verbunden. Sonst entscheidet, ob auf GitHub schon Daten liegen.
      const gleiches = abgleich.einstellung?.repo === r && abgleich.einstellung.verbunden;
      e.verbunden = gleiches || !(await hatDatenAufGitHub(e));
      speichereEinstellung(e);
      ladeZustand();
      abgleich.fehler = null;
      token = '';
      neuerToken = false;
      repo = r;
      ablauf = a;
      meldung = e.verbunden ? 'Zugang geprüft und gespeichert.' : 'Zugang geprüft. Auf GitHub liegen schon Daten: wähle unten, wie sie auf dieses Gerät kommen.';
      void gleicheJetzt();
    } catch (x) {
      fehlertext = x instanceof AbgleichFehler ? x.message : 'Prüfung fehlgeschlagen.';
    } finally {
      arbeitet = false;
    }
  }

  async function uebernehmen() {
    arbeitet = true;
    meldung = '';
    fehlertext = '';
    try {
      const n = await uebernehmeJetzt();
      meldung = `${n} Einträge von GitHub übernommen.`;
    } catch (x) {
      fehlertext = x instanceof Error ? x.message : 'Übernahme fehlgeschlagen.';
    } finally {
      arbeitet = false;
      ersetzenFrage = false;
    }
  }

  function trennen() {
    loescheEinstellung();
    ladeZustand();
    abgleich.fehler = null;
    token = '';
    meldung = 'Abgleich ausgeschaltet. Der Token ist von diesem Gerät gelöscht. Lösche ihn auch bei GitHub.';
  }
</script>

<p class="muted" style="margin-top:0">Handy und PC gleichen sich über ein <b>privates</b> GitHub-Repo ab. Die Anleitung steht in <code>docs/github-token-abgleich.md</code>. Den Token nie in einen Chat oder in ein Repo schreiben.</p>

{#if eingerichtet && abgleich.streifen}
  <div class="abstatus {farbe}" role="status">
    {abgleich.streifen.text}
    {#if abgleich.letzte}<small>Letzte Übertragung: {zeitText(abgleich.letzte)}</small>{/if}
  </div>
{/if}

<form onsubmit={speichern}>
  <label class="lbl" for="abrepo">Daten-Repo</label>
  <input id="abrepo" class="field" bind:value={repo} placeholder="besitzer/max-butler-daten" autocomplete="off" autocapitalize="off" spellcheck="false" />
  {#if !eingerichtet || neuerToken}
    <label class="lbl" for="abtoken">{eingerichtet ? 'Neuer Token' : 'Token'}</label>
    <input id="abtoken" class="field" type="password" bind:value={token} placeholder="Einfügen, nicht abtippen" autocomplete="off" spellcheck="false" />
  {:else}
    <p class="muted">Token: gespeichert (wird nie angezeigt).</p>
  {/if}
  <label class="lbl" for="abablauf">Ablaufdatum des Tokens</label>
  <input id="abablauf" class="field" bind:value={ablauf} placeholder="TT.MM.JJJJ" inputmode="numeric" autocomplete="off" />
  <p class="muted">Die App kann das Datum nicht selbst lesen. Mit dem Datum warnt sie 14 Tage vorher.</p>
  {#if fehlertext}<p class="fehler" role="alert">{fehlertext}</p>{/if}
  {#if meldung}<p class="ok">{meldung}</p>{/if}
  <button class="btn" type="submit" disabled={arbeitet}>{eingerichtet ? 'Speichern und prüfen' : 'Prüfen und einschalten'}</button>
</form>

{#if eingerichtet && !abgleich.einstellung?.verbunden}
  <div class="warnbox" role="alert">
    <b>Dieses Gerät ist noch nicht verbunden.</b>
    {#if zahlen}
      <p id="abvergleich" style="margin:6px 0">Auf GitHub: {zahlen.githubArtikel} Artikel, {zahlen.githubLaeden} Läden. Auf diesem Gerät: {zahlen.lokalArtikel} Artikel, {zahlen.lokalLaeden} Läden.{#if zahlen.githubArtikel > zahlen.lokalArtikel * 2 && zahlen.githubArtikel > 5} <b>GitHub hat deutlich mehr: «Übernehmen» ist hier richtig.</b>{/if}</p>
    {/if}
    Es gleicht erst ab, wenn du wählst:
    <button class="btn" type="button" disabled={arbeitet} onclick={uebernehmen}>GitHub-Daten übernehmen (Normalfall für ein neues Gerät)</button>
    <button class="btn zweit" type="button" disabled={arbeitet} onclick={() => void verbindeZusammenfuehren()}>Zusammenführen (beide behalten)</button>
    <small>«Übernehmen» ersetzt die Daten auf diesem Gerät. «Zusammenführen» ist nur richtig, wenn dieses Gerät schon dieselben Daten hat. Sonst erscheinen die Startrubriken doppelt.</small>
  </div>
{/if}

{#if eingerichtet}
  {#if !neuerToken}
    <button class="btn zweit" type="button" onclick={() => { neuerToken = true; setTimeout(() => document.getElementById('abtoken')?.focus(), 0); }}>Token erneuern</button>
  {/if}
  <button class="btn zweit" type="button" disabled={abgleich.laeuft} onclick={() => void gleicheJetzt()}>{abgleich.laeuft ? 'Gleicht ab …' : 'Jetzt abgleichen'}</button>
  {#if !ersetzenFrage}
    <button class="btn zweit" type="button" onclick={() => (ersetzenFrage = true)}>GitHub-Daten übernehmen, lokale ersetzen …</button>
  {:else}
    <div class="warnbox" role="alert">
      Alle Daten auf diesem Gerät werden durch den Stand von GitHub ersetzt. Nur für ein neues Gerät gedacht. Noch nicht gesendete Änderungen gehen dabei verloren.
      <button class="btn danger" type="button" onclick={uebernehmen} disabled={arbeitet}>Ja, ersetzen</button>
      <button class="btn zweit" type="button" onclick={() => (ersetzenFrage = false)}>Abbrechen</button>
    </div>
  {/if}
  <button class="btn zweit" type="button" onclick={trennen}>Abgleich ausschalten</button>
{/if}

<style>
  .abstatus { border-radius: 12px; padding: 10px 12px; margin: 10px 0; font-weight: 600; }
  .abstatus small { display: block; font-weight: 400; opacity: 0.8; margin-top: 2px; }
  .abstatus.gruen { background: color-mix(in srgb, var(--ok) 16%, transparent); color: var(--ok); }
  .abstatus.gelb { background: var(--warn-bg); color: var(--warn); }
  .abstatus.rot { background: color-mix(in srgb, var(--err) 16%, transparent); color: var(--err); }
</style>
