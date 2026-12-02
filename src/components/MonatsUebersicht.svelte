<script lang="ts">
  import { onMount } from 'svelte';
  import { heute } from '../lib/abos';
  import { holeMeta, setzeMeta } from '../lib/db';
  import { db } from '../lib/instanz';
  import { differenz, monateMitDaten, monatsuebersicht } from '../lib/uebersicht';
  import { parseZahl } from '../lib/zahlen';
  import type { Abo, Bestellung, Zahlungsart } from '../lib/types';
  import Sheet from './Sheet.svelte';

  // Was in einem Monat bezahlt wurde, je Zahlungsart. Zum Vergleich mit der Rechnung, die per Post kommt:
  // Betrag laut Rechnung eintragen, die App zeigt die Differenz. Mit dem Kästchen merkst du dir, dass der Monat geprüft ist.
  let { onSchliessen }: { onSchliessen: () => void } = $props();

  type Pruefung = { rechnung: number | null; geprueft: boolean };
  let bestellungen = $state.raw<Bestellung[]>([]);
  let abos = $state.raw<Abo[]>([]);
  let zahlungsarten = $state.raw<Zahlungsart[]>([]);
  let monat = $state(heute().slice(0, 7));
  let pruefungen = $state<Record<string, Pruefung>>({});
  let geladen = $state(false);

  const key = (m: string, z: string | null) => `monat-pruefung:${m}:${z ?? 'ohne'}`;

  onMount(async () => {
    bestellungen = (await db.bestellungen.toArray()).filter((b) => b.geloeschtAm === null);
    abos = (await db.abos.toArray()).filter((a) => a.geloeschtAm === null);
    zahlungsarten = (await db.zahlungsarten.toArray()).filter((z) => z.geloeschtAm === null);
    geladen = true;
  });

  const monate = $derived(monateMitDaten(bestellungen, heute().slice(0, 7)));
  const u = $derived(monatsuebersicht(bestellungen, abos, monat));
  const name = (id: string | null) => zahlungsarten.find((z) => z.id === id)?.name ?? 'Ohne Zahlungsart';
  const monatsname = (m: string) => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1, 1).toLocaleDateString('de-CH', { month: 'long', year: 'numeric' });
  const chf = (x: number) => x.toFixed(2);

  // Gespeicherte Prüfungen des Monats laden, sobald der Monat wechselt.
  $effect(() => {
    const m = monat;
    const ids = u.zeilen.map((z) => z.zahlungsartId);
    void (async () => {
      const aus: Record<string, Pruefung> = {};
      for (const id of ids) aus[key(m, id)] = (await holeMeta<Pruefung>(db, key(m, id))) ?? { rechnung: null, geprueft: false };
      pruefungen = aus;
    })();
  });
  const pruefung = (id: string | null): Pruefung => pruefungen[key(monat, id)] ?? { rechnung: null, geprueft: false };

  async function speichere(id: string | null, p: Pruefung) {
    pruefungen = { ...pruefungen, [key(monat, id)]: p };
    await setzeMeta(db, key(monat, id), p);
  }
  async function rechnungGeaendert(id: string | null, text: string) {
    const t = text.trim();
    const w = t === '' ? null : parseZahl(t);
    await speichere(id, { ...pruefung(id), rechnung: w !== null && w >= 0 ? w : null });
  }
  const weiter = (d: number) => {
    const i = monate.indexOf(monat) + d;
    if (i >= 0 && i < monate.length) monat = monate[i]!;
  };
</script>

<Sheet titel="Monatsübersicht" {onSchliessen}>
  <div class="monatwahl">
    <button type="button" class="iconbtn" aria-label="Älterer Monat" onclick={() => weiter(1)} disabled={monate.indexOf(monat) >= monate.length - 1}>‹</button>
    <b id="monatsname">{monatsname(monat)}</b>
    <button type="button" class="iconbtn" aria-label="Neuerer Monat" onclick={() => weiter(-1)} disabled={monate.indexOf(monat) <= 0}>›</button>
  </div>

  {#if geladen && u.zeilen.length === 0}
    <p class="muted">In diesem Monat gibt es nichts zu bezahlen.</p>
  {/if}

  {#each u.zeilen as z (z.zahlungsartId ?? 'ohne')}
    {@const p = pruefung(z.zahlungsartId)}
    {@const diff = p.rechnung !== null ? differenz(p.rechnung, z.summe) : null}
    <div class="mkarte" class:geprueft={p.geprueft}>
      <div class="mkopf"><b>{name(z.zahlungsartId)}</b><b class="msumme">CHF {chf(z.summe)}</b></div>
      <p class="muted mteil">Bestellungen CHF {chf(z.bestellungen)}{#if z.abos > 0} · Abos CHF {chf(z.abos)}{/if}</p>
      <div class="mrechnung">
        <label for="rechnung-{z.zahlungsartId ?? 'ohne'}">Betrag laut Rechnung</label>
        <input id="rechnung-{z.zahlungsartId ?? 'ohne'}" class="field" inputmode="decimal" placeholder="CHF" value={p.rechnung !== null ? chf(p.rechnung) : ''} onchange={(e) => rechnungGeaendert(z.zahlungsartId, e.currentTarget.value)} autocomplete="off" />
      </div>
      {#if diff !== null}
        <p class="mdiff" class:gut={diff === 0} class:schlecht={diff !== 0} role="status">
          {#if diff === 0}Stimmt überein.{:else if diff > 0}Rechnung ist CHF {chf(diff)} höher als deine Summe.{:else}Rechnung ist CHF {chf(-diff)} tiefer als deine Summe.{/if}
        </p>
      {/if}
      <label class="mhaken"><input type="checkbox" checked={p.geprueft} onchange={(e) => speichere(z.zahlungsartId, { ...p, geprueft: e.currentTarget.checked })} /> Rechnung geprüft</label>
    </div>
  {/each}

  {#if u.zeilen.length > 0}
    <div class="mtotal"><span>Total {monatsname(monat)}</span><b>CHF {chf(u.total)}</b></div>
  {/if}
  {#if abos.some((a) => a.rhythmus === 'jaehrlich')}<p class="muted">Jährliche Abos stehen in dem Monat, in dem bezahlt wird, so wie die Karte sie belastet. Pro rata (ein Zwölftel) siehst du sie in der Abos-Rubrik unter «Liste pro Monat».</p>{/if}
  {#if u.ohneBetrag > 0}<p class="muted">{u.ohneBetrag} {u.ohneBetrag === 1 ? 'Bestellung hat' : 'Bestellungen haben'} noch keinen Betrag und {u.ohneBetrag === 1 ? 'fehlt' : 'fehlen'} in der Summe.</p>{/if}
</Sheet>
