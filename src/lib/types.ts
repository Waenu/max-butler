/**
 * Datenmodell gemäss KONZEPT.md (Abschnitt 6 und 11a).
 * Reine Typen, noch ohne Datenbank. Zeitangaben als ISO-8601-Text.
 */
import type { Einheit } from './einheiten';

export type Sichtbarkeit = 'gemeinsam' | 'privat';

export interface Basis {
  id: string;
  erstelltAm: string;
  geaendertAm: string;
  /** Papierkorb statt endgültigem Löschen. */
  geloeschtAm: string | null;
  /** Aus dem Papierkorb endgültig gelöscht: der Inhalt ist geleert, die Zeile bleibt als Marke, damit andere Geräte sie nicht wieder beleben. */
  endgueltig?: boolean;
}

export interface Benutzer extends Basis {
  name: string;
  /** Persönliche Einstellungen (Gang, Sortier-Favoriten, Theme, ...). */
  einstellungen: Record<string, unknown>;
}

export interface Rubrik extends Basis {
  name: string;
  bezeichnungBenoetigt: string;
  bezeichnungVorhanden: string;
  /** Mittlerer Status («Im Warenkorb»). Fehlt bei älteren Daten, dann gilt `warenkorbName`. */
  bezeichnungWarenkorb?: string;
  /** Name des Reiters «Bestellungen» in Online-Läden. Fehlt: «Bestellungen». */
  bezeichnungBestellungen?: string;
  /** Wie die Listen dieser Rubrik heissen: «Laden», «Lager», «Ort» ... */
  bezeichnungListe: string;
  /** Farbton (0 bis 360) als Text, z.B. "40". */
  farbe: string | null;
  /** Auf dem Startbildschirm ausgeblendet (die Rubrik gibt es weiter, in der Suche und in den Einstellungen). */
  versteckt?: boolean;
  /** Symbol der Kachel. */
  /** Eigene Symbole der drei Reiter (links, mitte, rechts); fehlt oder leer: Vorgabe der Rubrik. */
  reiterSymbole?: (string | null)[];
  symbol: 'bag' | 'cart' | 'case' | 'todo' | 'box' | 'list' | 'repeat';
  /** «abos»: wiederkehrende Zahlungen statt Artikellisten. Fehlt bei den normalen Rubriken. */
  typ?: 'artikel' | 'abos';
  /** Grundreihenfolge der Kacheln. Die persönliche Reihenfolge pro Benutzer kommt später. */
  position: number;
  besitzerId: string;
  /** Benutzer, für den die Rubrik freigegeben ist. */
  freigegebenFuer: string | null;
}

/** Kategorien und Oberkategorien gelten global für alle Rubriken. */
export interface Oberkategorie extends Basis {
  name: string;
  position: number;
  /** Farbton (0 bis 360). Gilt für alle Kategorien dieser Gruppe. Fehlt: jede Kategorie behält ihre eigene Farbe. */
  farbe?: string;
}

export interface Kategorie extends Basis {
  /** Farbton (0 bis 360) als Text, z.B. "130". */
  farbe: string;
  oberkategorieId: string | null;
  name: string;
  position: number;
  /** Text hinter dem Namen in den Feldern der Kategorie-Auswahl (zum Beispiel «etc.»). Fehlt: «etc.», leer: nichts. */
  zusatz?: string;
}

/** Laden, Reise oder Projekt. */
export interface Liste extends Basis {
  rubrikId: string;
  name: string;
  /** Farbton (0 bis 360) als Text für den Farbpunkt vor dem Namen. Fehlt bei älteren Daten. */
  farbe?: string | null;
  /** Website für das Symbol des Ladens (zum Beispiel migros.ch). Fehlt sie, rät die App aus dem Namen. */
  website?: string | null;
  /** Ausgeblendet: nicht in der Liste der Rubrik, Artikel bleiben und werden von der Suche gefunden. Fehlt = sichtbar. */
  verborgen?: boolean;
  /** Abhaken öffnet eine Bestellung statt «gekauft» (Konzept 11a). */
  onlineHaendler: boolean;
  /** Entwurf (Konzept 12a): Die Liste ist ein Lagerort mit Bestand pro Artikel. */
  bestandFuehren: boolean;
  /** Entwurf: Liste, deren Bestand hier als Zeichen angezeigt wird. */
  bestandQuelleListeId: string | null;
}

/** Persönliche Reihenfolge und Pins (bis zu 3). */
export interface BenutzerListe extends Basis {
  benutzerId: string;
  listeId: string;
  gepinnt: boolean;
  position: number;
}

export interface EinheitRecord extends Basis, Einheit {
  /** Eigene Reihenfolge in den Auswahllisten. Fehlt bei älteren Daten. */
  position?: number;
  /** In der Einheiten-Auswahl unter «Mehr …» statt sofort sichtbar. Fehlt: Zählbegriffe (Art «sonstige») stehen unter «Mehr». */
  mehr?: boolean;
}

export interface Artikel extends Basis {
  name: string;
  nameNorm: string;
  prioritaet: 0 | 1 | 2 | 3 | 4 | 5;
  notiz: string | null;
  /** Global: ein Artikel hat überall dieselbe Kategorie. */
  kategorieId: string;
  standardEinheitId: string | null;
  barcodes: string[];
  produktinfo: Record<string, unknown> | null;
  fotoRef: string | null;
  /** Weitere Fotos (Ids in der Tabelle fotos). `fotoRef` ist das Hauptfoto, das in der Liste erscheint. */
  weitereFotos?: string[];
  sichtbarkeit: Sichtbarkeit;
  besitzerId: string;
}

/** benoetigt → imWarenkorb → vorhanden. «bestellt» ist für Online-Bestellungen (kommt später). */
export type ArtikelStatus = 'benoetigt' | 'imWarenkorb' | 'bestellt' | 'vorhanden';

/** Status gilt pro Rubrik: Abhaken macht den Artikel in allen Läden der Rubrik weg. */
export interface ArtikelRubrik extends Basis {
  artikelId: string;
  rubrikId: string;
  status: ArtikelStatus;
  anzahl: number;
  einheitId: string | null;
  zuletztGekauftVon: string | null;
  zuletztGekauftAm: string | null;
  /** Im Sortiment verborgen: nicht in den Listen und Zählern, nur die Suche findet den Artikel. Fehlt = sichtbar. */
  verborgen?: boolean;
  /** Einkaufsrubrik: In welchem Laden der Artikel im Warenkorb liegt. In den anderen Läden steht er dann im Sortiment. Fehlt = in allen Läden im Warenkorb. */
  korbListeId?: string;
}

/** Laden-Zuordnung; Preis und Gang hängen am Laden. */
export interface ArtikelListe extends Basis {
  artikelId: string;
  listeId: string;
  preis: number | null;
  /** Was in einer Packung steckt (zum Beispiel 12 Stk), für den Preis pro Stück, pro 100 g oder pro 100 ml. */
  packMenge?: number | null;
  packEinheitId?: string | null;
  gang: string | null;
  /** Entwurf (Konzept 12a): Anzahl am Lager, nur bei Listen mit «Bestand führen». */
  bestand: number | null;
  /** Später (Konzept 12a): Alarm, wenn der Bestand diesen Wert erreicht oder unterschreitet. */
  mindestbestand: number | null;
  bestandGeprueftAm: string | null;
  /**
   * Nur in Rubriken, in denen der Status pro Liste gilt (alle ausser Einkaufswagen und Tasche): Der Artikel steht in der Rubrik auf «benötigt»,
   * ist aber in dieser Liste erledigt (zum Beispiel Socken nicht für Adelboden, aber für den Städte-Trip).
   */
  ruht?: boolean;
}

/** Wer hat «benötigt» gesetzt. */
export interface Anforderung extends Basis {
  artikelId: string;
  rubrikId: string;
  benutzerId: string;
  zeitpunkt: string;
}

/** Manuelle Artikelreihenfolge, pro Person. */
export interface ArtikelReihenfolge extends Basis {
  benutzerId: string;
  listeId: string;
  artikelId: string;
  position: number;
}

export interface Verlauf extends Basis {
  artikelId: string;
  rubrikId: string;
  listeId: string | null;
  benutzerId: string;
  aktion: 'benoetigt' | 'warenkorb' | 'gekauft' | 'bestellt' | 'erhalten' | 'rueckgaengig';
  zeitpunkt: string;
  anzahl: number;
}

export type BestellStatus = 'bestellt' | 'erhalten';

export interface Bestellung extends Basis {
  rubrikId: string;
  /** Anbieter aus der Auswahlliste (Amazon, Temu …). Fehlt bei älteren Daten. */
  anbieterId?: string | null;
  /** Zahlungsart aus der Auswahlliste (Twint, Debit …). */
  zahlungsartId?: string | null;
  /** Online-Händler (Liste). */
  listeId: string;
  bestelldatum: string;
  bestellnummer: string | null;
  status: BestellStatus;
  bezahlt: boolean;
  /** Datum der Zahlung (JJJJ-MM-TT). Fehlt bei älteren Daten, die nur «bezahlt» kennen. */
  bezahltAm?: string | null;
  /** Datum, an dem die Ware ankam (JJJJ-MM-TT). */
  erhaltenAm?: string | null;
  /** Versandkosten in CHF. */
  versand?: number | null;
  gratisVersand?: boolean;
  /** Artikel, die mit «Bestellen» aus der Kasse kamen: beim Löschen der Bestellung gehen sie dorthin zurück. */
  ausKasse?: string[];
  /** Gesamtbetrag. Die App rechnet ihn aus Preisen und Versand, er lässt sich überschreiben. */
  betrag: number | null;
  notiz: string | null;
  sichtbarkeit: Sichtbarkeit;
  besitzerId: string;
}

export interface BestellPosition extends Basis {
  bestellungId: string;
  /** Artikel aus der Artikelliste, oder leer bei freiem Text. */
  artikelId: string | null;
  /** Freier Text, wenn kein Artikel gewählt ist (oder zusätzlich zur Anzeige). */
  text?: string;
  /** Adresse der Seite, auf der bestellt wurde. */
  url?: string | null;
  anzahl: number;
  /** Preis für ein Stück in CHF. */
  einzelpreis?: number | null;
  /** Freier Text zur Packung, z. B. «Packung à 4 Stk.». */
  packung?: string | null;
  /** Reihenfolge innerhalb der Bestellung. */
  position?: number;
}

/** Online-Anbieter in der Auswahlliste der Bestellungen. */
export interface Anbieter extends Basis {
  name: string;
  /** Adresse des Shops, zum Beispiel «shavejack.ch». Daraus kommt das Logo. */
  website?: string | null;
  position: number;
}

/** Zahlungsart (Twint, Debit, Kreditkarte, Rechnung …). Nur der Name, nie Kartennummern. */
export interface Zahlungsart extends Basis {
  name: string;
  position: number;
}

export type Rhythmus = 'monatlich' | 'jaehrlich';

/** Wiederkehrende Zahlung (Abo), Betrag immer in CHF. */
export interface Abo extends Basis {
  rubrikId: string;
  name: string;
  betrag: number;
  rhythmus: Rhythmus;
  /** Tag im Monat (1 bis 31), an dem bezahlt wird. Kürzere Monate nehmen ihren letzten Tag. */
  tag: number;
  /** Bei jährlichen Abos der Monat (1 bis 12), sonst leer. */
  monat: number | null;
  zahlungsartId: string | null;
  /** Wird automatisch abgebucht: wird nie rot und muss nicht abgehakt werden. */
  automatisch: boolean;
  /** Website des Anbieters («spotify.com»), aus der die App das Symbol holt. Fehlt bei älteren Abos. */
  website?: string | null;
  /** Letzte Fälligkeit (JJJJ-MM-TT), die bezahlt ist. Alles danach bis heute ist offen. */
  bezahltBis: string | null;
  notiz: string | null;
}
