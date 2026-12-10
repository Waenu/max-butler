<script lang="ts">
  import { untrack } from 'svelte';
  import { eigeneFarbe, farbStil, farbton, leseEigeneFarbe, standardAlsHsv, STUFEN, stufeVon, type Hsv } from '../lib/farben';
  import { thema } from '../lib/thema.svelte';
  import Farbmischer from './Farbmischer.svelte';
  import type { Rubrik } from '../lib/types';
  import { bestellungenName, warenkorbName } from '../lib/rubriken';
  import { REITER_ICONS, reiterIcon } from '../lib/reiterIcons';
  import Icon from './Icon.svelte';
  import WertKnopf from './WertKnopf.svelte';

  // Alles zu einer Kachel an einem Ort: wählen, Probekachel ansehen, Name, Sichtbarkeit, Farbe und Reiter (im Bearbeiten-Fenster), Löschen.
  let {
    rubriken,
    zahlen,
    onAendern,
    onBearbeiten,
  }: {
    rubriken: Rubrik[];
    zahlen: Record<string, number>;
    onAendern: (id: string, aenderung: { name?: string; versteckt?: boolean; farbe?: string; bezeichnungBenoetigt?: string; bezeichnungWarenkorb?: string; bezeichnungVorhanden?: string; bezeichnungBestellungen?: string; reiterSymbol?: { pos: 0 | 1 | 2; name: string | null } }) => Promise<void>;
    onBearbeiten: (id: string) => void;
  } = $props();

  let gewaehlt = $state(untrack(() => rubriken[0]?.id ?? ''));
  const rubrik = $derived(rubriken.find((r) => r.id === gewaehlt) ?? rubriken[0]);
  let name = $state('');
  let fehler = $state('');
  $effect(() => {
    name = rubrik?.name ?? '';
    fehler = '';
  });

  // Farbe: der Entwurf zeigt sich sofort in der Probekachel, gespeichert wird beim Loslassen.
  let entwurf = $state<Hsv | null>(null);
  $effect(() => {
    void gewaehlt;
    entwurf = null;
  });
  const aktuelleFarbe = $derived(entwurf ? eigeneFarbe(entwurf) : (rubrik?.farbe ?? null));
  const mischerWert = $derived(entwurf ?? leseEigeneFarbe(rubrik?.farbe) ?? standardAlsHsv(farbton(rubrik?.farbe), thema.dunkel));
  const GEMERKT = 'mb-gemerkte-farben';
  let gemerkt = $state<string[]>([]);
  try {
    const roh = JSON.parse(localStorage.getItem(GEMERKT) ?? '[]');
    if (Array.isArray(roh)) gemerkt = roh.filter((x) => typeof x === 'string' && leseEigeneFarbe(x)).slice(0, 12);
  } catch {
    /* ohne gemerkte Farben weiter */
  }
  function speichereGemerkt() {
    try {
      localStorage.setItem(GEMERKT, JSON.stringify(gemerkt));
    } catch {
      /* nicht kritisch */
    }
  }
  async function setzeFarbe(farbe: string) {
    if (!rubrik) return;
    fehler = '';
    try {
      await onAendern(rubrik.id, { farbe });
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das hat nicht geklappt.';
    }
    entwurf = null;
  }
  const merkeFarbe = () => {
    const f = aktuelleFarbe;
    if (f && leseEigeneFarbe(f) && !gemerkt.includes(f)) {
      gemerkt = [f, ...gemerkt].slice(0, 12);
      speichereGemerkt();
    }
  };
  const entferneGemerkte = (f: string) => {
    gemerkt = gemerkt.filter((x) => x !== f);
    speichereGemerkt();
  };

  // Stufe und Schriftfarbe: beide machen aus der Kachel eine eigene Farbe (gleicher Farbton), damit sie sich merken lassen.
  const aktuelleStufe = $derived(stufeVon(mischerWert));
  const STUFE_OPTIONEN = $derived(aktuelleStufe === 'eigen' ? [{ id: 'eigen', text: 'eigene' }, ...STUFEN] : [...STUFEN]);
  const SCHRIFTFARBEN = [{ id: 'auto', text: 'automatisch' }, { id: 'w', text: 'weiss' }, { id: 'd', text: 'dunkel' }];
  const setzeStufe = (id: string) => {
    const st = STUFEN.find((x) => x.id === id);
    if (st) setzeFarbe(eigeneFarbe({ h: mischerWert.h, s: st.s, v: st.v, t: mischerWert.t }));
  };
  const setzeSchriftfarbe = (id: string) => setzeFarbe(eigeneFarbe({ ...mischerWert, t: id === 'w' || id === 'd' ? id : undefined }));

  // Die Reiterwörter der Rubrik an einem Ort ändern (Abos haben keine).
  const WOERTER = $derived(
    rubrik && rubrik.typ !== 'abos'
      ? ([
          ['bezeichnungBenoetigt', 'Reiter links', rubrik.bezeichnungBenoetigt],
          ['bezeichnungWarenkorb', 'Reiter mitte', warenkorbName(rubrik)],
          ['bezeichnungVorhanden', 'Reiter rechts', rubrik.bezeichnungVorhanden],
          ['bezeichnungBestellungen', 'Reiter «Online-Läden»', bestellungenName(rubrik)],
        ] as const)
      : [],
  );
  let iconOffen = $state<0 | 1 | 2 | null>(null);
  async function waehleIcon(pos: 0 | 1 | 2, name: string | null) {
    if (!rubrik) return;
    fehler = '';
    try {
      await onAendern(rubrik.id, { reiterSymbol: { pos, name } });
      iconOffen = null;
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    }
  }
  async function benenneWort(feld: 'bezeichnungBenoetigt' | 'bezeichnungWarenkorb' | 'bezeichnungVorhanden' | 'bezeichnungBestellungen', e: Event) {
    if (!rubrik) return;
    const el = e.currentTarget as HTMLInputElement;
    fehler = '';
    try {
      await onAendern(rubrik.id, { [feld]: el.value });
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    }
    el.value = WOERTER.find((w) => w[0] === feld)?.[2] ?? el.value;
  }

  // Alle eigenen Farben zurück auf die Standardfarbe des jeweiligen Farbtons.
  let frageZurueck = $state(false);
  const eigeneAnzahl = $derived(rubriken.filter((r) => leseEigeneFarbe(r.farbe)).length);
  async function setzeAlleZurueck() {
    frageZurueck = false;
    for (const r of rubriken) if (leseEigeneFarbe(r.farbe)) await onAendern(r.id, { farbe: String(farbton(r.farbe)) });
  }

  async function benenne() {
    if (!rubrik || name.trim() === rubrik.name) return;
    fehler = '';
    try {
      await onAendern(rubrik.id, { name });
    } catch (e) {
      fehler = e instanceof Error ? e.message : 'Das hat nicht geklappt.';
      name = rubrik.name;
    }
  }
  const text = (r: Rubrik) => {
    const n = zahlen[r.id] ?? 0;
    return r.typ === 'abos' ? (n > 0 ? `${n} ${n === 1 ? 'Abo' : 'Abos'}` : 'Noch keine Abos') : n > 0 ? `${n} Artikel` : 'Noch leer';
  };
</script>

{#if rubrik}
  <p class="muted" style="margin-top:0">Tippe eine Kachel an, dann änderst du sie hier. Auf dem Startbildschirm hält man eine Kachel nur noch zum Verschieben.</p>
  <div class="kachelwahl" role="listbox" aria-label="Kachel wählen">
    {#each rubriken as r (r.id)}
      <button type="button" class="mini" class:an={r.id === rubrik.id} class:aus={r.versteckt} role="option" aria-selected={r.id === rubrik.id} aria-label={r.name} style={farbStil(r.farbe)} onclick={() => (gewaehlt = r.id)}>
        <Icon name={r.symbol === 'bag' ? 'cart' : r.symbol} size={22} />
      </button>
    {/each}
  </div>

  <div class="probe-kachel">
    <div class="tile" class:versteckt={rubrik.versteckt} style={farbStil(aktuelleFarbe)} aria-label="Probekachel {rubrik.name}">
      <Icon name={rubrik.symbol === 'bag' ? 'cart' : rubrik.symbol} size={44} />
      <span class="tb"><span class="tn">{rubrik.name}</span><span class="tc">{text(rubrik)}</span></span>
    </div>
  </div>

  <p class="lbl">Farbe</p>
  <Farbmischer eigen={!!leseEigeneFarbe(rubrik.farbe)} wert={mischerWert} onAendern={(c) => (entwurf = { ...c, t: mischerWert.t })} onFertig={(c) => setzeFarbe(eigeneFarbe({ ...c, t: mischerWert.t }))} />
  <div class="mknoepfe">
    <button type="button" class="btn zweit" onclick={() => setzeFarbe(String(farbton(rubrik.farbe)))}>Standard</button>
    <button type="button" class="btn zweit" onclick={merkeFarbe}>+ Farbe merken</button>
  </div>
  {#if gemerkt.length}
    <div class="gemerkt" aria-label="Gemerkte Farben">
      {#each gemerkt as f (f)}
        <span class="gm">
          <button type="button" class="gmfarbe" style={farbStil(f)} aria-label="Gemerkte Farbe {f} verwenden" aria-pressed={aktuelleFarbe === f} onclick={() => setzeFarbe(f)}>{#if aktuelleFarbe === f}✓{/if}</button>
          <button type="button" class="gmx" aria-label="Gemerkte Farbe {f} entfernen" onclick={() => entferneGemerkte(f)}>×</button>
        </span>
      {/each}
    </div>
  {/if}

  <WertKnopf titel="Stufe" text="Wie kräftig die Farbe ist: von blass bis satt, gleicher Farbton." optionen={STUFE_OPTIONEN} wert={aktuelleStufe} onWahl={setzeStufe} />
  <WertKnopf titel="Schriftfarbe" text="Automatisch wählt weiss oder dunkel nach Kontrast." optionen={SCHRIFTFARBEN} wert={mischerWert.t ?? 'auto'} onWahl={setzeSchriftfarbe} />

  <label class="lbl" for="kachelname">Name</label>
  <input id="kachelname" class="field" bind:value={name} maxlength="40" autocomplete="off" onchange={benenne} />
  {#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}

  <WertKnopf titel="Auf der Startseite" text="Ausgeblendet: die Kachel steht nicht mehr auf dem Startbildschirm, die Rubrik bleibt aber erhalten und über die Suche erreichbar." optionen={[{ id: 'aus', text: 'Versteckt' }, { id: 'ein', text: 'Sichtbar' }]} wert={rubrik.versteckt ? 'aus' : 'ein'} onWahl={(id) => onAendern(rubrik.id, { versteckt: id === 'aus' })} />

  {#if WOERTER.length}
    <p class="lbl">Reiternamen</p>
    {#each WOERTER as [feld, titel, wert], i (feld)}
      <label class="lbl" for="w-{feld}">{titel}</label>
      <div class="wzeile">
        <input id="w-{feld}" class="field" value={wert} maxlength="20" autocomplete="off" onchange={(e) => benenneWort(feld, e)} />
        {#if i < 3}
          <button type="button" class="iconknopf" aria-label="Symbol für {titel} wählen" aria-expanded={iconOffen === i} onclick={() => (iconOffen = iconOffen === i ? null : (i as 0 | 1 | 2))}><Icon name={reiterIcon(rubrik, i as 0 | 1 | 2)} size={24} /></button>
        {/if}
      </div>
      {#if i < 3 && iconOffen === i}
        <div class="icongitter" role="group" aria-label="Symbole">
          {#each REITER_ICONS as n (n)}
            <button type="button" class="iconwahl" class:aktiv={reiterIcon(rubrik, i as 0 | 1 | 2) === n} aria-label={n.replace('_', ' ')} onclick={() => waehleIcon(i as 0 | 1 | 2, n)}><Icon name={n} size={26} /></button>
          {/each}
          <button type="button" class="btn zweit iconstd" onclick={() => waehleIcon(i as 0 | 1 | 2, null)}>Standard</button>
        </div>
      {/if}
    {/each}
  {/if}

  <button class="btn zweit" type="button" onclick={() => onBearbeiten(rubrik.id)}>Farbe, Reiter und Löschen …</button>

  {#if eigeneAnzahl > 0}
    {#if frageZurueck}
      <div class="warnbox" role="alert">
        <p>Alle {eigeneAnzahl} eigenen Farben zurücksetzen? Der Farbton bleibt, Stufe und Schriftfarbe gehen auf Standard.</p>
        <div class="mknoepfe">
          <button type="button" class="btn" onclick={setzeAlleZurueck}>Ja, zurücksetzen</button>
          <button type="button" class="btn zweit" onclick={() => (frageZurueck = false)}>Nein</button>
        </div>
      </div>
    {:else}
      <button class="btn zweit" type="button" onclick={() => (frageZurueck = true)}>Alle eigenen Farben zurücksetzen …</button>
    {/if}
  {/if}
{:else}
  <p class="muted">Es gibt noch keine Rubrik.</p>
{/if}
