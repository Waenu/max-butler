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

/** 18 statt 9 Farben für Rubriken, Läden und Kategorien, und jede Farbe nur einmal pro Rubrik: zuerst nur in der Testversion. */
export const FARBEN_SICHTBAR: boolean = TESTVERSION;
