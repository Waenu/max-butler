<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from './Icon.svelte';
  import { db } from '../lib/instanz';
  import {
    aendereKategorie,
    aendereOberkategorie,
    gruppiereKategorien,
    ladeKategorien,
    kategorieText,
    ladeZuletztKategorien,
    legeKategorieAn,
    loescheKategorie,
    merkeKategorie,
    OHNE_KATEGORIE,
    schlageKategorienVor,
    setzeKategorienReihenfolge,
    stelleKategorieWiederHer,
    zaehleKategorieArtikel,
    type KategorieGruppe,
  } from '../lib/kategorien';
  import { zeigeFehlerToast, zeigeToast } from '../lib/toast.svelte';
  import type { Kategorie, Oberkategorie } from '../lib/types';
  import { suchSchluessel } from '../lib/normalisieren';
  import { KATCHIPS_SICHTBAR } from '../lib/variante';
  import { Ziehen } from '../lib/ziehen.svelte';
  import KategorieBearbeiten from './KategorieBearbeiten.svelte';
  import OberBearbeiten from './OberBearbeiten.svelte';
  import Sheet from './Sheet.svelte';

  // Kurzer Tipp wählt aus, 1 Sekunde halten öffnet das Bearbeiten, Ziehen verschiebt innerhalb der Gruppe.
  let {
    gewaehlt,
    name = '',
    onWaehlen,
    onSchliessen,
    onGeloescht,
  }: {
    gewaehlt: string;
    /** Name des Artikels: damit macht die App Vorschläge aus ähnlichen Artikeln. */
    name?: string;
    onWaehlen: (id: string) => void;
    onSchliessen: () => void;
    /** Die gewählte Kategorie wurde gelöscht; `ersatzId` ist «Ohne Kategorie». */
    onGeloescht: (ersatzId: string) => void;
  } = $props();

  let gruppen = $state.raw<KategorieGruppe[]>([]);
  let ober = $state.raw<Oberkategorie[]>([]);
  let vorschlag = $state.raw<string[]>([]);
  let suche = $state('');
  // Offene Gruppen (Oberkategorien). Beim Öffnen ist die Gruppe der gewählten Kategorie offen, sonst die erste.
  let offen = $state.raw<Set<string>>(new Set());
  let bearbeite = $state.raw<null | { kategorie: Kategorie | null; oberId: string; artikel: number }>(null);
  let bearbeiteOber = $state.raw<null | { ober: Oberkategorie; anzahl: number }>(null);
  // Gruppe halten: Name und Farbe bearbeiten. Ein kurzer Tipp klappt auf und zu.
  let gruppenTimer: ReturnType<typeof setTimeout> | undefined;
  let langGehalten = false;
  function gruppeBeginn(g: KategorieGruppe) {
    langGehalten = false;
    clearTimeout(gruppenTimer);
    if (g.ober.id === 'ohne-oberkategorie') return;
    gruppenTimer = setTimeout(() => {
      langGehalten = true;
      navigator.vibrate?.(30);
      bearbeiteOber = { ober: g.ober, anzahl: g.kategorien.length };
    }, 700);
  }
  const gruppeEnde = () => clearTimeout(gruppenTimer);
  async function speichereOber(name: string, farbe: string | null) {
    if (!bearbeiteOber) return;
    await aendereOberkategorie(db, bearbeiteOber.ober.id, { name, farbe });
    bearbeiteOber = null;
    await laden();
  }

  async function laden() {
    const k = await ladeKategorien(db);
    ober = k.ober;
    gruppen = gruppiereKategorien(k.ober, k.kategorien);
    const ohneKat = k.kategorien.find((x) => x.name === OHNE_KATEGORIE)?.id;
    vorschlag = name.trim() ? await schlageKategorienVor(db, name, ohneKat) : [];
    if (!erstesLaden) return;
    erstesLaden = false;
    // Alle Gruppen sind zu. Nur die Gruppe der schon gewählten Kategorie steht offen, damit man sie sieht.
    const mit = gruppen.find((g) => g.kategorien.some((x) => x.id === gewaehlt));
    offen = new Set(mit ? [mit.ober.id] : []);
  }
  let erstesLaden = true;
  onMount(laden);

  function umschaltenGruppe(id: string) {
    const n = new Set(offen);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    offen = n;
  }
  const alleKat = $derived(gruppen.flatMap((g) => g.kategorien.map((k) => ({ k, ober: g.ober.name }))));
  const nachId = $derived(new Map(alleKat.map((x) => [x.k.id, x])));
  const vorschlagListe = $derived(vorschlag.map((id) => nachId.get(id)).filter((x) => !!x) as typeof alleKat);
  const zuletzt = ladeZuletztKategorien();
  const zuletztListe = $derived(zuletzt.map((id) => nachId.get(id)).filter((x) => !!x && !vorschlag.includes(x.k.id)) as typeof alleKat);
  const treffer = $derived.by(() => {
    const q = suchSchluessel(suche);
    return q ? alleKat.filter((x) => suchSchluessel(x.k.name).includes(q) || suchSchluessel(x.ober).includes(q)) : [];
  });
  function waehle(id: string) {
    merkeKategorie(id);
    onWaehlen(id);
  }
  const alleOffen = $derived(gruppen.length > 0 && gruppen.every((g) => offen.has(g.ober.id)));
  function alleUmschalten() {
    offen = alleOffen ? new Set() : new Set(gruppen.map((g) => g.ober.id));
  }

  const alleIds = () => gruppen.flatMap((g) => g.kategorien.map((k) => k.id));
  const z = new Ziehen({
    elemente: '.kwahl .kk[data-id]',
    ids: alleIds,
    onAbsetzen: async (ids) => {
      try {
        for (const g of gruppen) {
          if (g.ober.id === 'ohne-oberkategorie') continue;
          const alt = g.kategorien.map((k) => k.id);
          const neu = ids.filter((id) => alt.includes(id));
          if (neu.join() !== alt.join()) await setzeKategorienReihenfolge(db, g.ober.id, neu);
        }
      } catch (e) {
        zeigeFehlerToast(e instanceof Error ? e.message : 'Verschieben hat nicht geklappt.');
      }
      await laden();
    },
    onHalten: async (id) => {
      const k = gruppen.flatMap((g) => g.kategorien).find((x) => x.id === id) ?? null;
      if (k) bearbeite = { kategorie: k, oberId: k.oberkategorieId ?? '', artikel: await zaehleKategorieArtikel(db, k.id) };
    },
  });

  async function speichern(name: string, farbe: string, oberId: string, zusatz: string) {
    if (!bearbeite) return;
    if (bearbeite.kategorie) await aendereKategorie(db, bearbeite.kategorie.id, { name, farbe, oberkategorieId: oberId, zusatz });
    else {
      const neu = await legeKategorieAn(db, name, oberId, farbe);
      await aendereKategorie(db, neu.id, { zusatz });
    }
    bearbeite = null;
    await laden();
  }

  async function loeschen() {
    const k = bearbeite?.kategorie;
    if (!k) return;
    const betroffen = await loescheKategorie(db, k.id);
    bearbeite = null;
    await laden();
    const ohne = gruppen.flatMap((g) => g.kategorien).find((x) => x.name === OHNE_KATEGORIE);
    if (gewaehlt === k.id && ohne) onGeloescht(ohne.id);
    zeigeToast(`«${k.name}» gelöscht`, async () => {
      try {
        await stelleKategorieWiederHer(db, k.id, betroffen);
        if (gewaehlt === k.id || ohne?.id === gewaehlt) onGeloescht(k.id);
      } catch (e) {
        zeigeFehlerToast(e instanceof Error ? e.message : 'Wiederherstellen hat nicht geklappt.');
      }
      await laden();
    });
  }
</script>

<Sheet titel="Kategorie wählen" {onSchliessen}>
  <input id="katsuche" class="field" type="search" placeholder="Kategorie suchen" autocomplete="off" aria-label="Kategorie suchen" bind:value={suche} />
  {#if suche.trim()}
    <div class="kchips" role="listbox" aria-label="Treffer">
      {#each treffer as x (x.k.id)}
        <button type="button" class="kchip" class:an={gewaehlt === x.k.id} onclick={() => waehle(x.k.id)}><i class="dot" style="--ch:{x.k.farbe}"></i><span class="kn">{kategorieText(x.k)}</span><small>{x.ober}</small></button>
      {:else}
        <p class="muted" style="margin:6px 0">Keine Kategorie gefunden.</p>
      {/each}
    </div>
  {:else}
    {#if vorschlagListe.length}
      <p class="klbl">Vorschlag (ähnliche Artikel)</p>
      <div class="kchips" id="katvorschlag">
        {#each vorschlagListe as x (x.k.id)}
          <button type="button" class="kchip vor" class:an={gewaehlt === x.k.id} onclick={() => waehle(x.k.id)}><i class="dot" style="--ch:{x.k.farbe}"></i><span class="kn">{kategorieText(x.k)}</span>{#if KATCHIPS_SICHTBAR}<small>{x.ober}</small>{/if}</button>
        {/each}
      </div>
    {/if}
    {#if zuletztListe.length}
      <p class="klbl">Zuletzt benutzt</p>
      <div class="kchips" id="katzuletzt">
        {#each zuletztListe as x (x.k.id)}
          <button type="button" class="kchip" class:an={gewaehlt === x.k.id} onclick={() => waehle(x.k.id)}><i class="dot" style="--ch:{x.k.farbe}"></i><span class="kn">{kategorieText(x.k)}</span>{#if KATCHIPS_SICHTBAR}<small>{x.ober}</small>{/if}</button>
        {/each}
      </div>
    {/if}
    <p class="muted">Tippen wählt aus. 1 Sekunde halten: bearbeiten oder verschieben, bei einer Gruppe: Name und Farbe.</p>
    <div class="alleleiste"><button type="button" class="alle" onclick={alleUmschalten}>{alleOffen ? 'Alle zuklappen' : 'Alle aufklappen'}</button></div>
  {/if}
  <div class="kwahl" class:aus={!!suche.trim()}>
    {#each gruppen as g (g.ober.id)}
      {@const istOffen = offen.has(g.ober.id)}
      <button type="button" class="kgkopf" aria-expanded={istOffen} onclick={() => { if (langGehalten) { langGehalten = false; return; } umschaltenGruppe(g.ober.id); }} onpointerdown={() => gruppeBeginn(g)} onpointerup={gruppeEnde} onpointerleave={gruppeEnde} onpointercancel={gruppeEnde} oncontextmenu={(e) => e.preventDefault()}>
        <span class="chev" class:zu={!istOffen}><Icon name="chevron" size={18} /></span>
        {#if g.ober.farbe}<i class="dot" style="--ch:{g.ober.farbe}"></i>{/if}<span class="kgname">{g.ober.name}</span>
        <span class="cn">{g.kategorien.length}</span>
      </button>
      {#if istOffen}
      <div class="kgrid" class:chips={KATCHIPS_SICHTBAR}>
        {#each g.kategorien as k (k.id)}
          <button
            class="kk"
            class:gehoben={z.gehobenId === k.id}
            data-id={k.id}
            data-gruppe={g.ober.id}
            style="--ch:{k.farbe};{z.stil(k.id)}"
            aria-pressed={gewaehlt === k.id}
            onclick={() => z.klick(() => waehle(k.id))}
            onpointerdown={(e) => z.beginn(e, k.id)}
            onpointermove={z.bewegen}
            onpointerup={z.ende}
            onpointercancel={z.abbruch}
            onpointerleave={z.verlassen}
            oncontextmenu={(e) => e.preventDefault()}
          >
            <span class="kt"><i class="dot" style="--ch:{k.farbe}"></i>{KATCHIPS_SICHTBAR ? kategorieText(k) : k.name}</span>
          </button>
        {/each}
        {#if z.gehobenId && g.kategorien.some((k) => k.id === z.gehobenId)}
          <div class="kk platzhalter" style="order:{z.platz(z.gehobenId)}" aria-hidden="true"></div>
        {/if}
        {#if g.ober.id !== 'ohne-oberkategorie' && g.ober.name !== 'Sonstiges'}
          <button class="kk neu" style="order:1000" onclick={() => (bearbeite = { kategorie: null, oberId: g.ober.id, artikel: 0 })}>+ Neue Kategorie</button>
        {/if}
      </div>
      {/if}
    {/each}
  </div>
</Sheet>

{#if bearbeiteOber}
  <OberBearbeiten ober={bearbeiteOber.ober} anzahl={bearbeiteOber.anzahl} onSchliessen={() => (bearbeiteOber = null)} onSpeichern={speichereOber} />
{/if}

{#if bearbeite}
  <KategorieBearbeiten
    kategorie={bearbeite.kategorie}
    oberId={bearbeite.oberId}
    {ober}
    artikelAnzahl={bearbeite.artikel}
    onSchliessen={() => (bearbeite = null)}
    onSpeichern={speichern}
    onLoeschen={loeschen}
  />
{/if}

<style>
  .klbl { margin: 10px 0 4px; font-size: 0.78rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
  .kchips { display: flex; flex-wrap: wrap; gap: 6px; }
  .kchip { font-size: 0.9rem; padding: 10px 14px; border-radius: 12px; background: var(--surface2); border: 2px solid transparent; font-weight: 600; }
  .kchip.an { border-color: var(--accent); }
  .kchip.vor { border-color: var(--line); }
  .kchip small { grid-column: 2; font-weight: 400; color: var(--muted); font-size: 0.78rem; line-height: 1.1; }
  .kchip { display: grid; grid-template-columns: auto 1fr; column-gap: 8px; align-items: center; text-align: left; }
  .kchip .dot { width: 12px; height: 12px; margin: 0; }
  .kwahl.aus { display: none; }
  /* Testversion: Kategorien als Felder, mehrere nebeneinander */
  .kgrid.chips { display: flex; flex-direction: row; flex-wrap: wrap; gap: 6px; padding: 4px 0 10px; }
  .kgrid.chips :global(.kk) { width: auto; min-width: 0; min-height: 0; max-width: 100%; padding: 8px 12px; font-size: 0.85rem; border-radius: 12px; border: 2px solid transparent; flex-direction: row; align-items: center; }
  .kgrid.chips :global(.kk .kt) { white-space: normal; }
  .kgrid.chips :global(.kk[aria-pressed='true']) { border-color: var(--accent); }
  .kgrid.chips :global(.kk[aria-pressed='true']::after) { content: none; }
  .kgrid.chips :global(.kk.neu) { border: 2px dashed var(--line); }
</style>
