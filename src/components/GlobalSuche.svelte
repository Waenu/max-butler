<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { ladeSuchArtikel, ladeVorkommen, vergleichePreise, type SuchEintrag, type Vorkommen } from '../lib/artikel';
  import { db } from '../lib/instanz';
  import { normalisiereName, suchSchluessel } from '../lib/normalisieren';
  import { warenkorbName } from '../lib/rubriken';
  import { entferneWort, kannNeuAnlegen, notizAusschnitt, sucheArtikel, waehleWortChips, wortSchluessel, suchWoerter } from '../lib/suche';
  import WortChips from './WortChips.svelte';
  import CsvExport from './CsvExport.svelte';
  import WortErsetzen from './WortErsetzen.svelte';
  import Icon from './Icon.svelte';
  import type { Liste } from '../lib/types';
  import Markiert from './Markiert.svelte';
  import { ladenWebsite } from '../lib/abosIcon';
  import AboIcon from './AboIcon.svelte';
  import Sheet from './Sheet.svelte';

  /** Tipp neben den Laden-Namen: der günstigste Laden, sonst der erste. */
  const bester = (v: { listen: Liste[] }, guenstig: Set<string>): Liste | null => v.listen.find((l) => guenstig.has(l.id)) ?? v.listen[0] ?? null;

  let { onSchliessen, onOeffne, onNeu, onVariante = undefined, waehlen = undefined, start = '', rubrikId = undefined }: { onSchliessen: () => void; onOeffne: (rubrikId: string, liste: Liste | null, artikelId: string) => void; onNeu: (name: string) => void; /** Neue Variante eines gefundenen Artikels anlegen (Vorlage). */ onVariante?: (artikelId: string) => void; /** Wählmodus (Bestellung): Tipp auf «Zur Bestellung» liefert den Artikel. */ /** Nur Artikel dieser Rubrik durchsuchen (mit der Wahl «Überall»). */ rubrikId?: string; /** Vorgegebener Suchtext (zum Beispiel der Artikel eines gescannten Codes). */ start?: string; waehlen?: (artikelId: string, name: string) => void } = $props();

  let alle = $state.raw<SuchEintrag[]>([]);
  let vorkommen = $state.raw<Map<string, Vorkommen[]>>(new Map());
  let eingabe = $state(untrack(() => start));
  let einheiten = $state.raw<Map<string, { name: string; art: 'gewicht' | 'volumen' | 'laenge' | 'stueck' | 'sonstige'; faktor: number }>>(new Map());
  let csvOffen = $state(false);
  let feld: HTMLInputElement | undefined = $state();

  onMount(async () => {
    alle = await ladeSuchArtikel(db);
    einheiten = new Map((await db.einheiten.toArray()).filter((e) => e.geloeschtAm === null).map((e) => [e.id, { name: e.name, art: e.art, faktor: e.faktor }]));
    const pos = (await db.bestellPositionen.toArray()).filter((p) => p.geloeschtAm === null && p.text);
    const gesehen = new Set<string>();
    frueher = pos.map((p) => (p.text ?? '').trim()).filter((x) => {
      const k = suchSchluessel(x);
      if (!k || gesehen.has(k)) return false;
      gesehen.add(k);
      return true;
    });
    feld?.focus();
  });
  let frueher = $state.raw<string[]>([]);

  // Aus einer Rubrik gestartet: zuerst nur deren Artikel (in allen Läden der Rubrik), mit der Wahl «Überall».
  let nurRubrik = $state(true);
  let rubrikName = $state('');
  let rubrikArtikel = $state.raw<Set<string> | null>(null);
  const imBereich = $derived(rubrikId && nurRubrik && rubrikArtikel ? alle.filter((a) => rubrikArtikel!.has(a.id)) : alle);
  onMount(async () => {
    if (!rubrikId) return;
    rubrikName = (await db.rubriken.get(rubrikId))?.name ?? '';
    rubrikArtikel = new Set((await db.artikelRubriken.where('rubrikId').equals(rubrikId).toArray()).filter((z) => z.geloeschtAm === null).map((z) => z.artikelId));
  });
  const treffer = $derived(sucheArtikel(imBereich, eingabe, 30));
  const verborgenTreffer = $derived(treffer.filter((t) => (vorkommen.get(t.artikel.id) ?? []).some((v) => v.zeile.verborgen)).length);
  // Chips aus allen Treffern (nicht nur den 30 gezeigten); ein Tipp hängt das Wort an die Eingabe an.
  const chips = $derived(eingabe.trim() ? waehleWortChips(sucheArtikel(imBereich, eingabe, 100000).map((t) => t.artikel.name), eingabe) : []);
  // Per Chip gewählte Wörter; aktiv bleiben nur die, die noch in der Eingabe stehen.
  let ersetzenOffen = $state(false);
  let gewaehlteWoerter = $state<string[]>([]);
  const aktivWoerter = $derived(gewaehlteWoerter.filter((w) => suchWoerter(eingabe).includes(wortSchluessel(w))));
  const wortWaehlen = (w: string) => {
    gewaehlteWoerter = [...gewaehlteWoerter.filter((x) => wortSchluessel(x) !== wortSchluessel(w)), w];
    eingabe = `${eingabe.trim()} ${w} `;
    feld?.focus();
  };
  const wortEntfernen = (w: string) => {
    eingabe = entferneWort(eingabe, w);
    gewaehlteWoerter = gewaehlteWoerter.filter((x) => wortSchluessel(x) !== wortSchluessel(w));
    feld?.focus();
  };
  const neuMoeglich = $derived(kannNeuAnlegen(alle, eingabe));
  const sauber = $derived(normalisiereName(eingabe));
  /** Früher bestellte Texte (ohne Artikel), die zur Eingabe passen. */
  const frueheTreffer = $derived.by(() => {
    const k = suchSchluessel(eingabe);
    if (k.length < 2) return [];
    const bekannt = new Set(alle.map((a) => suchSchluessel(a.name)));
    return frueher.filter((x) => suchSchluessel(x).includes(k) && !bekannt.has(suchSchluessel(x))).slice(0, 5);
  });

  // Für die sichtbaren Treffer nachladen, wo der Artikel überall steht.
  $effect(() => {
    const ids = treffer.map((t) => t.artikel.id);
    let aktuell = true;
    (async () => {
      const m = new Map<string, Vorkommen[]>();
      for (const id of ids) m.set(id, await ladeVorkommen(db, id));
      if (aktuell) vorkommen = m;
    })();
    return () => {
      aktuell = false;
    };
  });
</script>

<Sheet titel={waehlen ? 'Weiterer Artikel' : 'Suche überall'} {onSchliessen}>
  <input bind:this={feld} class="field" type="search" placeholder="Artikel in allen Rubriken suchen" autocomplete="off" aria-label="Suche überall" bind:value={eingabe} />

  {#if rubrikId}
    <div class="bereichwahl" role="group" aria-label="Suchbereich">
      <button type="button" class="wchip" class:an={nurRubrik} aria-pressed={nurRubrik} onclick={() => (nurRubrik = true)}>Nur in {rubrikName || 'dieser Rubrik'}</button>
      <button type="button" class="wchip" class:an={!nurRubrik} aria-pressed={!nurRubrik} onclick={() => (nurRubrik = false)}>Überall</button>
    </div>
  {/if}
  <WortChips {chips} aktiv={aktivWoerter} onWahl={wortWaehlen} onEntfernen={wortEntfernen} onErsetzen={() => (ersetzenOffen = true)} />
  {#if !eingabe.trim()}
    <p class="muted">Tippe los. Du siehst sofort, in welcher Rubrik und in welchem Laden der Artikel steht.</p>
  {:else if treffer.length === 0}
    <p class="muted">Keine Treffer.</p>
    {#if frueheTreffer.length}<div class="vorschlaege" aria-label="Früher bestellt">{#each frueheTreffer as f (f)}<button class="addrow" onclick={() => onNeu(normalisiereName(f))}><Icon name="plus" />{f} <small class="muted">früher bestellt</small></button>{/each}</div>{/if}
    {#if neuMoeglich}<button class="addrow" onclick={() => onNeu(sauber)}><Icon name="plus" />«{sauber}» hinzufügen</button>{/if}
  {:else}
    <button id="treffercsv" class="btn export klein" onclick={() => (csvOffen = true)}>Treffer exportieren (CSV)</button>
    {#if verborgenTreffer > 0}<p class="muted" id="verborgentreffer">{treffer.length} {treffer.length === 1 ? 'Treffer' : 'Treffer'}, davon {verborgenTreffer} verborgen</p>{/if}
    {#each treffer as t (t.artikel.id)}
      {@const alle = (vorkommen.get(t.artikel.id) ?? []).filter((v) => !(rubrikId && nurRubrik) || v.rubrik.id === rubrikId)}
      {@const vgl = vergleichePreise(alle, einheiten)}
      {@const guenstig = vgl.guenstig}
      <div class="res gsres">
        <div class="rmain">
          <div class="rname"><Markiert text={t.artikel.name} suche={eingabe} /></div>
          {#if t.art === 'notiz'}<div class="muted notizfund" style="font-size:0.85rem">in der Notiz: {notizAusschnitt(t.artikel.notiz, eingabe)}</div>{/if}
          {#if waehlen}<button type="button" class="btn zweit wahlbtn" onclick={() => waehlen(t.artikel.id, t.artikel.name)}>Zur Bestellung hinzufügen</button>{/if}
          {#if onVariante && !waehlen}<button type="button" class="mini varbtn gsvar" aria-label="Neue Variante von {t.artikel.name}" onclick={() => onVariante(t.artikel.id)}>Neue Variante</button>{/if}
          {#each alle as v (v.rubrik.id)}
            <div class="vk" role="button" tabindex="0" onclick={() => onOeffne(v.rubrik.id, bester(v, guenstig), t.artikel.id)} onkeydown={(ev) => { if (ev.key === 'Enter') onOeffne(v.rubrik.id, bester(v, guenstig), t.artikel.id); }}>
              <b>{v.rubrik.name}</b> · {v.zeile.status === 'benoetigt' ? v.rubrik.bezeichnungBenoetigt : v.zeile.status === 'imWarenkorb' ? warenkorbName(v.rubrik) : v.rubrik.bezeichnungVorhanden}{#if v.zeile.verborgen}<span class="verborgen"> (verborgen)</span>{/if}{#if v.listen.length}{' · '}{#each v.listen as l, i (l.id)}{#if i > 0}{', '}{/if}<span class="vladen" role="button" tabindex="0" class:guenstig={guenstig.has(l.id)} title={guenstig.has(l.id) ? 'günstigster Preis' : '' + l.name + ' öffnen'} onclick={(ev) => { ev.stopPropagation(); onOeffne(v.rubrik.id, l, t.artikel.id); }} onkeydown={(ev) => { if (ev.key === 'Enter') { ev.stopPropagation(); onOeffne(v.rubrik.id, l, t.artikel.id); } }}><AboIcon name={l.name} website={ladenWebsite(l)} farbton={l.farbe ?? null} groesse={18} />{l.name}{#if v.preise[l.id] != null}{' '}{v.preise[l.id]!.toFixed(2)}{#if vgl.grundpreise.get(l.id)}<small class="gp">{' · '}{vgl.grundpreise.get(l.id)!.wert.toFixed(2)} {vgl.grundpreise.get(l.id)!.basis}</small>{/if}{/if}</span>{/each}{/if}
            </div>
          {/each}
        </div>
      </div>
    {/each}
    {#if frueheTreffer.length}<div class="vorschlaege" aria-label="Früher bestellt">{#each frueheTreffer as f (f)}<button class="addrow" onclick={() => onNeu(normalisiereName(f))}><Icon name="plus" />{f} <small class="muted">früher bestellt</small></button>{/each}</div>{/if}
    {#if neuMoeglich}<button class="addrow" onclick={() => onNeu(sauber)}><Icon name="plus" />«{sauber}» hinzufügen</button>{/if}
  {/if}
</Sheet>

{#if ersetzenOffen}
  <WortErsetzen
    namen={sucheArtikel(imBereich, eingabe, 100000).map((t) => t.artikel.name)}
    onSchliessen={() => (ersetzenOffen = false)}
    onFertig={async () => {
      alle = await ladeSuchArtikel(db);
    }}
  />
{/if}

{#if csvOffen}
  <CsvExport onSchliessen={() => (csvOffen = false)} trefferIds={treffer.map((t) => t.artikel.id)} suchtext={eingabe} />
{/if}
