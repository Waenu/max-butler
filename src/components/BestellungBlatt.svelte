<script lang="ts">
  import type { BestellungEingabe, BestellungMitPositionen } from '../lib/bestellungen';
  import type { Anbieter, Zahlungsart } from '../lib/types';
  import BestellungFormular from './BestellungFormular.svelte';
  import Sheet from './Sheet.svelte';

  // Fenster um das Bestellformular: Schliessen speichert, sobald etwas geändert ist.
  let {
    eintrag = null,
    anbieter,
    zahlungsarten,
    onSpeichern,
    onLoeschen,
    onNeuerAnbieter,
    onNeueZahlungsart,
    onSchliessen,
    ziel = null,
    startPositionen = null,
  }: {
    eintrag?: BestellungMitPositionen | null;
    anbieter: Anbieter[];
    zahlungsarten: Zahlungsart[];
    onSpeichern: (e: BestellungEingabe) => Promise<void>;
    onLoeschen?: () => Promise<void>;
    onNeuerAnbieter: (name: string) => Promise<string>;
    onNeueZahlungsart: (name: string) => Promise<string>;
    onSchliessen: () => void;
    ziel?: { rubrikId: string; listeId: string } | null;
    startPositionen?: { text: string; artikelId: string; anzahl: number; preis: string }[] | null;
  } = $props();

  let formular = $state<{ schliessen: () => Promise<void> } | null>(null);
</script>

<Sheet titel={eintrag ? 'Bestellung' : 'Neue Bestellung'} onSchliessen={() => formular?.schliessen()} speichert>
  <BestellungFormular bind:this={formular} {eintrag} {anbieter} {zahlungsarten} {onSpeichern} {onLoeschen} {onNeuerAnbieter} {onNeueZahlungsart} {onSchliessen} {ziel} {startPositionen} />
</Sheet>
