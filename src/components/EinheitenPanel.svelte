<script lang="ts">
  import { onMount } from 'svelte';
  import { benenneEinheitUm, EINHEITEN_SORTIERUNGEN, ladeEinheitenSortierung, ladeEinheitenSortiert, legeEinheitAn, loescheEinheit, setzeEinheitenReihenfolge, setzeEinheitenSortierung, zaehleEinheitenGebrauch, type EinheitenSortierung } from '../lib/einheitenVerwaltung';
  import { db } from '../lib/instanz';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { EinheitRecord } from '../lib/types';
  import { Ziehen } from '../lib/ziehen.svelte';
  import EinheitBlatt from './EinheitBlatt.svelte';

  // Einheiten für Mengen und Packungen: ergänzen, umbenennen, ordnen. «keine» steht in den Auswahllisten immer ganz oben.
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let gebrauch = $state.raw<Map<string, number>>(new Map());
  let modus = $state<EinheitenSortierung>('eigene');
  let neu = $state('');
  let fehler = $state('');
  let bearbeite = $state<EinheitRecord | null>(null);

  const TEXT: Record<EinheitenSortierung, string> = { alphabet: 'A–Z', haeufigkeit: 'Häufig', eigene: 'Eigene' };

  async function laden() {
    modus = await ladeEinheitenSortierung(db);
    [einheiten, gebrauch] = await Promise.all([ladeEinheitenSortiert(db, modus), zaehleEinheitenGebrauch(db)]);
  }
  onMount(laden);

  const z = new Ziehen({
    elemente: '.einrow2[data-id]',
    ids: () => einheiten.map((e) => e.id),
    onAbsetzen: async (ids) => {
      await setzeEinheitenReihenfolge(db, ids);
      await laden();
    },
    onHalten: () => {},
  });

  async function waehle(m: EinheitenSortierung) {
    await setzeEinheitenSortierung(db, m);
    await laden();
  }
  async function ergaenzen(e: SubmitEvent) {
    e.preventDefault();
    fehler = '';
    try {
      await legeEinheitAn(db, neu);
      neu = '';
      await laden();
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    }
  }
</script>

<p class="muted" style="margin-top:0">Diese Einheiten stehen bei Mengen und Packungen zur Wahl. Tippen zum Umbenennen, 1 Sekunde halten und ziehen zum Ordnen. «keine» steht immer ganz oben.</p>
<div class="seg" role="group" aria-label="Einheiten sortieren">
  {#each EINHEITEN_SORTIERUNGEN as m (m)}
    <button type="button" aria-pressed={modus === m} onclick={() => waehle(m)}>{TEXT[m]}</button>
  {/each}
</div>

<div class="einliste">
  <div class="einrow2 keine"><span class="einname">keine</span><span class="muted">immer zuoberst</span></div>
  {#each einheiten as e (e.id)}
    <button
      type="button"
      class="einrow2"
      class:gehoben={z.gehobenId === e.id}
      data-id={e.id}
      data-gruppe="einheiten"
      style={z.stil(e.id)}
      onclick={() => z.klick(() => (bearbeite = e))}
      onpointerdown={(ev) => z.beginn(ev, e.id)}
      onpointermove={z.bewegen}
      onpointerup={z.ende}
      onpointercancel={z.abbruch}
      onpointerleave={z.verlassen}
      oncontextmenu={(ev) => ev.preventDefault()}
    >
      <span class="einname">{e.name}</span>
      <span class="muted">{gebrauch.get(e.id) ?? 0}×</span>
    </button>
  {/each}
  {#if z.gehobenId}<div class="einrow2 platzhalter" style="order:{z.platz(z.gehobenId)}" aria-hidden="true"></div>{/if}
</div>

<form class="neuzeile" onsubmit={ergaenzen}>
  <input class="field" bind:value={neu} placeholder="Neue Einheit, z. B. Sack" aria-label="Neue Einheit" maxlength="20" autocomplete="off" />
  <button class="btn" type="submit" disabled={!neu.trim()}>Ergänzen</button>
</form>
{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}

{#if bearbeite}
  <EinheitBlatt
    einheit={bearbeite}
    gebrauch={gebrauch.get(bearbeite.id) ?? 0}
    onSpeichern={async (n) => {
      await benenneEinheitUm(db, bearbeite!.id, n);
      bearbeite = null;
      await laden();
    }}
    onLoeschen={async () => {
      const id = bearbeite!.id;
      const n = await loescheEinheit(db, id);
      bearbeite = null;
      await laden();
      zeigeToast(n > 0 ? `Einheit gelöscht, ${n} ${n === 1 ? 'Artikel wechselt' : 'Artikel wechseln'} zu «keine»` : 'Einheit gelöscht');
    }}
    onSchliessen={() => (bearbeite = null)}
  />
{/if}

<style>
  .einliste { display: flex; flex-direction: column; gap: 6px; margin: 12px 0; }
  .einrow2 { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 52px; padding: 8px 14px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--surface2); text-align: left; width: 100%; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .einrow2.keine { opacity: 0.6; border-style: dashed; }
  .einrow2.gehoben { background: var(--surface); box-shadow: 0 12px 28px rgb(0 0 0 / 0.3); touch-action: none; }
  .einrow2.platzhalter { border-style: dashed; background: transparent; }
  .einname { font-weight: 700; font-size: 1.05rem; }
</style>
