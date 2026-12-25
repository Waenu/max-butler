# Oberfläche im Max-Butler-Stil: Startseite und Einstellungen

Vorlage, damit andere Apps den Bereich «Einstellungen» gleich aufbauen. Massgebend ist der Code von Max Butler.
Diese Vorlage ist eine Kopie davon (Stand 0.101.0.0).

- `einstellungen.css`: Farben, Schriften, Masse (aus `src/app.css` und `src/liste.css`)
- `beispiel.html`: Einstellungen als Muster ohne Framework (Doppelklick genügt)
- `startseite.css`, `startseite.html`: Startseite mit Kacheln und Knopfraster

## Aufbau

1. **Fenster von unten** (`.scrim` > `.sheet`): höchstens 440 px breit und 90 % hoch, oben 22 px Radius, Hintergrund abgedunkelt.
2. **Kopf** bleibt beim Scrollen stehen: Titel in Fraunces 600, 1.35 rem, rechts ein Häkchen (speichert automatisch, kein «Speichern»-Knopf).
3. **Reiterleiste**, scrollbar, mit Pfeil wo es weitergeht. Der gewählte Reiter ist in der Akzentfarbe gefüllt.
4. **Zeilen** (`.einrow`): links Titel (600) und kurze Erklärung (0.85 rem, gedämpft), rechts genau ein Knopf (44 px hoch, Radius 16, Rahmen in Akzentfarbe). Trennlinie 1 px.
5. **Zwischentitel** (`.lbl`): Grossbuchstaben, gesperrt, gedämpft.

## Verhalten

- Ein Knopf für mehrere Möglichkeiten: Tippen schaltet weiter. Ab 7 Möglichkeiten eine Auswahlliste.
- Ein/Aus: «Ein» ist gefüllt, «Aus» nur umrandet.
- Jede Änderung wirkt und speichert sofort.
- Zurücksetzen und Löschen fragen immer nach (`.warnbox`).
- Reiter lassen sich umsortieren (Pfeile ▲▼ unter «Darstellung»).
- Wahlweise «Menü» (Reiterleiste) oder «Kacheln» (zwei Spalten, `.bereiche`).
- Unten die Version: «App-Name x.y.z.w».

## Startseite und Kacheln

- **Kein Scrollen:** Die Seite ist genau so hoch wie der Bildschirm.
- **Kacheln quadratisch**, 2 Spalten × 3 Reihen (wahlweise 3 Spalten), Abstand 12 px, Radius 22 px.
  Kantenlänge = 90 % des grössten Quadrats, das in Breite und Höhe passt (Variable `--s` mit Container-Einheiten).
- Inhalt: Symbol oben links, Name (1.45 rem × 0.9, 700) und Anzahl unten links.
- Weitere Kacheln kommen auf die nächste Seite (seitlich wischen, Punkte darunter).
- Kopf: links Datum und Spruch, rechts App-Name über der Figur. Unter 680 px Bildschirmhöhe fällt er weg.

## Knöpfe platzieren

- **8 feste Plätze, 4 pro Reihe**, alle oben oder alle unten.
- Jeder Knopf hat seinen Platz; leere Plätze bleiben unsichtbar (darum kann eine Reihe nur rechts belegt sein).
- Eine Reihe erscheint nur, wenn dort etwas steht.
- Verschieben: Knopf etwa 0,6 Sekunden halten und ziehen; dabei sind alle Plätze gestrichelt sichtbar.
- Grosse Knöpfe (Startseite): 50 px hoch, Radius 16 px, Abstand 10 px, Symbol 24 px in der Akzentfarbe.
- Ein- und ausschalten im Reiter «Knöpfe»: je Knopf eine Zeile (`.krow`) mit Symbol, Name und Ein/Aus.
  Eingeschaltete Zeilen haben einen Rahmen in der Akzentfarbe.
- Kacheln verschieben: 1 Sekunde halten und ziehen.

## Farbmischer

Feld mit Farbton (waagrecht) und Sättigung (senkrecht), darunter Helligkeit (mindestens 15 %),
dann «Standard» und «+ Farbe merken», darunter die gemerkten Farben mit «×».

## Weitere Bausteine

- **Schrift:** je eine Zeile für Kacheln, Läden und Notiz. Tippen schaltet durch Manrope, Bebas Neue, Roboto Slab,
  Space Mono, Atkinson Hyperlegible, Caveat (`src/lib/schriften.ts`, `src/schriften.css`, `SchriftWahl.svelte`).
- **Schriftgrösse:** drei Stufen (klein, mittel, gross) mit Vorschau; ein Wort antippen, dann − / + in 5-%-Schritten.
- **Standard und Zurücksetzen** (Reiter «Allgemein»): eigenen Standard merken, darauf oder auf Werkseinstellung zurück,
  immer mit Rückfrage (`src/lib/eigenerStandard.ts`).

## Bilder aller Reiter

Im Ordner `bilder/`, aufgenommen aus der echten App (Stand 0.101.0.0, dunkel, Standardfarbe, erfundene Testdaten).
**Die Bilder sind massgebend**, falls in den Musterseiten etwas fehlt.

## Farben

Hell und Dunkel über die Variablen in `einstellungen.css`; `data-theme="light|dark"` übersteuert das System.
Die Akzentfarbe ist `--accent`; alles Farbige leitet sich davon ab.

## Vorbilder im Code

`src/components/Einstellungen.svelte`, `Sheet.svelte`, `ReiterLeiste.svelte`, `WertKnopf.svelte`,
`Start.svelte`, `KnopfRaster.svelte`, `Farbmischer.svelte`, `src/lib/raster.svelte.ts` (Ziehen der Knöpfe).

## Native Android-Apps

CSS lässt sich dort nicht übernehmen. Die Masse gelten sinngemäss (px als dp, 1 rem = 16 sp) und müssen nachgebaut werden.

## Auftrag für eine andere Sitzung (kopieren)

> Baue Startseite (Kacheln, Knopfraster) und «Einstellungen» meiner App im genau gleichen Stil wie Max Butler. Vorlage:
> https://github.com/Waenu/max-butler/tree/main/docs/einstellungen-vorlage
> Lies README.md und die CSS- und HTML-Dateien dort. Fürs Verhalten lies die im README genannten Dateien. Ändere nichts an Max Butler. Übernimm nur den Stil,
> meine bestehenden Einstellungen und Daten bleiben. Zeige mir zuerst ein Bild, dann baue ein.
