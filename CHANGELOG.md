# Änderungsprotokoll

Neueste Version oben. Pro Version: Titel, Art, Punkte, was geprüft wurde und was nicht.

## 0.1.0.0 – Grundgerüst (2026-12-01)

Art: Funktion

- Projekt mit Svelte 5, Vite, TypeScript und Dexie, installierbar als App (PWA, mit Service Worker und Manifest)
- Startscreen mit Begrüssung, Butler und den Rubriken als Kacheln (Shoppen, Reisen, ToDo) sowie «+»
- Rubriken anlegen aus fünf Vorlagen (Shoppen, Reisen, ToDo, Lager, Leer), Name wird normalisiert und muss eindeutig sein
- Lokale Datenbank mit dem vollständigen Datenmodell (noch ohne Oberfläche für Artikel und Listen)
- Einstellungen: Name, Hell/Dunkel/System, vier Akzentfarben, Begrüssung ein und aus
- Sicherung als Datei herunterladen und wieder einspielen (mit Prüfung und Warnung vor dem Ersetzen)
- Schriften werden mit der App ausgeliefert (kein Zugriff auf Google Fonts), damit sie auch offline da sind

**Geprüft**

- 47 automatische Tests (Vitest): Suche, Namen, Zahlen, Preisrechner, Summe, Bestellzähler, Datenbank (Startdaten, Rubriken, fortlaufende Positionen, Rundlauf der Sicherung, Ablehnung falscher und kaputter Dateien)
- Typprüfung mit svelte-check: 0 Fehler, 0 Warnungen
- Produktions-Build mit Service Worker (23 Dateien vorgeladen), Manifest und drei Symbole erreichbar
- Browsertest mit Chromium in Handybreite gegen die gebaute App: Willkommen und Name, drei Kacheln in fester Reihenfolge, Rubrik anlegen, doppelter Name wird abgelehnt, Daten bleiben nach Neuladen, Dunkel und Akzentfarbe, Sicherung herunterladen, einspielen, falsche Datei ablehnen, Neuladen im Offline-Modus, Rubrik anlegen im Offline-Modus, keine Konsolenfehler
- Fehler beim Testen gefunden und behoben: Rubrikreihenfolge (jetzt feste Position) und Einspielen der Sicherung im Browser (Proxy-Objekt)

**Nicht geprüft**

- Auf einem echten Android-Handy (Installieren, Startbildschirm, Tastatur, Touch, Download der Sicherung)
- Verhalten von Android bei Speicherknappheit (dauerhafter Speicher wird angefordert, die Wirkung ist ungeprüft)
- GitHub-Workflows `pages.yml` und `tags.yml` (noch nie ausgeführt)
- Safari, iOS und andere Browser als Chromium
- Grosse Datenmengen
