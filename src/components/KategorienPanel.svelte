<script lang="ts">
  import { onMount } from 'svelte';
  import { db } from '../lib/instanz';
  import {
    aendereKategorie,
    aendereOberkategorie,
    gruppiereKategorien,
    kategorieText,
    ladeKategorien,
    legeKategorieAn,
    legeOberkategorieAn,
    loescheKategorie,
    loescheOberkategorie,
    OHNE_KATEGORIE,
    schlageGruppenfarbenVor,
    setzeKategorienReihenfolge,
    setzeOberReihenfolge,
    stelleKategorieWiederHer,
    zaehleKategorieArtikel,
    type KategorieGruppe,
  } from '../lib/kategorien';
  import { zeigeFehlerToast, zeigeToast } from '../lib/toast.svelte';
  import type { Kategorie, Oberkategorie } from '../lib/types';
  import Icon from './Icon.svelte';
  import KategorieBearbeiten from './KategorieBearbeiten.svelte';
  import OberBearbeiten from './OberBearbeiten.svelte';

  // Kategorien und Gruppen verwalten: bearbeiten, anordnen (Pfeile), neu anlegen, löschen.
  let gruppen = $state.raw<KategorieGruppe[]>([]);
  let ober = $state.raw<Oberkategorie[]>([]);
  let artikelProKat = $state.raw<Map<string, number>>(new Map());
  let ohneArtikel = $state(0);
  let offen = $state.raw<Set<string>>(new Set());
  let bearbeite = $state.raw<null | { kategorie: Kategorie | null; oberId: string; artikel: number }>(null);
  let bearbeiteOber = $state.raw<null | { ober: Oberkategorie | null; anzahl: number }>(null);

  async function laden() {
    const k = await ladeKategorien(db);
    ober = k.ober;
    // Auch leere Gruppen zeigen (sonst lässt sich eine neue Gruppe nicht füllen oder löschen).
    const mit = gruppiereKategorien(k.ober, k.kategorien);
    gruppen = [...k.ober.map((o) => mit.find((g) => g.ober.id === o.id) ?? { ober: o, kategorien: [] }), ...mit.filter((g) => !k.ober.some((o) => o.id === g.ober.id))];
    const m = new Map<string, number>();
    for (const a of await db.artikel.toArray()) if (a.geloeschtAm === null) m.set(a.kategorieId, (m.get(a.kategorieId) ?? 0) + 1);
    artikelProKat = m;
    const ohne = k.kategorien.find((x) => x.name === OHNE_KATEGORIE);
    ohneArtikel = ohne ? (m.get(ohne.id) ?? 0) : 0;
  }
  onMount(laden);

  const anzahlKat = $derived(gruppen.reduce((n, g) => n + g.kategorien.length, 0));
  const eigeneGruppen = (g: KategorieGruppe) => g.ober.id !== 'ohne-oberkategorie' && g.ober.name !== 'Sonstiges';
  function umschalten(id: string) {
    const n = new Set(offen);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    offen = n;
  }

  async function schiebeGruppe(i: number, richtung: -1 | 1) {
    const ids = gruppen.filter(eigeneGruppen).map((g) => g.ober.id);
    const j = i + richtung;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    try {
      await setzeOberReihenfolge(db, ids);
    } catch (e) {
      zeigeFehlerToast(e instanceof Error ? e.message : 'Verschieben hat nicht geklappt.');
    }
    await laden();
  }
  async function schiebeKategorie(g: KategorieGruppe, i: number, richtung: -1 | 1) {
    const ids = g.kategorien.map((k) => k.id);
    const j = i + richtung;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    try {
      await setzeKategorienReihenfolge(db, g.ober.id, ids);
    } catch (e) {
      zeigeFehlerToast(e instanceof Error ? e.message : 'Verschieben hat nicht geklappt.');
    }
    await laden();
  }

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
    zeigeToast(`«${k.name}» gelöscht`, async () => {
      try {
        await stelleKategorieWiederHer(db, k.id, betroffen);
      } catch (e) {
        zeigeFehlerToast(e instanceof Error ? e.message : 'Wiederherstellen hat nicht geklappt.');
      }
      await laden();
    });
  }
  async function speichereOber(name: string, farbe: string | null) {
    if (!bearbeiteOber) return;
    if (bearbeiteOber.ober) await aendereOberkategorie(db, bearbeiteOber.ober.id, { name, farbe });
    else await legeOberkategorieAn(db, name, farbe);
    bearbeiteOber = null;
    await laden();
  }
  // «Gruppenfarben vorschlagen»: nur für Gruppen ohne Farbe; die Kategorien übernehmen sie.
  const ohneFarbe = $derived(gruppen.filter((g) => eigeneGruppen(g) || g.ober.name === 'Sonstiges').filter((g) => !g.ober.farbe && g.ober.id !== 'ohne-oberkategorie').length);
  let vorschlagFrage = $state(false);
  async function farbenVorschlagen() {
    vorschlagFrage = false;
    const n = await schlageGruppenfarbenVor(db);
    await laden();
    zeigeToast(`${n} ${n === 1 ? 'Gruppe' : 'Gruppen'} gefärbt`);
  }
  async function loescheGruppe() {
    const o = bearbeiteOber?.ober;
    if (!o) return;
    try {
      await loescheOberkategorie(db, o.id);
      bearbeiteOber = null;
      await laden();
    } catch (e) {
      zeigeFehlerToast(e instanceof Error ? e.message : 'Löschen hat nicht geklappt.');
    }
  }
</script>

<p class="muted" style="margin-top:0" id="katzaehler">{anzahlKat} {anzahlKat === 1 ? 'Kategorie' : 'Kategorien'} in {gruppen.length} {gruppen.length === 1 ? 'Gruppe' : 'Gruppen'}{ohneArtikel > 0 ? `, ${ohneArtikel} ${ohneArtikel === 1 ? 'Artikel hat' : 'Artikel haben'} keine Kategorie` : ''}. Tippen bearbeitet, die Pfeile ordnen an.</p>

<div class="katpanel">
  {#each gruppen as g, gi (g.ober.id)}
    {@const istOffen = offen.has(g.ober.id)}
    {@const eigIdx = gruppen.filter(eigeneGruppen).findIndex((x) => x.ober.id === g.ober.id)}
    <div class="kpgruppe">
      <button type="button" class="kpkopf" aria-expanded={istOffen} onclick={() => umschalten(g.ober.id)}>
        <span class="chev" class:zu={!istOffen}><Icon name="chevron" size={18} /></span>
        {#if g.ober.farbe}<i class="dot" style="--ch:{g.ober.farbe}"></i>{/if}
        <span class="kgname">{g.ober.name}</span>
        <span class="cn">{g.kategorien.length}</span>
      </button>
      {#if eigeneGruppen(g)}
        <div class="kpwerk">
          <button type="button" class="kpknopf" aria-label="Gruppe {g.ober.name} nach oben" disabled={eigIdx <= 0} onclick={() => schiebeGruppe(eigIdx, -1)}>▲</button>
          <button type="button" class="kpknopf" aria-label="Gruppe {g.ober.name} nach unten" disabled={eigIdx >= gruppen.filter(eigeneGruppen).length - 1} onclick={() => schiebeGruppe(eigIdx, 1)}>▼</button>
          <button type="button" class="kpknopf" aria-label="Gruppe {g.ober.name} bearbeiten" onclick={() => (bearbeiteOber = { ober: g.ober, anzahl: g.kategorien.length })}>✎</button>
        </div>
      {/if}
    </div>
    {#if istOffen}
      <div class="kpliste">
        {#each g.kategorien as k, i (k.id)}
          <div class="kpzeile">
            <button type="button" class="kpname" onclick={async () => (bearbeite = { kategorie: k, oberId: k.oberkategorieId ?? '', artikel: await zaehleKategorieArtikel(db, k.id) })}>
              <i class="dot" style="--ch:{k.farbe}"></i><span>{kategorieText(k)}</span><small>{artikelProKat.get(k.id) ?? 0}</small>
            </button>
            <button type="button" class="kpknopf" aria-label="{k.name} nach oben" disabled={i === 0} onclick={() => schiebeKategorie(g, i, -1)}>▲</button>
            <button type="button" class="kpknopf" aria-label="{k.name} nach unten" disabled={i === g.kategorien.length - 1} onclick={() => schiebeKategorie(g, i, 1)}>▼</button>
          </div>
        {/each}
        {#if eigeneGruppen(g)}
          <button type="button" class="btn zweit kpneu" onclick={() => (bearbeite = { kategorie: null, oberId: g.ober.id, artikel: 0 })}>+ Neue Kategorie in «{g.ober.name}»</button>
        {/if}
      </div>
    {/if}
  {/each}
</div>
{#if ohneFarbe > 0}
  {#if vorschlagFrage}
    <div class="warnbox" role="alert">{ohneFarbe} {ohneFarbe === 1 ? 'Gruppe bekommt' : 'Gruppen bekommen'} eine Farbe, und die Kategorien darin übernehmen sie. Ihre bisherigen Einzelfarben gehen dabei verloren. Danach kannst du jede Gruppenfarbe mit ✎ ändern.
      <button class="btn" type="button" onclick={farbenVorschlagen}>Ja, Farben setzen</button>
      <button class="btn zweit" type="button" onclick={() => (vorschlagFrage = false)}>Abbrechen</button>
    </div>
  {:else}
    <button id="gruppenfarben" type="button" class="btn zweit" onclick={() => (vorschlagFrage = true)}>Gruppenfarben vorschlagen</button>
  {/if}
{/if}
<button id="neuegruppe" type="button" class="btn zweit" onclick={() => (bearbeiteOber = { ober: null, anzahl: 0 })}>+ Neue Gruppe</button>

{#if bearbeiteOber}
  <OberBearbeiten ober={bearbeiteOber.ober} anzahl={bearbeiteOber.anzahl} onSchliessen={() => (bearbeiteOber = null)} onSpeichern={speichereOber} onLoeschen={loescheGruppe} />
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
  .kpgruppe { display: flex; align-items: center; gap: 6px; border-bottom: 1px solid var(--line); }
  .kpkopf { flex: 1; display: flex; align-items: center; gap: 8px; min-height: 48px; padding: 8px 4px; text-align: left; }
  .kpkopf .kgname { flex: 1; font-size: 0.95rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
  .kpkopf .chev { display: inline-flex; color: var(--muted); transition: transform 0.15s; }
  .kpkopf .chev.zu { transform: rotate(-90deg); }
  .kpkopf .cn { color: var(--muted); }
  .kpwerk { display: flex; gap: 4px; }
  .kpliste { padding: 4px 0 10px 18px; display: flex; flex-direction: column; gap: 4px; }
  .kpzeile { display: flex; align-items: center; gap: 4px; }
  .kpname { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 12px; background: var(--surface2); text-align: left; font-weight: 600; }
  .kpname small { margin-left: auto; color: var(--muted); font-weight: 400; }
  .kpknopf { width: 40px; height: 40px; border-radius: 10px; display: grid; place-items: center; background: var(--surface2); color: var(--accent); font-size: 0.8rem; }
  .kpknopf:disabled { opacity: 0.3; }
  .kpneu { margin-top: 6px; }
</style>
