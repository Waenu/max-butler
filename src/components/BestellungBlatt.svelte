<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { heute } from '../lib/abos';
  import type { BestellungEingabe, BestellungMitPositionen } from '../lib/bestellungen';
  import { db } from '../lib/instanz';
  import { sucheArtikel } from '../lib/suche';
  import { parseZahl } from '../lib/zahlen';
  import type { Anbieter, Artikel, Zahlungsart } from '../lib/types';
  import Icon from './Icon.svelte';
  import Sheet from './Sheet.svelte';
  import WahlListe from './WahlListe.svelte';

  // Eine Online-Bestellung: Anbieter und Zahlungsart per grosser Auswahl, Datum (heute), Betrag, Status und beliebig viele
  // Positionen mit Text oder Artikel und der Adresse der Seite, auf der bestellt wurde.
  let {
    eintrag = null,
    anbieter,
    zahlungsarten,
    onSpeichern,
    onLoeschen,
    onNeuerAnbieter,
    onNeueZahlungsart,
    onSchliessen,
  }: {
    eintrag?: BestellungMitPositionen | null;
    anbieter: Anbieter[];
    zahlungsarten: Zahlungsart[];
    onSpeichern: (e: BestellungEingabe) => Promise<void>;
    onLoeschen?: () => Promise<void>;
    onNeuerAnbieter: (name: string) => Promise<string>;
    onNeueZahlungsart: (name: string) => Promise<string>;
    onSchliessen: () => void;
  } = $props();

  type Pos = { text: string; url: string; artikelId: string | null; anzahl: string };
  const b = untrack(() => eintrag?.bestellung ?? null);
  let anbieterId = $state<string | null>(b?.anbieterId ?? null);
  let zahlungsartId = $state<string | null>(b?.zahlungsartId ?? null);
  let datum = $state(b?.bestelldatum ?? heute());
  let betrag = $state(b?.betrag != null ? b.betrag.toFixed(2) : '');
  let status = $state<'bestellt' | 'erhalten'>(b?.status ?? 'bestellt');
  let notiz = $state(b?.notiz ?? '');
  let positionen = $state<Pos[]>(
    untrack(() => (eintrag?.positionen.length ? eintrag.positionen.map((p) => ({ text: p.text ?? '', url: p.url ?? '', artikelId: p.artikelId, anzahl: String(p.anzahl) })) : [{ text: '', url: '', artikelId: null, anzahl: '1' }])),
  );
  let wahl = $state<null | 'anbieter' | 'zahlung'>(null);
  let fehler = $state('');
  let laeuft = $state(false);
  let artikel = $state.raw<Artikel[]>([]);
  let aktiv = $state<number | null>(null);

  onMount(async () => {
    artikel = (await db.artikel.toArray()).filter((a) => a.geloeschtAm === null);
  });

  const anbieterName = $derived(anbieter.find((a) => a.id === anbieterId)?.name ?? null);
  const zahlungName = $derived(zahlungsarten.find((z) => z.id === zahlungsartId)?.name ?? null);
  const vorschlaege = (p: Pos) => (aktiv !== null && p.text.trim().length >= 2 && !p.artikelId ? sucheArtikel(artikel, p.text, 4).map((t) => t.artikel) : []);

  function waehleArtikel(i: number, a: Artikel) {
    positionen[i]!.text = a.name;
    positionen[i]!.artikelId = a.id;
    aktiv = null;
  }
  function textGeaendert(i: number) {
    // Wird der Text nach der Wahl eines Artikels geändert, ist es wieder freier Text.
    const p = positionen[i]!;
    const a = p.artikelId ? artikel.find((x) => x.id === p.artikelId) : null;
    if (a && a.name !== p.text) p.artikelId = null;
  }

  const zustand = () => JSON.stringify([anbieterId, zahlungsartId, datum, betrag, status, notiz, positionen.map((p) => [p.text, p.url, p.artikelId, p.anzahl])]);
  const anfang = untrack(() => zustand());
  const leer = () => !anbieterId && !betrag.trim() && !notiz.trim() && positionen.every((p) => !p.text.trim() && !p.url.trim());
  let verwerfenAngeboten = $state(false);

  async function sichere() {
    fehler = '';
    const t = betrag.trim();
    const wert = t === '' ? null : parseZahl(t);
    if (t !== '' && (wert === null || wert < 0)) {
      fehler = 'Der Betrag ist ungültig.';
      verwerfenAngeboten = true;
      return;
    }
    laeuft = true;
    try {
      await onSpeichern({
        anbieterId: anbieterId ?? '',
        zahlungsartId,
        bestelldatum: datum,
        betrag: wert,
        status,
        notiz: notiz || null,
        positionen: positionen.map((p) => ({ text: p.text, url: p.url || null, artikelId: p.artikelId, anzahl: parseZahl(p.anzahl) ?? NaN })),
      });
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
      verwerfenAngeboten = true;
    } finally {
      laeuft = false;
    }
  }

  // Automatisch speichern: Schliessen speichert, sobald etwas geändert ist. Ein leeres neues Formular wird nicht gespeichert.
  async function schliessen() {
    if (laeuft) return;
    if (zustand() === anfang || (!eintrag && leer())) {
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

<Sheet titel={eintrag ? 'Bestellung' : 'Neue Bestellung'} onSchliessen={schliessen}>
  <form class="form" onsubmit={absenden}>
    <button type="button" class="wahlknopf" id="anbieterbutton" onclick={() => (wahl = 'anbieter')}>
      <span class="wk-titel">Anbieter</span>
      <span class="wk-wert wk-kurz">{anbieterName ?? 'Wählen'}</span>
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    <div class="zweispalt">
      <div>
        <label class="lbl2" for="bestelldatum">Datum</label>
        <input id="bestelldatum" class="field" type="date" bind:value={datum} />
      </div>
      <div>
        <label class="lbl2" for="bestellbetrag">Betrag (CHF)</label>
        <input id="bestellbetrag" class="field" inputmode="decimal" placeholder="z.B. 23.45" bind:value={betrag} autocomplete="off" />
      </div>
    </div>

    <button type="button" class="wahlknopf" id="zahlungbutton" onclick={() => (wahl = 'zahlung')}>
      <span class="wk-titel">Bezahlt mit</span>
      <span class="wk-wert wk-kurz">{zahlungName ?? 'Keine Angabe'}</span>
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    <p class="lbl2">Status</p>
    <div class="seg" role="group" aria-label="Status">
      <button type="button" aria-pressed={status === 'bestellt'} onclick={() => (status = 'bestellt')}>Bestellt</button>
      <button type="button" aria-pressed={status === 'erhalten'} onclick={() => (status = 'erhalten')}>Erhalten</button>
    </div>

    <p class="lbl2">Was bestellt wurde</p>
    {#each positionen as p, i (i)}
      <div class="position">
        <div class="pzeile">
          <input class="field ptext" placeholder="Artikel oder Text" aria-label="Artikel {i + 1}" bind:value={p.text} oninput={() => textGeaendert(i)} onfocus={() => (aktiv = i)} autocomplete="off" />
          <input class="field panzahl" inputmode="decimal" aria-label="Anzahl {i + 1}" bind:value={p.anzahl} autocomplete="off" />
          {#if positionen.length > 1}
            <button type="button" class="iconbtn" aria-label="Position {i + 1} entfernen" onclick={() => positionen.splice(i, 1)}><Icon name="close" size={18} /></button>
          {/if}
        </div>
        {#if p.artikelId}<p class="muted pnote">Verknüpft mit dem Artikel in deiner Liste. Beim Erhalten wird er «vorhanden».</p>{/if}
        {#each vorschlaege(p) as a (a.id)}
          <button type="button" class="artvorschlag" onclick={() => waehleArtikel(i, a)}>{a.name} <small>aus deiner Artikelliste</small></button>
        {/each}
        <input class="field purl" inputmode="url" placeholder="Adresse (URL) der Seite" aria-label="Adresse {i + 1}" bind:value={p.url} autocomplete="off" autocapitalize="off" spellcheck="false" />
      </div>
    {/each}
    <button type="button" class="btn zweit" onclick={() => positionen.push({ text: '', url: '', artikelId: null, anzahl: '1' })}>Weitere Position</button>

    <label class="lbl2" for="bestellnotiz">Notiz</label>
    <textarea id="bestellnotiz" class="field" rows="2" bind:value={notiz} placeholder="z.B. Bestellnummer"></textarea>

    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    <button class="btn" type="submit" disabled={laeuft}>Fertig</button>
    {#if verwerfenAngeboten}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
    {#if onLoeschen}<button class="btn danger" type="button" onclick={() => onLoeschen?.()}>Bestellung löschen</button>{/if}
  </form>
</Sheet>

{#if wahl === 'anbieter'}
  <WahlListe
    titel="Anbieter"
    eintraege={anbieter}
    gewaehlt={anbieterId}
    neuText="Neuer Anbieter, z. B. Aliexpress"
    onWaehle={(id) => { anbieterId = id; wahl = null; }}
    onNeu={onNeuerAnbieter}
    onSchliessen={() => (wahl = null)}
  />
{:else if wahl === 'zahlung'}
  <WahlListe
    titel="Bezahlt mit"
    eintraege={zahlungsarten}
    gewaehlt={zahlungsartId}
    keineText="Keine Angabe"
    neuText="Neue Zahlungsart, z. B. PayPal"
    onWaehle={(id) => { zahlungsartId = id; wahl = null; }}
    onNeu={onNeueZahlungsart}
    onSchliessen={() => (wahl = null)}
  />
{/if}
