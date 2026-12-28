<script lang="ts">
  import { ladenWebsite } from '../lib/abosIcon';
  import AboIcon from './AboIcon.svelte';
  import { onMount, tick, untrack } from 'svelte';
  import { einheitMitZahl } from '../lib/mehrzahl';
  import { bestellAnzahl } from '../lib/einheiten';
  import { aendereArtikelFeld, ladeListenInhalt, loescheArtikel, setzePreis, setzeStatus, setzeStatusMehrere, setzeVerborgen, stelleArtikelWiederHer, type ArtikelAenderung, type ListenEintrag } from '../lib/artikel';
  import { anzeige } from '../lib/anzeige.svelte';
  import { db } from '../lib/instanz';
  import { gruppiereKategorien, ladeKategorieReihenfolge, ladeKategorien, ordneTeilmenge, setzeKategorieReihenfolge, wendeReihenfolgeAn, type KategorieGruppe } from '../lib/kategorien';
  import { normalisiereName, suchSchluessel } from '../lib/normalisieren';
  import { gesamtsumme } from '../lib/summe';
  import { holeMeta, setzeMeta } from '../lib/db';
  import { bestellungenName, LOKALER_BENUTZER, warenkorbName } from '../lib/rubriken';
  import { merkeLadenGeoeffnet } from '../lib/listen';
  import { zeigeFehlerToast, zeigeToast } from '../lib/toast.svelte';
  import type { Artikel, ArtikelStatus, Kategorie, Liste, Oberkategorie, Rubrik } from '../lib/types';
  import { wischen } from '../lib/wischen';
  import { Ziehen } from '../lib/ziehen.svelte';
  import ArtikelDetail from './ArtikelDetail.svelte';
  import ArtikelMenue, { type MenueAktion } from './ArtikelMenue.svelte';
  import FotoBild from './FotoBild.svelte';
  import FotoBlatt from './FotoBlatt.svelte';
  import Icon from './Icon.svelte';
  import ReiterLeiste from './ReiterLeiste.svelte';
  import KategorieWahl from './KategorieWahl.svelte';
  import Markiert from './Markiert.svelte';
  import NeuerArtikel from './NeuerArtikel.svelte';
  import PreisBlatt from './PreisBlatt.svelte';
  import SchnellAnzahl from './SchnellAnzahl.svelte';
  import SchnellLaeden from './SchnellLaeden.svelte';
  import SchnellNotiz from './SchnellNotiz.svelte';
  import { NEU_SICHTBAR, SCANNER_SICHTBAR } from '../lib/variante';
  import { ladeArtikelPerCode, setzeArtikelAufListe } from '../lib/strichcode';
  import ScanBlatt from './ScanBlatt.svelte';
  import ScanBekannt from './ScanBekannt.svelte';
  import { ladeUnterwegs, legeBestellungAn, zaehleNichtErhalten, type BestellungEingabe } from '../lib/bestellungen';
  import { ladeAnbieter, ladeZahlungsarten, legeAnbieterAn, legeZahlungsartAn, stelleStandardSicher } from '../lib/zahlung';
  import BestellungBlatt from './BestellungBlatt.svelte';
  import BestellungenListe from './BestellungenListe.svelte';
  import Vorschau from './Vorschau.svelte';
  import { reiterIcon } from '../lib/reiterIcons';
  import { farbStil } from '../lib/farben';
  import { ladeReiterZu, speichereReiterZu, type ReiterZu } from '../lib/reiterZu';
  import { entferneWort, passtZuSuche, suchWoerter, waehleWortChips, wortSchluessel } from '../lib/suche';
  import WortChips from './WortChips.svelte';
  import Knopfleiste from './Knopfleiste.svelte';
  import WortErsetzen from './WortErsetzen.svelte';
  import SchnellPrio from './SchnellPrio.svelte';

  let {
    rubrik,
    liste,
    fokusArtikelId = null,
    onZurueck,
    onHome,
    onRechner,
    onEinstellungen,
    onSucheUeberall,
  }: { rubrik: Rubrik; liste: Liste; fokusArtikelId?: string | null; onZurueck: () => void; onHome: () => void; onRechner: () => void; onEinstellungen: () => void; /** Öffnet die Suche überall, mit dem Suchtext aus diesem Laden. */ onSucheUeberall: (text: string) => void } = $props();
  // Kommt man aus der Suche, wird der gefundene Artikel geöffnet, angezeigt und gelb hinterlegt.
  let fokusId = $state<string | null>(untrack(() => fokusArtikelId));

  // Die drei Felder (Benötigt, Mitte, Sortiment) sind wie in rShopping Schalter: ausgegraut = diese Artikel stehen nicht in der Liste.
  // Nur das mittlere Feld hat ein ✕: eingeklappt ist es nur ein Symbol, und seine Artikel gehen ins Sortiment.
  let zu = $state<ReiterZu>(untrack(() => ladeReiterZu(rubrik.id)));
  let bestellungen = $state(false);
  const wkAn = $derived(anzeige.warenkorb && !zu.eingeklappt);
  const aktivK = (k: 'b' | 'w' | 'v') => !zu[k] && (k !== 'w' || wkAn);
  /** Was die Liste gerade zeigt: ein Status, mehrere (a), keinen (n) oder die Bestellungen (o). */
  const tab = $derived.by((): 'b' | 'w' | 'v' | 'a' | 'o' | 'n' => {
    if (bestellungen) return 'o';
    const k = (['b', 'w', 'v'] as const).filter(aktivK);
    return k.length === 0 ? 'n' : k.length === 1 ? k[0]! : 'a';
  });
  function sichere() {
    speichereReiterZu(rubrik.id, zu);
  }
  function schalte(k: 'b' | 'w' | 'v') {
    zu = { ...zu, [k]: !zu[k] };
    bestellungen = false;
    sichere();
  }
  /** Zeigt den Status des Artikels (schaltet ihn bei Bedarf wieder ein). */
  function waehleReiter(k: 'b' | 'w' | 'v') {
    bestellungen = false;
    if (k === 'w' && zu.eingeklappt) zu = { ...zu, eingeklappt: false, w: false };
    else if (zu[k]) zu = { ...zu, [k]: false };
    sichere();
  }
  /** ✕ am mittleren Feld: einklappen, und was dort liegt, geht ins Sortiment (mit «Rückgängig»). */
  async function klappeMitteEin() {
    const ids = eintraege.filter((e) => reiterVon(e) === 'w').map((e) => e.artikel.id);
    const zurueck = ids.length ? await setzeStatusMehrere(db, rubrik.id, ids, 'vorhanden', LOKALER_BENUTZER, liste.id) : null;
    zu = { ...zu, eingeklappt: true };
    sichere();
    await laden();
    if (zurueck) {
      zeigeToast(`${ids.length} ${wkName} → ${rubrik.bezeichnungVorhanden}`, async () => {
        await zurueck();
        zu = { ...zu, eingeklappt: false, w: false };
        sichere();
        await laden();
      });
    }
  }
  function klappeMitteAuf() {
    zu = { ...zu, eingeklappt: false, w: false };
    bestellungen = false;
    sichere();
  }
  // Online-Läden haben zusätzlich den Reiter «Bestellungen» (zuerst nur in der Testversion).
  const istOnline = $derived(NEU_SICHTBAR && (liste.onlineHaendler || /^online/i.test(liste.name)));
  let bestellNeu = $state(0);
  let nichtErhalten = $state(0);
  let unterwegs = $state.raw(new Map<string, string>());
  async function zaehleBestellungen() {
    // Die Ids vorher festhalten: Beim Verlassen der Seite sind `rubrik` und `liste` schon weg.
    const rubrikId = rubrik.id;
    const listeId = liste.id;
    const online = istOnline;
    // Den Vermerk «unterwegs» sehen alle Läden der Rubrik, den Zähler nur der Online-Laden.
    unterwegs = await ladeUnterwegs(db, rubrikId);
    if (online) nichtErhalten = (await zaehleNichtErhalten(db))[listeId] ?? 0;
  }

  // «Bestellen» in der Kasse: die Artikel dort stehen schon im Bestellformular.
  type Bestellblatt = { positionen: { text: string; artikelId: string; anzahl: number; preis: string }[]; anbieter: Awaited<ReturnType<typeof ladeAnbieter>>; zahlungsarten: Awaited<ReturnType<typeof ladeZahlungsarten>> };
  let bestellblatt = $state.raw<Bestellblatt | null>(null);
  async function bestellen() {
    await stelleStandardSicher(db);
    const [anbieter, zahlungsarten] = await Promise.all([ladeAnbieter(db), ladeZahlungsarten(db)]);
    const positionen = eintraege
      .filter((e) => reiterVon(e) === 'w')
      .sort((a, b) => a.artikel.name.localeCompare(b.artikel.name, 'de-CH'))
      .map((e) => ({ text: e.artikel.name, artikelId: e.artikel.id, anzahl: bestellAnzahl(e.zeile.anzahl, einheiten.get(e.zeile.einheitId ?? '')), preis: e.preis != null ? e.preis.toFixed(2) : '' }));
    bestellblatt = { positionen, anbieter, zahlungsarten };
  }
  async function bestellungSpeichern(e: BestellungEingabe) {
    const ausKasse = bestellblatt?.positionen.map((p) => p.artikelId) ?? [];
    await legeBestellungAn(db, rubrik.id, liste.id, { ...e, ausKasse });
    bestellblatt = null;
    await laden();
    zeigeToast('Bestellung gespeichert');
  }
  onMount(zaehleBestellungen);
  let eintraege = $state.raw<ListenEintrag[]>([]);
  let gruppen = $state.raw<KategorieGruppe[]>([]);
  let eigeneReihenfolge = $state.raw<string[]>([]);
  // Reihenfolge der Artikel in diesem Laden: nach Kategorie (mit Gruppen), A–Z oder nach Priorität (flach).
  type ArtikelSort = 'kategorie' | 'alphabet' | 'prioritaet';
  const ARTIKEL_SORT: ArtikelSort[] = ['kategorie', 'alphabet', 'prioritaet'];
  const ARTIKEL_SORT_TEXT: Record<ArtikelSort, string> = { kategorie: 'nach Kategorie', alphabet: 'A–Z', prioritaet: 'nach Priorität' };
  let artikelSort = $state<ArtikelSort>('kategorie');
  // Gruppen sind standardmässig eingeklappt. `ausnahmen` kehrt den Standard für einzelne Gruppen um.
  let standardOffen = $state(untrack(() => !anzeige.gruppenZu));
  let ausnahmen = $state.raw<Set<string>>(new Set());
  let einheiten = $state.raw<Map<string, string>>(new Map());
  let geladen = $state(false);
  /** Höhe der Kopfzeile als --barh am Wurzelelement, damit Suchfeld und Reiter genau darunter haften (Titelgrösse und Knopflage ändern sie). */
  function messeKopf(el: HTMLElement) {
    const setze = () => document.documentElement.style.setProperty('--barh', `${el.offsetHeight}px`);
    setze();
    const ro = new ResizeObserver(setze);
    ro.observe(el);
    return { destroy: () => { ro.disconnect(); document.documentElement.style.removeProperty('--barh'); } };
  }
  let filterOffen = $state(false);
  let filter = $state('');
  let filterFeld: HTMLInputElement | undefined = $state();
  let sheet = $state<null | { typ: 'scan' } | { typ: 'scanBekannt'; artikel: Artikel; code: string; anzahl: number; einheitId: string | null; schon: boolean } | { typ: 'neu'; name: string; scanCode?: string; vorlageId?: string } | { typ: 'detail' | 'anzahl' | 'preis' | 'prio' | 'notiz' | 'laeden' | 'kat' | 'foto'; eintrag: ListenEintrag }>(null);
  let menue = $state.raw<null | { eintrag: ListenEintrag; x: number; y: number }>(null);

  async function laden() {
    // Die Ids vorher festhalten: Verlässt man die Seite während des Ladens, sind `rubrik` und `liste` schon weg.
    const rubrikId = rubrik.id;
    const listeId = liste.id;
    eintraege = await ladeListenInhalt(db, rubrikId, listeId);
    const k = await ladeKategorien(db);
    gruppen = gruppiereKategorien(k.ober, k.kategorien);
    eigeneReihenfolge = await ladeKategorieReihenfolge(db, listeId);
    const gespeichert = await holeMeta<string>(db, `artikel-sortierung:${listeId}`);
    artikelSort = ARTIKEL_SORT.find((x) => x === gespeichert) ?? 'kategorie';
    einheiten = new Map((await db.einheiten.toArray()).map((e) => [e.id, e.name]));
    await zaehleBestellungen();
    geladen = true;
  }
  onMount(async () => {
    void merkeLadenGeoeffnet(db, liste.id);
    await laden();
    if (!fokusId) return;
    const e = eintraege.find((x) => x.artikel.id === fokusId);
    if (!e) return;
    waehleReiter(reiterVon(e));
    ausnahmen = new Set([e.artikel.kategorieId]);
    await tick();
    document.querySelector(`[data-artikel="${fokusId}"]`)?.scrollIntoView({ block: 'center' });
  });

  // Strichcode gelesen: Kennt die App ihn, kommt der Artikel mit Anzahl und Einheit sofort auf die Liste.
  // Sonst öffnet sich «Neuer Artikel» mit Name und Bild aus dem Katalog (falls vorhanden).
  async function nachScan(code: string) {
    sheet = null;
    const a = await ladeArtikelPerCode(db, code);
    if (!a) {
      sheet = { typ: 'neu', name: '', scanCode: code };
      return;
    }
    const zeile = await db.artikelRubriken.where('[artikelId+rubrikId]').equals([a.id, rubrik.id]).first();
    const vorhanden = !!zeile && zeile.geloeschtAm === null;
    const eintrag = eintraege.find((x) => x.artikel.id === a.id);
    sheet = {
      typ: 'scanBekannt',
      artikel: a,
      code,
      anzahl: vorhanden && zeile!.status === 'benoetigt' ? zeile!.anzahl : 1,
      einheitId: vorhanden ? zeile!.einheitId : (a.standardEinheitId ?? null),
      schon: !!eintrag && eintrag.zeile.status === 'benoetigt',
    };
  }
  async function scanSpeichern(a: Artikel, anzahl: number, einheitId: string | null) {
    await setzeArtikelAufListe(db, a.id, rubrik.id, liste.id, anzahl, einheitId);
    sheet = null;
    await laden();
    zeigeToast(`${a.name} steht auf der Liste`);
  }

  // Aus «Neuer Artikel»: Der Vorschlag steht schon in dieser Liste, also dorthin springen und ihn markieren.
  async function zeigeArtikel(id: string) {
    const e = eintraege.find((x) => x.artikel.id === id);
    sheet = null;
    if (!e) return;
    waehleReiter(reiterVon(e));
    filterOffen = false;
    filter = '';
    fokusId = id;
    // Die Gruppe des Artikels muss offen sein, egal ob alle auf- oder zugeklappt sind.
    const k = e.artikel.kategorieId;
    if (!istOffen(k)) {
      const n = new Set(ausnahmen);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      ausnahmen = n;
    }
    await tick();
    document.querySelector(`[data-artikel="${id}"]`)?.scrollIntoView({ block: 'center' });
  }

  async function filterUmschalten() {
    filterOffen = !filterOffen;
    filter = '';
    if (filterOffen) {
      await tick();
      filterFeld?.focus();
    }
  }

  // Ist der Warenkorb ausgeschaltet, gelten Artikel darin als «benötigt» (so gehen sie nicht verloren).
  const statusVon = (e: ListenEintrag): ArtikelStatus => (e.zeile.status === 'imWarenkorb' && !wkAn ? 'benoetigt' : e.zeile.status);
  const reiterVon = (e: ListenEintrag): 'b' | 'w' | 'v' => {
    const st = statusVon(e);
    return st === 'imWarenkorb' ? 'w' : st === 'vorhanden' ? 'v' : 'b';
  };
  const wkName = $derived(warenkorbName(rubrik));
  // Ausgeschalteter Warenkorb: der Reiter «Warenkorb» ist weg, ein offener Reiter fällt auf «Einkauf» zurück.
  // Wischen: nach rechts wischen führt zurück zur Läden-Liste.
  $effect(() => {
    if (!anzeige.wischen) return;
    return wischen({ rechts: () => onZurueck() });
  });

  $effect(() => {
  });
  const schluessel = $derived(filterOffen ? suchSchluessel(filter) : '');
  /** Beim Suchen in der Liste: «hinzufügen» für einen Namen, den es in dieser Liste noch nicht gibt. */
  const neuName = $derived(schluessel && !eintraege.some((e) => e.artikel.nameNorm === schluessel) ? normalisiereName(filter) : '');
  // Die Lupe in der Liste sucht nur in dieser Liste (beide Reiter bleiben gezählt).
  // Verborgene Artikel (Sortiment) erscheinen nur bei einer Suche.
  const verborgenAnz = $derived(eintraege.filter((e) => e.zeile.verborgen).length);
  const basis = $derived(schluessel ? eintraege : eintraege.filter((e) => !e.zeile.verborgen));
  const imFilter = $derived(schluessel ? basis.filter((e) => passtZuSuche(`${e.artikel.nameNorm} ${e.artikel.notiz ? suchSchluessel(e.artikel.notiz) : ''}`, filter)) : basis);
  // Beim Suchen zeigt die Liste Treffer aus allen Reitern (ausser den Bestellungen), damit kein Fund fehlt.
  const sichtbar = $derived(schluessel && tab !== 'o' ? imFilter : imFilter.filter((e) => aktivK(reiterVon(e))));
  // Wort-Chips unter der Suchzeile: Wörter aus den Treffern dieser Liste.
  const chips = $derived(schluessel ? waehleWortChips(imFilter.map((e) => e.artikel.name), filter) : []);
  let ersetzenOffen = $state(false);
  let gewaehlteWoerter = $state<string[]>([]);
  const aktivWoerter = $derived(schluessel ? gewaehlteWoerter.filter((w) => suchWoerter(filter).includes(wortSchluessel(w))) : []);
  const anzahlB = $derived(imFilter.filter((e) => reiterVon(e) === 'b').length);
  const anzahlW = $derived(imFilter.filter((e) => reiterVon(e) === 'w').length);
  const anzahlV = $derived(imFilter.filter((e) => reiterVon(e) === 'v').length);
  const anzahlAlle = $derived(imFilter.length);
  /** Wie viele Reiter die Leiste zeigt: Einkauf und Auswahl immer, dazu Warenkorb, Alle und die Bestellungen der Online-Läden. */
  const anzahlReiter = $derived(2 + (wkAn ? 1 : 0));
  const anderswo = $derived(
    [
      { k: 'b', n: anzahlB, t: rubrik.bezeichnungBenoetigt },
      { k: 'w', n: anzahlW, t: wkName },
      { k: 'v', n: anzahlV, t: rubrik.bezeichnungVorhanden },
    ].filter((x) => x.k !== tab && x.n > 0 && (x.k !== 'w' || wkAn)),
  );
  const bekannt = $derived(new Set(gruppen.flatMap((g) => g.kategorien.map((k) => k.id))));
  const ohneZuordnung = $derived(sichtbar.filter((e) => !bekannt.has(e.artikel.kategorieId)));

  type GruppeAnsicht = { k: Kategorie; ober: Oberkategorie; zeigeOber: boolean; eintraege: ListenEintrag[] };
  /** Alle Kategorien in der Reihenfolge dieses Ladens (eigene Reihenfolge, sonst Standard). */
  const alleKategorien = $derived(
    wendeReihenfolgeAn(gruppen.flatMap((g) => g.kategorien.map((k) => ({ id: k.id, k, ober: g.ober }))), eigeneReihenfolge),
  );
  const sichtbareGruppen = $derived.by(() => {
    const aus: GruppeAnsicht[] = [];
    let vorherOber = '';
    for (const { k, ober } of alleKategorien) {
      const eintraege = sichtbar.filter((e) => e.artikel.kategorieId === k.id).sort((a, b) => name(a.artikel.name, b.artikel.name));
      if (eintraege.length === 0) continue;
      aus.push({ k, ober, zeigeOber: ober.id !== vorherOber, eintraege });
      vorherOber = ober.id;
    }
    return aus;
  });
  // Bei einer Suche sind alle Gruppen offen, damit Treffer sichtbar sind.
  const istOffen = (id: string) => !!schluessel || standardOffen !== ausnahmen.has(id);
  const alleOffen = $derived(sichtbareGruppen.length > 0 && sichtbareGruppen.every((g) => istOffen(g.k.id)));
  function umschaltenGruppe(id: string) {
    const n = new Set(ausnahmen);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    ausnahmen = n;
  }
  function alleUmschalten() {
    standardOffen = !alleOffen;
    ausnahmen = new Set();
  }

  async function sortWeiter() {
    const n = ARTIKEL_SORT[(ARTIKEL_SORT.indexOf(artikelSort) + 1) % ARTIKEL_SORT.length] as ArtikelSort;
    artikelSort = n;
    await setzeMeta(db, `artikel-sortierung:${liste.id}`, n);
    zeigeToast(`Sortierung: ${ARTIKEL_SORT_TEXT[n]}`);
  }
  const flachSortiert = $derived(
    [...sichtbar].sort((a, b) =>
      artikelSort === 'prioritaet' ? b.artikel.prioritaet - a.artikel.prioritaet || name(a.artikel.name, b.artikel.name) : name(a.artikel.name, b.artikel.name),
    ),
  );

  // Gruppen verschieben: nur eingeklappte, 1 Sekunde halten und ziehen. Die Reihenfolge gilt für diesen Laden.
  const gz = new Ziehen({
    elemente: '.kliste .kgruppe[data-id]',
    ids: () => sichtbareGruppen.map((g) => g.k.id),
    onAbsetzen: async (neu) => {
      try {
        await setzeKategorieReihenfolge(db, liste.id, ordneTeilmenge(alleKategorien.map((x) => x.id), neu));
        zeigeToast('Reihenfolge für ' + liste.name + ' gespeichert');
      } catch (e) {
        zeigeFehlerToast(e instanceof Error ? e.message : 'Verschieben hat nicht geklappt.');
      }
      await laden();
    },
    onHalten: () => {},
  });

  const name = (a: string, b: string) => a.localeCompare(b, 'de-CH', { numeric: true });
  const inKategorie = (id: string) => sichtbar.filter((e) => e.artikel.kategorieId === id).sort((a, b) => name(a.artikel.name, b.artikel.name));
  const menge = (e: ListenEintrag) => {
    const einheit = e.zeile.einheitId ? einheiten.get(e.zeile.einheitId) : '';
    // Ohne gesetzte Einheit steht eine leere Klammer als Hinweis, dass dort eine hingehört.
    return `${e.zeile.anzahl} ${einheit ? einheitMitZahl(einheit, e.zeile.anzahl) : '( )'}`;
  };

  function menueOeffnen(ev: MouseEvent, e: ListenEintrag) {
    const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
    menue = { eintrag: e, x: r.right, y: r.bottom };
  }
  function menueWahl(a: MenueAktion) {
    const e = menue?.eintrag;
    menue = null;
    if (!e) return;
    if (a === 'abhaken') void umschalten(e);
    else if (a === 'vorhanden') void aufStatus(e, 'vorhanden');
    else if (a === 'zurueck') void aufStatus(e, 'benoetigt');
    else if (a === 'loeschen') void artikelLoeschen(e.artikel);
    else if (a === 'verbergen' || a === 'anzeigen') void verbergen(e, a === 'verbergen');
    else if (a === 'variante') sheet = { typ: 'neu', name: '', vorlageId: e.artikel.id };
    else sheet = { typ: a === 'prioritaet' ? 'prio' : a === 'kategorie' ? 'kat' : a, eintrag: e };
  }

  /** Schnellmenü: ändert ein Feld, speichert sofort und bietet «Rückgängig» an. */
  async function schnell(e: ListenEintrag, teil: Partial<ArtikelAenderung>) {
    const zurueck = await aendereArtikelFeld(db, e.artikel.id, rubrik.id, teil);
    sheet = null;
    await laden();
    zeigeToast('Gespeichert', async () => {
      try {
        await zurueck();
      } catch (err) {
        zeigeFehlerToast(err instanceof Error ? err.message : 'Rückgängig hat nicht geklappt.');
      }
      await laden();
    });
  }
  async function preisSpeichern(e: ListenEintrag, preis: number | null, pack: { menge: number; einheitId: string } | null) {
    await setzePreis(db, e.artikel.id, liste.id, preis, pack);
    sheet = null;
    await laden();
    zeigeToast(preis === null ? 'Preis gelöscht' : `Preis gespeichert: ${preis.toFixed(2)} CHF`);
  }

  const summe = $derived(gesamtsumme(eintraege.filter((e) => reiterVon(e) === tab).map((e) => ({ preis: e.preis, anzahl: bestellAnzahl(e.zeile.anzahl, einheiten.get(e.zeile.einheitId ?? '')) }))));
  const hatPreise = $derived(eintraege.some((e) => reiterVon(e) === tab && e.preis !== null));

  async function artikelLoeschen(a: Artikel) {
    await loescheArtikel(db, a.id);
    sheet = null;
    await laden();
    zeigeToast(`${a.name} gelöscht`, async () => {
      try {
        await stelleArtikelWiederHer(db, a.id);
      } catch (e) {
        zeigeFehlerToast(e instanceof Error ? e.message : 'Wiederherstellen hat nicht geklappt.');
      }
      await laden();
    });
  }

  /** Setzt einen Artikel auf einen Status, mit Meldung und «Rückgängig». */
  async function verbergen(e: ListenEintrag, ja: boolean) {
    await setzeVerborgen(db, rubrik.id, e.artikel.id, ja);
    await laden();
    zeigeToast(ja ? 'Verborgen. Die Suche findet den Artikel weiterhin.' : 'Wieder sichtbar im Sortiment.', async () => {
      await setzeVerborgen(db, rubrik.id, e.artikel.id, !ja);
      await laden();
    });
  }
  async function aufStatus(e: ListenEintrag, neu: ArtikelStatus) {
    const vorher = e.zeile.status;
    await setzeStatus(db, rubrik.id, e.artikel.id, neu, LOKALER_BENUTZER, undefined, liste.id);
    await laden();
    const text = neu === 'imWarenkorb' ? `${e.artikel.name} → ${wkName}` : neu === 'vorhanden' ? `${e.artikel.name} abgehakt` : `${e.artikel.name} steht auf der Liste`;
    zeigeToast(text, async () => {
      await setzeStatus(db, rubrik.id, e.artikel.id, vorher, LOKALER_BENUTZER, 'rueckgaengig', liste.id);
      await laden();
    });
  }
  /** Das Symbol links: Einkauf → Warenkorb (oder direkt abhaken), Warenkorb → vorhanden, Auswahl → auf die Liste. */
  async function umschalten(e: ListenEintrag) {
    const t = reiterVon(e);
    await aufStatus(e, t === 'b' ? (wkAn ? 'imWarenkorb' : 'vorhanden') : t === 'w' ? 'vorhanden' : 'benoetigt');
  }

  /** An der Kasse: alle Artikel im Warenkorb dieses Ladens sind vorhanden. */
  async function kasse() {
    const ids = eintraege.filter((e) => reiterVon(e) === 'w').map((e) => e.artikel.id);
    if (ids.length === 0) return;
    const zurueck = await setzeStatusMehrere(db, rubrik.id, ids, 'vorhanden', LOKALER_BENUTZER, liste.id);
    await laden();
    zeigeToast(`${ids.length} ${ids.length === 1 ? 'Artikel' : 'Artikel'} abgehakt`, async () => {
      await zurueck();
      await laden();
    });
  }

  /** Rollt den angetippten Reiter ins Bild, falls die Leiste (vier Reiter) wischbar ist. */
  function zeigeReiter(e: MouseEvent) {
    (e.currentTarget as HTMLElement).scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }

  const ersterText = (e: ListenEintrag) => {
    const t = reiterVon(e);
    return t === 'b' ? (wkAn ? (wkName === 'Kasse' ? 'Zur Kasse legen' : `In den ${wkName === 'Im Warenkorb' ? 'Warenkorb' : wkName} legen`) : 'Abhaken') : t === 'w' ? 'Abhaken' : 'Auf die Liste setzen';
  };
  const zusatzEintraege = (e: ListenEintrag): { id: MenueAktion; text: string }[] => {
    const t = reiterVon(e);
    if (t === 'b' && wkAn) return [{ id: 'vorhanden', text: 'Direkt als vorhanden abhaken' }];
    if (t === 'w') return [{ id: 'zurueck', text: 'Zurück auf die Liste' }];
    if (t === 'v') return [e.zeile.verborgen ? { id: 'anzeigen', text: 'Wieder anzeigen' } : { id: 'verbergen', text: 'Verbergen (nur die Suche findet ihn)' }];
    return [];
  };
</script>

<header class="bar bar2" use:messeKopf>
  <div class="bz1">
    <div class="ttl">
      <div class="t1 ladenname"><AboIcon name={liste.name} website={ladenWebsite(liste)} farbton={liste.farbe ?? null} groesse={26} />{liste.name}</div>
      <div class="t2">{rubrik.name.toUpperCase()}{artikelSort !== 'kategorie' ? ` · ${ARTIKEL_SORT_TEXT[artikelSort].toUpperCase()}` : ''}</div>
    </div>
  </div>
  <Knopfleiste
    ebene="laden"
    knoepfe={{
      zurueck: { label: 'Zurück', icon: 'back', onclick: onZurueck },
      home: { label: 'Zum Startbildschirm', icon: 'home', onclick: onHome },
      sortieren: { label: `Sortierung: ${ARTIKEL_SORT_TEXT[artikelSort]}. Tippen zum Wechseln`, icon: artikelSort === 'kategorie' ? 'list' : undefined, text: artikelSort === 'kategorie' ? undefined : artikelSort === 'alphabet' ? 'A–Z' : '★', onclick: sortWeiter },
      listensuche: { label: 'In dieser Liste suchen', icon: filterOffen ? 'close' : 'listensuche', pressed: filterOffen, onclick: filterUmschalten },
      suche: { label: 'Suche überall', icon: 'search', onclick: () => onSucheUeberall(filterOffen ? filter.trim() : '') },
      rechner: { label: 'Preisrechner', icon: 'calc', onclick: onRechner },
      einstellungen: { label: 'Einstellungen', icon: 'sliders', onclick: onEinstellungen },
      scan: { label: 'Strichcode scannen', icon: 'scan', moeglich: SCANNER_SICHTBAR && tab !== 'o', onclick: () => (sheet = { typ: 'scan' }) },
      plus: { label: tab === 'o' ? 'Bestellung hinzufügen' : 'Artikel hinzufügen', icon: 'plus', onclick: () => (tab === 'o' ? bestellNeu++ : (sheet = { typ: 'neu', name: '' })) },
    }}
  />
</header>

<div class="kopfblock">
{#if filterOffen}
  <div class="filterzeile">
    <input bind:this={filterFeld} class="field" type="search" placeholder="Nur in {liste.name} suchen" autocomplete="off" aria-label="In dieser Liste suchen" bind:value={filter} />
  </div>
  {#if filter.trim()}
    <button type="button" id="ueberallsuchen" class="ueberall" class:gross={imFilter.length === 0} onclick={() => onSucheUeberall(filter.trim())}>
      <Icon name="search" size={18} />{imFilter.length === 0 ? `Nichts in diesem Laden. Überall suchen nach «${filter.trim()}»` : 'Überall suchen'}
    </button>
  {/if}
  <WortChips
    {chips}
    aktiv={aktivWoerter}
    onErsetzen={() => (ersetzenOffen = true)}
    onWahl={(w) => {
      gewaehlteWoerter = [...gewaehlteWoerter.filter((x) => wortSchluessel(x) !== wortSchluessel(w)), w];
      filter = `${filter.trim()} ${w} `;
      filterFeld?.focus();
    }}
    onEntfernen={(w) => {
      filter = entferneWort(filter, w);
      gewaehlteWoerter = gewaehlteWoerter.filter((x) => wortSchluessel(x) !== wortSchluessel(w));
      filterFeld?.focus();
    }}
  />
{/if}

{#snippet feld(k: 'b' | 'w' | 'v', name: string, n: number, pos: 0 | 1 | 2)}
  <button role="tab" id="tab-{k}" class:grau={!aktivK(k)} aria-selected={aktivK(k)} onclick={() => schalte(k)}><span class="rl">{name}</span><span class="n">{n}</span></button>
{/snippet}

<!-- Die drei Felder in der Farbe der Kachel; ausgegraut = nicht angezeigt. Nur das mittlere hat ein ✕. -->
<div class="reiterfarbe" style={farbStil(rubrik.farbe)}>
<ReiterLeiste klasse={wkAn || !anzeige.warenkorb ? '' : 'mitteZu'}>
  {@render feld('b', rubrik.bezeichnungBenoetigt, anzahlB, 0)}
  {#if anzeige.warenkorb}
    {#if zu.eingeklappt}
      <button role="tab" class="zu" id="tab-w" aria-selected="false" aria-label="{wkName} aufklappen" onclick={klappeMitteAuf}><Icon name={reiterIcon(rubrik, 1)} size={22} /></button>
    {:else}
      <button role="tab" id="tab-w" class:grau={zu.w} aria-selected={!zu.w} onclick={() => schalte('w')}><span class="rl">{wkName}</span><span class="n">{anzahlW}</span><span class="tabx" role="button" tabindex="-1" aria-label="{wkName} einklappen" onclick={(e) => { e.stopPropagation(); klappeMitteEin(); }} onkeydown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); klappeMitteEin(); } }}><Icon name="close" size={20} /></span></button>
    {/if}
  {/if}
  {@render feld('v', rubrik.bezeichnungVorhanden, anzahlV, 2)}
</ReiterLeiste>
</div>
{#if istOnline}
  <button type="button" id="tab-bestellungen" class="bestellband" class:rot={nichtErhalten > 0} aria-pressed={tab === 'o'} onclick={() => (bestellungen = true)}>
    <span>{bestellungenName(rubrik)}</span>
    <span class="n">{nichtErhalten > 0 ? `${nichtErhalten} offen` : 'alles erhalten'}</span>
  </button>
{/if}
</div>

{#snippet neuZeile()}
  {#if neuName}
    <button type="button" class="addrow" onclick={() => (sheet = { typ: 'neu', name: neuName })}><Icon name="plus" />«{neuName}» hinzufügen</button>
  {/if}
{/snippet}

{#snippet zeile(e: ListenEintrag)}
  <div class="row" data-artikel={e.artikel.id}>
    {#if reiterVon(e) === 'b'}
      {#if wkAn}
        <button class="chk benoetigt" aria-label="{e.artikel.name} → {wkName}" onclick={() => umschalten(e)}><Icon name={reiterIcon(rubrik, 0)} size={24} /></button>
      {:else}
        <button class="chk" aria-label="{e.artikel.name} abhaken" onclick={() => umschalten(e)}><Icon name="check" /></button>
      {/if}
    {:else if reiterVon(e) === 'w'}
      <button class="chk imwagen" aria-label="{e.artikel.name} abhaken" onclick={() => umschalten(e)}><Icon name={reiterIcon(rubrik, 1)} size={24} /></button>
    {:else}
      <button class="chk plus" aria-label="{e.artikel.name} auf die Liste setzen" onclick={() => umschalten(e)}><Icon name={reiterIcon(rubrik, 2)} size={24} /></button>
    {/if}
    {#if anzeige.fotos && e.artikel.fotoRef}
      <button class="rfoto" aria-label="Foto von {e.artikel.name}" onclick={() => (sheet = { typ: 'foto', eintrag: e })}><FotoBild ref={e.artikel.fotoRef} groesse={44} alt="" />{#if (e.artikel.weitereFotos?.length ?? 0) > 0}<span class="fotoplus" aria-label="{(e.artikel.weitereFotos?.length ?? 0) + 1} Fotos">+</span>{/if}</button>
    {/if}
    <button class="rmain rbtn" onclick={() => (sheet = { typ: 'detail', eintrag: e })} aria-label="{e.artikel.name} bearbeiten">
      <div class="rname">{#if fokusId === e.artikel.id}<span><mark>{e.artikel.name}</mark></span>{:else}<Markiert text={e.artikel.name} suche={filterOffen ? filter : ''} />{/if}</div>
      <div class="rsub">{#if unterwegs.has(e.artikel.id)}<span class="unterwegs">unterwegs · bestellt {unterwegs.get(e.artikel.id)!.slice(8, 10)}.{unterwegs.get(e.artikel.id)!.slice(5, 7)}.{' · '}</span>{/if}{#if e.zeile.verborgen}<span class="verborgen" aria-label="verborgen">verborgen · </span>{/if}{menge(e)}{#if anzeige.sterne && e.artikel.prioritaet > 0}<span class="stars" aria-label="{e.artikel.prioritaet} Sterne"> · {'★'.repeat(e.artikel.prioritaet)}</span>{/if}{#if anzeige.preis && e.preis !== null}<span class="rpreis"> · CHF {e.preis.toFixed(2)}{#if e.pack}{' '}<small>({e.pack.menge} {einheiten.get(e.pack.einheitId ?? '') ?? ''})</small>{/if}</span>{/if}{#if anzeige.notiz === 'text' && e.artikel.notiz} · <span class="notiztext">{e.artikel.notiz}</span>{/if}{#if anzeige.notiz === 'icon' && e.artikel.notiz}{' '}<span class="rnotiz" role="button" tabindex="0" aria-label="Notiz zu {e.artikel.name}: {e.artikel.notiz}" title={e.artikel.notiz} onclick={(ev) => { ev.stopPropagation(); sheet = { typ: 'notiz', eintrag: e }; }} onkeydown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); sheet = { typ: 'notiz', eintrag: e }; } }}><Icon name="note" size={16} /></span>{/if}</div>
      {#if anzeige.notiz === 'laufschrift' && e.artikel.notiz}<div class="rlauf notiztext"><Vorschau namen={[e.artikel.notiz]} modus="laufschrift" /></div>{/if}
    </button>
    {#if anzeige.menue}
      <button class="rdots" aria-label="Menü für {e.artikel.name}" aria-haspopup="menu" onclick={(ev) => menueOeffnen(ev, e)}><Icon name="dots" size={20} /></button>
    {/if}
  </div>
{/snippet}

{#if tab === 'o'}
  <BestellungenListe {rubrik} {liste} neuSignal={bestellNeu} onAenderung={laden} />
{:else}
{#if tab === 'n'}
  <p class="empty">Alle Reiter sind eingeklappt. Tippe ein Symbol an, oder suche oben und füge Artikel hinzu.</p>
  {@render neuZeile()}
{:else if geladen && sichtbar.length === 0}
  <p class="empty">
    {#if schluessel}Kein Treffer{tab === 'a' ? '' : ` unter «${tab === 'b' ? rubrik.bezeichnungBenoetigt : tab === 'w' ? wkName : rubrik.bezeichnungVorhanden}»`}{#if anderswo.length > 0}, aber {anderswo.map((a) => `${a.n} unter «${a.t}»`).join(' und ')}{/if}.{:else if eintraege.length === 0}Noch keine Artikel. Tippe auf «+», um den ersten anzulegen.{:else if tab === 'b'}Nichts auf der Liste.{:else if tab === 'w'}Nichts unter «{wkName}».{:else}Hier ist nichts.{/if}
  </p>
  {@render neuZeile()}
{/if}

{#if artikelSort !== 'kategorie'}
  <div class="flach">
    {#each flachSortiert as e (e.artikel.id)}{@render zeile(e)}{/each}
  </div>
  {#if sichtbar.length > 0}{@render neuZeile()}{/if}
{:else}
{#if sichtbareGruppen.length > 0 || ohneZuordnung.length > 0}
  <div class="alleleiste"><button type="button" class="alle" onclick={alleUmschalten}>{alleOffen ? 'Alle zuklappen' : 'Alle aufklappen'}</button></div>
{/if}

<div class="kliste">
  {#each sichtbareGruppen as g (g.k.id)}
    {@const offen = istOffen(g.k.id)}
    <div class="kgruppe" class:gehoben={gz.gehobenId === g.k.id} data-id={g.k.id} data-gruppe="k" style={gz.stil(g.k.id)}>
      {#if g.zeigeOber && !gz.gehobenId}<div class="ober">{g.ober.name}</div>{/if}
      <button
        type="button"
        class="chead"
        class:zu={!offen}
        aria-expanded={offen}
        onclick={() => gz.klick(() => umschaltenGruppe(g.k.id))}
        onpointerdown={(e) => {
          if (!offen) gz.beginn(e, g.k.id);
        }}
        onpointermove={gz.bewegen}
        onpointerup={gz.ende}
        onpointercancel={gz.abbruch}
        onpointerleave={gz.verlassen}
        oncontextmenu={(e) => e.preventDefault()}
      >
        <span class="ctog"><span class="chev"><Icon name="chevron" size={18} /></span><i class="dot" style="--ch:{g.k.farbe}"></i>{g.k.name} <span class="cn">{g.eintraege.length}</span></span>
      </button>
      {#if offen}
        {#each g.eintraege as e (e.artikel.id)}{@render zeile(e)}{/each}
      {/if}
    </div>
  {/each}
  {#if gz.gehobenId}
    <div class="kgruppe platzhalter" style="order:{gz.platz(gz.gehobenId)}" aria-hidden="true"></div>
  {/if}
  {#if ohneZuordnung.length}
    <div class="kgruppe" style="order:9999">
      <div class="ober">Weitere</div>
      {#each ohneZuordnung as e (e.artikel.id)}{@render zeile(e)}{/each}
    </div>
  {/if}
</div>
{#if sichtbar.length > 0}{@render neuZeile()}{/if}
{/if}

{/if}

{#if tab === 'v' && !schluessel && verborgenAnz > 0}
  <p class="verborgenzeile" id="verborgenzeile">{verborgenAnz} {verborgenAnz === 1 ? 'Artikel ist' : 'Artikel sind'} verborgen. Die Lupe oben findet {verborgenAnz === 1 ? 'ihn' : 'sie'}.</p>
{/if}

{#if tab === 'w' && anzahlW > 0}
  <div class="kassenbar" class:zwei={istOnline}>{#if istOnline}<button id="bestellenknopf" class="btn kassenknopf" type="button" onclick={bestellen}>Bestellen: {anzahlW} Artikel</button>{/if}<button class="btn kassenknopf" class:zweit={istOnline} type="button" onclick={kasse}>{#if rubrik.symbol === 'cart' || rubrik.symbol === 'bag'}<Icon name={reiterIcon(rubrik, 1)} size={24} />{/if}{rubrik.symbol === 'cart' || rubrik.symbol === 'bag' ? 'Zur Kasse: alle' : 'Alle'} {anzahlW} abhaken{hatPreise ? ` · CHF ${summe.summe.toFixed(2)}` : ''}</button></div>
{:else if anzeige.summenzeile && tab !== 'v' && tab !== 'a' && tab !== 'o' && hatPreise}
  <div class="summenbar">{tab === 'w' ? wkName : 'Summe'}: CHF {summe.summe.toFixed(2)}{#if summe.ohnePreis > 0}{' '}<span>· {summe.ohnePreis} ohne Preis</span>{/if}</div>
{/if}

{#if bestellblatt}
  <BestellungBlatt
    ziel={{ rubrikId: rubrik.id, listeId: liste.id }}
    startPositionen={bestellblatt.positionen}
    anbieter={bestellblatt.anbieter}
    zahlungsarten={bestellblatt.zahlungsarten}
    onSpeichern={bestellungSpeichern}
    onNeuerAnbieter={async (n) => { const a = await legeAnbieterAn(db, n); bestellblatt = { ...bestellblatt!, anbieter: await ladeAnbieter(db) }; return a.id; }}
    onNeueZahlungsart={async (n) => { const z = await legeZahlungsartAn(db, n); bestellblatt = { ...bestellblatt!, zahlungsarten: await ladeZahlungsarten(db) }; return z.id; }}
    onSchliessen={() => (bestellblatt = null)}
  />
{/if}

{#if ersetzenOffen}
  <WortErsetzen namen={imFilter.map((e) => e.artikel.name)} onSchliessen={() => (ersetzenOffen = false)} onFertig={laden} />
{/if}

{#if menue}
  <ArtikelMenue x={menue.x} y={menue.y} mitFoto={anzeige.fotos} ersterText={ersterText(menue.eintrag)} zusatz={zusatzEintraege(menue.eintrag)} onWahl={menueWahl} onSchliessen={() => (menue = null)} />
{/if}

{#if sheet?.typ === 'detail'}
  <ArtikelDetail
    artikel={sheet.eintrag.artikel}
    zeile={sheet.eintrag.zeile}
    {rubrik}
    {liste}
    preis={sheet.eintrag.preis}
    pack={sheet.eintrag.pack}
    onSchliessen={() => (sheet = null)}
    onFertig={async (rueckgaengig) => {
      sheet = null;
      await laden();
      if (rueckgaengig) {
        zeigeToast('Gespeichert', async () => {
          try {
            await rueckgaengig();
          } catch (e) {
            zeigeFehlerToast(e instanceof Error ? e.message : 'Rückgängig hat nicht geklappt.');
          }
          await laden();
        });
      }
    }}
    onLoeschen={artikelLoeschen}
  />
{:else if sheet?.typ === 'anzahl'}
  {@const e = sheet.eintrag}
  <SchnellAnzahl name={e.artikel.name} anzahl={e.zeile.anzahl} einheitId={e.zeile.einheitId} onSchliessen={() => (sheet = null)} onSpeichern={(anzahl, einheitId) => schnell(e, { anzahl, einheitId })} />
{:else if sheet?.typ === 'prio'}
  {@const e = sheet.eintrag}
  <SchnellPrio name={e.artikel.name} prioritaet={e.artikel.prioritaet} onSchliessen={() => (sheet = null)} onSpeichern={(prioritaet) => schnell(e, { prioritaet })} />
{:else if sheet?.typ === 'notiz'}
  {@const e = sheet.eintrag}
  <SchnellNotiz name={e.artikel.name} notiz={e.artikel.notiz ?? ''} onSchliessen={() => (sheet = null)} onSpeichern={(notiz) => schnell(e, { notiz })} />
{:else if sheet?.typ === 'preis'}
  {@const e = sheet.eintrag}
  <PreisBlatt name={e.artikel.name} {liste} preis={e.preis} pack={e.pack} einheitId={e.zeile.einheitId} onSchliessen={() => (sheet = null)} onSpeichern={(preis, pack) => preisSpeichern(e, preis, pack)} />
{:else if sheet?.typ === 'foto'}
  {@const e = sheet.eintrag}
  <FotoBlatt
    artikelId={e.artikel.id}
    name={e.artikel.name}
    fotoRef={e.artikel.fotoRef}
    onSchliessen={() => {
      sheet = null;
      void laden();
    }}
    onGeaendert={async () => {
      await laden();
    }}
  />
{:else if sheet?.typ === 'laeden'}
  {@const e = sheet.eintrag}
  <SchnellLaeden artikelId={e.artikel.id} rubrikId={rubrik.id} onSchliessen={() => (sheet = null)} onSpeichern={(ziele) => schnell(e, { ziele })} />
{:else if sheet?.typ === 'kat'}
  {@const e = sheet.eintrag}
  <KategorieWahl
    gewaehlt={e.artikel.kategorieId}
    name={e.artikel.name}
    onWaehlen={(id) => schnell(e, { kategorieId: id })}
    onSchliessen={() => {
      sheet = null;
      void laden();
    }}
    onGeloescht={() => {}}
  />
{:else if sheet?.typ === 'scan'}
  <ScanBlatt onCode={nachScan} onSchliessen={() => (sheet = null)} />
{:else if sheet?.typ === 'scanBekannt'}
  {@const sb = sheet}
  <ScanBekannt artikel={sb.artikel} {liste} anzahl={sb.anzahl} einheitId={sb.einheitId} schonAufListe={sb.schon} onSpeichern={(n, e) => scanSpeichern(sb.artikel, n, e)} onSchliessen={() => (sheet = null)} />
{:else if sheet?.typ === 'neu'}
  <NeuerArtikel
    vorgabe={{ rubrikId: rubrik.id, listeId: liste.id }}
    name={sheet.name}
    scanCode={sheet.scanCode ?? null}
    vorlageId={sheet.vorlageId}
    onSchliessen={() => (sheet = null)}
    onZeige={zeigeArtikel}
    onFertig={async () => {
      sheet = null;
      await laden();
    }}
  />
{/if}
