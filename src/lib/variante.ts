/**
 * Die Testversion läuft unter einer eigenen Adresse (/test/) mit eigener Datenbank und ohne Abgleich.
 * Sie zeigt neue Funktionen, bevor sie in der normalen App sichtbar werden. Gebaut wird sie mit VITE_TEST=1.
 */
export const TESTVERSION: boolean = import.meta.env?.VITE_TEST === '1';

/**
 * Funktionen in der Erprobung: zuerst nur in der Testversion sichtbar (`TESTVERSION`), danach hier auf `true`.
 * Online-Bestellungen und Abos sind seit 0.27.0.0 für alle freigeschaltet. Für die nächste neue Funktion steht hier wieder `TESTVERSION`.
 */
export const NEU_SICHTBAR: boolean = true;

/** Strichcode-Scanner (Kamera, Kataloge): seit 0.30.0.0 für alle freigeschaltet. Für die nächste neue Funktion steht hier wieder `TESTVERSION`. */
export const SCANNER_SICHTBAR: boolean = true;

/** 15 Farben und drei kräftige statt 9 für Rubriken, Läden und Kategorien, und jede Farbe nur einmal pro Rubrik: seit 0.37.0.0 für alle freigeschaltet. Für die nächste neue Funktion steht hier wieder `TESTVERSION`. */
export const FARBEN_SICHTBAR: boolean = true;

/**
 * Funktionen der Versionen 0.43.0.0 bis 0.54.x (Knopfzeile, Seiten, Kacheln-Einstellungen, Farbmischer, Rückgängig-Knopf, Papierkorb,
 * Zurück-Knopf, Schriftgrössen je Wort ...): seit 0.55.0.0 für alle freigeschaltet. Für die nächste neue Funktion steht hier wieder `TESTVERSION`.
 * Eigene Datenbank, rotes Band und fehlender Abgleich bleiben der Testversion vorbehalten.
 */
export const FUNKTIONEN_SICHTBAR: boolean = true;

/**
 * Backup im Drive über das Backup-Hub (seit 0.63.0.0 für alle freigeschaltet): Der Reiter «Drive» ist da, die Funktion ist aber aus,
 * bis Adresse und Schlüssel eingetragen sind. Die Testversion sendet unter dem Namen «Max Butler Test». Für die nächste neue Funktion steht hier wieder `TESTVERSION`.
 */
export const HUB_SICHTBAR: boolean = true;

/** Wort-Chips unter der Suche: seit 0.67.1.0 für alle freigeschaltet. Für die nächste neue Funktion steht hier wieder `TESTVERSION`. */
export const CHIPS_SICHTBAR: boolean = true;

/** Kategorie-Auswahl mit Feldern (Chips) statt Zeilen in den aufklappbaren Gruppen: zuerst nur in der Testversion. Für die nächste neue Funktion steht hier wieder `TESTVERSION`. */
export const KATCHIPS_SICHTBAR: boolean = TESTVERSION;
