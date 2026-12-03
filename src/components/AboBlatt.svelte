<script lang="ts">
  import { untrack } from 'svelte';
  import type { AboEingabe } from '../lib/abos';
  import { normalisiereWebsite, schlageWebsiteVor } from '../lib/abosIcon';
  import AboIcon from './AboIcon.svelte';
  import { parseZahl } from '../lib/zahlen';
  import type { Abo, Rhythmus, Zahlungsart } from '../lib/types';
  import Icon from './Icon.svelte';
  import Sheet from './Sheet.svelte';
  import WahlListe from './WahlListe.svelte';

  // Ein wiederkehrender Betrag (Abo): Name, Betrag in CHF, monatlich oder jährlich, Tag der Zahlung, Zahlungsart,
  // und ob er automatisch abgebucht wird (dann wird er nie rot).
  let {
    abo = null,
    zahlungsarten,
    onSpeichern,
    onLoeschen,
    onNeueZahlungsart,
    onSchliessen,
  }: {
    abo?: Abo | null;
    zahlungsarten: Zahlungsart[];
    onSpeichern: (e: AboEingabe) => Promise<void>;
    onLoeschen?: () => Promise<void>;
    onNeueZahlungsart: (name: string) => Promise<string>;
    onSchliessen: () => void;
  } = $props();

  const a = untrack(() => abo);
  let name = $state(a?.name ?? '');
  let betrag = $state(a ? a.betrag.toFixed(2) : '');
  let rhythmus = $state<Rhythmus>(a?.rhythmus ?? 'monatlich');
  let tag = $state(String(a?.tag ?? new Date().getDate()));
  let monat = $state(String(a?.monat ?? new Date().getMonth() + 1));
  let zahlungsartId = $state<string | null>(a?.zahlungsartId ?? null);
  let automatisch = $state(a?.automatisch ?? false);
  let notiz = $state(a?.notiz ?? '');
  let website = $state(a?.website ?? '');
  // Der Vorschlag aus dem Namen füllt die Website nur, solange du sie nicht selbst angefasst hast.
  let websiteSelbst = $state(!!a?.website);
  // Die Vorschau holt das Symbol erst, wenn das Feld kurz ruht und eine brauchbare Adresse enthält. Sonst ginge bei jedem Buchstaben
  // eine Anfrage hinaus («s», «sp», «spo» ...), und halbfertige Adressen gehörten niemanden.
  let vorschauWebsite = $state<string | null>(null);
  $effect(() => {
    const eingabe = website;
    const t = setTimeout(() => {
      try {
        const w = normalisiereWebsite(eingabe);
        vorschauWebsite = w && /\.[a-z]{2,}$/.test(w) ? w : null;
      } catch {
        vorschauWebsite = null;
      }
    }, 600);
    return () => clearTimeout(t);
  });
  let wahl = $state(false);
  let fehler = $state('');
  let laeuft = $state(false);
  const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const zahlungName = $derived(zahlungsarten.find((z) => z.id === zahlungsartId)?.name ?? null);

  const zustand = () => JSON.stringify([name, betrag, rhythmus, tag, rhythmus === 'jaehrlich' ? monat : null, zahlungsartId, automatisch, notiz, website]);
  const anfang = untrack(() => zustand());
  let verwerfenAngeboten = $state(false);

  async function sichere() {
    fehler = '';
    const b = parseZahl(betrag);
    if (b === null || b < 0) {
      fehler = 'Der Betrag ist ungültig.';
      verwerfenAngeboten = true;
      return;
    }
    laeuft = true;
    try {
      await onSpeichern({ name, betrag: b, rhythmus, tag: Number(tag), monat: rhythmus === 'jaehrlich' ? Number(monat) : null, zahlungsartId, automatisch, notiz: notiz || null, website: website.trim() || null });
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
      verwerfenAngeboten = true;
    } finally {
      laeuft = false;
    }
  }

  // Automatisch speichern: Schliessen speichert, sobald etwas geändert ist. Ein neues Abo ohne Namen und Betrag wird nicht gespeichert.
  async function schliessen() {
    if (laeuft) return;
    if (zustand() === anfang || (!abo && !name.trim() && !betrag.trim())) {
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

<Sheet titel={abo ? 'Abo' : 'Neues Abo'} onSchliessen={schliessen} speichert>
  <form class="form" onsubmit={absenden}>
    <label class="lbl2" for="aboname">Name</label>
    <input id="aboname" class="field" bind:value={name} placeholder="z.B. Spotify, Wingo, Evernote" maxlength="60" autocomplete="off" oninput={() => { if (!websiteSelbst) website = schlageWebsiteVor(name) ?? ''; }} />

    <label class="lbl2" for="abowebsite">Website (für das Symbol)</label>
    <div class="websitezeile">
      <AboIcon {name} website={vorschauWebsite} groesse={44} />
      <input id="abowebsite" class="field" inputmode="url" bind:value={website} placeholder="z.B. spotify.com" maxlength="100" autocomplete="off" autocapitalize="off" spellcheck="false" oninput={() => (websiteSelbst = true)} />
    </div>
    <p class="muted" style="margin-top:4px">Das Symbol holt die App dort. Ohne Website steht der Anfangsbuchstabe.</p>

    <div class="zweispalt">
      <div>
        <label class="lbl2" for="abobetrag">Betrag (CHF)</label>
        <input id="abobetrag" class="field" inputmode="decimal" placeholder="z.B. 13.90" bind:value={betrag} autocomplete="off" />
      </div>
      <div>
        <label class="lbl2" for="abotag">Zahlung am (Tag)</label>
        <input id="abotag" class="field" inputmode="numeric" bind:value={tag} autocomplete="off" />
      </div>
    </div>

    <p class="lbl2">Wie oft</p>
    <div class="seg" role="group" aria-label="Rhythmus">
      <button type="button" aria-pressed={rhythmus === 'monatlich'} onclick={() => (rhythmus = 'monatlich')}>Monatlich</button>
      <button type="button" aria-pressed={rhythmus === 'jaehrlich'} onclick={() => (rhythmus = 'jaehrlich')}>Jährlich</button>
    </div>
    {#if rhythmus === 'jaehrlich'}
      <label class="lbl2" for="abomonat">Im Monat</label>
      <select id="abomonat" class="field" bind:value={monat}>
        {#each MONATE as m, i (m)}<option value={String(i + 1)}>{m}</option>{/each}
      </select>
    {/if}

    <button type="button" class="wahlknopf" id="abozahlung" onclick={() => (wahl = true)}>
      <span class="wk-titel">Bezahlt mit</span>
      <span class="wk-wert wk-kurz">{zahlungName ?? 'Keine Angabe'}</span>
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    <label class="grosshaken">
      <input id="autobox" type="checkbox" bind:checked={automatisch} />
      <span><b>Wird automatisch bezahlt</b><small>Dann wird das Abo nie rot und muss nicht abgehakt werden.</small></span>
    </label>

    <label class="lbl2" for="abonotiz">Notiz</label>
    <textarea id="abonotiz" class="field" rows="2" bind:value={notiz} placeholder="z.B. Kündigungsfrist"></textarea>

    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    {#if verwerfenAngeboten}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
    {#if onLoeschen}<button class="btn danger" type="button" onclick={() => onLoeschen?.()}>Abo löschen</button>{/if}
  </form>
</Sheet>

{#if wahl}
  <WahlListe
    titel="Bezahlt mit"
    eintraege={zahlungsarten}
    gewaehlt={zahlungsartId}
    keineText="Keine Angabe"
    neuText="Neue Zahlungsart, z. B. PayPal"
    onWaehle={(id) => { zahlungsartId = id; wahl = false; }}
    onNeu={onNeueZahlungsart}
    onSchliessen={() => (wahl = false)}
  />
{/if}
