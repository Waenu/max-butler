<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { heute } from '../lib/abos';
  import { schlageLadenWebsiteVor, normalisiereWebsite } from '../lib/abosIcon';
  import { setzeAnbieterWebsite } from '../lib/zahlung';
  import { rechneTotal, type BestellungEingabe, type BestellungMitPositionen } from '../lib/bestellungen';
  import { db } from '../lib/instanz';
  import { fuegeZuRubrikHinzu, ladeRubrikZeilen, ordneListeZu } from '../lib/artikel';
  import { normalisiereName } from '../lib/normalisieren';
  import GlobalSuche from './GlobalSuche.svelte';
  import NeuerArtikel from './NeuerArtikel.svelte';
  import { suchSchluessel } from '../lib/normalisieren';
  import { sucheArtikel } from '../lib/suche';
  import { parseZahl } from '../lib/zahlen';
  import type { Anbieter, Artikel, Zahlungsart } from '../lib/types';
  import AboIcon from './AboIcon.svelte';
  import BestellVerlauf from './BestellVerlauf.svelte';
  import Icon from './Icon.svelte';
  import Sheet from './Sheet.svelte';
  import WahlListe from './WahlListe.svelte';

  // Eine Online-Bestellung: Anbieter, Datum, Artikelzeilen (Name, Packung, Anzahl, Einzelpreis, Adresse), Versand, Total (rechnet die App,
  // lässt sich überschreiben), Bestellnummer, Zahlungsart, Bezahlt mit Datum, Status und Notiz. Das Logo kommt aus der Adresse.
  let {
    eintrag = null,
    anbieter,
    zahlungsarten,
    onSpeichern,
    onLoeschen,
    onNeuerAnbieter,
    onNeueZahlungsart,
    onSchliessen,
    eingebettet = false,
    ziel = null,
    startPosition = null,
    artikelAnzahl = null,
  }: {
    eintrag?: BestellungMitPositionen | null;
    anbieter: Anbieter[];
    zahlungsarten: Zahlungsart[];
    onSpeichern: (e: BestellungEingabe) => Promise<void>;
    onLoeschen?: () => Promise<void>;
    onNeuerAnbieter: (name: string) => Promise<string>;
    onNeueZahlungsart: (name: string) => Promise<string>;
    onSchliessen: () => void;
    /** Eingebettet (im Artikel): kein eigenes Fenster, Speichern schliesst nichts. */
    eingebettet?: boolean;
    /** Online-Laden der Bestellung (bei neuen Bestellungen; bestehende kennen ihn selbst). */
    ziel?: { rubrikId: string; listeId: string } | null;
    /** Neue Bestellung unter einem Artikel: erste Zeile ist schon dieser Artikel. */
    /** Unter einem Artikel: Seine Anzahl steht oben im Artikel und gilt auch für seine Zeile hier (kein zweites Feld). */
    artikelAnzahl?: { artikelId: string; wert: number | null } | null;
    startPosition?: { text: string; artikelId: string; anzahl: number; preis: string } | null;
  } = $props();

  type Pos = { text: string; url: string; artikelId: string | null; anzahl: string; preis: string; packung: string };
  const zahlText = (n: number | null | undefined) => (n != null ? n.toFixed(2) : '');
  const b = untrack(() => eintrag?.bestellung ?? null);
  let anbieterId = $state<string | null>(b?.anbieterId ?? null);
  let zahlungsartId = $state<string | null>(b?.zahlungsartId ?? null);
  let anbieterUrl = $state(untrack(() => anbieter.find((a) => a.id === b?.anbieterId)?.website ?? ''));
  let datum = $state(b?.bestelldatum ?? heute());
  let betrag = $state(zahlText(b?.betrag));
  let totalManuell = $state(false);
  let versand = $state(zahlText(b?.versand));
  let gratis = $state(b?.gratisVersand ?? false);
  let nummer = $state(b?.bestellnummer ?? '');
  let bezahlt = $state(b ? b.bezahlt : false);
  let bezahltAm = $state(b?.bezahltAm ?? (b ? '' : heute()));
  let status = $state<'bestellt' | 'erhalten'>(b?.status ?? 'bestellt');
  let erhaltenAm = $state(b?.erhaltenAm ?? (b?.status === 'erhalten' ? '' : heute()));
  let notiz = $state(b?.notiz ?? '');
  let positionen = $state<Pos[]>(
    untrack(() =>
      eintrag?.positionen.length
        ? eintrag.positionen.map((p) => ({ text: p.text ?? '', url: p.url ?? '', artikelId: p.artikelId, anzahl: String(p.anzahl), preis: zahlText(p.einzelpreis), packung: p.packung ?? '' }))
        : startPosition
          ? [{ text: startPosition.text, url: '', artikelId: startPosition.artikelId, anzahl: String(startPosition.anzahl), preis: startPosition.preis, packung: '' }]
          : [{ text: '', url: '', artikelId: null, anzahl: '1', preis: '', packung: '' }],
    ),
  );
  let wahl = $state<null | 'anbieter' | 'zahlung'>(null);
  const anzahlStart = untrack(() => artikelAnzahl?.wert ?? null);
  $effect(() => {
    const a = artikelAnzahl;
    // Nur wenn die Anzahl oben geändert wird; eine gespeicherte Bestellmenge bleibt sonst unangetastet.
    if (!a || a.wert == null || !(a.wert > 0) || a.wert === anzahlStart) return;
    for (const q of positionen) if (q.artikelId === a.artikelId) q.anzahl = String(a.wert);
  });
  const zielLaden = $derived(eintrag ? { rubrikId: eintrag.bestellung.rubrikId, listeId: eintrag.bestellung.listeId } : ziel);
  let weiterSuche = $state(false);
  let weiterNeu = $state<string | null>(null);
  const leerePos = (): Pos => ({ text: '', url: '', artikelId: null, anzahl: '1', preis: '', packung: '' });
  /** Neue Position anhängen; eine noch leere letzte Zeile wird dabei ersetzt. */
  function fuegePositionAn(p: Pos) {
    const l = positionen[positionen.length - 1];
    if (l && !l.text.trim() && !l.artikelId && !l.preis.trim() && !l.url.trim()) positionen[positionen.length - 1] = p;
    else positionen.push(p);
  }
  /** Gewählter Artikel steht danach auch im Sortiment des Online-Ladens. */
  async function waehleWeiteren(artikelId: string, name: string) {
    weiterSuche = false;
    const z = zielLaden;
    if (z) {
      try {
        const zeilen = await ladeRubrikZeilen(db, z.rubrikId);
        if (!zeilen.get(artikelId)) await fuegeZuRubrikHinzu(db, artikelId, z.rubrikId, [z.listeId]);
        else {
          const drin = (await db.artikelListen.where('listeId').equals(z.listeId).toArray()).some((v) => v.geloeschtAm === null && v.artikelId === artikelId);
          if (!drin) await ordneListeZu(db, artikelId, z.rubrikId, z.listeId);
        }
      } catch (e) {
        fehler = e instanceof Error ? e.message : 'Der Artikel konnte dem Laden nicht zugeordnet werden.';
      }
    }
    const f = fruehere.find((x) => suchSchluessel(x.text) === suchSchluessel(name));
    // Preis und Packung dieses Artikels im Online-Laden, falls schon erfasst.
    const schon = positionen.find((q) => q.artikelId === artikelId && q.preis.trim());
    let preis = schon?.preis ?? '';
    let packung = schon?.packung || (f?.packung ?? '');
    if (z) {
      const al = (await db.artikelListen.where('listeId').equals(z.listeId).toArray()).find((v) => v.geloeschtAm === null && v.artikelId === artikelId);
      if (!preis && al?.preis != null) preis = zahlText(al.preis);
      if (!packung && al?.packMenge && al.packEinheitId) {
        const e = await db.einheiten.get(al.packEinheitId);
        if (e) packung = `Packung à ${al.packMenge} ${e.name}`;
      }
    }
    fuegePositionAn({ ...leerePos(), text: name, artikelId, packung, preis, url: f?.url ?? '' });
  }
  let fehler = $state('');
  let laeuft = $state(false);
  let artikel = $state.raw<Artikel[]>([]);
  /** Früher verwendete Texte, Packungen und Adressen aus allen Bestellungen: Grundlage der Vorschläge. */
  let fruehere = $state.raw<{ text: string; packung: string; url: string }[]>([]);
  let aktiv = $state<number | null>(null);
  let frageLoeschen = $state(false);

  onMount(async () => {
    artikel = (await db.artikel.toArray()).filter((a) => a.geloeschtAm === null);
    const alle = (await db.bestellPositionen.toArray()).filter((p) => p.geloeschtAm === null);
    fruehere = alle.map((p) => ({ text: p.text ?? '', packung: p.packung ?? '', url: p.url ?? '' }));
  });

  const anbieterName = $derived(anbieter.find((a) => a.id === anbieterId)?.name ?? null);
  const zahlungName = $derived(zahlungsarten.find((z) => z.id === zahlungsartId)?.name ?? null);
  const siteVon = (url: string): string | null => {
    try {
      return normalisiereWebsite(url);
    } catch {
      return null;
    }
  };
  /** Logo des Anbieters: aus der ersten Adresse, sonst aus dem Namen eines bekannten Anbieters. */
  const anbieterSite = $derived(siteVon(anbieterUrl) ?? positionen.map((p) => siteVon(p.url)).find((w) => w) ?? (anbieterName ? schlageLadenWebsiteVor(anbieterName) : null));

  // Vorschläge ab dem 2. Buchstaben: eigene Artikel und früher bestellte Texte.
  function vorschlaege(p: Pos): { text: string; packung: string; artikelId: string | null; info: string }[] {
    if (aktiv === null || p.text.trim().length < 2 || p.artikelId) return [];
    const k = suchSchluessel(p.text);
    const aus: { text: string; packung: string; artikelId: string | null; info: string }[] = [];
    const gesehen = new Set<string>();
    for (const f of fruehere) {
      const n = suchSchluessel(f.text);
      if (!n || !n.includes(k) || n === k || gesehen.has(n)) continue;
      gesehen.add(n);
      aus.push({ text: f.text, packung: f.packung, artikelId: null, info: 'früher bestellt' });
    }
    for (const t of sucheArtikel(artikel, p.text, 4)) {
      if (gesehen.has(suchSchluessel(t.artikel.name))) continue;
      aus.push({ text: t.artikel.name, packung: '', artikelId: t.artikel.id, info: 'aus deiner Artikelliste' });
    }
    return aus.slice(0, 5);
  }
  function waehleVorschlag(i: number, v: { text: string; packung: string; artikelId: string | null }) {
    const p = positionen[i]!;
    p.text = v.text;
    p.artikelId = v.artikelId;
    if (v.packung && !p.packung) p.packung = v.packung;
    aktiv = null;
  }
  function textGeaendert(i: number) {
    // Wird der Text nach der Wahl eines Artikels geändert, ist es wieder freier Text.
    const p = positionen[i]!;
    const a = p.artikelId ? artikel.find((x) => x.id === p.artikelId) : null;
    if (a && a.name !== p.text) p.artikelId = null;
  }

  const zahl = (t: string): number | null => (t.trim() === '' ? null : parseZahl(t));
  const autoTotal = $derived(rechneTotal(positionen.map((p) => ({ anzahl: parseZahl(p.anzahl) ?? NaN, einzelpreis: zahl(p.preis) })), zahl(versand), gratis));
  $effect(() => {
    const a = autoTotal;
    if (!totalManuell && a !== null) betrag = a.toFixed(2);
  });
  // Ein gespeicherter Total, der von der Rechnung abweicht, gilt als von Hand gesetzt.
  untrack(() => {
    const a = autoTotal;
    const w = zahl(betrag);
    if (b && a !== null && w !== null && Math.abs(a - w) > 0.004) totalManuell = true;
  });

  const zustand = () => JSON.stringify([anbieterId, anbieterUrl, zahlungsartId, datum, betrag, versand, gratis, nummer, bezahlt, bezahltAm, status, erhaltenAm, notiz, positionen.map((p) => [p.text, p.url, p.artikelId, p.anzahl, p.preis, p.packung])]);
  const anfang = untrack(() => zustand());
  const leer = () => !anbieterId && !betrag.trim() && !notiz.trim() && !nummer.trim() && positionen.every((p) => !p.text.trim() && !p.url.trim() && !p.preis.trim());
  let verwerfenAngeboten = $state(false);

  export async function sichere(): Promise<boolean> {
    fehler = '';
    const t = betrag.trim();
    const wert = t === '' ? null : parseZahl(t);
    if (t !== '' && (wert === null || wert < 0)) {
      fehler = 'Der Betrag ist ungültig.';
      verwerfenAngeboten = true;
      return false;
    }
    const v = zahl(versand);
    if (!gratis && versand.trim() !== '' && (v === null || v < 0)) {
      fehler = 'Die Versandkosten sind ungültig.';
      verwerfenAngeboten = true;
      return false;
    }
    laeuft = true;
    try {
      if (anbieterId) await setzeAnbieterWebsite(db, anbieterId, anbieterUrl);
      await onSpeichern({
        anbieterId: anbieterId ?? '',
        zahlungsartId,
        bestelldatum: datum,
        betrag: wert,
        status,
        notiz: notiz || null,
        bestellnummer: nummer || null,
        versand: gratis ? null : v,
        gratisVersand: gratis,
        bezahlt,
        bezahltAm: bezahlt ? bezahltAm || null : null,
        erhaltenAm: status === 'erhalten' ? erhaltenAm || null : null,
        positionen: positionen.map((p) => ({ text: p.text, url: p.url || null, artikelId: p.artikelId, anzahl: parseZahl(p.anzahl) ?? NaN, einzelpreis: zahl(p.preis), packung: p.packung || null })),
      });
      return true;
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
      verwerfenAngeboten = true;
      return false;
    } finally {
      laeuft = false;
    }
  }

  // Automatisch speichern: Schliessen speichert, sobald etwas geändert ist. Ein leeres neues Formular wird nicht gespeichert.
  export const geaendert = () => zustand() !== anfang;
  export async function schliessen() {
    if (laeuft) return;
    if (eingebettet) {
      await sichere();
      return;
    }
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

  <form class="form" onsubmit={absenden}>
    {#if eintrag}
      <BestellVerlauf bestelldatum={datum} {bezahlt} bezahltAm={bezahltAm || null} erhalten={status === 'erhalten'} erhaltenAm={erhaltenAm || null} />
    {/if}

    <button type="button" class="wahlknopf" id="anbieterbutton" onclick={() => (wahl = 'anbieter')}>
      {#if anbieterName}<AboIcon name={anbieterName} website={anbieterSite} groesse={28} />{/if}
      <span class="wk-titel">Anbieter</span>
      <span class="wk-wert wk-kurz">{anbieterName ?? 'Wählen'}</span>
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    <label class="lbl2" for="anbieterurl">Adresse des Anbieters (Shop)</label>
    <input id="anbieterurl" class="field" inputmode="url" placeholder="z. B. shavejack.ch" bind:value={anbieterUrl} autocomplete="off" autocapitalize="off" spellcheck="false" />

    <label class="lbl2" for="bestelldatum">Bestellt am</label>
    <input id="bestelldatum" class="field" type="date" bind:value={datum} />

    {#if eintrag}
      <label class="lbl2" for="bestellnummer">Bestellnummer</label>
      <input id="bestellnummer" class="field" bind:value={nummer} autocomplete="off" autocapitalize="off" spellcheck="false" />
    {/if}

    <p class="lbl2">Was bestellt wurde</p>
    {#each positionen as p, i (i)}
      <div class="position">
        <div class="pzeile">
          <input class="field ptext" placeholder="Artikel (z. B. Rasierklingen)" aria-label="Artikel {i + 1}" bind:value={p.text} oninput={() => textGeaendert(i)} onfocus={() => (aktiv = i)} autocomplete="off" />
          {#if positionen.length > 1}
            <button type="button" class="iconbtn" aria-label="Position {i + 1} entfernen" onclick={() => positionen.splice(i, 1)}><Icon name="close" size={18} /></button>
          {/if}
        </div>
        {#if p.artikelId}<p class="muted pnote">Verknüpft mit dem Artikel in deiner Liste. Beim Erhalten wird er «vorhanden».</p>{/if}
        {#each vorschlaege(p) as v (v.text)}
          <button type="button" class="artvorschlag" onclick={() => waehleVorschlag(i, v)}>{v.text} <small>{v.info}</small></button>
        {/each}
        <input class="field" placeholder="Packung (z. B. Packung à 4 Stk.)" aria-label="Packung {i + 1}" list="packungen" bind:value={p.packung} autocomplete="off" />
        <div class={p.artikelId && artikelAnzahl?.artikelId === p.artikelId ? '' : 'zweispalt'}>
          {#if !(p.artikelId && artikelAnzahl?.artikelId === p.artikelId)}
          <div>
            <label class="lbl2" for="anz{i}">Anzahl</label>
            <input id="anz{i}" class="field" inputmode="decimal" bind:value={p.anzahl} autocomplete="off" />
          </div>
          {/if}
          <div>
            <label class="lbl2" for="preis{i}">Einzelpreis (CHF)</label>
            <input id="preis{i}" class="field" inputmode="decimal" placeholder="z.B. 13.90" bind:value={p.preis} autocomplete="off" />
          </div>
        </div>
        <div class="purlzeile">
          {#if siteVon(p.url)}<AboIcon name={p.text || 'Seite'} website={siteVon(p.url)} groesse={28} />{/if}
          <input class="field purl" inputmode="url" placeholder="Adresse (URL) des Produkts" aria-label="Adresse {i + 1}" list="adressen" bind:value={p.url} autocomplete="off" autocapitalize="off" spellcheck="false" />
        </div>
      </div>
    {/each}
    <button type="button" class="btn zweit" onclick={() => (weiterSuche = true)}>Weiterer Artikel</button>
    <datalist id="packungen">{#each [...new Set(fruehere.map((f) => f.packung).filter(Boolean))] as t (t)}<option value={t}></option>{/each}</datalist>
    <datalist id="adressen">{#each [...new Set(fruehere.map((f) => f.url).filter(Boolean))] as t (t)}<option value={t}></option>{/each}</datalist>

    <p class="lbl2">Versand</p>
    <label class="grosshaken">
      <input id="gratisversand" type="checkbox" bind:checked={gratis} />
      <span><b>Kostenloser Versand</b></span>
    </label>
    {#if !gratis}
      <label class="lbl2" for="versandkosten">Versandkosten (CHF)</label>
      <input id="versandkosten" class="field" inputmode="decimal" placeholder="z.B. 6.90" bind:value={versand} autocomplete="off" />
    {/if}

    <label class="lbl2" for="bestellbetrag">Total (CHF){#if !totalManuell && autoTotal !== null} · wird gerechnet{/if}</label>
    <input id="bestellbetrag" class="field" inputmode="decimal" placeholder="z.B. 23.45" bind:value={betrag} oninput={() => (totalManuell = true)} autocomplete="off" />
    {#if totalManuell && autoTotal !== null}
      <button type="button" class="btn zweit" onclick={() => { totalManuell = false; betrag = autoTotal.toFixed(2); }}>Neu rechnen: CHF {autoTotal.toFixed(2)}</button>
    {/if}

    <button type="button" class="wahlknopf" id="zahlungbutton" onclick={() => (wahl = 'zahlung')}>
      <span class="wk-titel">Bezahlt mit</span>
      <span class="wk-wert wk-kurz">{zahlungName ?? 'Keine Angabe'}</span>
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    <label class="grosshaken">
      <input id="bezahltbox" type="checkbox" bind:checked={bezahlt} />
      <span><b>Bezahlt</b></span>
    </label>
    {#if bezahlt}
      <label class="lbl2" for="bezahltam">Bezahlt am</label>
      <input id="bezahltam" class="field" type="date" bind:value={bezahltAm} />
    {/if}

    <label class="grosshaken">
      <input id="erhaltenbox" type="checkbox" checked={status === 'erhalten'} onchange={(e) => (status = e.currentTarget.checked ? 'erhalten' : 'bestellt')} />
      <span><b>Geliefert</b></span>
    </label>
    {#if status === 'erhalten'}
      <label class="lbl2" for="erhaltenam">Geliefert am</label>
      <input id="erhaltenam" class="field" type="date" bind:value={erhaltenAm} />
    {/if}

    <label class="lbl2" for="bestellnotiz">Notiz</label>
    <textarea id="bestellnotiz" class="field" rows="5" bind:value={notiz} placeholder="z.B. Gutscheincode, Lieferfrist, Rückgabe"></textarea>

    {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
    {#if verwerfenAngeboten && !eingebettet}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
    {#if onLoeschen}
      {#if frageLoeschen}
        <div class="warnbox" role="alert">
          <p>Bestellung bei {anbieterName ?? 'diesem Anbieter'} vom {datum.slice(8, 10)}.{datum.slice(5, 7)}.{datum.slice(2, 4)} wirklich löschen?</p>
          <div class="mknoepfe">
            <button type="button" class="btn danger" id="loeschenja" onclick={() => onLoeschen?.()}>Ja, löschen</button>
            <button type="button" class="btn zweit" onclick={() => (frageLoeschen = false)}>Nein</button>
          </div>
        </div>
      {:else}
        <button class="btn danger" id="loeschenfrage" type="button" onclick={() => (frageLoeschen = true)}>Bestellung löschen …</button>
      {/if}
    {/if}
  </form>

    {#if weiterSuche}
      <GlobalSuche onSchliessen={() => (weiterSuche = false)} onOeffne={() => {}} waehlen={waehleWeiteren} onNeu={(n) => { weiterSuche = false; weiterNeu = n; }} />
    {/if}
    {#if weiterNeu !== null && zielLaden}
      <NeuerArtikel
        vorgabe={{ rubrikId: zielLaden.rubrikId, listeId: zielLaden.listeId }}
        name={weiterNeu}
        onSchliessen={() => (weiterNeu = null)}
        onFertig={async () => { weiterNeu = null; }}
        fuerBestellung={(a) => fuegePositionAn({ text: a.text, url: a.url, artikelId: a.artikelId, anzahl: String(a.anzahl), preis: a.einzelpreis, packung: a.packung })}
      />
    {/if}

{#if wahl === 'anbieter'}
  <WahlListe
    titel="Anbieter"
    eintraege={anbieter}
    gewaehlt={anbieterId}
    neuText="Neuer Anbieter, z. B. Aliexpress"
    onWaehle={(id) => { anbieterId = id; anbieterUrl = anbieter.find((a) => a.id === id)?.website ?? ''; wahl = null; }}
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
