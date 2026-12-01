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
  /** Wie die Listen dieser Rubrik heissen: «Laden», «Lager», «Ort» ... */
  bezeichnungListe: string;
  /** Farbton (0 bis 360) als Text, z.B. "40". */
  farbe: string | null;
  /** Symbol der Kachel. */
  symbol: 'bag' | 'cart' | 'case' | 'todo' | 'box' | 'list';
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
}

export interface Kategorie extends Basis {
  /** Farbton (0 bis 360) als Text, z.B. "130". */
  farbe: string;
  oberkategorieId: string | null;
  name: string;
  position: number;
}

/** Laden, Reise oder Projekt. */
export interface Liste extends Basis {
  rubrikId: string;
  name: string;
  /** Farbton (0 bis 360) als Text für den Farbpunkt vor dem Namen. Fehlt bei älteren Daten. */
  farbe?: string | null;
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

export interface EinheitRecord extends Basis, Einheit {}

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
  /** Online-Händler (Liste). */
  listeId: string;
  bestelldatum: string;
  bestellnummer: string | null;
  status: BestellStatus;
  bezahlt: boolean;
  betrag: number | null;
  notiz: string | null;
  sichtbarkeit: Sichtbarkeit;
  besitzerId: string;
}

export interface BestellPosition extends Basis {
  bestellungId: string;
  artikelId: string;
  anzahl: number;
}
