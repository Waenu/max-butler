<script lang="ts">
  import { onMount } from 'svelte';
  import { db } from '../lib/instanz';
  import { ladeListenGeordnet, loescheListe, setzeListeVerborgen, stelleListeWiederHer, verschiebeListe, verschiebeListeZurueck } from '../lib/listen';
  import { ladeRubriken } from '../lib/rubriken';
  import { zeigeFehlerToast, zeigeToast } from '../lib/toast.svelte';
  import type { Liste, Rubrik } from '../lib/types';

  // Alle Läden (Listen) nach Rubrik: Rubrik wechseln, aus- und einblenden, löschen.
  let rubriken = $state.raw<Rubrik[]>([]);
  let proRubrik = $state.raw<Map<string, Liste[]>>(new Map());
  let frage = $state<string | null>(null);

  async function laden() {
    const r = (await ladeRubriken(db)).filter((x) => x.typ !== 'abos');
    const m = new Map<string, Liste[]>();
    for (const x of r) m.set(x.id, (await ladeListenGeordnet(db, x.id)).listen.map((g) => g.liste).sort((a, b) => Number(!!a.verborgen) - Number(!!b.verborgen) || a.name.localeCompare(b.name, 'de-CH')));
    rubriken = r;
    proRubrik = m;
  }
  onMount(laden);

  async function wechsle(l: Liste, zielId: string) {
    if (!zielId || zielId === l.rubrikId) return;
    try {
      const spur = await verschiebeListe(db, l.id, zielId);
      await laden();
      zeigeToast(`«${l.name}» ist jetzt in «${rubriken.find((r) => r.id === zielId)?.name ?? ''}»`, async () => {
        try {
          await verschiebeListeZurueck(db, spur);
        } catch (e) {
          zeigeFehlerToast(e instanceof Error ? e.message : 'Rückgängig hat nicht geklappt.');
        }
        await laden();
      });
    } catch (e) {
      zeigeFehlerToast(e instanceof Error ? e.message : 'Verschieben hat nicht geklappt.');
      await laden();
    }
  }
  async function verberge(l: Liste) {
    await setzeListeVerborgen(db, l.id, !l.verborgen);
    await laden();
  }
  async function loesche(l: Liste) {
    frage = null;
    const info = await loescheListe(db, l.id);
    await laden();
    zeigeToast(`«${l.name}» gelöscht`, async () => {
      try {
        await stelleListeWiederHer(db, l.id, info.rubrikZeilenIds);
      } catch (e) {
        zeigeFehlerToast(e instanceof Error ? e.message : 'Wiederherstellen hat nicht geklappt.');
      }
      await laden();
    });
  }
</script>

<p class="muted" style="margin-top:0">Alle Läden und Listen nach Rubrik. Hier wechselst du die Rubrik eines Ladens, blendest ihn aus oder wieder ein und löschst ihn. Artikel ziehen mit; ausgeblendete Läden stehen unten in ihrer Rubrik.</p>
<div id="laedenverwalten">
  {#each rubriken as r (r.id)}
    {@const liste = proRubrik.get(r.id) ?? []}
    {#if liste.length}
      <p class="lbl">{r.name}</p>
      {#each liste as l (l.id)}
        <div class="lvzeile" class:aus={l.verborgen} data-laden={l.id}>
          <span class="lvname">{l.name}{#if l.verborgen}<small> · ausgeblendet</small>{/if}</span>
          <select class="field lvrubrik" aria-label="Rubrik von {l.name}" value={l.rubrikId} onchange={(e) => wechsle(l, e.currentTarget.value)}>
            {#each rubriken as ziel (ziel.id)}<option value={ziel.id}>{ziel.name}</option>{/each}
          </select>
          <button type="button" class="btn zweit lvknopf" onclick={() => verberge(l)}>{l.verborgen ? 'Einblenden' : 'Ausblenden'}</button>
          {#if frage === l.id}
            <button type="button" class="btn danger lvknopf" onclick={() => loesche(l)}>Ja, löschen</button>
            <button type="button" class="btn zweit lvknopf" onclick={() => (frage = null)}>Nein</button>
          {:else}
            <button type="button" class="btn zweit lvknopf" aria-label="{l.name} löschen" onclick={() => (frage = l.id)}>Löschen …</button>
          {/if}
        </div>
      {/each}
    {/if}
  {/each}
</div>

<style>
  .lvzeile { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 8px 10px; margin-bottom: 6px; border-radius: 12px; background: var(--surface2); }
  .lvzeile.aus { opacity: 0.7; }
  .lvname { flex: 1 1 100%; font-weight: 700; }
  .lvname small { font-weight: 400; color: var(--muted); }
  .lvrubrik { flex: 1 1 140px; min-width: 0; margin: 0; }
  .lvknopf { margin: 0; width: auto; padding: 8px 12px; }
</style>
