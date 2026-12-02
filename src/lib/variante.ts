/**
 * Die Testversion läuft unter einer eigenen Adresse (/test/) mit eigener Datenbank und ohne Abgleich.
 * Sie zeigt neue Funktionen, bevor sie in der normalen App sichtbar werden. Gebaut wird sie mit VITE_TEST=1.
 */
export const TESTVERSION: boolean = import.meta.env?.VITE_TEST === '1';

/** Neue Funktionen (Online-Bestellungen, Abos): zuerst nur in der Testversion sichtbar. */
export const NEU_SICHTBAR: boolean = TESTVERSION;
