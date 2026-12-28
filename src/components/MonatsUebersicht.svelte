<script lang="ts">
  import { onMount } from 'svelte';
  import { aendereAbo, heute, loescheAbo, stelleAboWiederHer, type AboEingabe } from '../lib/abos';
  import { aendereBestellung, ladeBestellungMitPositionen, loescheBestellung, stelleBestellungWiederHer, type BestellungEingabe, type BestellungMitPositionen } from '../lib/bestellungen';
  import { holeMeta, setzeMeta } from '../lib/db';
  import { db } from '../lib/instanz';
  import { differenz, monateMitDaten, monatsposten, monatsuebersicht, type MonatsPosten } from '../lib/uebersicht';
  import { zeigeToast } from '../lib/toast.svelte';
  import { ladeAnbieter, ladeZahlungsarten, legeAnbieterAn, legeZahlungsartAn } from '../lib/zahlung';
  import { parseZahl } from '../lib/zahlen';
  import type { Abo, Anbieter, BestellPosition, Bestellung, Zahlungsart } from '../lib/types';
  import AboBlatt from './AboBlatt.svelte';
  import BestellungBlatt from './BestellungBlatt.svelte';
  import Icon from './Icon.svelte';
  import Sheet from './Sheet.svelte';

  // Was in einem Monat bezahlt wurde, je Zahlungsart. Zum Vergleich mit der Rechnung, die per Post kommt:
  // Betrag laut Rechnung eintragen, die App zeigt die Differenz. Mit dem Kästchen merkst du dir, dass der Monat geprüft ist.
  let { onSchliessen, onGeaendert }: { onSchliessen: () => void; /** Nach Änderungen an einer Bestellung oder einem Abo. */ onGeaendert?: () => void } = $props();

  type Pruefung = { rechnung: number | null; geprueft: boolean };
  let bestellungen = $state.raw<Bestellung[]>([]);
  let abos = $state.raw<Abo[]>([]);
  let zahlungsarten = $state.raw<Zahlungsart[]>([]);
  let monat = $state(heute().slice(0, 7));
  let pruefungen = $state<Record<string, Pruefung>>({});
  let geladen = $state(false);

  const key = (m: string, z: string | null) => `monat-pruefung:${m}:${z ?? 'ohne'}`;

  let positionen = $state.raw<BestellPosition[]>([]);
  let anbieter = $state.raw<Anbieter[]>([]);
  let listenNamen = $state.raw(new Map<string, string>());
  // Zugeklappte Gruppen und offene Rechnungs-Vergleiche (nur solange das Fenster offen ist).
  let zu = $state<Record<string, boolean>>({});
  let vergleich = $state<Record<string, boolean>>({});
  let bearbeiten = $state.raw<null | { typ: 'bestellung'; eintrag: BestellungMitPositionen } | { typ: 'abo'; abo: Abo }>(null);

  async function laden() {
    bestellungen = (await db.bestellungen.toArray()).filter((b) => b.geloeschtAm === null);
    positionen = (await db.bestellPositionen.toArray()).filter((p) => p.geloeschtAm === null);
    // Gelöschte Abos zählen in früheren Monaten weiter.
    abos = await db.abos.toArray();
    zahlungsarten = await ladeZahlungsarten(db);
    anbieter = await ladeAnbieter(db);
    listenNamen = new Map((await db.listen.toArray()).map((l) => [l.id, l.name]));
    geladen = true;
  }
  onMount(laden);
  const neuLaden = async () => {
    bearbeiten = null;
    await laden();
    onGeaendert?.();
  };

  const monate = $derived(monateMitDaten(bestellungen, heute().slice(0, 7), abos));
  const u = $derived(monatsuebersicht(bestellungen, abos, monat));
  const posten = $derived(monatsposten(bestellungen, abos, monat));
  const summeBestellungen = $derived(Math.round(u.zeilen.reduce((s, z) => s + z.bestellungen * 100, 0)) / 100);
  const summeAbos = $derived(Math.round(u.zeilen.reduce((s, z) => s + z.abos * 100, 0)) / 100);
  const datumKurz = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;

  function titel(x: MonatsPosten): string {
    if (x.typ === 'abo') return abos.find((a) => a.id === x.id)?.name || 'Gelöschtes Abo';
    const b = bestellungen.find((y) => y.id === x.id);
    return anbieter.find((a) => a.id === b?.anbieterId)?.name ?? (b ? (listenNamen.get(b.listeId) ?? 'Bestellung') : 'Bestellung');
  }
  function inhalt(x: MonatsPosten): string {
    if (x.typ === 'abo') {
      const a = abos.find((y) => y.id === x.id);
      return `Abo, ${a?.rhythmus === 'jaehrlich' ? 'jährlich' : 'monatlich'}${a?.geloeschtAm ? ', inzwischen gelöscht' : ''}`;
    }
    const t = positionen
      .filter((p) => p.bestellungId === x.id)
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map((p) => `${p.anzahl > 1 ? `${p.anzahl}× ` : ''}${p.text || p.url?.replace(/^https?:\/\/(www\.)?/, '') || 'Artikel'}`);
    return t.join(', ') || 'Ohne Positionen';
  }
  async function oeffne(x: MonatsPosten) {
    if (x.typ === 'abo') {
      const abo = abos.find((a) => a.id === x.id);
      if (abo?.geloeschtAm) zeigeToast('Dieses Abo ist gelöscht');
      else if (abo) bearbeiten = { typ: 'abo', abo };
    } else {
      const eintrag = await ladeBestellungMitPositionen(db, x.id);
      if (eintrag) bearbeiten = { typ: 'bestellung', eintrag };
    }
  }

  async function bestellungSpeichern(id: string, e: BestellungEingabe) {
    await aendereBestellung(db, id, e);
    await neuLaden();
  }
  async function bestellungLoeschen(id: string) {
    await loescheBestellung(db, id);
    await neuLaden();
    zeigeToast('Bestellung gelöscht', async () => {
      await stelleBestellungWiederHer(db, id);
      await neuLaden();
    });
  }
  async function aboSpeichern(id: string, e: AboEingabe) {
    await aendereAbo(db, id, e);
    await neuLaden();
  }
  async function aboLoeschen(id: string) {
    await loescheAbo(db, id);
    await neuLaden();
    zeigeToast('Abo gelöscht', async () => {
      await stelleAboWiederHer(db, id);
      await neuLaden();
    });
  }
  const neueZahlungsart = async (n: string) => {
    const z = await legeZahlungsartAn(db, n);
    zahlungsarten = await ladeZahlungsarten(db);
    return z.id;
  };
  const neuerAnbieter = async (n: string) => {
    const a = await legeAnbieterAn(db, n);
    anbieter = await ladeAnbieter(db);
    return a.id;
  };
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

  {#if u.zeilen.length > 0}
    <div class="mtotal"><span>Total</span><b class="mgross">CHF {chf(u.total)}</b></div>
    <p class="muted mteil">Bestellungen CHF {chf(summeBestellungen)} · Abos CHF {chf(summeAbos)}</p>
  {/if}

  {#each u.zeilen as z (z.zahlungsartId ?? 'ohne')}
    {@const k = z.zahlungsartId ?? 'ohne'}
    {@const p = pruefung(z.zahlungsartId)}
    {@const diff = p.rechnung !== null ? differenz(p.rechnung, z.summe) : null}
    <div class="mkarte" class:geprueft={p.geprueft}>
      <button type="button" class="mkopf" aria-expanded={!zu[k]} onclick={() => (zu[k] = !zu[k])}>
        <b><span class="mpfeil" class:zu={zu[k]}><Icon name="chevron" size={16} /></span>{name(z.zahlungsartId)}</b><b class="msumme">CHF {chf(z.summe)}</b>
      </button>
      {#if !zu[k]}
        {#each posten.filter((x) => x.zahlungsartId === z.zahlungsartId) as x (x.typ + x.id)}
          <button type="button" class="mposten" class:unterwegs={x.unterwegs} onclick={() => oeffne(x)}>
            <span class="mdatum">{datumKurz(x.datum)}</span>
            <span class="mname">{titel(x)}<small>{inhalt(x)}</small>{#if x.unterwegs}<small class="mweg">unterwegs, zählt noch nicht</small>{/if}</span>
            <b class="msumme">{x.betrag === null ? 'Betrag fehlt' : chf(x.betrag)}</b>
          </button>
        {/each}
        {#if z.zahlungsartId === null}<p class="muted mteil">Antippen, um die Zahlungsart nachzutragen.</p>{/if}
        <button type="button" class="mvergleich" aria-expanded={!!vergleich[k]} onclick={() => (vergleich[k] = !vergleich[k])}>
          {p.geprueft ? '✓ Rechnung geprüft' : diff !== null && diff !== 0 ? 'Rechnung weicht ab' : 'Mit Rechnung vergleichen'}
        </button>
        {#if vergleich[k]}
          <div class="mrechnung">
            <label for="rechnung-{k}">Betrag laut Rechnung</label>
            <input id="rechnung-{k}" class="field" inputmode="decimal" placeholder="CHF" value={p.rechnung !== null ? chf(p.rechnung) : ''} onchange={(e) => rechnungGeaendert(z.zahlungsartId, e.currentTarget.value)} autocomplete="off" />
          </div>
          {#if diff !== null}
            <p class="mdiff" class:gut={diff === 0} class:schlecht={diff !== 0} role="status">
              {#if diff === 0}Stimmt überein.{:else if diff > 0}Rechnung ist CHF {chf(diff)} höher als deine Summe.{:else}Rechnung ist CHF {chf(-diff)} tiefer als deine Summe.{/if}
            </p>
          {/if}
          <label class="mhaken"><input type="checkbox" checked={p.geprueft} onchange={(e) => speichere(z.zahlungsartId, { ...p, geprueft: e.currentTarget.checked })} /> Rechnung geprüft</label>
        {/if}
      {/if}
    </div>
  {/each}

  {#if abos.some((a) => a.rhythmus === 'jaehrlich' && a.geloeschtAm === null)}<p class="muted">Jährliche Abos stehen in dem Monat, in dem bezahlt wird, so wie die Karte sie belastet. Pro rata (ein Zwölftel) siehst du sie in der Abos-Rubrik unter «Liste pro Monat».</p>{/if}
  {#if u.unterwegs.anzahl > 0}<p class="muted" id="munterwegs">{u.unterwegs.anzahl} {u.unterwegs.anzahl === 1 ? 'Bestellung ist' : 'Bestellungen sind'} noch unterwegs{u.unterwegs.betrag > 0 ? ` (CHF ${chf(u.unterwegs.betrag)})` : ''} und {u.unterwegs.anzahl === 1 ? 'fehlt' : 'fehlen'} in den Summen.</p>{/if}
  {#if u.ohneBetrag > 0}<p class="muted">{u.ohneBetrag} {u.ohneBetrag === 1 ? 'Bestellung hat' : 'Bestellungen haben'} noch keinen Betrag und {u.ohneBetrag === 1 ? 'fehlt' : 'fehlen'} in der Summe.</p>{/if}
</Sheet>

{#if bearbeiten?.typ === 'abo'}
  {@const a = bearbeiten.abo}
  <AboBlatt abo={a} {zahlungsarten} onSpeichern={(e) => aboSpeichern(a.id, e)} onLoeschen={() => aboLoeschen(a.id)} onNeueZahlungsart={neueZahlungsart} onSchliessen={() => (bearbeiten = null)} />
{:else if bearbeiten?.typ === 'bestellung'}
  {@const e = bearbeiten.eintrag}
  <BestellungBlatt ziel={{ rubrikId: e.bestellung.rubrikId, listeId: e.bestellung.listeId }} eintrag={e} {anbieter} {zahlungsarten} onSpeichern={(x) => bestellungSpeichern(e.bestellung.id, x)} onLoeschen={() => bestellungLoeschen(e.bestellung.id)} onNeuerAnbieter={neuerAnbieter} onNeueZahlungsart={neueZahlungsart} onSchliessen={() => (bearbeiten = null)} />
{/if}
