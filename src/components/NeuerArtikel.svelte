<script lang="ts">
  import { bestellAnzahl } from '../lib/einheiten';
  import { suchSchluessel } from '../lib/normalisieren';
  import EinheitWahl from './EinheitWahl.svelte';
  import { onMount, untrack } from 'svelte';
  import { fuegeZuRubrikHinzu, ladeRubrikZeilen, ladeSuchArtikel, ladeVorkommen, legeArtikelUeberallAn, ordneListeZu, setzePreis, stelleAufListe, speichereArtikel, type SuchEintrag } from '../lib/artikel';
  import { ladeEinheitenSortiert } from '../lib/einheitenVerwaltung';
  import { db } from '../lib/instanz';
  import { ladeKategorien } from '../lib/kategorien';
  import { ladeListen } from '../lib/listen';
  import { ersterGross, normalisiereName } from '../lib/normalisieren';
  import { ladeRubriken, LOKALER_BENUTZER } from '../lib/rubriken';
  import { sucheArtikel } from '../lib/suche';
  import { zeigeToast } from '../lib/toast.svelte';
  import type { ArtikelRubrik, EinheitRecord, Kategorie, Liste, Rubrik } from '../lib/types';
  import { heute } from '../lib/abos';
  import { zaehleKatalogErgebnis } from '../lib/katalogStatistik';
  import { ladeBild, sucheProduktDetail, type KatalogAntwort } from '../lib/katalog';
  import { fuegeFotoHinzu, verkleinereBild } from '../lib/fotos';
  import FotosVorSpeichern from './FotosVorSpeichern.svelte';
  import PreisBlatt from './PreisBlatt.svelte';
  import { anzeige } from '../lib/anzeige.svelte';
  import { letzteKategorie, ordneCodeZu } from '../lib/strichcode';
  import { legeBestellungAn, normalisiereUrl, rechneTotal } from '../lib/bestellungen';
  import { NEU_SICHTBAR } from '../lib/variante';
  import { parseZahl } from '../lib/zahlen';
  import type { Anbieter, Zahlungsart } from '../lib/types';
  import { ladeAnbieter, ladeZahlungsarten, legeAnbieterAn, legeZahlungsartAn, setzeAnbieterWebsite, stelleStandardSicher } from '../lib/zahlung';
  import WahlListe from './WahlListe.svelte';
  import Icon from './Icon.svelte';
  import KategorieWahl from './KategorieWahl.svelte';
  import LaedenWahl from './LaedenWahl.svelte';
  import Markiert from './Markiert.svelte';
  import Sheet from './Sheet.svelte';

  // vorgabe: Rubrik (und Liste), die schon angehakt ist. Ohne Liste ist nichts vorgewählt.
  let {
    vorgabe,
    name: startName,
    onSchliessen,
    onFertig,
    onZeige,
    scanCode = null,
    fuerBestellung = undefined,
    vorhandenId = undefined,
    vorbelegt = undefined,
    vorlageId = undefined,
  }: {
    vorgabe: { rubrikId: string; listeId?: string };
    name: string;
    onSchliessen: () => void;
    onFertig: (ziel?: { rubrikId: string; liste: Liste }) => Promise<void>;
    /** Tipp auf einen Vorschlag, der schon auf der Liste steht: zeigt diesen Artikel in der Liste. */
    onZeige?: (artikelId: string) => void;
    /** Strichcode-Nummer, die gescannt wurde: Name und Bild kommen aus einem Katalog, sonst vom Benutzer. Die Nummer wird beim Speichern dem Artikel zugeordnet. */
    scanCode?: string | null;
    /** Aus einer Bestellung gestartet: der Artikel wird nur angelegt und als Position zurückgegeben, keine eigene Bestellung. */
    /** Aus einer Bestellung mit einem schon vorhandenen Artikel: gleiche Maske, vorbelegt; Speichern ändert diesen Artikel. */
    vorhandenId?: string;
    /** Preis und Packung aus einer Zeile derselben (noch ungespeicherten) Bestellung. */
    vorbelegt?: { preis: string; packung: string };
    /** Neue Variante eines vorhandenen Artikels: Name, Kategorie, Einheit und Läden werden von ihm übernommen. */
    vorlageId?: string;
    fuerBestellung?: (a: { artikelId: string; text: string; anzahl: number; packung: string; einzelpreis: string; url: string }) => void;
  } = $props();

  // Startwert bewusst nur einmal übernommen, danach gehört das Feld dem Benutzer.
  let name = $state(untrack(() => startName));
  let anzahl = $state<number | null>(1);
  let einheitId = $state('');
  let kategorieId = $state('');
  let gewaehlt = $state<string[]>([]);
  let kategorien = $state.raw<Kategorie[]>([]);
  let wahl = $state<null | 'kategorie' | 'laeden' | 'anbieter' | 'zahlung' | 'foto' | 'preis'>(null);
  // Online-Läden: zusätzlich die Angaben zur Bestellung. Sobald Anbieter, Adresse, Betrag oder Zahlungsart ausgefüllt sind,
  // entsteht mit dem Artikel auch eine Bestellung (mit dem Datum, standardmässig heute).
  let anbieter = $state.raw<Anbieter[]>([]);
  let zahlungsarten = $state.raw<Zahlungsart[]>([]);
  let anbieterId = $state<string | null>(null);
  let zahlungsartId = $state<string | null>(null);
  let anbieterUrl = $state('');
  let url = $state('');
  let betrag = $state('');
  let bestelldatum = $state(heute());
  let bestellStatus = $state<'bestellt' | 'erhalten'>('bestellt');
  let einzelpreis = $state('');
  let packung = $state('');
  let versand = $state('');
  let gratis = $state(false);
  let totalManuell = $state(false);
  let bezahlt = $state(false);
  let bezahltAm = $state(heute());
  let erhaltenAm = $state(heute());
  let bestellnotiz = $state('');
  const zahlOpt = (t: string): number | null => (t.trim() === '' ? null : parseZahl(t));
  const bestellMengeJetzt = () => bestellAnzahl(Number(anzahl), einheiten.find((e) => e.id === einheitId)?.name);
  const autoTotal = $derived(rechneTotal([{ anzahl: anzahl === null ? NaN : bestellMengeJetzt(), einzelpreis: zahlOpt(einzelpreis) }], zahlOpt(versand), gratis));
  $effect(() => {
    const a = autoTotal;
    if (!totalManuell && a !== null) betrag = a.toFixed(2);
  });
  let verwerfenAngeboten = $state(false);
  // Scan: Suche im Katalog, Bild (aus dem Katalog oder selbst aufgenommen)
  let katalogDetail = $state<KatalogAntwort[]>([]);
  let katalogStatus = $state<'aus' | 'sucht' | 'gefunden' | 'keiner' | 'unerreichbar'>(untrack(() => (scanCode ? 'sucht' : 'aus')));
  // Fotos des neuen Artikels (noch nicht gespeichert); das erste ist das Hauptfoto. Das Foto aus dem Scan steht auch hier.
  let fotoListe = $state<Blob[]>([]);
  const bildBlob = $derived<Blob | null>(fotoListe[0] ?? null);
  let prioritaet = $state<0 | 1 | 2 | 3 | 4 | 5>(0);
  let notiz = $state('');
  let preisEntwurf = $state<number | null>(null);
  let packEntwurf = $state<{ menge: number; einheitId: string } | null>(null);
  let bildUrl = $state<string | null>(null);
  $effect(() => {
    const b = bildBlob;
    if (!b) {
      bildUrl = null;
      return;
    }
    const u = URL.createObjectURL(b);
    bildUrl = u;
    return () => URL.revokeObjectURL(u);
  });
  /** Erster Buchstabe schon beim Tippen gross, die Schreibmarke bleibt, wo sie ist. */
  function gross(e: Event) {
    if (!anzeige.ersterGross) return;
    const el = e.currentTarget as HTMLInputElement;
    const neu = ersterGross(el.value);
    if (neu === el.value) return;
    const von = el.selectionStart;
    const bis = el.selectionEnd;
    el.value = neu;
    el.setSelectionRange(von, bis);
    name = neu;
  }

  async function fotoGewaehlt(e: Event) {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (f) fotoListe = [f, ...fotoListe.slice(1)];
  }
  async function scanVorbereiten() {
    if (!scanCode) return;
    // Als Kategorie wird die zuletzt benutzte vorgeschlagen, damit nur Anzahl und Einheit zu wählen bleiben.
    const k = await letzteKategorie(db);
    if (k && !kategorieId) kategorieId = k;
    const ergebnis = await sucheProduktDetail(scanCode);
    katalogDetail = ergebnis.antworten;
    void zaehleKatalogErgebnis(db, ergebnis).catch(() => {});
    const p = ergebnis.produkt;
    if (!p) {
      katalogStatus = ergebnis.unerreichbar ? 'unerreichbar' : 'keiner';
      // Kein Treffer: der Cursor geht ins Namensfeld, damit man gleich tippen kann.
      if (!name.trim()) setTimeout(() => document.getElementById('artname')?.focus(), 50);
      return;
    }
    katalogStatus = 'gefunden';
    if (!name.trim()) {
      const menge = p.menge !== null && p.einheit ? ` ${p.menge}\u00a0${p.einheit}` : '';
      const marke = p.marke && !p.name.toLowerCase().includes(p.marke.toLowerCase()) ? ` ${p.marke}` : '';
      name = `${p.name}${marke}${menge}`.replace(/\u00a0/g, ' ');
    }
    if (p.bildUrl && fotoListe.length === 0) {
      const b = await ladeBild(p.bildUrl);
      if (b && fotoListe.length === 0) fotoListe = [b];
    }
  }
  // Vorschläge: Artikel, die es schon gibt. Ein Tipp ordnet sie diesem Laden zu, statt einen neuen anzulegen.
  let alleArtikel = $state.raw<SuchEintrag[]>([]);
  let rubrikZeilen = $state.raw<Map<string, ArtikelRubrik>>(new Map());
  let imLaden = $state.raw<Set<string>>(new Set());
  let bloecke = $state.raw<{ rubrik: Rubrik; listen: Liste[] }[]>([]);
  let einheiten = $state.raw<EinheitRecord[]>([]);
  let fehler = $state('');
  let laeuft = $state(false);

  async function ladeKat() {
    kategorien = (await ladeKategorien(db)).kategorien;
  }
  const kategorie = $derived(kategorien.find((k) => k.id === kategorieId) ?? null);
  const alleListen = $derived(bloecke.flatMap((b) => b.listen));
  const preisListe = $derived(alleListen.find((l) => l.id === gewaehlt[0]) ?? null);
  const neuMaske = $derived(!vorhandenId && !fuerBestellung);
  const laedenText = $derived.by(() => {
    const namen = alleListen.filter((l) => gewaehlt.includes(l.id)).map((l) => l.name);
    if (namen.length === 0) return 'Bitte wählen';
    return namen.length <= 2 ? namen.join(', ') : `${namen.slice(0, 2).join(', ')} +${namen.length - 2}`;
  });

  const ladenName = $derived(bloecke.flatMap((b) => b.listen).find((l) => l.id === vorgabe.listeId)?.name ?? '');
  const treffer = $derived(vorgabe.listeId && name.trim() ? sucheArtikel(alleArtikel, name, 10) : []);
  const vorschlagText = (id: string): { text: string; knopf: string | null } => {
    const z = rubrikZeilen.get(id);
    if (z && imLaden.has(id) && z.status !== 'vorhanden') return { text: 'steht schon auf der Liste', knopf: null };
    if (z && imLaden.has(id)) return { text: z.verborgen ? 'verborgen in der Auswahl' : 'in der Auswahl', knopf: 'Auf die Liste' };
    return { text: z ? 'steht in einem anderen Laden' : 'gibt es schon', knopf: `Zu ${ladenName || 'diesem Laden'}` };
  };
  async function zuListe(t: SuchEintrag) {
    const listeId = vorgabe.listeId;
    if (!listeId) return;
    fehler = '';
    try {
      const z = rubrikZeilen.get(t.id);
      if (!z) await fuegeZuRubrikHinzu(db, t.id, vorgabe.rubrikId, [listeId]);
      else {
        if (!imLaden.has(t.id)) await ordneListeZu(db, t.id, vorgabe.rubrikId, listeId);
        await stelleAufListe(db, vorgabe.rubrikId, t.id, listeId);
      }
      zeigeToast(`${t.name} steht auf der Liste`);
      await onFertig();
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
    }
  }

  onMount(async () => {
    void scanVorbereiten();
    if (vorgabe.listeId) {
      alleArtikel = await ladeSuchArtikel(db);
      rubrikZeilen = await ladeRubrikZeilen(db, vorgabe.rubrikId);
      imLaden = new Set((await db.artikelListen.where('listeId').equals(vorgabe.listeId).toArray()).filter((v) => v.geloeschtAm === null).map((v) => v.artikelId));
    }
    await ladeKat();
    const alleRubriken = await ladeRubriken(db);
    const geladen = await Promise.all(alleRubriken.map(async (r) => ({ rubrik: r, listen: await ladeListen(db, r.id) })));
    // Die Rubrik, aus der man kommt, steht zuoberst.
    bloecke = geladen.filter((b) => b.listen.length > 0).sort((a, b) => Number(b.rubrik.id === vorgabe.rubrikId) - Number(a.rubrik.id === vorgabe.rubrikId));
    einheiten = (await ladeEinheitenSortiert(db));
    gewaehlt = vorgabe.listeId ? [vorgabe.listeId] : [];
    if (vorlageId) await uebernimmVorlage(vorlageId);
    if (vorhandenId) {
      const a = await db.artikel.get(vorhandenId);
      if (a) {
        name = a.name;
        kategorieId = a.kategorieId;
        einheitId = a.standardEinheitId ?? '';
        const z = (await ladeRubrikZeilen(db, vorgabe.rubrikId)).get(vorhandenId);
        if (z) anzahl = z.anzahl;
        const vk = await ladeVorkommen(db, vorhandenId);
        gewaehlt = [...new Set([...(vorgabe.listeId ? [vorgabe.listeId] : []), ...vk.flatMap((v) => v.listen.map((l) => l.id))])];
        if (vorgabe.listeId) {
          const al = (await db.artikelListen.where('listeId').equals(vorgabe.listeId).toArray()).find((v) => v.geloeschtAm === null && v.artikelId === vorhandenId);
          if (al?.preis != null) einzelpreis = al.preis.toFixed(2);
          if (al?.packMenge && al.packEinheitId) {
            const e = einheiten.find((x) => x.id === al.packEinheitId);
            if (e) packung = `Packung à ${al.packMenge} ${e.name}`;
          }
        }
        if (!einzelpreis && vorbelegt?.preis) einzelpreis = vorbelegt.preis;
        if (!packung && vorbelegt?.packung) packung = vorbelegt.packung;
        vorhandenArtikel = a;
      }
    }
  });
  let vorhandenArtikel = $state.raw<import('../lib/types').Artikel | null>(null);

  /** Übernimmt Name, Kategorie, Einheit und Läden eines vorhandenen Artikels als Vorlage für eine neue Variante. */
  async function uebernimmVorlage(id: string) {
    const a = await db.artikel.get(id);
    if (!a || a.geloeschtAm !== null) return;
    name = `${a.name} `;
    kategorieId = a.kategorieId;
    einheitId = a.standardEinheitId ?? '';
    const vk = await ladeVorkommen(db, id);
    const laeden = [...new Set(vk.flatMap((v) => v.listen.map((l) => l.id)))];
    if (laeden.length) gewaehlt = [...new Set([...(vorgabe.listeId ? [vorgabe.listeId] : []), ...laeden])];
    setTimeout(() => {
      const el = document.getElementById('artname') as HTMLInputElement | null;
      el?.focus();
      el?.setSelectionRange(el.value.length, el.value.length);
    }, 50);
  }

  // Früher bestellte Artikel (Text, Packung, Preis, Adresse, Anbieter): Vorschläge beim Tippen in einem Online-Laden.
  type Frueher = { text: string; packung: string; preis: number | null; url: string; anbieterId: string | null };
  let frueher = $state.raw<Frueher[]>([]);
  let fruehGeladen = false;
  $effect(() => {
    if (!onlineListe || fruehGeladen) return;
    fruehGeladen = true;
    void (async () => {
      const pos = (await db.bestellPositionen.toArray()).filter((p) => p.geloeschtAm === null && p.text);
      const best = new Map((await db.bestellungen.toArray()).filter((b) => b.geloeschtAm === null).map((b) => [b.id, b]));
      pos.sort((a, b) => (best.get(b.bestellungId)?.bestelldatum ?? '').localeCompare(best.get(a.bestellungId)?.bestelldatum ?? ''));
      const gesehen = new Set<string>();
      const aus: Frueher[] = [];
      for (const p of pos) {
        const k = suchSchluessel(p.text ?? '');
        if (!k || gesehen.has(k)) continue;
        gesehen.add(k);
        aus.push({ text: p.text ?? '', packung: p.packung ?? '', preis: p.einzelpreis ?? null, url: p.url ?? '', anbieterId: best.get(p.bestellungId)?.anbieterId ?? null });
      }
      frueher = aus;
    })();
  });
  const frueheTreffer = $derived.by(() => {
    const k = suchSchluessel(name);
    if (!onlineListe || k.length < 2) return [];
    const bekannt = new Set(treffer.map((t) => suchSchluessel(t.artikel.name)));
    return frueher.filter((f) => suchSchluessel(f.text).includes(k) && !bekannt.has(suchSchluessel(f.text))).slice(0, 3);
  });
  function uebernimmFrueher(f: Frueher) {
    name = f.text;
    if (f.packung) packung = f.packung;
    if (f.preis !== null) einzelpreis = f.preis.toFixed(2);
    if (f.url) url = f.url;
    if (f.anbieterId) {
      anbieterId = f.anbieterId;
      anbieterUrl = anbieter.find((a) => a.id === f.anbieterId)?.website ?? '';
    }
  }

  const istOnlineListe = (l: Liste) => l.onlineHaendler || /^online/i.test(l.name);
  const onlineListe = $derived(NEU_SICHTBAR ? (alleListen.find((l) => gewaehlt.includes(l.id) && istOnlineListe(l)) ?? null) : null);
  const anbieterName = $derived(anbieter.find((a) => a.id === anbieterId)?.name ?? null);
  const zahlungName = $derived(zahlungsarten.find((z) => z.id === zahlungsartId)?.name ?? null);
  const bestellungAngegeben = $derived(!fuerBestellung && !!onlineListe && (!!anbieterId || !!url.trim() || !!anbieterUrl.trim() || !!betrag.trim() || !!zahlungsartId || !!einzelpreis.trim()));
  $effect(() => {
    if (onlineListe && anbieter.length === 0) {
      void (async () => {
        await stelleStandardSicher(db);
        [anbieter, zahlungsarten] = await Promise.all([ladeAnbieter(db), ladeZahlungsarten(db)]);
      })();
    }
  });

  const gueltig = $derived(name.trim().length > 0 && !!kategorieId && gewaehlt.length > 0 && !!anzahl && anzahl > 0);

  function umschalten(id: string) {
    gewaehlt = gewaehlt.includes(id) ? gewaehlt.filter((x) => x !== id) : [...gewaehlt, id];
  }

  /** Was zum Speichern noch fehlt, als Satz. Leer, wenn alles da ist. */
  const fehlt = $derived.by(() => {
    const f: string[] = [];
    if (!name.trim()) f.push('Name');
    if (!anzahl || anzahl <= 0) f.push('Anzahl');
    if (!kategorieId) f.push('Kategorie');
    if (gewaehlt.length === 0) f.push('Läden');
    if (onlineListe && !anbieterId && bestellungAngegeben) f.push('Anbieter');
    return f.length ? `Zum Speichern fehlt noch: ${f.join(', ')}.` : '';
  });

  async function sichere(): Promise<boolean> {
    fehler = '';
    if (fehlt) {
      fehler = fehlt;
      verwerfenAngeboten = true;
      return false;
    }
    let bestellwert: number | null = null;
    if (bestellungAngegeben && betrag.trim()) {
      bestellwert = parseZahl(betrag);
      if (bestellwert === null || bestellwert < 0) {
        fehler = 'Der Betrag ist ungültig.';
        verwerfenAngeboten = true;
        return false;
      }
    }
    const preisWert = zahlOpt(einzelpreis);
    const versandWert = zahlOpt(versand);
    if (bestellungAngegeben && ((einzelpreis.trim() && (preisWert === null || preisWert < 0)) || (!gratis && versand.trim() && (versandWert === null || versandWert < 0)))) {
      fehler = 'Preis oder Versandkosten sind ungültig.';
      verwerfenAngeboten = true;
      return false;
    }
    laeuft = true;
    try {
      // Adresse vorab prüfen, damit nicht der Artikel entsteht und die Bestellung dann scheitert.
      const adresse = bestellungAngegeben ? normalisiereUrl(url) : null;
      const zieleListe = bloecke.map((b) => ({ rubrikId: b.rubrik.id, listenIds: b.listen.filter((l) => gewaehlt.includes(l.id)).map((l) => l.id) }));
      let artikel: { id: string };
      if (vorhandenArtikel) {
        await speichereArtikel(db, vorhandenArtikel.id, vorgabe.rubrikId, { name, kategorieId, prioritaet: vorhandenArtikel.prioritaet, notiz: vorhandenArtikel.notiz ?? '', anzahl: Number(anzahl), einheitId: einheitId || null, ziele: zieleListe });
        artikel = vorhandenArtikel;
      } else {
        artikel = await legeArtikelUeberallAn(db, {
          name,
          anzahl: Number(anzahl),
          einheitId: einheitId || null,
          kategorieId,
          ziele: zieleListe,
        });
      }
      if (scanCode) await ordneCodeZu(db, artikel.id, scanCode);
      if (!vorhandenArtikel && !fuerBestellung) {
        if (prioritaet > 0 || notiz.trim()) await db.artikel.update(artikel.id, { prioritaet, notiz: notiz.trim() || null, geaendertAm: new Date().toISOString() });
        if (preisEntwurf !== null && preisListe) {
          try {
            await setzePreis(db, artikel.id, preisListe.id, preisEntwurf, packEntwurf);
          } catch {
            /* der Preis ist nur ein Zusatz: der Artikel ist trotzdem gespeichert */
          }
        }
      }
      for (const f of fotoListe) {
        try {
          await fuegeFotoHinzu(db, artikel.id, await verkleinereBild(f));
        } catch {
          /* ein Foto ist nur ein Zusatz: der Artikel ist trotzdem gespeichert */
        }
      }
      if (bestellungAngegeben && onlineListe && anbieterId) {
        await setzeAnbieterWebsite(db, anbieterId, anbieterUrl);
        await legeBestellungAn(db, onlineListe.rubrikId, onlineListe.id, {
          anbieterId,
          zahlungsartId,
          bestelldatum,
          betrag: bestellwert,
          status: bestellStatus,
          notiz: bestellnotiz || null,
          bestellnummer: null,
          versand: gratis ? null : versandWert,
          gratisVersand: gratis,
          bezahlt,
          bezahltAm: bezahlt ? bezahltAm || null : null,
          erhaltenAm: bestellStatus === 'erhalten' ? erhaltenAm || null : null,
          positionen: [{ text: normalisiereName(name), url: adresse, artikelId: artikel.id, anzahl: bestellMengeJetzt(), einzelpreis: preisWert, packung: packung || null }],
        });
      }
      if (fuerBestellung) fuerBestellung({ artikelId: artikel.id, text: normalisiereName(name), anzahl: bestellMengeJetzt(), packung, einzelpreis, url });
      zeigeToast(`${normalisiereName(name)} hinzugefügt${bestellungAngegeben ? ' und bestellt' : ''}`);
      const zielBlock = bloecke.find((b) => b.listen.some((l) => gewaehlt.includes(l.id)));
      const zielListe = zielBlock?.listen.find((l) => gewaehlt.includes(l.id));
      await onFertig(zielBlock && zielListe ? { rubrikId: zielBlock.rubrik.id, liste: zielListe } : undefined);
      return true;
    } catch (err) {
      fehler = err instanceof Error ? err.message : 'Das hat nicht geklappt.';
      verwerfenAngeboten = true;
      return false;
    } finally {
      laeuft = false;
    }
  }

  async function speichern(e: SubmitEvent) {
    e.preventDefault();
    await sichere();
  }

  // Automatisch speichern: Schliessen (Kreuz, daneben tippen, Escape) speichert, sobald alles Nötige da ist.
  // Ohne Namen ist nichts zu speichern. Fehlt sonst etwas, bleibt das Fenster offen und sagt, was.
  async function schliessen() {
    if (laeuft) return;
    if (!name.trim()) {
      onSchliessen();
      return;
    }
    await sichere();
  }
</script>

<Sheet titel="Neuer Artikel" onSchliessen={schliessen} speichert>
  <form class="form" onsubmit={speichern}>
    <label class="lbl2" for="artname">Name</label>
    <input id="artname" class="field" bind:value={name} oninput={gross} autocapitalize="sentences" autocomplete="off" />
    {#if scanCode}
      <div class="scanvorschau" aria-label="Strichcode {scanCode}">
        {#if bildUrl}<img src={bildUrl} alt="Produktbild" />{/if}
        <div class="muted" style="flex:1">
          <div id="scanstatus">
            {#if katalogStatus === 'sucht'}Suche im Katalog …
            {:else if katalogStatus === 'gefunden'}Im Katalog gefunden. Prüfe den Namen.
            {:else if katalogStatus === 'unerreichbar'}Katalog nicht erreichbar (kein Netz oder gesperrt). Tippe den Namen ein und nimm ein Foto auf, die App merkt sich den Code.
            {:else}Code gelesen, aber kein Katalog kennt ihn. Tippe den Namen ein (und nimm ein Foto auf), die App merkt sich den Code für das nächste Mal.{/if}
          </div>
          <small>Code {scanCode}</small>
          {#if katalogDetail.length > 0 && katalogStatus !== 'gefunden'}
            <small id="katalogdetail" style="display:block">{katalogDetail.map((a) => `${a.katalog}: ${a.art === 'fehler' ? 'nicht erreichbar' : a.art === 'gefunden' ? 'gefunden' : 'nicht gefunden'}`).join(' · ')}</small>
          {/if}
          {#if katalogStatus === 'keiner' || katalogStatus === 'unerreichbar'}
            <a id="websuche" class="link" href="https://www.google.com/search?q={encodeURIComponent(scanCode)}" target="_blank" rel="noopener noreferrer">Nummer im Web suchen ↗</a>
          {/if}
        </div>
        <label class="btn zweit bklein" style="cursor:pointer">
          {bildBlob ? 'Anderes Foto' : 'Foto aufnehmen'}
          <input id="scanfoto" type="file" accept="image/*" capture="environment" onchange={fotoGewaehlt} hidden />
        </label>
      </div>
    {/if}
    {#if frueheTreffer.length}
      <div class="vorschlaege" aria-label="Früher bestellt">
        {#each frueheTreffer as f (f.text)}
          <button type="button" class="vorschlag klick" onclick={() => uebernimmFrueher(f)} aria-label="{f.text} übernehmen">
            <span class="vtext"><b><Markiert text={f.text} suche={name} /></b><span>früher bestellt{f.packung ? ` · ${f.packung}` : ''}{f.preis !== null ? ` · CHF ${f.preis.toFixed(2)}` : ''}</span></span>
            <span class="vgo" aria-hidden="true"><Icon name="back" size={16} /></span>
          </button>
        {/each}
      </div>
    {/if}
    {#if treffer.length}
      <div class="vorschlaege" aria-label="Diesen Artikel gibt es schon">
        {#each treffer as t (t.artikel.id)}
          {@const v = vorschlagText(t.artikel.id)}
          {#if !v.knopf && onZeige}
            <div class="vz">
              <button type="button" class="vorschlag klick" onclick={() => onZeige(t.artikel.id)} aria-label="{t.artikel.name} in der Liste zeigen">
                <span class="vtext"><b><Markiert text={t.artikel.name} suche={name} /></b><span>{v.text}</span></span>
                <span class="vgo" aria-hidden="true"><Icon name="back" size={16} /></span>
              </button>
              <button type="button" class="mini varbtn" aria-label="Neue Variante von {t.artikel.name}" onclick={() => uebernimmVorlage(t.artikel.id)}>Variante</button>
            </div>
          {:else}
            <div class="vorschlag">
              <span class="vtext"><b><Markiert text={t.artikel.name} suche={name} /></b><span>{v.text}</span></span>
              {#if v.knopf}<button type="button" class="mini" onclick={() => zuListe(t.artikel)}>{v.knopf}</button>{/if}
              <button type="button" class="mini varbtn" aria-label="Neue Variante von {t.artikel.name}" onclick={() => uebernimmVorlage(t.artikel.id)}>Variante</button>
            </div>
          {/if}
        {/each}
      </div>
      <p class="muted" id="variantenhinweis" style="margin:4px 0 0">Passt keiner genau? Tippe bei einem ähnlichen auf «Variante»: Kategorie, Läden und Einheit werden übernommen, du änderst nur den Namen.</p>
    {/if}

    <div class="two">
      <div>
        <label class="lbl2" for="artanzahl">Anzahl</label>
        <input id="artanzahl" class="field" type="number" min="1" step="any" bind:value={anzahl} />
      </div>
      <div>
        <label class="lbl2" for="arteinheit">Einheit</label>
        <EinheitWahl id="arteinheit" bind:wert={einheitId} bind:einheiten {anzahl} />
      </div>
    </div>

    <button type="button" class="wahlknopf" id="katbutton" data-wert={kategorie?.name ?? ''} onclick={() => (wahl = 'kategorie')}>
      <span class="wk-titel">Kategorie <small>(Pflicht)</small>{#if kategorie}<span class="wk-unter">{kategorie.name}</span>{/if}</span>
      {#if kategorie}<span class="wk-ok" aria-label="gewählt"><Icon name="check" size={18} /></span>{/if}
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    <button type="button" class="wahlknopf" id="laedenbutton" data-wert={laedenText} onclick={() => (wahl = 'laeden')}>
      <span class="wk-titel">Läden <small>(Pflicht, mindestens einer)</small>{#if gewaehlt.length}<span class="wk-unter">{laedenText}</span>{/if}</span>
      {#if gewaehlt.length}<span class="wk-anzahl">{gewaehlt.length}</span>{/if}
      <span class="pfeil"><Icon name="back" size={18} /></span>
    </button>

    {#if neuMaske}
      <p class="lbl2">Priorität</p>
      <div class="sterne" role="group" aria-label="Priorität">
        {#each [1, 2, 3, 4, 5] as const as n (n)}
          <button type="button" class="stern" class:an={prioritaet >= n} aria-label="{n} {n === 1 ? 'Stern' : 'Sterne'}" aria-pressed={prioritaet >= n} onclick={() => (prioritaet = prioritaet === n ? 0 : n)}>★</button>
        {/each}
      </div>
      {#if anzeige.fotos}
        <button type="button" class="wahlknopf" id="fotobutton" onclick={() => (wahl = 'foto')}>
          <span class="wk-titel">Foto</span>
          <span class="wk-wert">{fotoListe.length === 0 ? 'Kein Foto' : fotoListe.length === 1 ? '1 Foto' : `${fotoListe.length} Fotos`}</span>
          <span class="pfeil"><Icon name="back" size={18} /></span>
        </button>
      {/if}
      {#if preisListe}
        <button type="button" class="wahlknopf" id="preisbutton" onclick={() => (wahl = 'preis')}>
          <span class="wk-titel">Preis in {preisListe.name}</span>
          <span class="wk-wert">{preisEntwurf === null ? 'Kein Preis' : `${preisEntwurf.toFixed(2)} CHF`}</span>
          <span class="pfeil"><Icon name="back" size={18} /></span>
        </button>
      {/if}
      <label class="lbl2" for="neunotiz">Notiz</label>
      <textarea id="neunotiz" class="field notiztext" rows="3" bind:value={notiz} placeholder="z.B. Marke, Grösse, Hinweis"></textarea>
    {/if}

    {#if onlineListe}
      <p class="lbl2">{fuerBestellung ? 'Für die Bestellung' : `Bestellung bei ${onlineListe.name}`}</p>
      {#if !fuerBestellung}
      <button type="button" class="wahlknopf" id="anbieterbutton" onclick={() => (wahl = 'anbieter')}>
        <span class="wk-titel">Anbieter</span>
        <span class="wk-wert wk-kurz">{anbieterName ?? 'Wählen'}</span>
        <span class="pfeil"><Icon name="back" size={18} /></span>
      </button>
      <label class="lbl2" for="anbieterurl">Adresse des Anbieters (Shop)</label>
      <input id="anbieterurl" class="field" inputmode="url" placeholder="z. B. shavejack.ch" bind:value={anbieterUrl} autocomplete="off" autocapitalize="off" spellcheck="false" />
      {/if}
      <label class="lbl2" for="arturl">Adresse (URL) des Produkts</label>
      <input id="arturl" class="field" inputmode="url" placeholder="https://…" bind:value={url} autocomplete="off" autocapitalize="off" spellcheck="false" />
      <label class="lbl2" for="packungtext">Packung</label>
      <input id="packungtext" class="field" placeholder="z. B. Packung à 4 Stk." bind:value={packung} autocomplete="off" />
      <label class="lbl2" for="einzelpreis">Einzelpreis (CHF)</label>
      <input id="einzelpreis" class="field" inputmode="decimal" placeholder="z.B. 13.90" bind:value={einzelpreis} autocomplete="off" />
      {#if !fuerBestellung}
      <p class="lbl2">Versand</p>
      <label class="grosshaken">
        <input id="gratisversand" type="checkbox" bind:checked={gratis} />
        <span><b>Kostenloser Versand</b></span>
      </label>
      {#if !gratis}
        <label class="lbl2" for="versandkosten">Versandkosten (CHF)</label>
        <input id="versandkosten" class="field" inputmode="decimal" placeholder="z.B. 6.90" bind:value={versand} autocomplete="off" />
      {/if}
      <label class="lbl2" for="bestellbetrag">Total (CHF){#if !totalManuell && autoTotal !== null} · wird gerechnet{/if}</label>
      <input id="bestellbetrag" class="field" inputmode="decimal" placeholder="z.B. 23.45" bind:value={betrag} oninput={() => (totalManuell = true)} autocomplete="off" />
      {#if totalManuell && autoTotal !== null}
        <button type="button" class="btn zweit" onclick={() => { totalManuell = false; betrag = autoTotal.toFixed(2); }}>Neu rechnen: CHF {autoTotal.toFixed(2)}</button>
      {/if}
      <label class="lbl2" for="bestelldatum">Bestellt am</label>
      <input id="bestelldatum" class="field" type="date" bind:value={bestelldatum} />
      <button type="button" class="wahlknopf" id="zahlungbutton" onclick={() => (wahl = 'zahlung')}>
        <span class="wk-titel">Bezahlt mit</span>
        <span class="wk-wert wk-kurz">{zahlungName ?? 'Keine Angabe'}</span>
        <span class="pfeil"><Icon name="back" size={18} /></span>
      </button>
      <label class="grosshaken">
        <input id="bezahltbox" type="checkbox" bind:checked={bezahlt} />
        <span><b>Bezahlt</b></span>
      </label>
      {#if bezahlt}
        <label class="lbl2" for="bezahltam">Bezahlt am</label>
        <input id="bezahltam" class="field" type="date" bind:value={bezahltAm} />
      {/if}
      <label class="grosshaken">
        <input id="erhaltenbox" type="checkbox" checked={bestellStatus === 'erhalten'} onchange={(e) => (bestellStatus = e.currentTarget.checked ? 'erhalten' : 'bestellt')} />
        <span><b>Geliefert</b></span>
      </label>
      {#if bestellStatus === 'erhalten'}
        <label class="lbl2" for="erhaltenam">Geliefert am</label>
        <input id="erhaltenam" class="field" type="date" bind:value={erhaltenAm} />
      {/if}
      <label class="lbl2" for="bestellnotiz">Notiz zur Bestellung</label>
      <textarea id="bestellnotiz" class="field" rows="4" bind:value={bestellnotiz} placeholder="z.B. Gutscheincode, Lieferfrist"></textarea>
      {/if}
    {/if}

    {#if fehler}<p class="fehler" role="alert">{fehler.startsWith('Zum Speichern fehlt') ? fehlt || 'Jetzt ist alles da: nochmals schliessen speichert.' : fehler}</p>{/if}
    {#if verwerfenAngeboten}<button class="btn zweit" type="button" onclick={onSchliessen}>Ohne Speichern schliessen</button>{/if}
  </form>
</Sheet>

{#if wahl === 'kategorie'}
  <KategorieWahl
    gewaehlt={kategorieId}
    name={name}
    onWaehlen={(id) => {
      kategorieId = id;
      wahl = null;
      void ladeKat();
    }}
    onSchliessen={() => {
      wahl = null;
      void ladeKat();
    }}
    onGeloescht={(id) => (kategorieId = id)}
  />
{:else if wahl === 'anbieter'}
  <WahlListe
    titel="Anbieter"
    eintraege={anbieter}
    gewaehlt={anbieterId}
    neuText="Neuer Anbieter, z. B. Aliexpress"
    onWaehle={(id) => { anbieterId = id; anbieterUrl = anbieter.find((a) => a.id === id)?.website ?? ''; wahl = null; }}
    onNeu={async (n) => { const a = await legeAnbieterAn(db, n); anbieter = await ladeAnbieter(db); return a.id; }}
    onSchliessen={() => (wahl = null)}
  />
{:else if wahl === 'zahlung'}
  <WahlListe
    titel="Bezahlt mit"
    eintraege={zahlungsarten}
    gewaehlt={zahlungsartId}
    keineText="Keine Angabe"
    neuText="Neue Zahlungsart, z. B. PayPal"
    onWaehle={(id) => { zahlungsartId = id; wahl = null; }}
    onNeu={async (n) => { const z = await legeZahlungsartAn(db, n); zahlungsarten = await ladeZahlungsarten(db); return z.id; }}
    onSchliessen={() => (wahl = null)}
  />
{:else if wahl === 'foto'}
  <FotosVorSpeichern bind:fotos={fotoListe} {name} onSchliessen={() => (wahl = null)} />
{:else if wahl === 'preis' && preisListe}
  <PreisBlatt
    {name}
    liste={preisListe}
    preis={preisEntwurf}
    pack={packEntwurf}
    einheitId={einheitId || null}
    onSchliessen={() => (wahl = null)}
    onSpeichern={async (p, pk) => {
      preisEntwurf = p;
      packEntwurf = pk;
      wahl = null;
    }}
  />
{:else if wahl === 'laeden'}
  <LaedenWahl {bloecke} {gewaehlt} onSchalten={umschalten} onSchliessen={() => (wahl = null)} />
{/if}
