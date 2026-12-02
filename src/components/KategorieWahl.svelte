<script lang="ts">
  import { farbStil } from '../lib/farben';
  import { onMount } from 'svelte';
  import Icon from './Icon.svelte';
  import { db } from '../lib/instanz';
  import {
    aendereKategorie,
    gruppiereKategorien,
    ladeKategorieBeispiele,
    ladeKategorien,
    legeKategorieAn,
    loescheKategorie,
    OHNE_KATEGORIE,
    setzeKategorienReihenfolge,
    stelleKategorieWiederHer,
    zaehleKategorieArtikel,
    type KategorieGruppe,
  } from '../lib/kategorien';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { Kategorie, Oberkategorie } from '../lib/types';
  import { Ziehen } from '../lib/ziehen.svelte';
  import KategorieBearbeiten from './KategorieBearbeiten.svelte';
  import Sheet from './Sheet.svelte';

  // Kurzer Tipp wählt aus, 1 Sekunde halten öffnet das Bearbeiten, Ziehen verschiebt innerhalb der Gruppe.
  let {
    gewaehlt,
    onWaehlen,
    onSchliessen,
    onGeloescht,
  }: {
    gewaehlt: string;
    onWaehlen: (id: string) => void;
    onSchliessen: () => void;
    /** Die gewählte Kategorie wurde gelöscht; `ersatzId` ist «Ohne Kategorie». */
    onGeloescht: (ersatzId: string) => void;
  } = $props();

  let gruppen = $state.raw<KategorieGruppe[]>([]);
  let ober = $state.raw<Oberkategorie[]>([]);
  let beispiele = $state.raw<Map<string, string[]>>(new Map());
  // Offene Gruppen (Oberkategorien). Beim Öffnen ist die Gruppe der gewählten Kategorie offen, sonst die erste.
  let offen = $state.raw<Set<string>>(new Set());
  let bearbeite = $state.raw<null | { kategorie: Kategorie | null; oberId: string; artikel: number }>(null);

  async function laden() {
    const k = await ladeKategorien(db);
    const b = await ladeKategorieBeispiele(db, 3);
    ober = k.ober;
    beispiele = b;
    gruppen = gruppiereKategorien(k.ober, k.kategorien);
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
        zeigeToast(e instanceof Error ? e.message : 'Verschieben hat nicht geklappt.');
      }
      await laden();
    },
    onHalten: async (id) => {
      const k = gruppen.flatMap((g) => g.kategorien).find((x) => x.id === id) ?? null;
      if (k) bearbeite = { kategorie: k, oberId: k.oberkategorieId ?? '', artikel: await zaehleKategorieArtikel(db, k.id) };
    },
  });

  async function speichern(name: string, farbe: string, oberId: string) {
    if (!bearbeite) return;
    if (bearbeite.kategorie) await aendereKategorie(db, bearbeite.kategorie.id, { name, farbe, oberkategorieId: oberId });
    else await legeKategorieAn(db, name, oberId, farbe);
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
        zeigeToast(e instanceof Error ? e.message : 'Wiederherstellen hat nicht geklappt.');
      }
      await laden();
    });
  }
</script>

<Sheet titel="Kategorie wählen" {onSchliessen}>
  <p class="muted">Tippen wählt aus. 1 Sekunde halten: bearbeiten oder verschieben.</p>
  <div class="alleleiste"><button type="button" class="alle" onclick={alleUmschalten}>{alleOffen ? 'Alle zuklappen' : 'Alle aufklappen'}</button></div>
  <div class="kwahl">
    {#each gruppen as g (g.ober.id)}
      {@const istOffen = offen.has(g.ober.id)}
      <button type="button" class="kgkopf" aria-expanded={istOffen} onclick={() => umschaltenGruppe(g.ober.id)}>
        <span class="chev" class:zu={!istOffen}><Icon name="chevron" size={18} /></span>
        <span class="kgname">{g.ober.name}</span>
        <span class="cn">{g.kategorien.length}</span>
      </button>
      {#if istOffen}
      <div class="kgrid">
        {#each g.kategorien as k (k.id)}
          {@const bsp = beispiele.get(k.id) ?? []}
          <button
            class="kk"
            class:gehoben={z.gehobenId === k.id}
            data-id={k.id}
            data-gruppe={g.ober.id}
            style="{farbStil(k.farbe, 'ch')};{z.stil(k.id)}"
            aria-pressed={gewaehlt === k.id}
            onclick={() => z.klick(() => onWaehlen(k.id))}
            onpointerdown={(e) => z.beginn(e, k.id)}
            onpointermove={z.bewegen}
            onpointerup={z.ende}
            onpointercancel={z.abbruch}
            onpointerleave={z.verlassen}
            oncontextmenu={(e) => e.preventDefault()}
          >
            <span class="kt"><i class="dot" style="--ch:{k.farbe}"></i>{k.name}</span>
            {#if bsp.length}<span class="kb">{bsp.join(', ')}, …</span>{/if}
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
