<script lang="ts">
  import EinheitWahl from './EinheitWahl.svelte';
  import { onMount, untrack } from 'svelte';
  import { fuegeZuRubrikHinzu, ladeRubrikZeilen, ladeSuchArtikel, legeArtikelUeberallAn, ordneListeZu, setzeStatus, type SuchEintrag } from '../lib/artikel';
  import { ladeEinheitenSortiert } from '../lib/einheitenVerwaltung';
  import { db } from '../lib/instanz';
  import { ladeKategorien } from '../lib/kategorien';
  import { ladeListen } from '../lib/listen';
  import { ersterGross, normalisiereName } from '../lib/normalisieren';
  import { anzeige } from '../lib/anzeige.svelte';
  import { ladeRubriken, LOKALER_BENUTZER } from '../lib/rubriken';
  import { sucheArtikel } from '../lib/suche';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { ArtikelRubrik, EinheitRecord, Kategorie, Liste, Rubrik } from '../lib/types';
  import { heute } from '../lib/abos';
  import { ladeBild, sucheProduktDetail, type KatalogAntwort } from '../lib/katalog';
  import { speichereFoto, verkleinereBild } from '../lib/fotos';
  import { letzteKategorie, ordneCodeZu } from '../lib/strichcode';
  import { legeBestellungAn, normalisiereUrl } from '../lib/bestellungen';
  import { NEU_SICHTBAR } from '../lib/variante';
  import { parseZahl } from '../lib/zahlen';
  import type { Anbieter, Zahlungsart } from '../lib/types';
  import { ladeAnbieter, ladeZahlungsarten, legeAnbieterAn, legeZahlungsartAn, stelleStandardSicher } from '../lib/zahlung';
  import WahlListe from './WahlListe.svelte';
  import Icon from './Icon.svelte';
  import KategorieWahl from './KategorieWahl.svelte';
  import LaedenWahl from './LaedenWahl.svelte';
  import Markiert from './Markiert.svelte';
  import Sheet from './Sheet.svelte';

  // vorgabe: Rubrik (und Liste), die schon angehakt ist. Ohne Liste ist nichts vorgewählt.
  let {
    vorgabe,
    name: startName,
    onSchliessen,
    onFertig,
    onZeige,
    scanCode = null,
  }: {
    vorgabe: { rubrikId: string; listeId?: string };
    name: string;
    onSchliessen: () => void;
    onFertig: () => Promise<void>;
    /** Tipp auf einen Vorschlag, der schon auf der Liste steht: zeigt diesen Artikel in der Liste. */
    onZeige?: (artikelId: string) => void;
    /** Strichcode-Nummer, die gescannt wurde: Name und Bild kommen aus einem Katalog, sonst vom Benutzer. Die Nummer wird beim Speichern dem Artikel zugeordnet. */
    scanCode?: string | null;
  } = $props();

  // Startwert bewusst nur einmal übernommen, danach gehört das Feld dem Benutzer.
  let name = $state(untrack(() => startName));
  let anzahl = $state<number | null>(1);
  let einheitId = $state('');
  let kategorieId = $state('');
  let gewaehlt = $state<string[]>([]);
  let kategorien = $state.raw<Kategorie[]>([]);
  let wahl = $state<null | 'kategorie' | 'laeden' | 'anbieter' | 'zahlung'>(null);
  // Online-Läden: zusätzlich die Angaben zur Bestellung. Sobald Anbieter, Adresse, Betrag oder Zahlungsart ausgefüllt sind,
  // entsteht mit dem Artikel auch eine Bestellung (mit dem Datum, standardmässig heute).
  let anbieter = $state.raw<Anbieter[]>([]);
  let zahlungsarten = $state.raw<Zahlungsart[]>([]);
  let anbieterId = $state<string | null>(null);
  let zahlungsartId = $state<string | null>(null);
  let url = $state('');
  let betrag = $state('');
  let bestelldatum = $state(heute());
  let bestellStatus = $state<'bestellt' | 'erhalten'>('bestellt');
  let verwerfenAngeboten = $state(false);
  // Scan: Suche im Katalog, Bild (aus dem Katalog oder selbst aufgenommen)
  let katalogDetail = $state<KatalogAntwort[]>([]);
  let katalogStatus = $state<'aus' | 'sucht' | 'gefunden' | 'keiner' | 'unerreichbar'>(untrack(() => (scanCode ? 'sucht' : 'aus')));
  let bildBlob = $state<Blob | null>(null);
  let bildUrl = $state<string | null>(null);
  $effect(() => {
    const b = bildBlob;
    if (!b) {
      bildUrl = null;
      return;
    }
    const u = URL.createObjectURL(b);
    bildUrl = u;
    return () => URL.revokeObjectURL(u);
  });
  /** Erster Buchstabe schon beim Tippen gross, die Schreibmarke bleibt, wo sie ist. */
  function gross(e: Event) {
    if (!anzeige.ersterGross) return;
    const el = e.currentTarget as HTMLInputElement;
    const neu = ersterGross(el.value);
    if (neu === el.value) return;
    const von = el.selectionStart;
    const bis = el.selectionEnd;
    el.value = neu;
    el.setSelectionRange(von, bis);
    name = neu;
  }

  async function fotoGewaehlt(e: Event) {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (f) bildBlob = f;
  }
  async function scanVorbereiten() {
    if (!scanCode) return;
    // Als Kategorie wird die zuletzt benutzte vorgeschlagen, damit nur Anzahl und Einheit zu wählen bleiben.
    const k = await letzteKategorie(db);
    if (k && !kategorieId) kategorieId = k;
    const ergebnis = await sucheProduktDetail(scanCode);
    katalogDetail = ergebnis.antworten;
    const p = ergebnis.produkt;
    if (!p) {
      katalogStatus = ergebnis.unerreichbar ? 'unerreichbar' : 'keiner';
      return;
    }
    katalogStatus = 'gefunden';
    if (!name.trim()) {
      const menge = p.menge !== null && p.einheit ? ` ${p.menge}\u00a0${p.einheit}` : '';
      const marke = p.marke && !p.name.toLowerCase().includes(p.marke.toLowerCase()) ? ` ${p.marke}` : '';
      name = `${p.name}${marke}${menge}`.replace(/\u00a0/g, ' ');
    }
    if (p.bildUrl && !bildBlob) {
      const b = await ladeBild(p.bildUrl);
      if (b && !bildBlob) bildBlob = b;
    }
  }
  // Vorschläge: Artikel, die es schon gibt. Ein Tipp ordnet sie diesem Laden zu, statt einen neuen anzulegen.
  let alleArtikel = $state.raw<SuchEintrag[]>([]);
  let rubrikZeilen = $state.raw<Map<string, ArtikelRubrik>>(new Map());
  let imLaden = $state.raw<Set<string>>(new Set());
  let bloecke = $state.raw<{ rubrik: Rubrik; listen: Liste[] }[]>([]);
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let fehler = $state('');
  let laeuft = $state(false);

  async function ladeKat() {
    kategorien = (await ladeKategorien(db)).kategorien;
  }
  const kategorie = $derived(kategorien.find((k) => k.id === kategorieId) ?? null);
  const alleListen = $derived(bloecke.flatMap((b) => b.listen));
  const laedenText = $derived.by(() => {
    const namen = alleListen.filter((l) => gewaehlt.includes(l.id)).map((l) => l.name);
    if (namen.length === 0) return 'Bitte wählen';
    return namen.length <= 2 ? namen.join(', ') : `${namen.slice(0, 2).join(', ')} +${namen.length - 2}`;
  });

  const ladenName = $derived(bloecke.flatMap((b) => b.listen).find((l) => l.id === vorgabe.listeId)?.name ?? '');
  const treffer = $derived(vorgabe.listeId && name.trim() ? sucheArtikel(alleArtikel, name, 5) : []);
  const vorschlagText = (id: string): { text: string; knopf: string | null } => {
    const z = rubrikZeilen.get(id);
    if (z && imLaden.has(id) && z.status !== 'vorhanden') return { text: 'steht schon auf der Liste', knopf: null };
    if (z && imLaden.has(id)) return { text: 'in der Auswahl', knopf: 'Auf die Liste' };
    return { text: z ? 'steht in einem anderen Laden' : 'gibt es schon', knopf: `Zu ${ladenName || 'diesem Laden'}` };
  };
  async function zuListe(t: SuchEintrag) {
    const listeId = vorgabe.listeId;
    if (!listeId) return;
    fehler = '';
    try {
      const z = rubrikZeilen.get(t.id);
      if (!z) await fuegeZuRubrikHinzu(db, t.id, vorgabe.rubrikId, [listeId]);
      else {
        if (z.status !== 'benoetigt') await setzeStatus(db, vorgabe.rubrikId, t.id, 'benoetigt', LOKALER_BENUTZER, undefined, listeId);
        if (!imLaden.has(t.id)) await ordneListeZu(db, t.id, vorgabe.rubrikId, listeId);
      }
      zeigeToast(`${t.name} steht auf der Liste`);
      await onFertig();
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    }
  }

  onMount(async () => {
    void scanVorbereiten();
    if (vorgabe.listeId) {
      alleArtikel = await ladeSuchArtikel(db);
      rubrikZeilen = await ladeRubrikZeilen(db, vorgabe.rubrikId);
      imLaden = new Set((await db.artikelListen.where('listeId').equals(vorgabe.listeId).toArray()).filter((v) => v.geloeschtAm === null).map((v) => v.artikelId));
    }
    await ladeKat();
    const alleRubriken = await ladeRubriken(db);
    const geladen = await Promise.all(alleRubriken.map(async (r) => ({ rubrik: r, listen: await ladeListen(db, r.id) })));
    // Die Rubrik, aus der man kommt, steht zuoberst.
    bloecke = geladen.filter((b) => b.listen.length > 0).sort((a, b) => Number(b.rubrik.id === vorgabe.rubrikId) - Number(a.rubrik.id === vorgabe.rubrikId));
    einheiten = (await ladeEinheitenSortiert(db));
    gewaehlt = vorgabe.listeId ? [vorgabe.listeId] : [];
  });

  const istOnlineListe = (l: Liste) => l.onlineHaendler || /^online/i.test(l.name);
  const onlineListe = $derived(NEU_SICHTBAR ? (alleListen.find((l) => gewaehlt.includes(l.id) && istOnlineListe(l)) ?? null) : null);
  const anbieterName = $derived(anbieter.find((a) => a.id === anbieterId)?.name ?? null);
  const zahlungName = $derived(zahlungsarten.find((z) => z.id === zahlungsartId)?.name ?? null);
  const bestellungAngegeben = $derived(!!onlineListe && (!!anbieterId || !!url.trim() || !!betrag.trim() || !!zahlungsartId));
  $effect(() => {
    if (onlineListe && anbieter.length === 0) {
      void (async () => {
        await stelleStandardSicher(db);
        [anbieter, zahlungsarten] = await Promise.all([ladeAnbieter(db), ladeZahlungsarten(db)]);
      })();
    }
  });

  const gueltig = $derived(name.trim().length > 0 && !!kategorieId && gewaehlt.length > 0 && !!anzahl && anzahl > 0);

  function umschalten(id: string) {
    gewaehlt = gewaehlt.includes(id) ? gewaehlt.filter((x) => x !== id) : [...gewaehlt, id];
  }

  /** Was zum Speichern noch fehlt, als Satz. Leer, wenn alles da ist. */
  const fehlt = $derived.by(() => {
    const f: string[] = [];
    if (!name.trim()) f.push('Name');
    if (!anzahl || anzahl <= 0) f.push('Anzahl');
    if (!kategorieId) f.push('Kategorie');
    if (gewaehlt.length === 0) f.push('Läden');
    if (onlineListe && !anbieterId && bestellungAngegeben) f.push('Anbieter');
    return f.length ? `Zum Speichern fehlt noch: ${f.join(', ')}.` : '';
  });

  async function sichere(): Promise<boolean> {
    fehler = '';
    if (fehlt) {
      fehler = fehlt;
      verwerfenAngeboten = true;
      return false;
    }
    let bestellwert: number | null = null;
    if (bestellungAngegeben && betrag.trim()) {
      bestellwert = parseZahl(betrag);
      if (bestellwert === null || bestellwert < 0) {
        fehler = 'Der Betrag ist ungültig.';
        verwerfenAngeboten = true;
        return false;
      }
    }
    laeuft = true;
    try {
      // Adresse vorab prüfen, damit nicht der Artikel entsteht und die Bestellung dann scheitert.
      const adresse = bestellungAngegeben ? normalisiereUrl(url) : null;
      const artikel = await legeArtikelUeberallAn(db, {
        name,
        anzahl: Number(anzahl),
        einheitId: einheitId || null,
        kategorieId,
        ziele: bloecke.map((b) => ({ rubrikId: b.rubrik.id, listenIds: b.listen.filter((l) => gewaehlt.includes(l.id)).map((l) => l.id) })),
      });
      if (scanCode) {
        await ordneCodeZu(db, artikel.id, scanCode);
        if (bildBlob) {
          try {
            await speichereFoto(db, artikel.id, await verkleinereBild(bildBlob));
          } catch {
            /* das Bild ist nur ein Zusatz: der Artikel ist trotzdem gespeichert */
          }
        }
      }
      if (bestellungAngegeben && onlineListe && anbieterId) {
        await legeBestellungAn(db, onlineListe.rubrikId, onlineListe.id, {
          anbieterId,
          zahlungsartId,
          bestelldatum,
          betrag: bestellwert,
          status: bestellStatus,
          notiz: null,
          positionen: [{ text: normalisiereName(name), url: adresse, artikelId: artikel.id, anzahl: Number(anzahl) }],
        });
      }
      zeigeToast(`${normalisiereName(name)} hinzugefügt${bestellungAngegeben ? ' und bestellt' : ''}`);
      await onFertig();
      return true;
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
      verwerfenAngeboten = true;
      return false;
    } finally {
      laeuft = false;
    }
  }

  async function speichern(e: SubmitEvent) {
    e.preventDefault();
    await sichere();
  }

  // Automatisch speichern: Schliessen (Kreuz, daneben tippen, Escape) speichert, sobald alles Nötige da ist.
  // Ohne Namen ist nichts zu speichern. Fehlt sonst etwas, bleibt das Fenster offen und sagt, was.
  async function schliessen() {
    if (laeuft) return;
    if (!name.trim()) {
      onSchliessen();
      return;
    }
    await sichere();
  }
</script>

<Sheet titel="Neuer Artikel" onSchliessen={schliessen} speichert>
  <form class="form" onsubmit={speichern}>
    <label class="lbl2" for="artname">Name</label>
    <input id="artname" class="field" bind:value={name} oninput={gross} autocapitalize="sentences" autocomplete="off" />
    {#if scanCode}
      <div class="scanvorschau" aria-label="Strichcode {scanCode}">
        {#if bildUrl}<img src={bildUrl} alt="Produktbild" />{/if}
        <div class="muted" style="flex:1">
          <div id="scanstatus">
            {#if katalogStatus === 'sucht'}Suche im Katalog …
            {:else if katalogStatus === 'gefunden'}Im Katalog gefunden. Prüfe den Namen.
            {:else if katalogStatus === 'unerreichbar'}Katalog nicht erreichbar (kein Netz oder gesperrt). Tippe den Namen ein und nimm ein Foto auf, die App merkt sich den Code.
            {:else}Nicht im Katalog. Tippe den Namen ein und nimm ein Foto auf, die App merkt sich den Code.{/if}
          </div>
          <small>Code {scanCode}</small>
          {#if katalogDetail.length > 0 && katalogStatus !== 'gefunden'}
            <small id="katalogdetail" style="display:block">{katalogDetail.map((a) => `${a.katalog}: ${a.art === 'fehler' ? 'nicht erreichbar' : a.art === 'gefunden' ? 'gefunden' : 'nicht gefunden'}`).join(' · ')}</small>
          {/if}
          {#if katalogStatus === 'keiner' || katalogStatus === 'unerreichbar'}
            <a id="websuche" class="link" href="https://www.google.com/search?q={encodeURIComponent(scanCode)}" target="_blank" rel="noopener noreferrer">Nummer im Web suchen ↗</a>
          {/if}
        </div>
        <label class="btn zweit bklein" style="cursor:pointer">
          {bildBlob ? 'Anderes Foto' : 'Foto aufnehmen'}
          <input id="scanfoto" type="file" accept="image/*" capture="environment" onchange={fotoGewaehlt} hidden />
        </label>
      </div>
    {/if}
    {#if treffer.length}
      <div class="vorschlaege" aria-label="Diesen Artikel gibt es schon">
        {#each treffer as t (t.artikel.id)}
          {@const v = vorschlagText(t.artikel.id)}
          {#if !v.knopf && onZeige}
            <button type="button" class="vorschlag klick" onclick={() => onZeige(t.artikel.id)} aria-label="{t.artikel.name} in der Liste zeigen">
              <span class="vtext"><b><Markiert text={t.artikel.name} suche={name} /></b><span>{v.text}</span></span>
              <span class="vgo" aria-hidden="true"><Icon name="back" size={16} /></span>
            </button>
          {:else}
            <div class="vorschlag">
              <span class="vtext"><b><Markiert text={t.artikel.name} suche={name} /></b><span>{v.text}</span></span>
              {#if v.knopf}<button type="button" class="mini" onclick={() => zuListe(t.artikel)}>{v.knopf}</button>{/if}
            </div>
          {/if}
        {/each}
      </div>
    {/if}

    <div class="two">
      <div>
        <label class="lbl2" for="artanzahl">Anzahl</label>
        <input id="artanzahl" class="field" type="number" min="1" step="any" bind:value={anzahl} />
      </div>
      <div>
        <label class="lbl2" for="arteinheit">Einheit</label>
        <EinheitWahl id="arteinheit" bind:wert={einheitId} bind:einheiten />
      </div>
    </div>

    <button type="button" class="wahlknopf" id="katbutton" data-wert={kategorie?.name ?? ''} onclick={() => (wahl = 'kategorie')}>
      <span class="wk-titel">Kategorie <small>(Pflicht)</small></span>
      {#if kategorie}<span class="wk-ok" aria-label="gewählt"><Icon name="check" size={18} /></span>{/if}
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    <button type="button" class="wahlknopf" id="laedenbutton" data-wert={laedenText} onclick={() => (wahl = 'laeden')}>
      <span class="wk-titel">Läden <small>(Pflicht, mindestens einer)</small></span>
      {#if gewaehlt.length}<span class="wk-anzahl">{gewaehlt.length}</span>{/if}
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    {#if onlineListe}
      <p class="lbl2">Bestellung bei {onlineListe.name}</p>
      <button type="button" class="wahlknopf" id="anbieterbutton" onclick={() => (wahl = 'anbieter')}>
        <span class="wk-titel">Anbieter</span>
        <span class="wk-wert wk-kurz">{anbieterName ?? 'Wählen'}</span>
        <span class="pfeil"><Icon name="back" size={18} /></span>
      </button>
      <label class="lbl2" for="arturl">Adresse (URL) des Artikels</label>
      <input id="arturl" class="field" inputmode="url" placeholder="https://…" bind:value={url} autocomplete="off" autocapitalize="off" spellcheck="false" />
      <div class="zweispalt">
        <div>
          <label class="lbl2" for="bestelldatum">Bestelldatum</label>
          <input id="bestelldatum" class="field" type="date" bind:value={bestelldatum} />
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
        <button type="button" aria-pressed={bestellStatus === 'bestellt'} onclick={() => (bestellStatus = 'bestellt')}>Bestellt</button>
        <button type="button" aria-pressed={bestellStatus === 'erhalten'} onclick={() => (bestellStatus = 'erhalten')}>Erhalten</button>
      </div>
    {/if}

    {#if fehler}<p class="fehler" role="alert">{fehler.startsWith('Zum Speichern fehlt') ? fehlt || 'Jetzt ist alles da: nochmals schliessen speichert.' : fehler}</p>{/if}
    {#if verwerfenAngeboten}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
  </form>
</Sheet>

{#if wahl === 'kategorie'}
  <KategorieWahl
    gewaehlt={kategorieId}
    onWaehlen={(id) => {
      kategorieId = id;
      wahl = null;
      void ladeKat();
    }}
    onSchliessen={() => {
      wahl = null;
      void ladeKat();
    }}
    onGeloescht={(id) => (kategorieId = id)}
  />
{:else if wahl === 'anbieter'}
  <WahlListe
    titel="Anbieter"
    eintraege={anbieter}
    gewaehlt={anbieterId}
    neuText="Neuer Anbieter, z. B. Aliexpress"
    onWaehle={(id) => { anbieterId = id; wahl = null; }}
    onNeu={async (n) => { const a = await legeAnbieterAn(db, n); anbieter = await ladeAnbieter(db); return a.id; }}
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
    onNeu={async (n) => { const z = await legeZahlungsartAn(db, n); zahlungsarten = await ladeZahlungsarten(db); return z.id; }}
    onSchliessen={() => (wahl = null)}
  />
{:else if wahl === 'laeden'}
  <LaedenWahl {bloecke} {gewaehlt} onSchalten={umschalten} onSchliessen={() => (wahl = null)} />
{/if}
