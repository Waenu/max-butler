# Einstellungen im Max-Butler-Stil

Vorlage, damit andere Apps den Bereich «Einstellungen» gleich aufbauen. Massgebend ist der Code von Max Butler.
Diese Vorlage ist eine Kopie davon (Stand 0.101.0.0).

- `einstellungen.css`: Farben, Schriften, Masse (aus `src/app.css` und `src/liste.css`)
- `beispiel.html`: lauffähiges Muster ohne Framework (Doppelklick genügt)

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

## Farben

Hell und Dunkel über die Variablen in `einstellungen.css`; `data-theme="light|dark"` übersteuert das System.
Die Akzentfarbe ist `--accent`; alles Farbige leitet sich davon ab.

## Vorbilder im Code

`src/components/Einstellungen.svelte`, `Sheet.svelte`, `ReiterLeiste.svelte`, `WertKnopf.svelte`.

## Native Android-Apps

CSS lässt sich dort nicht übernehmen. Die Masse gelten sinngemäss (px als dp, 1 rem = 16 sp) und müssen nachgebaut werden.

## Auftrag für eine andere Sitzung (kopieren)

> Baue den Bereich «Einstellungen» meiner App im genau gleichen Stil wie Max Butler. Vorlage:
> https://github.com/Waenu/max-butler/tree/main/docs/einstellungen-vorlage
> Lies README.md, einstellungen.css und beispiel.html. Ändere nichts an Max Butler. Übernimm nur den Stil,
> meine bestehenden Einstellungen und Daten bleiben. Zeige mir zuerst ein Bild, dann baue ein.
