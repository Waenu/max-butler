<script lang="ts">
  import { bestellAnzahl } from '../lib/einheiten';
  import EinheitWahl from './EinheitWahl.svelte';
  import { onMount, untrack } from 'svelte';
  import { ladeBestellungZuArtikel, legeBestellungAn } from '../lib/bestellungen';
  import { normalisiereWebsite } from '../lib/abosIcon';
  import AboIcon from './AboIcon.svelte';
  import BestellungFormular from './BestellungFormular.svelte';
  import { aendereBestellung, ladeBestellungMitPositionen, loescheBestellung, stelleBestellungWiederHer, type BestellungMitPositionen } from '../lib/bestellungen';
  import { ladeAnbieter, ladeZahlungsarten, legeAnbieterAn, legeZahlungsartAn, stelleStandardSicher } from '../lib/zahlung';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { Anbieter, Zahlungsart } from '../lib/types';
  import { ladeVorkommen, setzePreis, speichereArtikel, type ArtikelAenderung } from '../lib/artikel';
  import { ladeEinheitenSortiert } from '../lib/einheitenVerwaltung';
  import { db } from '../lib/instanz';
  import { ladeKategorien } from '../lib/kategorien';
  import { ladeListen } from '../lib/listen';
  import { ladeRubriken } from '../lib/rubriken';
  import { ersterGross } from '../lib/normalisieren';
  import type { Artikel, ArtikelRubrik, EinheitRecord, Kategorie, Liste, Rubrik } from '../lib/types';
  import { anzeige } from '../lib/anzeige.svelte';
  import FotoBild from './FotoBild.svelte';
  import FotoBlatt from './FotoBlatt.svelte';
  import Icon from './Icon.svelte';
  import KategorieWahl from './KategorieWahl.svelte';
  import LaedenWahl from './LaedenWahl.svelte';
  import PreisBlatt from './PreisBlatt.svelte';
  import Sheet from './Sheet.svelte';

  // rubrik: Rubrik, aus der der Artikel geöffnet wurde (dort gilt die Menge).
  // Änderungen werden beim Schliessen automatisch gespeichert, es gibt keinen Speichern-Knopf.
  let {
    artikel,
    zeile,
    rubrik,
    liste,
    preis,
    pack,
    onSchliessen,
    onFertig,
    onLoeschen,
  }: {
    artikel: Artikel;
    zeile: ArtikelRubrik;
    rubrik: Rubrik;
    /** Laden, aus dem der Artikel geöffnet wurde (dort gilt der Preis). */
    liste: Liste;
    preis: number | null;
    pack: { menge: number; einheitId: string | null } | null;
    onSchliessen: () => void;
    /** Nach dem Schliessen; `rueckgaengig` stellt den Stand von vor dem Öffnen wieder her (null: nichts geändert). */
    onFertig: (rueckgaengig: null | (() => Promise<void>)) => Promise<void>;
    onLoeschen: (a: Artikel) => Promise<void>;
  } = $props();

  // Ids einmal festhalten: Rückgängig läuft noch, wenn das Blatt schon weg ist.
  const artikelId = untrack(() => artikel.id);
  const rubrikId = untrack(() => rubrik.id);
  const listeId = untrack(() => liste.id);
  // Startwerte bewusst nur einmal übernommen, danach gehören die Felder dem Benutzer.
  let name = $state(untrack(() => artikel.name));
  let anzahl = $state<number | null>(untrack(() => zeile.anzahl));
  let einheitId = $state(untrack(() => zeile.einheitId ?? ''));
  let kategorieId = $state(untrack(() => artikel.kategorieId));
  let prioritaet = $state<number>(untrack(() => artikel.prioritaet));
  let notiz = $state(untrack(() => artikel.notiz ?? ''));
  let gewaehlt = $state<string[]>([]);
  let kategorien = $state.raw<Kategorie[]>([]);
  let bloecke = $state.raw<{ rubrik: Rubrik; listen: Liste[] }[]>([]);
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let fehler = $state('');
  let laeuft = $state(false);
  let frage = $state(false);
  let wahl = $state<null | 'kategorie' | 'laeden' | 'preis' | 'foto'>(null);
  let fotoRef = $state<string | null>(untrack(() => artikel.fotoRef));
  let fotoAnzahl = $state(untrack(() => (artikel.fotoRef ? 1 : 0) + (artikel.weitereFotos?.length ?? 0)));
  let preisAnzeige = $state<number | null>(untrack(() => preis));
  let packAnzeige = $state<{ menge: number; einheitId: string | null } | null>(untrack(() => pack));
  let geladen = $state(false);

  type Stand = { name: string; anzahl: number | null; einheitId: string; kategorieId: string; prioritaet: number; notiz: string; gewaehlt: string[] };
  const stand = (): Stand => ({ name, anzahl, einheitId, kategorieId, prioritaet, notiz, gewaehlt: [...gewaehlt].sort() });
  let anfang: Stand | null = null;
  let stillGespeichert = false;
  const geaendert = () => !!anfang && JSON.stringify(stand()) !== JSON.stringify(anfang);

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

  async function ladeKat() {
    kategorien = (await ladeKategorien(db)).kategorien;
  }

  let bestellInfo = $state.raw<Awaited<ReturnType<typeof ladeBestellungZuArtikel>>>(null);
  const siteVon = (u: string | null | undefined): string | null => {
    try {
      return normalisiereWebsite(u);
    } catch {
      return null;
    }
  };
  let bestellung = $state.raw<BestellungMitPositionen | null>(null);
  let anbieterListe = $state.raw<Anbieter[]>([]);
  let zahlarten = $state.raw<Zahlungsart[]>([]);
  let bf = $state<{ geaendert: () => boolean; sichere: () => Promise<boolean> } | null>(null);
  let bestellGeladen = $state(false);
  const ladeBestellInfo = async () => {
    bestellInfo = await ladeBestellungZuArtikel(db, artikel.id);
    if (bestellInfo) {
      [bestellung, anbieterListe, zahlarten] = await Promise.all([ladeBestellungMitPositionen(db, bestellInfo.bestellung.id), ladeAnbieter(db), ladeZahlungsarten(db)]);
    } else {
      bestellung = null;
      if (istOnline) await stelleStandardSicher(db);
      if (istOnline) [anbieterListe, zahlarten] = await Promise.all([ladeAnbieter(db), ladeZahlungsarten(db)]);
    }
    bestellGeladen = true;
  };
  /** Online-Laden: Die Bestellfelder sind immer da, auch wenn es noch keine (oder keine offene) Bestellung gibt. */
  const istOnline = untrack(() => liste.onlineHaendler || /^online/i.test(liste.name));
  async function bestellungLoeschen() {
    const id = bestellung?.bestellung.id;
    if (!id) return;
    await loescheBestellung(db, id);
    await ladeBestellInfo();
    zeigeToast('Bestellung gelöscht', async () => {
      await stelleBestellungWiederHer(db, id);
      await ladeBestellInfo();
    });
  }
  onMount(ladeBestellInfo);
  onMount(async () => {
    await ladeKat();
    const alle = await ladeRubriken(db);
    const g = await Promise.all(alle.map(async (r) => ({ rubrik: r, listen: await ladeListen(db, r.id) })));
    bloecke = g.filter((b) => b.listen.length > 0).sort((a, b) => Number(b.rubrik.id === rubrik.id) - Number(a.rubrik.id === rubrik.id));
    einheiten = (await ladeEinheitenSortiert(db));
    gewaehlt = (await ladeVorkommen(db, artikelId)).flatMap((v) => v.listen.map((l) => l.id));
    anfang = stand();
    geladen = true;
  });

  const kategorie = $derived(kategorien.find((k) => k.id === kategorieId) ?? null);
  const alleListen = $derived(bloecke.flatMap((b) => b.listen));
  const laedenText = $derived.by(() => {
    const namen = alleListen.filter((l) => gewaehlt.includes(l.id)).map((l) => l.name);
    if (namen.length === 0) return 'Nichts gewählt';
    return namen.length <= 2 ? namen.join(', ') : `${namen.slice(0, 2).join(', ')} +${namen.length - 2}`;
  });
  const entfernt = $derived(bloecke.filter((b) => b.rubrik.id === rubrik.id && !b.listen.some((l) => gewaehlt.includes(l.id))));

  const alsAenderung = (s: Stand): ArtikelAenderung => ({
    name: s.name,
    kategorieId: s.kategorieId,
    prioritaet: s.prioritaet,
    notiz: s.notiz,
    anzahl: Number(s.anzahl),
    einheitId: s.einheitId || null,
    ziele: bloecke.map((b) => ({ rubrikId: b.rubrik.id, listenIds: b.listen.filter((l) => s.gewaehlt.includes(l.id)).map((l) => l.id) })),
  });

  function umschalten(id: string) {
    gewaehlt = gewaehlt.includes(id) ? gewaehlt.filter((x) => x !== id) : [...gewaehlt, id];
  }
  const stern = (n: number) => (prioritaet === n ? 0 : n);

  /** Speichert und schliesst. Bei einem Fehler bleibt das Blatt offen und zeigt ihn. */
  async function schliessen() {
    if (wahl) return;
    if (bf?.geaendert() && !(await bf.sichere())) return;
    if (!geladen || !anfang) {
      onSchliessen();
      return;
    }
    if (!geaendert()) {
      if (stillGespeichert) await onFertig(null);
      else onSchliessen();
      return;
    }
    fehler = '';
    laeuft = true;
    const vorher = anfang;
    try {
      await speichereArtikel(db, artikelId, rubrikId, alsAenderung(stand()));
      await onFertig(async () => {
        await speichereArtikel(db, artikelId, rubrikId, alsAenderung(vorher));
      });
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    } finally {
      laeuft = false;
    }
  }

  /** Geht die App in den Hintergrund, wird eine gültige Änderung still gespeichert. */
  async function beimVerstecken() {
    if (document.visibilityState !== 'hidden' || !geladen || !geaendert() || laeuft) return;
    try {
      await speichereArtikel(db, artikelId, rubrikId, alsAenderung(stand()));
      anfang = stand();
      stillGespeichert = true;
    } catch {
      /* ungültig: bleibt offen, der Fehler erscheint beim Schliessen */
    }
  }

  function formAbsenden(e: SubmitEvent) {
    e.preventDefault();
    void schliessen();
  }
</script>

<svelte:document onvisibilitychange={beimVerstecken} />

<Sheet titel="Artikel" onSchliessen={schliessen} speichert>
  <form class="form" onsubmit={formAbsenden}>
    <label class="lbl2" for="detname">Name</label>
    <input id="detname" class="field" bind:value={name} oninput={gross} autocapitalize="sentences" autocomplete="off" />

    <div class="two">
      <div>
        <label class="lbl2" for="detanzahl">Anzahl in {rubrik.name}</label>
        <input id="detanzahl" class="field" type="number" min="0" step="any" bind:value={anzahl} />
      </div>
      <div>
        <label class="lbl2" for="deteinheit">Einheit</label>
        <EinheitWahl id="deteinheit" bind:wert={einheitId} bind:einheiten {anzahl} />
      </div>
    </div>

    <p class="lbl2">Priorität</p>
    <div class="sterne" role="group" aria-label="Priorität">
      {#each [1, 2, 3, 4, 5] as n (n)}
        <button type="button" class="stern" class:an={prioritaet >= n} aria-label="{n} {n === 1 ? 'Stern' : 'Sterne'}" aria-pressed={prioritaet >= n} onclick={() => (prioritaet = stern(n))}>★</button>
      {/each}
    </div>

    <button type="button" class="wahlknopf" id="katbutton" data-wert={kategorie?.name ?? ''} onclick={() => (wahl = 'kategorie')}>
      <span class="wk-titel">Kategorie</span>
      {#if kategorie}<span class="wk-wert wk-kurz">{kategorie.name}</span>{/if}
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    <button type="button" class="wahlknopf" id="laedenbutton" data-wert={laedenText} onclick={() => (wahl = 'laeden')}>
      <span class="wk-titel">Läden</span>
      {#if gewaehlt.length}<span class="wk-wert wk-kurz">{laedenText}</span>{/if}
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>
    {#if entfernt.length}<p class="muted">Ohne Auswahl in «{rubrik.name}» verschwindet der Artikel dort.</p>{/if}

    {#if anzeige.fotos}
      <button type="button" class="wahlknopf" id="fotobutton" onclick={() => (wahl = 'foto')}>
        <span class="wk-titel">Foto</span>
        {#if fotoRef}<FotoBild ref={fotoRef} groesse={32} alt="" />{#if fotoAnzahl > 1}<span class="wk-wert"> +{fotoAnzahl - 1}</span>{/if}{:else}<span class="wk-wert">Kein Foto</span>{/if}
        <span class="pfeil"><Icon name="back" size={18} /></span>
      </button>
    {/if}

    <button type="button" class="wahlknopf" id="preisbutton" onclick={() => (wahl = 'preis')}>
      <span class="wk-titel">Preis in {liste.name}</span>
      <span class="wk-wert">{preisAnzeige === null ? 'Kein Preis' : `${preisAnzeige.toFixed(2)} CHF`}</span>
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    <label class="lbl2" for="detnotiz">Notiz</label>
    <textarea id="detnotiz" class="field notiztext" rows="3" bind:value={notiz} placeholder="z.B. Marke, Grösse, Hinweis"></textarea>

    {#if fehler}
      <p class="fehler" role="alert">{fehler}</p>
      <button class="btn zweit" type="button" onclick={onSchliessen}>Änderungen verwerfen</button>
    {/if}
  </form>

  {#if !bestellung && istOnline && bestellGeladen}
    <h3 class="bestellkopf">Bestellung erfassen</h3>
    <BestellungFormular
      bind:this={bf}
      eingebettet
      eintrag={null}
      ziel={{ rubrikId, listeId }}
      artikelAnzahl={{ artikelId, wert: anzahl === null ? null : bestellAnzahl(anzahl, einheiten.find((e) => e.id === einheitId)?.name) }}
      startPosition={{ text: artikel.name, artikelId, anzahl: bestellAnzahl(zeile.anzahl, einheiten.find((e) => e.id === einheitId)?.name), preis: preis != null ? preis.toFixed(2) : '' }}
      anbieter={anbieterListe}
      zahlungsarten={zahlarten}
      onSpeichern={async (e) => { await legeBestellungAn(db, rubrikId, listeId, e); await ladeBestellInfo(); }}
      onNeuerAnbieter={async (n) => { const a = await legeAnbieterAn(db, n); anbieterListe = await ladeAnbieter(db); return a.id; }}
      onNeueZahlungsart={async (n) => { const z = await legeZahlungsartAn(db, n); zahlarten = await ladeZahlungsarten(db); return z.id; }}
      onSchliessen={() => {}}
    />
  {:else if bestellung}
    <h3 class="bestellkopf">Bestellung bei {bestellInfo?.anbieterName ?? 'Anbieter'}</h3>
    {#key bestellung.bestellung.id}
      <BestellungFormular
        bind:this={bf}
        eingebettet
        eintrag={bestellung}
        artikelAnzahl={{ artikelId, wert: anzahl }}
        anbieter={anbieterListe}
        zahlungsarten={zahlarten}
        onSpeichern={async (e) => { await aendereBestellung(db, bestellung!.bestellung.id, e); await ladeBestellInfo(); }}
        onLoeschen={bestellungLoeschen}
        onNeuerAnbieter={async (n) => { const a = await legeAnbieterAn(db, n); anbieterListe = await ladeAnbieter(db); return a.id; }}
        onNeueZahlungsart={async (n) => { const z = await legeZahlungsartAn(db, n); zahlarten = await ladeZahlungsarten(db); return z.id; }}
        onSchliessen={() => {}}
      />
    {/key}
  {/if}

  <div class="gefahr">
    {#if !frage}
      <button class="btn danger" type="button" onclick={() => (frage = true)}>Artikel löschen …</button>
    {:else}
      <div class="warnbox" role="alert">
        <p>«{artikel.name}» in allen Rubriken löschen? Du kannst es gleich danach rückgängig machen.</p>
        <button class="btn danger" type="button" onclick={() => onLoeschen(artikel)}>Ja, löschen</button>
        <button class="btn zweit" type="button" onclick={() => (frage = false)}>Abbrechen</button>
      </div>
    {/if}
  </div>
</Sheet>

{#if wahl === 'kategorie'}
  <KategorieWahl
    gewaehlt={kategorieId}
    name={name}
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
{:else if wahl === 'foto'}
  <FotoBlatt
    artikelId={artikelId}
    name={artikel.name}
    {fotoRef}
    onSchliessen={() => (wahl = null)}
    onGeaendert={async (r) => {
      fotoRef = r;
      const a = await db.artikel.get(artikelId);
      fotoAnzahl = (a?.fotoRef ? 1 : 0) + (a?.weitereFotos?.length ?? 0);
      stillGespeichert = true;
    }}
  />
{:else if wahl === 'preis'}
  <PreisBlatt
    name={artikel.name}
    {liste}
    preis={preisAnzeige}
    pack={packAnzeige}
    einheitId={einheitId || null}
    onSchliessen={() => (wahl = null)}
    onSpeichern={async (p, pk) => {
      await setzePreis(db, artikelId, listeId, p, pk);
      preisAnzeige = p;
      packAnzeige = pk;
      stillGespeichert = true;
      wahl = null;
    }}
  />
{:else if wahl === 'laeden'}
  <LaedenWahl {bloecke} {gewaehlt} onSchalten={umschalten} onSchliessen={() => (wahl = null)} />
{/if}
