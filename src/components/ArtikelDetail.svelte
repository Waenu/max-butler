<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { ladeVorkommen, setzePreis, speichereArtikel, type ArtikelAenderung } from '../lib/artikel';
  import { db } from '../lib/instanz';
  import { ladeKategorien } from '../lib/kategorien';
  import { ladeListen } from '../lib/listen';
  import { ladeRubriken } from '../lib/rubriken';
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
  let preisAnzeige = $state<number | null>(untrack(() => preis));
  let geladen = $state(false);

  type Stand = { name: string; anzahl: number | null; einheitId: string; kategorieId: string; prioritaet: number; notiz: string; gewaehlt: string[] };
  const stand = (): Stand => ({ name, anzahl, einheitId, kategorieId, prioritaet, notiz, gewaehlt: [...gewaehlt].sort() });
  let anfang: Stand | null = null;
  let stillGespeichert = false;
  const geaendert = () => !!anfang && JSON.stringify(stand()) !== JSON.stringify(anfang);

  async function ladeKat() {
    kategorien = (await ladeKategorien(db)).kategorien;
  }

  onMount(async () => {
    await ladeKat();
    const alle = await ladeRubriken(db);
    const g = await Promise.all(alle.map(async (r) => ({ rubrik: r, listen: await ladeListen(db, r.id) })));
    bloecke = g.filter((b) => b.listen.length > 0).sort((a, b) => Number(b.rubrik.id === rubrik.id) - Number(a.rubrik.id === rubrik.id));
    einheiten = (await db.einheiten.toArray()).filter((e) => e.geloeschtAm === null).sort((a, b) => a.name.localeCompare(b.name, 'de-CH'));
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

<Sheet titel="Artikel" onSchliessen={schliessen}>
  <form class="form" onsubmit={formAbsenden}>
    <label class="lbl2" for="detname">Name</label>
    <input id="detname" class="field" bind:value={name} autocapitalize="sentences" autocomplete="off" />

    <div class="two">
      <div>
        <label class="lbl2" for="detanzahl">Anzahl in {rubrik.name}</label>
        <input id="detanzahl" class="field" type="number" min="0" step="any" bind:value={anzahl} />
      </div>
      <div>
        <label class="lbl2" for="deteinheit">Einheit</label>
        <select id="deteinheit" class="field" bind:value={einheitId}>
          <option value="">keine</option>
          {#each einheiten as e (e.id)}<option value={e.id}>{e.name}</option>{/each}
        </select>
      </div>
    </div>

    <p class="lbl2">Priorität</p>
    <div class="sterne" role="group" aria-label="Priorität">
      {#each [1, 2, 3, 4, 5] as n (n)}
        <button type="button" class="stern" class:an={prioritaet >= n} aria-label="{n} {n === 1 ? 'Stern' : 'Sterne'}" aria-pressed={prioritaet >= n} onclick={() => (prioritaet = stern(n))}>★</button>
      {/each}
    </div>

    <p class="lbl2">Kategorie</p>
    <button type="button" class="wahlzeile" id="katbutton" onclick={() => (wahl = 'kategorie')}>
      <i class="dot" style="--ch:{kategorie?.farbe ?? '200'}"></i>
      <span class="wm"><span class="wv">{kategorie?.name ?? 'Bitte wählen'}</span></span>
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    <p class="lbl2">Läden</p>
    <button type="button" class="wahlzeile" id="laedenbutton" onclick={() => (wahl = 'laeden')}>
      <span class="wm"><span class="wv">{laedenText}</span></span>
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>
    {#if entfernt.length}<p class="muted">Ohne Auswahl in «{rubrik.name}» verschwindet der Artikel dort.</p>{/if}

    {#if anzeige.fotos}
      <p class="lbl2">Foto</p>
      <button type="button" class="wahlzeile" id="fotobutton" onclick={() => (wahl = 'foto')}>
        {#if fotoRef}<FotoBild ref={fotoRef} groesse={40} alt="" />{/if}
        <span class="wm"><span class="wv">{fotoRef ? 'Foto ansehen oder ändern' : 'Kein Foto'}</span></span>
        <span class="pfeil"><Icon name="back" size={18} /></span>
      </button>
    {/if}

    <p class="lbl2">Preis in {liste.name}</p>
    <button type="button" class="wahlzeile" id="preisbutton" onclick={() => (wahl = 'preis')}>
      <span class="wm"><span class="wv">{preisAnzeige === null ? 'Kein Preis' : `${preisAnzeige.toFixed(2)} CHF`}</span></span>
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    <label class="lbl2" for="detnotiz">Notiz</label>
    <textarea id="detnotiz" class="field" rows="3" bind:value={notiz} placeholder="z.B. Marke, Grösse, Hinweis"></textarea>

    {#if fehler}
      <p class="fehler" role="alert">{fehler}</p>
      <button class="btn zweit" type="button" onclick={onSchliessen}>Änderungen verwerfen</button>
    {/if}
    <button class="btn" type="submit" disabled={laeuft}>Fertig</button>
  </form>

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
      stillGespeichert = true;
    }}
  />
{:else if wahl === 'preis'}
  <PreisBlatt
    name={artikel.name}
    {liste}
    preis={preisAnzeige}
    einheitId={einheitId || null}
    onSchliessen={() => (wahl = null)}
    onSpeichern={async (p) => {
      await setzePreis(db, artikelId, listeId, p);
      preisAnzeige = p;
      stillGespeichert = true;
      wahl = null;
    }}
  />
{:else if wahl === 'laeden'}
  <LaedenWahl {bloecke} {gewaehlt} onSchalten={umschalten} onSchliessen={() => (wahl = null)} />
{/if}
