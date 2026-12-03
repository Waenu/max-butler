<script lang="ts">
  import AboIcon from './AboIcon.svelte';
  import { onMount } from 'svelte';
  import { heute } from '../lib/abos';
  import { db } from '../lib/instanz';
  import { abosMonate, abosPerMonatsende } from '../lib/uebersicht';
  import type { Abo } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // Saubere Liste aller Abos per Ende Monat. Jährliche Abos zählen pro rata (ein Zwölftel).
  // Das ist eine eigene Rechnung und nicht die Abrechnung der Karte: Dafür gibt es die Monatsübersicht.
  let { rubrikId, onSchliessen }: { rubrikId: string; onSchliessen: () => void } = $props();

  let abos = $state.raw<Abo[]>([]);
  let geladen = $state(false);
  let monat = $state(heute().slice(0, 7));
  onMount(async () => {
    abos = await db.abos.where('rubrikId').equals(rubrikId).toArray();
    geladen = true;
  });

  const monate = $derived(abosMonate(abos, heute().slice(0, 7)));
  const u = $derived(abosPerMonatsende(abos, monat));
  const monatsname = (m: string) => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1, 1).toLocaleDateString('de-CH', { month: 'long', year: 'numeric' });
  const letzterTag = (m: string) => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0).getDate();
  const chf = (x: number) => x.toFixed(2);
  const weiter = (d: number) => {
    const i = monate.indexOf(monat) + d;
    if (i >= 0 && i < monate.length) monat = monate[i]!;
  };
</script>

<Sheet titel="Abos pro Monat" {onSchliessen}>
  <div class="monatwahl">
    <button type="button" class="iconbtn" aria-label="Älterer Monat" onclick={() => weiter(1)} disabled={monate.indexOf(monat) >= monate.length - 1}>‹</button>
    <b id="listenmonat">per {letzterTag(monat)}. {monatsname(monat)}</b>
    <button type="button" class="iconbtn" aria-label="Neuerer Monat" onclick={() => weiter(-1)} disabled={monate.indexOf(monat) <= 0}>›</button>
  </div>
  {#if geladen && u.zeilen.length === 0}<p class="muted">In diesem Monat gab es noch keine Abos.</p>{/if}
  <ul class="aliste">
    {#each u.zeilen as z (z.abo.id)}
      <li>
        <AboIcon name={z.abo.name} website={z.abo.website ?? null} groesse={32} />
        <span class="aname">{z.abo.name}{#if z.abo.rhythmus === 'jaehrlich'}<small>1/12 von CHF {chf(z.abo.betrag)} jährlich</small>{/if}</span>
        <span class="abetrag">CHF {chf(z.betrag)}</span>
      </li>
    {/each}
  </ul>
  {#if u.zeilen.length > 0}
    <div class="mtotal"><span>Total pro Monat</span><b id="listentotal">CHF {chf(u.total)}</b></div>
  {/if}
  <p class="muted">Pro rata gerechnet: Jährliche Abos zählen jeden Monat mit einem Zwölftel. Mit der Abrechnung der Karte hat das nichts zu tun, die steht in der Rechnungsübersicht.</p>
</Sheet>
