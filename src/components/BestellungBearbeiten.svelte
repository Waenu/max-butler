<script lang="ts">
  import { onMount } from 'svelte';
  import { aendereBestellung, ladeBestellungMitPositionen, loescheBestellung, stelleBestellungWiederHer, type BestellungEingabe, type BestellungMitPositionen } from '../lib/bestellungen';
  import { db } from '../lib/instanz';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { Anbieter, Zahlungsart } from '../lib/types';
  import { ladeAnbieter, ladeZahlungsarten, legeAnbieterAn, legeZahlungsartAn } from '../lib/zahlung';
  import BestellungBlatt from './BestellungBlatt.svelte';

  // Öffnet eine bestehende Bestellung (zum Beispiel aus dem Artikel heraus) im vollen Bestellfenster mit allen Feldern.
  let { bestellungId, onFertig, onSchliessen }: { bestellungId: string; onFertig: () => void; onSchliessen: () => void } = $props();

  let eintrag = $state.raw<BestellungMitPositionen | null>(null);
  let anbieter = $state.raw<Anbieter[]>([]);
  let zahlungsarten = $state.raw<Zahlungsart[]>([]);
  let bereit = $state(false);

  onMount(async () => {
    [eintrag, anbieter, zahlungsarten] = await Promise.all([ladeBestellungMitPositionen(db, bestellungId), ladeAnbieter(db), ladeZahlungsarten(db)]);
    bereit = true;
    if (!eintrag) onSchliessen();
  });

  async function speichern(e: BestellungEingabe) {
    await aendereBestellung(db, bestellungId, e);
    onFertig();
    onSchliessen();
  }
  async function loeschen() {
    await loescheBestellung(db, bestellungId);
    onFertig();
    onSchliessen();
    zeigeToast('Bestellung gelöscht', async () => {
      await stelleBestellungWiederHer(db, bestellungId);
      onFertig();
    });
  }
</script>

{#if bereit && eintrag}
  <BestellungBlatt
    {eintrag}
    {anbieter}
    {zahlungsarten}
    onSpeichern={speichern}
    onLoeschen={loeschen}
    onNeuerAnbieter={async (n) => { const a = await legeAnbieterAn(db, n); anbieter = await ladeAnbieter(db); return a.id; }}
    onNeueZahlungsart={async (n) => { const z = await legeZahlungsartAn(db, n); zahlungsarten = await ladeZahlungsarten(db); return z.id; }}
    {onSchliessen}
  />
{/if}
