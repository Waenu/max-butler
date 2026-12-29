# Änderungsprotokoll

Neueste Version oben. Pro Version: Titel, Art, Punkte, was geprüft wurde und was nicht.

## 0.103.2.1 – Unterste Zeile bleibt über den Knöpfen sichtbar (2026-12-29, Testversion)

Art: korrektur

- Sitzt die Knopfleiste unten und hat zwei Reihen, lässt sich jetzt so weit scrollen, dass der unterste Artikel ganz sichtbar ist.
- Summenzeile, Kassen-Knopf und kurze Meldungen sitzen über der Leiste statt dahinter.

Geprüft: Typprüfung; Tests; Browserlauf mit erfundenen Daten (Liste und Kasse mit zwei Knopfreihen, Grundfunktionen)
Nicht geprüft: echtes Handy

## 0.103.2.0 – Summen bei Gewicht und Volumen richtig (2026-12-28, Testversion)

Art: korrektur

- Liste, Kasse und Läden-Übersicht: Bei Gewicht, Volumen und Länge zählt der Preis einmal («500 g» ist eine Packung).
- «Bestellen» mit vorgefüllten Preisen lässt sich wieder ohne Eingabe schliessen.

Geprüft: Typprüfung; Tests; Browserläufe mit erfundenen Daten (Summe mit 500 g, Bestellablauf mit Preisen, Grundfunktionen)
Nicht geprüft: echtes Handy

## 0.103.1.0 – Sechs logische Mängel bei Bestellungen und Abos behoben (2026-12-28, Testversion)

Art: korrektur

- Bestellungen: Bei Gewicht, Volumen und Länge ist die vorgeschlagene Stückzahl 1 (vorher zum Beispiel 500 × Preis).
- Monatsübersicht: Ein Abo zählt ab dem Monat der Erfassung und bis zum Monat vor der Löschung.
- Lieferung abhaken: Was du nach dem Bestellen wieder auf die Liste oder in die Kasse gesetzt hast, bleibt dort.
- Der Vermerk «unterwegs» steht in allen Läden der Rubrik und in jedem Reiter.

Geprüft: Typprüfung; Tests; Browserläufe mit erfundenen Daten (Bestellablauf, Monatsübersicht, Grundfunktionen)
Nicht geprüft: echtes Handy

## 0.103.0.0 – Bestellen aus der Kasse, Vermerk «unterwegs» (2026-12-28, Testversion)

Art: neu

- In der Kasse eines Online-Ladens gibt es «Bestellen»: das Bestellformular enthält die Kassen-Artikel schon als Positionen.
- Bestellte Artikel verlassen die Kasse und tragen im Sortiment «unterwegs · bestellt am».
- Was du im Formular entfernst, bleibt in der Kasse.
- Wird die Bestellung gelöscht, kommen ihre Artikel zurück in die Kasse.

Geprüft: Typprüfung; Tests; Browserlauf mit erfundenen Daten (bestellen, ohne Änderung schliessen, Position entfernen, löschen)
Nicht geprüft: echtes Handy

## 0.102.1.0 – Monatsübersicht: unterwegs zählt nicht mit (2026-12-28, Testversion)

Art: geändert

- Noch nicht eingetroffene Bestellungen stehen grau mit «unterwegs, zählt noch nicht» in der Übersicht und fehlen in den Summen und im Total.
- Unten steht, wie viele Bestellungen noch unterwegs sind und welcher Betrag.

Geprüft: Typprüfung; Tests; Browserlauf mit erfundenen Daten und einer offenen Bestellung
Nicht geprüft: echtes Handy

## 0.102.0.1 – Grauer Punkt in den Haken der Bestellung entfernt (2026-12-28, Testversion)

Art: korrektur

- Im Ablauf einer Bestellung lag unter Bestellt, Bezahlt und Geliefert ein grauer Punkt über dem Haken; er ist weg.

Geprüft: Tests; Browserlauf mit erfundenen Daten; Bild des Ablaufs angeschaut
Nicht geprüft: echtes Handy

## 0.102.0.0 – Monatsübersicht mit Total und Einzelposten (2026-12-28, Testversion)

Art: neu

- Total ganz oben, darunter die Aufteilung in Bestellungen und Abos.
- Je Zahlungsart die Einzelposten mit Datum, Anbieter, Inhalt und Betrag; Gruppen lassen sich zuklappen.
- Ein Posten lässt sich antippen: Bestellung oder Abo öffnet sich zum Korrigieren.
- Betrag laut Rechnung und «geprüft» stehen hinter «Mit Rechnung vergleichen»; frühere Eingaben bleiben erhalten.

Geprüft: Typprüfung; Tests; Browserlauf mit erfundenen Daten (Posten, Abo und Bestellung öffnen, Zurück-Taste, Vergleich, Zahlungsart nachtragen)
Nicht geprüft: echtes Handy

## 0.101.0.0 – Tasten-Rückmeldung: Vibration und Ton (2026-12-24, Testversion)

Art: Neue Funktion

- Einstellungen → Allgemein → Tasten-Rückmeldung: Aus, Vibration, Ton, Vibration + Ton (Voreinstellung Aus)
- Der Ton ist ein eigener kurzer Klick und folgt der Medienlautstärke
- Gilt nur für das jeweilige Gerät; Scrollen, Wischen und Tastatur lösen nichts aus

Geprüft: svelte-check 0 Fehler, 366 Unit-Tests, Browsertest 14 von 14 (Auslösung gezählt)
Nicht geprüft: Echtes Handy: ob man die Vibration spürt, wie der Klick klingt, Stumm- und Nicht-stören-Modus

## 0.100.3.0 – Preis-Fenster: Menge und Einheit nebeneinander (2026-12-22, Testversion)

Art: Fehlerkorrektur

- Die vergessene Stildatei wird wieder geladen: Menge und Einheit stehen nebeneinander, der Grundpreis ist fett
- Packungsgrösse hinter dem Preis in der Liste und Grundpreis in der Suche sind wie vorgesehen zurückhaltender
- README: Abschnitt «Stand» gekürzt

Geprüft: svelte-check 0 Fehler, 363 Unit-Tests, Browsertest 11 von 11, Bild vom Preis-Fenster
Nicht geprüft: Echtes Handy; Darstellung in Liste und Suche nicht angeschaut

## 0.100.2.0 – Aufgeräumt und Browsertest im Repo (2026-12-22, Testversion)

Art: Intern

- Browsertest der Grundfunktionen unter tests/browser/ (npm run test:browser), nur mit erfundenen Daten
- Zwei ungenutzte Definitionen entfernt (anzahlImPapierkorb, SKALEN)
- FotosEntwurf.svelte heisst jetzt FotosVorSpeichern.svelte
- Für die Bedienung ändert sich nichts

Geprüft: svelte-check 0 Fehler, 363 Unit-Tests, Browsertest 11 von 11
Nicht geprüft: Echtes Handy; Kamera-Scan (nur getippte Nummer)

## 0.100.1.0 – Neue Symbole für Zähler und Laufschrift (2026-12-20, Testversion)

Art: Anpassung

- Die Knöpfe «Zähler hinter den Läden» (Kreis mit einer 1) und «Vorschauzeile wechseln» (Textzeilen mit Pfeil) haben eigene, verständliche Symbole, in der Knopfzeile und in der Liste unter Einstellungen → Knöpfe.

Geprüft: 363 Unit-Tests; svelte-check; Browsertest der Knöpfe (Zähler-Knopf schaltet um), keine Konsolenfehler
Nicht geprüft: Handy

## 0.100.0.0 – Läden ausblenden, ⋮ an der Zeile, Läden verwalten (2026-12-20, Testversion)

Art: Neue Funktion

- Jede Laden-Zeile in der Rubrik hat am Ende ein ⋮, das die Laden-Optionen öffnet (wie das Halten): Name, Farbe, Webseite, anheften, in andere Rubrik verschieben, ausblenden, löschen.
- Läden lassen sich ausblenden: Sie stehen dann nicht mehr in der Liste der Rubrik und nicht in den Zählern der Liste, behalten aber ihre Artikel (die Suche findet sie weiter). Einblenden: ganz unten in der Rubrik unter «Ausgeblendet (n)» mit «Einblenden», oder in den Einstellungen. Ausblenden hat «Rückgängig».
- Einstellungen → Läden → «Läden verwalten»: alle Läden nach Rubrik; pro Laden die Rubrik wechseln (mit Rückgängig), aus- und einblenden, löschen (mit Rückfrage und Rückgängig).

Geprüft: 363 Unit-Tests (neu: Laden ausblenden und einblenden); svelte-check; Browsertest: ⋮ öffnet die Optionen, ausblenden, «Ausgeblendet (1)» mit dem Laden, Einblenden, Läden verwalten mit 22 Läden, Ausblenden von dort, keine Konsolenfehler, Screenshot geprüft
Nicht geprüft: Handy; Rubrik wechseln und Löschen in der Verwaltung im Browser (Funktionen wie bei den Laden-Optionen); Zugriff auf einen ausgeblendeten Laden direkt (nur über Einblenden oder die Suche)

## 0.99.0.0 – Läden-Schalter als Knöpfe, Stufe und Schriftfarbe entfernt (2026-12-20, Testversion)

Art: Neue Funktion

- Neue wählbare Knöpfe für die Knopfzeile in der Rubrik (Läden): «Zähler hinter den Läden», «Summe je Laden (Einkauf)», «Summe je Laden (Warenkorb)» und «Vorschauzeile wechseln» (aus, Laufschrift, wechselnd). Sie schalten die gleichnamigen Einstellungen um, der Knopf ist hervorgehoben, wenn sie an sind. Standardmässig ausgeschaltet; einschalten unter Einstellungen → Knöpfe → «Knopfzeile in der Rubrik (Läden)».
- Einstellungen → Kacheln: «Stufe» und «Schriftfarbe» sind entfernt (sie bewirkten nichts Sichtbares).

Geprüft: 362 Unit-Tests (Knopflisten angepasst); svelte-check; Browsertest: Stufe und Schriftfarbe weg, neue Knöpfe in der Liste, Zähler-Knopf in der Rubrik-Leiste schaltet den Zähler um (14 Zähler sichtbar → 0), keine Konsolenfehler
Nicht geprüft: Handy; die drei anderen neuen Knöpfe einzeln (Summe, Warenkorb-Summe, Vorschauzeile); Knöpfe im Laden (nur in der Rubrik angeboten)

## 0.98.1.0 – Knöpfe-Reiter: Beschriftung eindeutig (2026-12-20, Testversion)

Art: Anpassung

- Einstellungen → Knöpfe: Die drei Abschnitte heissen «Knopfzeile auf der Startseite», «Knopfzeile in der Rubrik (Läden)» und «Knopfzeile im Laden (Artikel)» (Überschrift mit Trennlinie).
- Die Schalter heissen «Lage der Knopfzeile auf der Startseite», «… in der Rubrik» und «… im Laden». Die Belegung steht mit der Ebene: «Startseite: 6 von 8 Plätzen belegt», «Rubrik: …», «Laden: …». Der Zwischentitel «Weitere Knöpfe» entfällt.

Geprüft: 362 Unit-Tests; svelte-check; Browsertest: alle drei Lagen und Belegungen mit Ebene, Screenshots geprüft, keine Konsolenfehler
Nicht geprüft: Handy

## 0.98.0.0 – Einstellungen: Reihenfolge mit Pfeilen, Aufbau Menü oder Kacheln (2026-12-20, Testversion)

Art: Neue Funktion und Fehlerbehebung

- Darstellung: neuer Bereich «Reihenfolge der Einstellungen» mit allen Bereichen und Pfeilen ▲▼ (gilt in beiden Ansichten).
- Darstellung: Schalter «Aufbau der Einstellungen»: Menü (Reiterleiste, wie bisher) oder Kacheln (ein Bildschirm mit einer Kachel pro Bereich, Tippen öffnet, «‹ Alle Bereiche» führt zurück). Die Kacheln lassen sich etwa 1 Sekunde halten und ziehen. Vorgabe bleibt Menü.
- In der Reiterleiste gibt es kein Ziehen mehr (nur die Pfeile).
- Fehler behoben: Beim Halten-und-Ziehen startete der Zeitgeber schon beim Antippen und hob das Element auch nach dem Loslassen nachträglich an (in der Reiterleiste der Einstellungen, 0.97.0.0, und in der Einheiten-Auswahl, 0.90.0.0). Jetzt bricht Loslassen oder Abbrechen vor dem Anheben den Zeitgeber ab.

Geprüft: 362 Unit-Tests (neu: Aufbau der Einstellungen); svelte-check; Browsertest: Menü als Vorgabe, Pfeil verschiebt «Kacheln», Aufbau Kacheln mit 9 Bereichen und «Alle Bereiche», Tipp öffnet, nach einem Tipp hebt sich nichts nachträglich an (Einstellungen und Einheiten), nach 0,5 s noch nicht angehoben, nach 1,2 s angehoben, Ziehen nach vorn, keine Konsolenfehler
Nicht geprüft: Handy (Touch)

## 0.97.0.0 – Reiter der Einstellungen verschiebbar (2026-12-20, Testversion)

Art: Neue Funktion

- Die Reiter der Einstellungen lassen sich durch Halten (etwa 0,6 Sekunden) und Ziehen anders ordnen. Der angehobene Reiter schwebt, das Ziel zeigt einen Strich in der Akzentfarbe; am Rand schiebt sich die Leiste weiter. Die Reihenfolge wird gespeichert (nur dieses Gerät, gehört zum eigenen Standard).
- Neue Standardreihenfolge: Allgemein, Darstellung, Kacheln, Läden, Artikel, Einheiten & Kategorien, Knöpfe, Papierkorb, Daten & Sicherung (Kacheln weiter vorn).

Geprüft: 361 Unit-Tests (neu: Reihenfolge der Reiter); svelte-check; Browsertest: Standardreihenfolge, Darstellung halten und vor Allgemein ziehen, Reihenfolge bleibt nach dem Schliessen, keine Konsolenfehler
Nicht geprüft: Handy (Touch: Halten, Ziehen, Rand-Scroll); Wischen der Leiste ohne Halten (soll weiter scrollen)

## 0.96.1.0 – Gruppenfarben vorschlagen (2026-12-20, Testversion)

Art: Neue Funktion

- Einstellungen → Einheiten & Kategorien → Kategorien: Der Knopf «Gruppenfarben vorschlagen» (mit Rückfrage) gibt jeder Gruppe ohne Farbe eine eigene, gut unterscheidbare: Lebensmittel grün, Haushalt & Pflege türkis, Garten & Baumarkt blau, Reise & Freizeit orange, Sonstiges violett, weitere der Reihe nach. Alle Kategorien der Gruppe übernehmen sie; ihre bisherigen Einzelfarben gehen dabei verloren. Gruppen mit eigener Farbe bleiben. Danach lässt sich jede Gruppenfarbe mit ✎ ändern. Der Knopf verschwindet, wenn alle Gruppen eine Farbe haben.

Geprüft: 360 Unit-Tests (neu: Gruppenfarben vorschlagen); svelte-check; Browsertest: Knopf, Rückfrage, 5 Gruppen mit 5 verschiedenen Farben, Kategorien übernehmen die Farbe, Knopf weg, keine Konsolenfehler, Screenshot geprüft
Nicht geprüft: Handy

## 0.96.0.0 – Einstellungen: Einheiten & Kategorien in einem Reiter, Kategorien verwalten (2026-12-20, Testversion)

Art: Neue Funktion

- Der Reiter «Einheiten» heisst jetzt «Einheiten & Kategorien» und hat zwei Abschnitte: Einheiten (wie bisher) und Kategorien.
- Kategorien: alle Gruppen mit Farbpunkt und Zahl der Kategorien, aufklappbar; darunter die Kategorien mit Zahl der Artikel. Tippen auf eine Kategorie öffnet das Bearbeiten (Name, Zusatz, Gruppe, Löschen), ✎ an der Gruppe das Bearbeiten der Gruppe (Name, Farbe). Mit den Pfeilen ▲▼ ordnest du Gruppen und Kategorien an.
- Neu: «+ Neue Gruppe» und «+ Neue Kategorie in <Gruppe>»; eine leere Gruppe lässt sich löschen (mit Rückfrage), eine Gruppe mit Kategorien nicht (erst verschieben oder löschen). Die Zeile oben zeigt «N Kategorien in M Gruppen» und wie viele Artikel keine Kategorie haben.

Geprüft: 359 Unit-Tests (neu: Gruppe anlegen, nur leere löschen, Reihenfolge); svelte-check; Browsertest: ein Reiter, Zähler, neue Gruppe erscheint vor «Sonstiges», neue Kategorie mit Zusatz, Gruppe nach oben, keine Konsolenfehler, Screenshot geprüft
Nicht geprüft: Handy; Löschen einer Gruppe im Browser; Verschieben einer Kategorie in eine andere Gruppe (geht über das Feld «Oberkategorie» im Bearbeiten, nicht per Ziehen)

## 0.95.0.0 – Gruppen (Oberkategorien) bearbeiten, Gruppenfarbe für alle Kategorien (2026-12-20, Testversion)

Art: Neue Funktion

- Eine Gruppe (Lebensmittel, Haushalt & Pflege …) in der Kategorie-Auswahl etwa 0,7 Sekunden halten öffnet «Gruppe bearbeiten»: Name und Farbe. Ein kurzer Tipp klappt wie bisher auf und zu.
- Die Farbe der Gruppe (dieselbe Palette wie bisher bei den Kategorien) gilt für alle Kategorien der Gruppe, auch für neue und verschobene. In der Kategorie selbst wird die Farbe nur noch angezeigt (Hinweis, woher sie kommt), nicht mehr gewählt. Ohne Gruppenfarbe («Keine Gruppenfarbe») behält jede Kategorie ihre.
- Die Gruppenfarbe erscheint als Punkt vor dem Gruppennamen.
- Die Schrift in den Feldern der Kategorie-Auswahl ist etwas kleiner (0,9 und 0,85 rem).

Geprüft: 358 Unit-Tests (neu: Gruppenfarbe gilt für alle, neue und verschobene Kategorien, Name der Gruppe); svelte-check; Browsertest in der Testversion: Halten auf der Gruppe öffnet das Fenster, Farbwahl gilt für alle drei Punkte der Gruppe, Kategorie ohne Farbpalette, keine Konsolenfehler
Nicht geprüft: Handy; Schriftgrösse der Felder

## 0.94.2.0 – Kategorie-Felder mit Zusatz «etc.», bearbeitbar (2026-12-20, Testversion)

Art: Neue Funktion

- In den Feldern der Kategorie-Auswahl steht hinter dem Namen immer ein Zusatz, vorgegeben «etc.» (Backwaren, Teigwaren, Reis etc.). Er gilt für die Felder «Vorschlag», «Zuletzt benutzt», die Suchtreffer und die Chips der Testversion; die Zeilen der normalen App zeigen weiter nur den Namen.
- Der Zusatz lässt sich pro Kategorie ändern: Kategorie 1 Sekunde halten → «Zusatz hinter dem Namen» (leer = kein Zusatz). Auch bei festen Kategorien (nur der Name ist dort gesperrt).

Geprüft: 357 Unit-Tests (neu: Zusatztext); svelte-check; Browsertest in der Testversion: alle Felder enden auf «etc.», Halten öffnet das Bearbeiten mit dem Feld, Änderung auf «usw.» erscheint im Feld, keine Konsolenfehler
Nicht geprüft: Handy; Kategorien neu anlegen (Zusatz wird dort mitgespeichert)

## 0.94.1.0 – Sterne immer gelb (2026-12-20, Testversion)

Art: Anpassung

- Die Sterne der Priorität (im Artikel, im neuen Artikel, im Schnell-Blatt und in der Liste) sind immer gelb (#F4B400), unabhängig von der Akzentfarbe.

Geprüft: svelte-check; Browsertest: Sternfarbe rgb(244,180,0), bleibt gelb bei anderer Akzentfarbe, keine Konsolenfehler
Nicht geprüft: Handy; hellen und dunklen Modus nebeneinander

## 0.94.0.0 – Kategorie wählen mit Chips (Testversion) (2026-12-20, Testversion)

Art: Neue Funktion (nur Testversion)

- In der Kategorie-Auswahl stehen die Kategorien einer aufgeklappten Gruppe als Felder (Chips) nebeneinander statt als volle Zeilen. Die Gruppen bleiben wie bisher auf- und zuklappbar.
- In den Feldern «Vorschlag» und «Zuletzt benutzt» steht unter dem Namen klein die Gruppe (Überschrift).
- Tippen wählt aus, 1 Sekunde halten öffnet das Bearbeiten; das Verschieben per Ziehen im Chip-Raster wurde nicht gesondert geprüft.
- Nur in der Testversion sichtbar (`KATCHIPS_SICHTBAR = TESTVERSION`); die normale App zeigt weiter die Zeilen.

Geprüft: svelte-check; 356 Unit-Tests; Browsertest in der Testversion: Chips-Modus aktiv, Tipp wählt und schliesst, Screenshots geprüft, keine Konsolenfehler
Nicht geprüft: Handy; Halten zum Bearbeiten und Verschieben in den Chips

## 0.93.0.0 – Eigener Standard mit einer Zurücksetzen-Stelle, vier eigene Akzentfarben (2026-12-20, Testversion)

Art: Neue Funktion

- Einstellungen → Allgemein: «Meine Einstellungen als Standard merken» speichert Hell/Dunkel, Akzentfarbe, Schriftgrösse und alle Anzeige-Einstellungen (Kacheln, Symbole, Knöpfe, Spalten …). «Auf meinen Standard zurücksetzen» und «Auf Werkseinstellung zurücksetzen» (je mit Rückfrage) stellen alles wieder her. Daten (Artikel, Rubriken, Läden) sind nie betroffen.
- Die Knöpfe «Alles auf Standard zurücksetzen» in den einzelnen Reitern entfallen.
- Akzentfarbe: vier eigene Plätze statt vier fester Kreise. Ein Tipp wählt den Platz als Akzentfarbe, der Farbmischer ändert den gewählten Platz (mit «Platz n auf Vorgabe» zurück). Die Plätze gehören zum Standard.

Geprüft: 356 Unit-Tests (neu: Akzentplätze, eigener Standard); svelte-check; Browsertest: Standard merken, Platz 3 wählen, Spalten ändern, auf Standard zurück (Spalten und Akzent wie vorher), Knopf in Darstellung weg, keine Konsolenfehler
Nicht geprüft: Handy; Farbmischer auf einem Platz (die Speicherung eines gemischten Platzes ist nur im Code geprüft); Zurücksetzen auf Werkseinstellung im Browser

## 0.92.0.0 – Kategorie wählen: Vorschlag, Zuletzt benutzt, Suche, kompakter (2026-12-19, Testversion)

Art: Neue Funktion

- Oben in der Kategorie-Auswahl steht ein Suchfeld: Tippen zeigt die passenden Kategorien mit ihrer Gruppe, ohne aufzuklappen.
- «Vorschlag (ähnliche Artikel)»: Kategorien, in denen Artikel mit ähnlichem Namen liegen (gemeinsame Wörter, Schraube/Schrauben passen), die häufigste zuerst, höchstens drei.
- «Zuletzt benutzt»: die letzten fünf gewählten Kategorien als Felder (nur dieses Gerät, für alle Rubriken gemeinsam).
- Die Beispielartikel unter den Kategorien entfallen, die Zeilen sind halb so hoch. Aufklappen, Halten zum Bearbeiten und Verschieben bleiben.

Geprüft: 354 Unit-Tests (neu: Vorschlag); svelte-check; Browsertest: Suchfeld, Vorschlag, Treffer bei «garten», Zuletzt benutzt nach der Wahl, keine Konsolenfehler, Screenshots geprüft
Nicht geprüft: Handy; Qualität der Vorschläge mit deinen echten Artikeln

## 0.91.0.0 – Kacheln-Einstellungen wie in Zeit Butler, aktueller Reiter gefärbt (2026-12-19, Testversion)

Art: Anpassung

- Einstellungen → Kacheln: oben das Gitter aller Kacheln (die gewählte mit Rahmen und mit der Farbe, die du gerade mischst), darunter Name, «Auf der Startseite» (Sichtbar oder Ausgeblendet) und dann die Farbe mit Mischer. Die grosse Probekachel entfällt.
- Klarere Beschriftung: «Reiter der Rubrik «ToDo»» für die Reiternamen und -symbole, «Rubrik «ToDo» löschen …» (statt «Farbe, Reiter und Löschen …») und «Farben aller Kacheln auf Standard zurücksetzen …».
- Der aktuelle Reiter in den Einstellungen ist in der Akzentfarbe gefärbt und umrahmt.

Geprüft: 353 Unit-Tests; svelte-check; Browsertest und Screenshot der Kacheln-Einstellungen geprüft
Nicht geprüft: Handy; Farbwahl und Löschen im neuen Aufbau; die eine Zurücksetzen-Stelle mit eigenem Standard und die vier eigenen Akzentfarben sind noch offen

## 0.90.0.0 – Einheiten: Felder mit «Mehr …» und Anordnen direkt in der Auswahl (2026-12-19, Testversion)

Art: Neue Funktion

- Die Einheit wählst du jetzt über Felder statt über das Drop-down. Sofort sichtbar: «keine», Stk und alle Masse (g, kg, ml, cl, dl, l, m). Die Zählbegriffe (Dose, Packung, Tafel, Tube, Sack, Rolle …) stehen unter «Mehr … (n) ▾», zugeklappt; ist die gewählte Einheit darunter, steht es offen.
- Anordnen direkt dort: Einheit etwa 0,6 Sekunden halten und an eine andere Stelle ziehen, auch zwischen den beiden Gruppen. Die Reihenfolge und die Gruppe gelten überall, auch unter Einstellungen → Einheiten (dort wird die Sortierung «Eigene»).
- «+ Neue Einheit …» legt wie bisher eine Einheit an der Stelle an.
- Die Auswahl nimmt in Artikel, neuem Artikel und Scan die volle Breite.

Geprüft: 353 Unit-Tests (neu: Gruppen und Anordnung); svelte-check; Browsertest: Felder, Mehr zugeklappt, aufklappen, Tipp wählt, Ziehen aus Mehr nach vorn (Dose vor Stk), keine Konsolenfehler, Screenshots geprüft
Nicht geprüft: Handy (Touch-Ziehen); Preis-Blatt und Schnell-Anzahl (benutzen die Auswahl ebenfalls, nicht einzeln geprüft)

## 0.89.0.0 – Ein Reiter «Daten & Sicherung», Rahmen bei aktiven Knöpfen (2026-12-19, Testversion)

Art: Anpassung

- Die Reiter «Abgleich» und «Drive» sind zu einem Reiter «Daten & Sicherung» zusammengelegt, mit vier nummerierten Abschnitten: 1. Backup im Drive, 2. Abgleich mit GitHub, 3. Sicherung als Datei, 4. Excel (CSV).
- In der Liste Knöpfe haben eingeschaltete Knöpfe einen Rahmen in der Akzentfarbe, ausgeschaltete nur einen dünnen.
- Die Sprünge aus dem Sicherungshinweis und dem Abgleichstreifen führen weiter in die Einstellungen, jetzt in diesen Reiter.

Geprüft: 352 Unit-Tests; svelte-check; Browsertest: Reiterliste, vier Abschnitte, Rahmen (2 px aktiv, 1 px aus), keine Konsolenfehler, Screenshot geprüft
Nicht geprüft: Handy; Abschnitt 2 in der Testversion (dort ohne Abgleich)

## 0.88.1.0 – Kacheln mittig zwischen Butler und Knopfleiste (2026-12-19, Testversion)

Art: Anpassung

- Die Kacheln der Startseite stehen senkrecht mittig zwischen der Begrüssung mit dem Butler und der Knopfleiste (vorher oben angeschlagen).

Geprüft: svelte-check; Browsertest: Abstand oben und unten gleich (412×915: 63/63 px, 380×800: 31/31 px)
Nicht geprüft: Handy; sehr niedrige Bildschirme (dort ist die Begrüssung ausgeblendet)

## 0.88.0.0 – Kacheln etwas kleiner, Knopfleisten in Rubrik und Laden wie auf der Startseite (2026-12-19, Testversion)

Art: Anpassung

- Die Kacheln der Startseite sind 10 % kleiner (412 px Breite: 166 px).
- Die Knopfleisten in Rubrik und Laden haben denselben Stil wie auf der Startseite: grosse Knöpfe (50 px hoch), 4 pro Reihe, bis zu 8 Plätze; die zweite Reihe erscheint von selbst. Platzbelegung siehe Einstellungen → Knöpfe (jetzt «von 8 Plätzen»).
- Bereits gespeicherte Anordnungen bleiben, die Plätze 5 bis 7 rutschen dabei in die zweite Reihe.

Geprüft: 352 Unit-Tests; svelte-check; Browsertest: Rubrik (6 Knöpfe, 4 + 2) und Laden (7 Knöpfe, 4 + 3) mit Knöpfen 50 px hoch, Screenshot geprüft, keine Konsolenfehler
Nicht geprüft: Handy; Knopfleiste unten in Rubrik und Laden mit zwei Reihen; Verschieben in die zweite Reihe per Touch

## 0.87.1.0 – Startseite: Butler und Spruch kleiner, Kacheln grösser (2026-12-19, Testversion)

Art: Anpassung

- Der Butler ist kleiner (84 bis 108 px breit), die Begrüssung kompakter (kleinere Schrift, die Zeile «Max Butler zu Diensten.» entfällt).
- Dadurch werden die quadratischen Kacheln grösser: 184 px bei 412 px Breite (Zeit Butler: etwa 160 px), 167 px bei 380×800.

Geprüft: svelte-check; Browsertest bei drei Bildschirmgrössen: Kacheln quadratisch (184, 167, 124 px), nichts verschiebt sich, Leiste auf der Ebene der Kacheln, Screenshot geprüft
Nicht geprüft: Handy; sehr lange Sprüche (zwei Zeilen)

## 0.87.0.0 – Startseite: quadratische Kacheln, «Max Butler» über dem Butler (2026-12-19, Testversion)

Art: Anpassung

- Die Kacheln sind wieder quadratisch und so gross, wie die Höhe zulässt (412×915: 163 px, 380×800: 128 px, 360×640: 123 px), mittig auf der Seite.
- «Max Butler» (mit Fliege) steht über dem Butler, dort, wo sein Kopf wäre. Die Kopfzeile oben entfällt dadurch und schafft Platz. Ohne Begrüssung oder auf sehr niedrigen Bildschirmen steht sie wie bisher oben.

Geprüft: 352 Unit-Tests; svelte-check; Browsertest bei drei Bildschirmgrössen: Kacheln quadratisch, nichts lässt sich verschieben, Leiste auf der Ebene der Kacheln, keine Konsolenfehler, Screenshot geprüft
Nicht geprüft: Handy; 3 Spalten; Verschieben von Kacheln im neuen Raster

## 0.86.5.0 – Sicherung als Datei und Excel gesammelt im Reiter Drive (2026-12-19, Testversion)

Art: Anpassung

- «Sicherung herunterladen» und «Aus Sicherung wiederherstellen» stehen jetzt im Reiter «Drive» (ganz hinten) unter «Sicherung als Datei», gefolgt von «Excel (CSV)». In «Allgemein» bleibt nur der Name.

Geprüft: 352 Unit-Tests; svelte-check; Browsertest: Allgemein ohne Sicherungsknöpfe, Drive mit Sicherung und Excel, Download der Sicherungsdatei, keine Konsolenfehler
Nicht geprüft: Handy; Wiederherstellen aus Datei im neuen Reiter

## 0.86.4.0 – Startseite: feine Linie weg, Knöpfe etwas kleiner (2026-12-19, Testversion)

Art: Anpassung

- Die feine Linie über der Knopfleiste ist weg.
- Die Knöpfe sind etwas kleiner: 50 px hoch, 16 px Rundung, Symbol 24 px.

Geprüft: 352 Unit-Tests; svelte-check; Browsertest bei drei Bildschirmgrössen: Rahmen oben 0 px, Seite verschiebt sich nicht, Kacheln nicht verdeckt
Nicht geprüft: Handy

## 0.86.3.0 – Startseite: Kachelseiten immer an, Knöpfe kleiner, nichts verschiebt sich (2026-12-19, Testversion)

Art: Fehlerbehebung

- Ursache des Verschiebens auf dem Handy: Die Einstellung «Seiten mit Wischen» stand dort noch auf «aus» (alter gespeicherter Wert, die neue Vorgabe «an» gilt nur ohne gespeicherten Wert). Dann galt das alte Layout mit quadratischen Kacheln und schwebender Knopfleiste. Jetzt gibt es nur noch das Seiten-Layout; der Schalter «Seiten mit Wischen» entfällt.
- Die Knopfleiste liegt auf der Ebene der Kacheln (kein eigenes schwebendes Band), die Seite verschiebt sich nicht.
- Die Knöpfe sind kleiner: 56 px hoch, 18 px Rundung, Symbol 26 px, 10 px Abstand.

Geprüft: 352 Unit-Tests; svelte-check; Browsertest mit gespeichertem «Seiten aus», Knopfleiste unten und 6 Rubriken bei 412×915, 380×800, 360×640: Seiten-Layout aktiv, Leiste statisch, nichts lässt sich verschieben (Fenster, App, Kachelbereich), Kacheln nicht verdeckt, keine Konsolenfehler
Nicht geprüft: Handy (Samsung, installierte App)

## 0.86.2.0 – Knöpfe der Startseite wie in Zeit Butler (2026-12-19, Testversion)

Art: Anpassung

- Die Knöpfe der Startseite sind fast quadratisch (72 px hoch), stärker abgerundet (22 px), mit mehr Luft dazwischen und Symbolen in der Akzentfarbe.
- Die Kacheln darüber passen Symbol und Abstände der verfügbaren Höhe an; bei zwei Reihen Knöpfen wird nichts mehr abgeschnitten.
- Auf sehr niedrigen Bildschirmen (unter 680 px Höhe) weicht die Begrüssung, damit alles ohne Scrollen passt.

Geprüft: 352 Unit-Tests; svelte-check; Browsertest: oben 4 Knöpfe (72 px), unten 7 Knöpfe in zwei Reihen, Kachelinhalt nicht abgeschnitten bei 380×800 und 360×640, kein Scrollen
Nicht geprüft: Handy (Samsung, 412×915); Verschieben in die zweite Reihe per Touch

## 0.86.1.0 – Excel (CSV) im Reiter Drive statt in Allgemein (2026-12-19, Testversion)

Art: Anpassung

- Die Knöpfe «Artikel als CSV exportieren» und «Artikel aus CSV importieren» stehen jetzt im Reiter «Drive» (ganz hinten, bei den Datenfunktionen) mit kurzer Erklärung, nicht mehr in «Allgemein». «Treffer exportieren» in der Suche bleibt.

Geprüft: 352 Unit-Tests; svelte-check; Browsertest: in Allgemein keine CSV-Knöpfe, im Reiter Drive beide Knöpfe, Export-Fenster öffnet, keine Konsolenfehler
Nicht geprüft: Handy

## 0.86.0.0 – Knopfleiste der Startseite: grosse Knöpfe, 4 pro Reihe, bis zu 8, oben oder unten (2026-12-19, Testversion)

Art: Anpassung

- Die Knöpfe der Startseite sind grösser (64 px hoch, volle Zellenbreite, Symbol 30 px).
- Es gibt höchstens 8 Plätze, 4 pro Reihe. Die zweite Reihe erscheint von selbst, sobald dort ein Knopf steht, und beim Verschieben (Knopf etwa 0,6 s halten und ziehen).
- Alle Knöpfe sind entweder oben (unter dem Namen) oder unten (am Rand); die Lage bleibt eine Einstellung. Die frühere Wahl «Reihen der Knopfzeile» entfällt, ebenso die Knöpfe neben dem Namen in der Kopfzeile.
- Wer vorher mehr als 8 Knöpfe belegt hatte, behält sie in der Liste der Einstellungen; was nicht mehr passt, wird als «kein Platz» angezeigt.

Geprüft: 352 Unit-Tests (Test zur Knopfzahl angepasst); svelte-check; Browsertest: oben 4 Knöpfe in einer Reihe, 64 px hoch; unten 7 Knöpfe in zwei Reihen (4 + 3), kein Scrollen, keine Konsolenfehler
Nicht geprüft: Handy (Samsung); Verschieben eines Knopfes in die zweite Reihe (Touch); Rubrik- und Laden-Leisten (unverändert, noch klein)

## 0.85.3.0 – Knopfleiste unten ist Teil der Seite, Startseite verschiebt sich nicht (2026-12-19, Testversion)

Art: Fehlerbehebung

- Die untere Knopfleiste der Startseite schwebte als eigene Ebene über den Kacheln und liess unten Platz frei. Jetzt gehört sie zur Seite (unter den Kacheln, nicht überlagernd). Die Seite hat kein Scrollen mehr; Kacheln und Leiste passen genau auf den Bildschirm (360×640, 380×800, 412×915).

Geprüft: 352 Unit-Tests; svelte-check; Browsertest mit Knopfleiste unten und 6 Rubriken bei drei Bildschirmgrössen: Leiste statisch, letzte Kachel endet über der Leiste, Scroll-Versuch bleibt bei 0, keine Konsolenfehler
Nicht geprüft: Handy (installierte App, Samsung); Knopfleiste in zwei Reihen (kommt in Version 3)

## 0.85.2.0 – Sicherungshinweis als schmales Band: Startseite bewegt sich nicht mehr (2026-12-19, Testversion)

Art: Fehlerbehebung

- Der lange Sicherungshinweis (Text und vier Knöpfe) liess die Startseite überlaufen und wackeln. Jetzt steht oben nur noch eine schmale Zeile (36 px) «Sicherung fehlt oder ist alt: tippen». Ein Tipp öffnet ein Fenster mit dem Text und den Knöpfen (Drive, Datei, Abgleich, Später).

Geprüft: 352 Unit-Tests; svelte-check; Browsertest bei 380×800 und 360×640 mit sichtbarem Band: kein Scrollen; Fenster mit den Sicherungsknöpfen öffnet; keine Konsolenfehler
Nicht geprüft: Handy (installierte App); Hinweis «Später» im Fenster; Abgleichstreifen bei Fehler

## 0.85.1.0 – Startseite lässt sich nicht mehr verschieben (2026-12-19, Testversion)

Art: Fehlerbehebung

- Auf der Startseite ist das Mitziehen und Wackeln nach oben und unten gesperrt (kein Überscrollen). Nur wenn der Inhalt wirklich nicht passt (zum Beispiel mit dem langen Sicherungshinweis), scrollt die Seite.

Geprüft: svelte-check; Browsertest: Scroll-Versuch auf 300 px bleibt bei 0, overscroll-behavior none, drei Bildschirmgrössen ohne Scrollen
Nicht geprüft: Handy (installierte App); Verhalten mit dem Sicherungshinweis

## 0.85.0.0 – Startseite ohne Scrollen, «Neue Kachel» in den Einstellungen (2026-12-19, Testversion)

Art: Anpassung

- Die Startseite füllt genau den Bildschirm: Begrüssung, drei Zeilen Kacheln, Seitenpunkte, Knopfleiste. Die Kacheln passen ihre Höhe an (nicht mehr quadratisch), gemessen bei 360×640, 380×800 und 412×915: kein Scrollen.
- Die Kachel «Rubrik hinzufügen» ist weg. Neu: Einstellungen → Kacheln → «Neue Kachel hinzufügen».
- Der Hinweistext «Kachel 1 Sekunde halten …» unter den Kacheln entfällt (er steht in den Einstellungen).

Geprüft: 352 Unit-Tests; svelte-check; Browsertest bei drei Bildschirmgrössen (kein Scrollen), Neue-Kachel-Knopf in den Einstellungen, Fenster öffnet, keine Konsolenfehler
Nicht geprüft: Handy; 3 Spalten; Sicherungshinweis oben (der lange Hinweis vom Wochenstart kann weiter scrollen); sehr kleine Bildschirme unter 300 px Kachelbereich

## 0.84.0.0 – Kachelseiten mit Wischen und Seitenpunkten (2026-12-19, Testversion)

Art: Neue Funktion

- Die Startseite zeigt die Kacheln seitenweise (3 Zeilen pro Seite: 6 bei 2 Spalten, 9 bei 3 Spalten). Seitlich wischen oder auf die Punkte tippen.
- Die Funktion «Seiten mit Wischen» war schon da, aber standardmässig aus. Jetzt ist sie an; wer sie früher von Hand ausgeschaltet hat, behält seinen Wert. Die Seitenpunkte sind grösser (11 px, aktiv 14 px).

Geprüft: 352 Unit-Tests; svelte-check; Browsertest mit 8 Rubriken: 2 Seiten, 2 Punkte, Wischen setzt den aktiven Punkt, keine Konsolenfehler
Nicht geprüft: Handy (Wischgefühl, Verschieben einer Kachel über die Seitengrenze); 3 Spalten

## 0.83.0.0 – Startseite: kleinere Kacheln und Farbe der Symbole (2026-12-19, Testversion)

Art: Anpassung

- Die Kacheln auf der Startseite sind etwas kleiner (seitlicher Rand 14 px, Abstand 14 px).
- Neue Einstellung «Farbe der Symbole» (Einstellungen → Darstellung → Kacheln): Automatisch (je Kachel der bessere Kontrast), Weiss oder Schwarz.

Geprüft: 352 Unit-Tests; svelte-check; Browsertest: Weiss setzt die Symbole auf rgb(255,255,255), Screenshots geprüft, keine Konsolenfehler
Nicht geprüft: Handy; 3 Spalten; Schwarz im dunklen Modus

## 0.82.2.0 – Rubrik beginnt oben: erster Laden nicht mehr unter der Kopfzeile (2026-12-18, Testversion)

Art: Fehlerbehebung

- Beim Wechsel der Ansicht (Start, Rubrik, Laden) springt die Seite nach oben. Vorher blieb die Scrollposition der vorigen Seite stehen, und der erste Laden steckte unter der Kopfzeile. Ausnahme: Öffnen eines Artikels aus der Suche scrollt weiter zum Artikel.

Geprüft: svelte-check; Browsertest: Laden auf 600 px gescrollt, zurück in die Rubrik: Position 0, keine Konsolenfehler
Nicht geprüft: Handy (Samsung-Browser); vermutete Ursache, vorher im Browser nicht nachgestellt

## 0.82.1.0 – Neues Symbol Hammer für ToDo «In Arbeit» (2026-12-18, Testversion)

Art: Neue Funktion

- Neues Reiter-Symbol «Hammer» (schräg, Kopf mit einer keilförmig abgeschrägten Seite, Variante B2): wählbar bei den Reiter-Symbolen jeder Rubrik.
- Standard für den mittleren Reiter von ToDo-Rubriken (statt Zahnrad). Rubriken mit eigener Wahl behalten ihre Wahl.

Geprüft: 352 Unit-Tests; svelte-check; Browsertest: ToDo-Liste, eingeklappt zeigt der Kreis den Hammer, keine Konsolenfehler
Nicht geprüft: Handy; bestehende ToDo-Rubrik mit eigener Symbolwahl (dort Hammer in den Rubrik-Einstellungen wählen)

## 0.82.0.0 – Neues Symbol Tragkorb für den mittleren Reiter (2026-12-18, Testversion)

Art: Neue Funktion

- Neues Reiter-Symbol «Tragkorb» (Korb mit Henkel, Variante E): wählbar bei den Reiter-Symbolen jeder Rubrik.
- Es ist jetzt das Standard-Symbol des mittleren Reiters bei Rubriken mit dem Kachel-Symbol «Liste» (Rüstliste, Leer) statt der Uhr, und bei neuen Rüstlisten. Rubriken mit eigener Wahl behalten ihre Wahl.

Geprüft: 352 Unit-Tests; svelte-check
Nicht geprüft: Ansicht auf dem Handy; bestehende Rüstliste mit eigener Symbolwahl (dort in den Rubrik-Einstellungen das Symbol wählen)

## 0.81.4.0 – Eingeklapptes mittleres Feld schwebt über der Naht (2026-12-18, Testversion)

Art: Anpassung

- Eingeklappt teilen sich die beiden äusseren Felder die ganze Breite, der Kreis mit dem Symbol schwebt mittig über der Naht, mit einem Ring in der Hintergrundfarbe (wie in rShopping). Namen und Anzahl der Nachbarfelder weichen dem Kreis aus.

Geprüft: svelte-check; Browsertest und Screenshot angeschaut (hell)
Nicht geprüft: Handy; dunkler Modus; sehr lange Namen

## 0.81.3.0 – Zurück-Knopf: Puffer nach jedem Zurück neu und echt anlegen (2026-12-18, Testversion)

Art: Fehlerbehebung

- Nach einem «Zurück» legt die App den Puffer-Eintrag selbst an, ohne Berührung. Chrome und der Samsung-Browser überspringen solche Einträge beim nächsten «Zurück», und die App wurde direkt verlassen (Laden → Ausstieg statt Rubrik). Jetzt legt die nächste Berührung einen zweiten, echten Puffer an.
- Vermutete Ursache; auf dem Handy zu bestätigen.

Geprüft: svelte-check; Browsertest (Laden → Rubrik → Start, auch schnell zweimal und mit Tippen dazwischen) ohne Rückschritt, keine Konsolenfehler
Nicht geprüft: Das Überspringen von Einträgen lässt sich im Browsertest nicht nachstellen: ob das Problem auf dem Handy weg ist, zeigt nur dein Test (Samsung-Browser)

## 0.81.2.0 – Die drei Felder einheitlich: gleich hoch, Name oben, Anzahl unten rechts, ✕ unten Mitte (2026-12-18, Testversion)

Art: Anpassung

- Die drei Felder haben in allen Rubriken dieselbe feste Höhe (64 px).
- Der Name steht im oberen Drittel (eine Zeile, bei Platzmangel abgekürzt), die Anzahl unten rechts, das ✕ des mittleren Feldes etwas grösser unten in der Mitte. Immer am selben Ort, egal wie lang der Name ist.

Geprüft: svelte-check; Browsertest: Höhe 64 px bei allen drei Feldern, Screenshot geprüft
Nicht geprüft: Handy; sehr lange Namen und grosse Schrift; Rubriken Lager und Rüstliste im Browser

## 0.81.0.1 – Eingeklapptes mittleres Feld gleich hoch (2026-12-18, Testversion)

Art: Fehlerbehebung

- Der Kreis des eingeklappten mittleren Feldes ist genauso hoch wie die beiden anderen Felder.

Geprüft: svelte-check; Browsertest: alle drei Felder 43 px hoch (eingeklappt)
Nicht geprüft: Handy

## 0.81.0.0 – Reiter wie in rShopping: Kachelfarbe, ausgrauen, mittleres Feld einklappen (2026-12-18, Testversion)

Art: Anpassung

- Die drei Felder (Benötigt, Mitte, Sortiment) haben die Farbe der Rubrik-Kachel und bleiben gleich gross.
- Tippen graut ein Feld aus (seine Artikel stehen nicht in der Liste), nochmals tippen macht es wieder normal. Mehrere Felder können gleichzeitig aktiv sein, auch alle ausgegraut (dann hilft die Suche beim Hinzufügen).
- Nur das mittlere Feld hat ein ✕. Einklappen zeigt nur noch das Symbol, die Artikel darin gehen ins Sortiment (mit Rückgängig), und Abhaken geht direkt ins Sortiment. Links und rechts werden dann breiter. Tippen auf das Symbol klappt es wieder auf.
- Der Reiter «Alle» entfällt in der Liste (alle Felder aktiv = alles sichtbar); die Einstellung «Alle» ist ohne Wirkung und kann später entfernt werden.

Geprüft: 352 Unit-Tests; svelte-check; Browsertest: Ausgrauen und Zurück, ✕ nur in der Mitte, Einklappen (links 112 → 145 px), Aufklappen, alle grau = leere Liste, keine Konsolenfehler
Nicht geprüft: Handy; Verschieben der Warenkorb-Artikel beim Einklappen mit Rückgängig im Browser; Online-Läden mit Bestellungen

## 0.80.0.0 – Einklappbare Reiter in der Liste (2026-12-18, Testversion)

Art: Neue Funktion

- Der ausgewählte Reiter (Benötigt, mittlerer Reiter, Sortiment) hat ein ✕. Antippen klappt ihn zu einem Symbol zusammen, Antippen des Symbols klappt ihn wieder auf. Gespeichert pro Rubrik, nur auf diesem Gerät.
- Ist der mittlere Reiter (Kasse, Gepackt, …) eingeklappt, geht Abhaken direkt ins Sortiment statt in den Warenkorb.
- Sind alle Reiter eingeklappt, zeigt die Liste einen Hinweis und das Suchfeld; Artikel lassen sich über die Suche zu Benötigt hinzufügen.

Geprüft: 352 Unit-Tests; svelte-check; Browsertest: ✕ nur am gewählten Reiter, Einklappen, Wechsel auf Benötigt, Abhaken geht ins Sortiment (29 → 30), Aufklappen, keine Konsolenfehler
Nicht geprüft: Handy (Tippfläche ✕); alle drei Reiter eingeklappt; Online-Läden mit Bestellungen

## 0.79.1.0 – Warenkorb gehört dem Laden, in dem der Artikel eingelegt wurde (2026-12-18, Testversion)

Art: Fehlerbehebung

- Einkaufsrubrik (Shoppen): Legst du Apfelessig im Landi in den Warenkorb, liegt er nur dort im Warenkorb. Im Migros steht er dann im Sortiment (nicht mehr im Warenkorb und nicht mehr benötigt).
- Der Zähler «Warenkorb» der Läden zählt nur den Laden, in dem der Artikel liegt. Kasse, «Zurück auf die Liste» und Rückgängig wirken für beide Läden (zurück auf die Liste: wieder in beiden benötigt).
- Neues optionales Feld `korbListeId` an der Rubrik-Zeile des Artikels; alte Daten ohne das Feld verhalten sich wie bisher (Warenkorb in allen Läden). Rubriken mit Status pro Liste sind nicht betroffen.

Geprüft: 352 Unit-Tests (neu: Apfelessig Landi/Migros, Zähler, Zurück); svelte-check; Browsertest der Rubrik Shoppen läuft (Leeren-Dialog)
Nicht geprüft: Handy; bereits im Warenkorb liegende Artikel (haben noch kein Feld, bleiben in allen Läden im Warenkorb, bis sie neu eingelegt werden)

## 0.79.0.1 – Frage beim Leeren ohne Schlusssatz (2026-12-18, Testversion)

Art: Anpassung

- Der Satz «Gekauft wird nichts abgehakt» ist aus der Frage beim Leeren gestrichen (er war verwirrend).

Geprüft: svelte-check ohne Fehler
Nicht geprüft: Ansicht auf dem Handy

## 0.79.0.0 – Status pro Liste in Reisen, Rüstliste, Lager und den übrigen Rubriken (2026-12-18, Testversion)

Art: Neue Funktion

- Einkaufsrubriken (Symbol Einkaufswagen oder Tasche, bei dir Shoppen): der Status gilt wie bisher für die ganze Rubrik. «Laden leeren» entfernt die benötigten Artikel in allen Läden der Rubrik.
- Alle anderen Rubriken (Reisen, Rüstliste, Lager, ToDo …): der Status gilt pro Liste. Ein Artikel kann in «Ferien Adelboden» erledigt sein und im «Städte-Trip» benötigt bleiben. Abhaken, Zurück auf die Liste, «Liste leeren» und Rückgängig wirken nur auf diese Liste.
- Neues optionales Feld `ruht` an der Zuordnung Artikel–Liste; alte Daten bleiben unverändert. Ist der Artikel in allen Listen erledigt, wird er in der Rubrik «vorhanden».
- Die Frage beim Leeren nennt, was passiert: «in allen Läden dieser Rubrik» oder «nur aus <Liste>, andere Listen ändern sich nicht».

Geprüft: 351 Unit-Tests (neu: Socken nur aus Adelboden entfernen, Städte-Trip bleibt, Shoppen unberührt, Rückgängig, alle Listen erledigt); svelte-check; Browsertest Shoppen: Frage mit richtigem Text, Ja, Rückgängig
Nicht geprüft: Browsertest mit einer Reisen-Liste und Handy; CSV-Export/-Import zeigt weiter den Status der ganzen Rubrik (nicht pro Liste); Abgleich mit dem neuen Feld über zwei Geräte

## 0.78.1.0 – Laden leeren entfernt auch in den anderen Läden der Rubrik (2026-12-18, Testversion)

Art: Anpassung

- «Laden leeren» nimmt alle benötigten Artikel des Ladens von der Liste, auch die, die in einem anderen Laden derselben Rubrik stehen (wie in rShopping). Andere Rubriken bleiben unberührt.
- Die Frage nennt, wie viele Artikel auch in anderen Läden verschwinden.

Geprüft: 350 Unit-Tests (angepasst); svelte-check; Browsertest: Frage, Ja, Rückgängig
Nicht geprüft: Handy; Rubriken wie Reisen, Rüstliste und Lager (dort soll der Status später pro Liste gelten, noch nicht gebaut)

## 0.78.0.0 – Laden leeren per Tipp aufs Laden-Icon (2026-12-18, Testversion)

Art: Neue Funktion

- Tipp aufs Icon eines Ladens in der Rubrik fragt: «Sind Sie sicher? N benötigte Artikel gehen im Laden X zurück ins Sortiment.» Mit «Ja» verschwinden sie von der Liste (Status wieder «vorhanden»), danach «Rückgängig».
- Es wird nichts als gekauft abgehakt: «zuletzt gekauft» und der Verlauf bleiben unberührt. Der Tipp auf den Namen öffnet den Laden wie bisher.
- Artikel, die auch in einem anderen Laden der Rubrik stehen, bleiben benötigt (der Status gilt pro Rubrik, nicht pro Laden); die Frage nennt ihre Zahl.

Geprüft: 350 Unit-Tests (inkl. Laden leeren und Rückgängig); svelte-check; Browsertest: Frage, Ja (Zähler 5 → 0), Rückgängig (5), Namen-Tipp öffnet Laden, keine Konsolenfehler
Nicht geprüft: Handy (Samsung-Browser), Tippfläche des Icons; Artikel in mehreren Läden im Browser

## 0.77.1.1 – Ladenname bricht bündig unter dem Text um (2026-12-18, Testversion)

Art: Fehlerbehebung

- In der Ladenliste einer Rubrik beginnt die zweite Zeile eines langen Namens unter dem Text statt unter dem Icon.

Geprüft: svelte-check; Browsertest mit langem Namen (Umbruch bündig, Icon mittig)
Nicht geprüft: Handy (Samsung-Browser); Namen mit angeheftetem Pin und grosser Schrift

## 0.77.1.0 – Laden-Icons in der Rubrik grösser (2026-12-18, Testversion)

Art: Anpassung

- Die Icons der Läden in der Ladenliste einer Rubrik sind von 28 auf 42 Pixel gewachsen.

Geprüft: svelte-check ohne Fehler
Nicht geprüft: Ansicht im Browser und auf dem Handy (lange Namen, Zeilenumbruch)

## 0.77.0.2 – Knopf «Treffer exportieren» kleiner (2026-12-16, Testversion)

Art: Anpassung

- «Treffer exportieren (CSV)» in der Suche ist ein kleiner grüner Knopf statt einer vollen Zeile. Die Export-Knöpfe in den Einstellungen und im Export-Fenster bleiben gross.

Geprüft: svelte-check ohne Fehler
Nicht geprüft: Ansicht im Browser und auf dem Handy

## 0.77.0.1 – Export-Knöpfe als grüne Buttons (2026-12-16, Testversion)

Art: Anpassung

- Die drei Export-Knöpfe (Suche, Einstellungen, Export-Fenster) sind volle, grüne Buttons wie die anderen.

Geprüft: svelte-check ohne Fehler
Nicht geprüft: Ansicht im Browser und auf dem Handy; Farbe im dunklen Modus

## 0.77.0.0 – CSV-Export und -Import der Artikel (2026-12-16, Testversion)

Art: Neue Funktion

- **Export** (Einstellungen → Allgemein, und «Treffer exportieren» in der Suche): eine Zeile pro Artikel mit Name, Kategorie, Einheit, Priorität, Notiz, Rubriken, Läden, Status, Anzahl, Preise; mehrere Werte in einer Zelle mit «;» getrennt; wahlweise nur eine Rubrik, Strichcodes auf Wunsch.
- **Import** mit Vorschau (neu / neu in einer Rubrik / geändert / unverändert / nicht übernommen mit Zeilennummer), Schalter «Neue Läden anlegen», danach «Rückgängig».
- Geändert wird nur, was in der Datei steht; leere Zellen bleiben unverändert; nichts wird gelöscht; Strichcodes, Fotos und Verlauf bleiben unberührt.
- Ohne Spalte «Rubriken» gelten Status und Anzahl für die Rubriken, in denen der Artikel schon steht.

Geprüft: 349 Unit-Tests (Export, Import, Laden mehrdeutig/unbekannt, Duplikate, Rückgängig); svelte-check; Browsertest: Export (815 Zeilen), geänderte CSV mit Vorschau und Übernehmen, keine Konsolenfehler
Nicht geprüft: Rückgängig im Browser; Excel selbst (Öffnen, Speichern, Umlaute); echtes Handy; sehr grosse Dateien

## 0.76.0.0 – Suche je Ebene: Rubrik mit Wahl «Überall», Notizen werden mitgesucht (2026-12-08, Testversion)

Art: Neu

- **Rubrik-Seite:** Die Lupe sucht jetzt zuerst nur Artikel dieser Rubrik (in allen ihren Läden). Oben stehen zwei Knöpfe «Nur in <Rubrik>» und «Überall»; jeder Treffer zeigt in welchem Laden oder welchen Läden der Artikel steht. Die Wahl «Überall» zeigt die Treffer aus allen Rubriken. Der Knopf heisst jetzt «Suche in der Rubrik» (Einstellungen → Knöpfe)
- **Startbildschirm:** unverändert, sucht über alles. **Laden:** sucht im Laden, mit «Überall suchen» (seit 0.75.0.0)
- **Notizen werden mitgesucht**, schwächer gewertet: Treffer im Namen stehen zuerst, Treffer nur in der Notiz danach mit der Zeile «in der Notiz: …». Die Wörter dürfen auf Name und Notiz verteilt sein (zum Beispiel «schraube edelstahl»). Gilt in der Suche über alles, der Rubrik-Suche und der Suche im Laden. Die Kategorie wird nicht durchsucht, die Wort-Chips bleiben beim Namen

Geprüft: Typprüfung; 340 Unit-Tests (neu: Name vor Notiz, Wörter über Name und Notiz verteilt, ohne Notiz-Treffer wie vorher, Ausschnitt der Notiz); Browsertest 115 (Rubrik-Suche mit «Nur in Shoppen | Überall», 26 Treffer in der Rubrik, alle Fundorte in «Shoppen» mit Laden, Überall 27 Treffer, Start ohne Wahl, keine Konsolenfehler)
Nicht geprüft: Echtes Handy; die Zeile «in der Notiz: …» im Browser nicht angeschaut (nur als Unit-Test des Ausschnitts); Suche im Laden mit Notiz-Treffern nicht im Browser getestet; Verhalten bei sehr langen Notizen nur im Unit-Test

## 0.75.0.0 – Im Laden auch überall suchen: Knopf unter dem Suchfeld und zweite Lupe (2026-12-08, Testversion)

Art: Neu

- **«Überall suchen» unter dem Suchfeld im Laden:** Sobald du in der Lupe des Ladens etwas tippst, steht darunter ein Knopf «Überall suchen». Ein Tipp öffnet die Suche über alles mit demselben Text. Gibt es im Laden keinen Treffer, wird der Knopf gross: «Nichts in diesem Laden. Überall suchen nach «…»»
- **Zweite Lupe in der Leiste des Ladens (Option):** neuer Knopf «Suche überall» (einfache Lupe), von Anfang an aus; er öffnet die Suche über alles (mit dem Text aus der Laden-Suche, falls offen). Die Lupe des Ladens hat das Symbol «Lupe über Zeilen» wie bei rShopping. Die Leiste hat weiter 7 Plätze, für den neuen Knopf muss ein anderer ausgeschaltet sein
- Die Rubrik-Seite behält ihre Lupe «Suche überall»

Geprüft: Typprüfung; 336 Unit-Tests (Vorgaben, Migration, Reihenfolge angepasst); Browsertest 114 (Knopf nur mit Text, öffnet die Suche überall mit dem Text «weiss», ohne Treffer «Nichts in diesem Laden …», zweite Lupe nach Umschalten in der Leiste, Antippen öffnet die Suche, keine Konsolenfehler); Bild angeschaut
Nicht geprüft: Echtes Handy; das neue Symbol «Lupe über Zeilen» in 24 px auf dem Gerät nicht gesehen (nur im Browserbild)

## 0.74.0.0 – Knopfzeilen auf festen Plätzen: frei anordnen, mit Lücken (2026-12-08, Testversion)

Art: Neu

- **Feste Plätze:** Jede Knopfzeile ist ein Raster. Start: oben neben dem Namen 4 Plätze, unten 6, mit zwei Reihen 12; Rubrik und Laden: 7 Plätze. Ein Knopf sitzt auf einem Platz, leere Plätze bleiben als Lücke stehen
- **Verschieben:** Knopf etwa 0,6 Sekunden halten und anheben; die leeren Plätze zeigen sich gestrichelt, der Platz unter dem Knopf ist hervorgehoben. Loslassen auf einem leeren Platz setzt den Knopf dorthin, auf einem Knopf tauscht die beiden. Ein Tipp ohne Halten ist weiter ein Tipp; die Wisch-Geste «zurück» läuft in der Leiste nicht mit
- **Neue Knöpfe** (eingeschaltet) nehmen den ersten freien Platz; ausgeschaltete geben ihn frei. Gibt es weniger Plätze (zum Beispiel Lage oben), rutscht ein Knopf von einem Platz jenseits der Grenze auf den ersten freien. «Einstellungen» hat am Start immer einen Platz
- **Bisherige Leisten** bleiben, wie sie waren (die Plätze entstehen aus der bisherigen Reihenfolge, «Einstellungen» steht weiter an seiner Stelle). Gespeichert wird je Ebene, sobald man einen Knopf verschoben hat

Geprüft: Typprüfung; 336 Unit-Tests (neu: Platzvergabe mit Lücken, Überlauf, Pflichtknopf, Verschieben und Tauschen, Bereinigen); Browsertest 113 mit Touch-Eingabe: Laden mit Lücke, «Zurück» auf den leeren siebten Platz, Tausch zweier Plätze, bleibt nach Neuladen, Antippen geht noch, Start mit Lücke und «Schrift» auf den leeren Platz, keine Konsolenfehler
Nicht geprüft: Echtes Handy (Finger, Vibration, Treffen der Plätze); Start mit zwei Reihen und Lage unten beim Ziehen nicht im Bild angeschaut; Abos-Seite nicht betroffen; Verhalten beim Wechsel der Lage mit gespeicherten Plätzen nur im Unit-Test

## 0.73.0.0 – Lage der Knopfzeile (oben oder unten) je Ebene (2026-12-08, Testversion)

Art: Neu

- **Lage je Ebene:** Start, Rubrik (Läden) und Laden (Artikel) haben jeweils ihre eigene Lage der Knopfzeile, oben oder unten. Der Startbildschirm behält «Lage der Knopfzeile» in seinem Abschnitt; für Rubrik und Laden gibt es die Wahl «Lage der Knopfzeile» in den Abschnitten «Knöpfe in der Rubrik» und «Knöpfe im Laden» (Einstellungen → Knöpfe)
- **Bisherige Einstellung:** Wer vorher «Unten» für alle gewählt hatte, behält es für alle drei Ebenen; erst eine eigene Wahl ändert eine Ebene. Die Abos-Seite folgt der Lage der Rubrik
- Mit der Lage «Unten» sind am Start 6 statt 4 Knöpfe pro Reihe möglich (siehe 0.72.0.0)

Geprüft: Typprüfung; 325 Unit-Tests (neu: Lage ohne eigene Wahl aus der bisherigen, mit eigener Wahl); Browsertest 112 (Laden standardmässig oben, Laden auf Unten stellen: Leiste unten bei y=741 von 800, Rubrik bleibt oben, Start unverändert, keine Konsolenfehler)
Nicht geprüft: Echtes Handy; Abos-Seite mit unten nicht einzeln geprüft; Zusammenspiel von «unten» mit Summenzeile, Kassenleiste und «Rückgängig»-Knopf in jeder Ebene nur über die bestehenden Regeln (nicht neu im Bild angeschaut)

## 0.72.1.0 – Knopfzeilen: bei voller Zeile sind die übrigen Schalter inaktiv (2026-12-08, Testversion)

Art: Änderung

- **Start:** Sind alle Plätze der Knopfzeile belegt (oben 4, unten oder zwei Reihen 6 je Reihe, «Einstellungen» zählt mit), lassen sich ausgeschaltete Knöpfe nicht mehr einschalten: Der Schalter ist grau und inaktiv, bis du einen anderen Knopf ausschaltest. Über der Liste steht «4 von 4 Plätzen belegt. Die Zeile ist voll …»
- **Rubrik und Laden:** gleiche Regel, höchstens 7 Knöpfe in der Leiste (mehr passen auf einem schmalen Handy nicht nebeneinander). Im Laden sind es von Anfang an 7 von 7, der Knopf «Einstellungen» lässt sich also erst einschalten, wenn ein anderer aus ist
- Schon gespeicherte Leisten, die über der Grenze liegen, bleiben, wie sie sind; nur das Einschalten weiterer Knöpfe ist gesperrt

Geprüft: Typprüfung; 324 Unit-Tests; Browsertests 110 (Start: «4 von 4», «Scannen» inaktiv, mit Lage unten wieder wählbar, Knopf erscheint, unbekannter Code öffnet «Neuer Artikel») und 111 (Laden «7 von 7», «Einstellungen» inaktiv, nach Ausschalten von «Scannen» wählbar, Knopf in Laden und Rubrik, keine Konsolenfehler)
Nicht geprüft: Echtes Handy; ob 7 Knöpfe auf sehr schmalen Handys (unter 360 px) nebeneinander passen, nicht geprüft; Bild der grauen Schalter nicht angeschaut

## 0.72.0.0 – Scanner-Knopf am Startbildschirm, Schalterliste für die Start-Knöpfe (2026-12-08, Testversion)

Art: Neu

- **Scanner-Knopf am Startbildschirm** (Option, standardmässig aus): Bekannter Strichcode: die «Suche überall» öffnet sich mit dem Namen des Artikels und zeigt, in welcher Rubrik und welchem Laden er steht (mit «Neue Variante» usw.). Unbekannter Code: «Neuer Artikel» mit der Nummer (Katalogsuche, Name, Läden wählen)
- **Einstellungen → Knöpfe → Knopfzeile auf dem Startbildschirm:** wie bei Rubrik und Laden jetzt eine Liste aller Start-Knöpfe mit Symbol, Name und Schalter Ein/Aus (Schrift, Hell/Dunkel, Suche, Scannen, Rechner, Spalten; «Einstellungen» ist fest). Sie ersetzt die bisherigen einzelnen Schalter (Rechner, Spalten, Schrift, Dunkel, Suche überall)
- **Platz:** Oben neben dem Namen passen 4 Knöpfe, unten oder in zwei Reihen 6 je Reihe (zwei Reihen: 12). Ist ein Knopf eingeschaltet, passt aber nicht in die Zeile, steht in der Liste «kein Platz in der Zeile». Vorher waren es 4 und 8
- Verschoben wird in der Knopfzeile selbst (Knopf etwa 1 Sekunde halten und ziehen)

Geprüft: Typprüfung; 324 Unit-Tests (Vorgaben und Reihenfolge angepasst); Browsertest 109 (Scanner-Knopf standardmässig nicht da, Liste mit 7 Knöpfen, Einstellungen-Schalter fest, Hinweis «kein Platz» oben, Lage unten gibt Platz, Scanner-Knopf erscheint, unbekannter Code öffnet «Neuer Artikel» mit der Nummer, keine Konsolenfehler)
Nicht geprüft: Echtes Handy; bekannter Code am Startbildschirm (öffnet die Suche mit dem Artikelnamen) nicht im Browser getestet; sechs Knöpfe in einer Reihe nicht im Bild angeschaut; Kamera und Katalog auf dem Handy

## 0.71.0.0 – Knopf «Einstellungen» in Rubrik und Laden, Start-Liste entfernt (2026-12-08, Testversion)

Art: Neu

- **Knopf «Einstellungen»** (Schieberegler-Symbol) gibt es jetzt auch in der Knopfzeile der Rubrik-Seite und der Laden-Seite. Er ist von Anfang an ausgeschaltet (die Leisten bleiben, wie sie waren) und lässt sich unter Einstellungen → Knöpfe pro Ebene einschalten; verschoben wird er in der Leiste wie die anderen. Auch bei schon gespeicherten Leisten erscheint er nicht von selbst
- **Weg:** Die Liste «Reihenfolge» mit ≡ und ▲▼ für die Knöpfe des Startbildschirms. Verschoben wird nur noch in der Knopfzeile selbst (Knopf etwa 1 Sekunde halten und ziehen); ein Hinweis steht bei «Weitere Knöpfe». Die Ein/Aus-Schalter der Start-Knöpfe (Rechner, Spalten, Suche, Schrift, Dunkel) bleiben

Geprüft: Typprüfung; 324 Unit-Tests (Vorgabe aus, Bereinigung ohne Selbst-Einschalten, Migration, Ein/Aus); Browsertest 108 (im Laden standardmässig kein Knopf, Start-Liste weg, Schalter für Laden und Rubrik, Knopf in beiden Leisten, Antippen öffnet die Einstellungen, keine Konsolenfehler)
Nicht geprüft: Echtes Handy; Abos-Seite hat keinen solchen Knopf; Knopf in der Leiste mit Lage «unten» nicht im Bild angeschaut

## 0.70.2.0 – Einstellungen der Knopfzeilen vereinfacht (2026-12-08, Testversion)

Art: Änderung

- **Einstellungen → Knöpfe:** Die Pfeile ◀ ▶ zum Verschieben und der Knopf «Reihenfolge und Auswahl auf die andere Ebene übertragen» sind weg. Verschoben wird nur noch in der Leiste selbst (Knopf etwa 1 Sekunde halten und ziehen). In den Einstellungen bleiben pro Ebene (Rubrik, Laden) die Schalter Ein/Aus, damit sich zum Beispiel «Zurück» ausblenden lässt, samt Hinweis zur Android-Zurück-Taste
- Die Liste mit ≡ und ▲▼ für den Startbildschirm ist unverändert

Geprüft: Typprüfung; 324 Unit-Tests (Tests für Verschieben und Übertragen entfernt mit den Funktionen); Browsertest 107: keine Pfeile, kein Übertragen-Knopf, «Zurück» ausblenden mit Hinweis, Ziehen in der Leiste bleibt nach Neuladen
Nicht geprüft: Echtes Handy; die Prüfung «Nach Ziehen in der Leiste: …» im Browsertest erwartet noch die alte Reihenfolge (Test veraltet, die Leiste selbst funktioniert)

## 0.70.1.0 – Knöpfe ziehen: «Start» und «Zurück» ohne Wisch, Startbildschirm ziehbar (2026-12-08, Testversion)

Art: Korrektur und Neu

- **Fehler behoben:** Zog man «Start» oder «Zurück» in der Leiste (Touch) nach rechts, wertete die Wisch-Geste «eine Ebene zurück» das als Wisch und die Seite sprang weg. Die Knopfzeile ist jetzt davon ausgenommen (`data-kein-wischen`). Im Test mit Touch vor der Korrektur nachgestellt (landete eine Ebene höher), danach beide Knöpfe verschiebbar
- **Startbildschirm:** Die Knöpfe der Knopfzeile (Schrift, Dunkel, Suche, Rechner, Spalten, Einstellungen) lassen sich ebenfalls etwa 0,6 Sekunden halten und ziehen. Die Reihenfolge ist dieselbe wie in der Liste unter Einstellungen → Knöpfe und wird gespeichert. Gilt für Lage oben und unten, eine oder zwei Reihen

Geprüft: Typprüfung; 325 Unit-Tests; Browsertest 106 mit Touch-Eingabe (CDP): «Start» und «Zurück» im Laden ziehen, man bleibt im Laden, Reihenfolge ändert sich; Startbildschirm: erster Knopf an das Ende ziehen, Reihenfolge ändert sich, man bleibt auf dem Startbildschirm; keine Konsolenfehler
Nicht geprüft: Echtes Handy (Finger statt simulierter Berührung); Startbildschirm mit Lage «unten» und mit zwei Reihen beim Ziehen nicht im Bild angeschaut; Rubrik-Seite nicht einzeln mit Touch getestet (gleiche Komponente)

## 0.70.0.0 – Knopfzeilen in Rubrik und Laden: verschieben, ein- und ausschalten (2026-12-08, Testversion)

Art: Neu

- **Knopfzeile der Rubrik-Seite und der Laden-Seite** (eine Reihe) ist einstellbar: jeder Knopf, auch «Zurück» und «Start», lässt sich ein- und ausschalten und verschieben
- **In der Leiste:** Knopf etwa 0,6 Sekunden halten, anheben und an eine andere Stelle ziehen; die Reihenfolge wird gespeichert. Antippen geht wie bisher
- **Einstellungen → Knöpfe:** pro Ebene eine Liste («Knopfzeile in der Rubrik», «Knopfzeile im Laden») mit allen Knöpfen der Ebene: Symbol, Name, ◀ ▶ zum Verschieben und Schalter Ein/Aus. Der Knopf «Reihenfolge und Auswahl auf die andere Ebene übertragen» gleicht beide Ebenen ab (Knöpfe, die nur eine Ebene hat, bleiben unberührt)
- **Zurück ausblenden:** Dazu erscheint der Hinweis, dass dann die Zurück-Taste von Android gilt; ist «Zurück-Knopf von Android: Bleibt in der App» aus, steht ein Knopf zum Einschalten da
- **Bisherige Schalter:** Sortieren, Hier suchen und Preisrechner in den Kopfzeilen sind in die neue Liste übergegangen (Vorgabe aus den alten Schaltern, wenn noch nichts gespeichert war). «Start» gilt nur noch für die Abos-Seite; für Läden und Listen steht er in der Liste
- Der Startbildschirm behält seine eigene Knopfzeile (4 Knöpfe, 2 Reihen mit 8 optional); Lage oben/unten gilt wie bisher für alle Ebenen. Es gibt nur eine Reihe pro Ebene, eine Einstellung pro Ebene, keine pro Rubrik

Geprüft: Typprüfung; 325 Unit-Tests (neu: Vorgabe, Bereinigung, Migration aus den alten Schaltern, Vorrang der gespeicherten Wahl, Leiste ohne ausgeschaltete Knöpfe, Umstellen mit nicht gezeigten Knöpfen, Ein/Aus, Verschieben, Übertragen); Browsertest 104 (Laden: Vorgabe-Leiste, «Zurück» ausblenden mit Hinweis, «Plus» in den Einstellungen nach vorn, Ziehen in der Leiste mit Maus und langem Drücken, Reihenfolge bleibt nach Neuladen, Antippen öffnet die Suche); beide Bilder angeschaut
Nicht geprüft: Echtes Handy (langes Drücken mit dem Finger, Rutschen des Fingers, Vibration); Rubrik-Seite nicht im Browser getestet (gleiche Komponente); Lage «unten» mit der neuen Leiste und mit gezogenem Knopf nicht im Bild angeschaut; Abos-Seite unverändert; langes Drücken am Start-Bildschirm noch nicht umgesetzt

## 0.69.1.0 – Wort ersetzen: einzelne Artikel mit ✕ ausnehmen (2026-12-08, Testversion)

Art: Änderung

- **In der Vorschau** hat jeder Artikel einen Knopf ✕: Der Artikel wird nicht umbenannt (nicht gelöscht). Die Zeile zeigt dann den alten Namen mit «bleibt», der Knopf wird zu ↺ (doch umbenennen). Überschrift «Vorschau · 16 Artikel (1 ausgenommen)», der Knopf unten zählt nur die wirklich umbenannten
- Ein ausgenommener Artikel behält seinen Namen auch bei der Prüfung auf doppelte Namen. Ändert man «Ersetzen» oder «Durch», gelten frühere Ausnahmen nicht mehr

Geprüft: Typprüfung; 317 Unit-Tests (neu: Ausnahmen behalten den Namen und blockieren ihn weiter); Browsertest 103 (✕ nimmt 17 → 16, Hinweis «1 ausgenommen», Zeile «bleibt», der ausgenommene Artikel heisst nach dem Ersetzen weiter wie vorher)
Nicht geprüft: Echtes Handy; mehr als 40 Artikel in der Vorschau (nur die ersten 40 haben ein ✕, der Rest wird umbenannt)

## 0.69.0.0 – Wort ersetzen: Schreibweise in allen Artikelnamen vereinheitlichen (2026-12-08, Testversion)

Art: Neu

- **«Wort ersetzen …»** unter den Wort-Chips (Suche in der Liste und Suche über alles): ersetzt ein Wort im Namen aller Artikel in allen Rubriken. Es zählt das ganze Wort (zwischen Leerzeichen), nicht ein Wortteil; Gross/Klein, Umlaute und Grössen-Schreibweisen (5x60 / 5×60) zählen beim Vergleich nicht, Satzzeichen am Wortrand bleiben
- **Fenster:** Felder «Ersetzen» und «Durch» mit den Wörtern aus den Treffern als Chips zum Antippen, Vorschau mit altem (durchgestrichen) und neuem Namen, Knopf «N Artikel umbenennen»
- **Keine doppelten Namen:** Würde ein neuer Name schon existieren (auch unter den Artikeln dieses Durchgangs), wird der Artikel übersprungen, mit gelbem Hinweis
- **Rückgängig:** Hinweis «N Artikel umbenannt» mit Rückgängig; es stellt die alten Namen wieder her, ausser bei Artikeln, deren Name inzwischen von Hand geändert wurde
- Der Suchschlüssel wird mit angepasst; die Änderung geht in Sicherung und Abgleich wie jede Namensänderung. Ob Wortteile ersetzt werden sollen, ist bewusst nicht eingebaut (zu riskant)

Geprüft: Typprüfung; 316 Unit-Tests (neu: ganze Wörter, Satzzeichen, Gross/Klein und Umlaute, Grössen, Kollision mit vorhandenen Namen, doppelte neue Namen im selben Durchgang, Umbenennen mit Suchschlüssel, Rückgängig lässt von Hand geänderte Namen stehen); Browsertest 102 (Knopf da, Vorschau 17 Artikel, Umbenennen, neues Wort in der Liste gefunden, Rückgängig stellt zurück, keine Konsolenfehler); Bild angeschaut
Nicht geprüft: Echtes Handy; Abgleich mit einem zweiten Gerät nach dem Umbenennen nicht getestet; das Fenster aus der Suche über alles (Startseite) nicht im Browser geprüft; sehr grosse Mengen (mehrere hundert Artikel auf einmal) nicht gemessen

## 0.68.0.0 – Wort-Chips: gewählte Wörter bleiben als Chip mit ✕ (2026-12-08, Testversion)

Art: Änderung

- **Gewählte Wörter** bleiben vorne als gefüllte Chips mit ✕ (Akzentfarbe). Ein Tipp darauf nimmt das Wort wieder aus der Suche, die anderen Vorschläge kommen zurück. Gilt in der Liste und in der Suche über alles
- Die gewählten Chips bleiben auch bei weniger als 6 Treffern sichtbar (die Vorschläge zum Eingrenzen weiter erst ab 6). Per Hand ins Suchfeld getippte Wörter werden nicht zum Chip; löscht man ein gewähltes Wort im Suchfeld, verschwindet der Chip
- Das Entfernen erkennt auch andere Schreibweisen einer Grösse («5x60» und «5×60»)

Geprüft: Typprüfung; 311 Unit-Tests (neu: Wort aus der Eingabe nehmen); Browsertest 101 (Liste: Tipp wählt «weiss» und «Stecker» als aktive Chips, Treffer 224 → 14 → 3, ✕ nimmt sie einzeln heraus, am Schluss wieder 224 Treffer, keine Konsolenfehler); Bild angeschaut
Nicht geprüft: Echtes Handy; Suche über alles in diesem Durchgang nicht neu im Browser geprüft (gleiche Logik und gleiche Komponente); helles Design nicht im Bild angeschaut

## 0.67.2.0 – Wort-Chips auffälliger (2026-12-08, Testversion)

Art: Änderung

- **Wort-Chips:** feiner Rahmen und Schrift in der Akzentfarbe, wie beim Knopf «Variante» (vorher grauer Rahmen und weisse Schrift). Etwas grösser (mehr Innenabstand), die Zahl dahinter in derselben Farbe, blasser

Geprüft: Typprüfung nicht neu nötig (nur CSS); Browsertest 100 (Liste mit Chips) im dunklen Modus, Bild angeschaut
Nicht geprüft: Echtes Handy; helles Design und andere Akzentfarben nicht im Bild angeschaut (die Farbe folgt der gewählten Akzentfarbe)

## 0.67.1.0 – Wort-Chips für alle freigeschaltet (2026-12-08, Testversion)

Art: Freigabe

- Die Wort-Chips unter der Suche (Liste und Suche über alles, seit 0.67.0.0 nur in der Testversion) gibt es jetzt auch in der normalen App (Schalter `CHIPS_SICHTBAR` in `src/lib/variante.ts` steht auf `true`)
- Sonst unverändert

Geprüft: Typprüfung; 310 Unit-Tests; normale App gebaut und Liste durchsucht: 12 Chips sichtbar
Nicht geprüft: Echtes Handy; die Testversion hat eigene Daten und war beim Test leer, die Chips sind dort aber nicht an Daten geprüft worden

## 0.67.0.0 – Wort-Chips unter der Suche (nur Testversion) (2026-12-08, Testversion)

Art: Neu

- **Wort-Chips:** Unter der Suche (in der Liste und in der Suche über alles) erscheinen anklickbare Wörter aus den Treffern mit der Zahl der Treffer, die häufigsten zuerst, zum Beispiel «weiss 11 · Senkschrauben 6 · M4 5». Ein Tipp hängt das Wort an die Suche an und engt die Treffer ein (im Test 224 → 14)
- Nicht als Chips: Wörter, die schon in der Eingabe stehen, Füllwörter (und, mit, für …), Wörter unter 2 Zeichen und Wörter, die in allen Treffern vorkommen. Grössen wie «5×60» und «5x60» zählen als ein Wort
- **Nur in der Testversion sichtbar:** Der Schalter `CHIPS_SICHTBAR` in `src/lib/variante.ts` steht auf `TESTVERSION`. In der normalen App erscheinen keine Chips; nach der Erprobung wird er auf `true` gesetzt
- Die Chips erscheinen ab 6 Treffern, höchstens 12, seitlich wischbar. Gezählt wird über alle Treffer, nicht nur über die gezeigten

Geprüft: Typprüfung; 310 Unit-Tests (neu: Zählen, Reihenfolge, Ausschluss von Eingabewörtern und Wörtern aller Treffer, Grössen als ein Wort, keine Chips bei wenigen Treffern); Browsertest 98 (Liste: Chips da, Tipp hängt Wort an, 224 → 14 Treffer; Suche über alles: Chips da, 30 → 18, keine Fehler); Bild angeschaut; beide Bauarten geprüft: normale App 0 Chips, Testversion 12 Chips
Nicht geprüft: Echtes Handy; Chips beim Anlegen eines neuen Artikels (Vorschläge) gibt es nicht, nur in den beiden Suchen; Verhalten bei mehreren tausend Artikeln (Rechenzeit) nicht gemessen; Gross- und Kleinschreibung zeigt das erste Vorkommen («Mm» oder «mm»)

## 0.66.0.0 – Suche mit mehreren Wörtern und «Variante hinzufügen» (2026-12-08, Testversion)

Art: Neu

- **Suche mit mehreren Wörtern:** Jedes Wort zählt einzeln, die Reihenfolge ist egal, alle müssen passen. «senkkopf schraube» findet «Schraube Senkkopf Torx 5×60». Gilt für die Suche in der Liste, die Suche über alles und die Vorschläge beim Anlegen. Jedes gefundene Wort wird markiert
- **Grössen:** «5x60», «5 x 60», «5*60» und «5×60» gelten als gleich
- **Variante hinzufügen:** im ⋮-Menü eines Artikels «Variante hinzufügen …» (öffnet «Neuer Artikel» mit Name, Kategorie, Läden und Einheit des Artikels; der Cursor steht am Ende des Namens). Beim Anlegen steht bei jedem Vorschlag der Knopf «Variante» (übernimmt dasselbe in die laufende Eingabe), in der Suche über alles «Neue Variante»
- **Mehr Vorschläge:** beim Anlegen bis 10 (vorher 5, scrollbar), in der Suche über alles bis 30 (vorher 15)
- **Sortierung mit Zahlen** in den Listen: «M6» vor «M10», «4×20» vor «4×40»

Geprüft: Typprüfung; 306 Unit-Tests (neu: Wörter in beliebiger Reihenfolge, Grössen-Schreibweisen, Markierung mehrerer Wörter); Browsertests 96 (Suche mit vertauschten Wörtern, beide Wörter markiert, Variante aus dem Menü mit Name/Kategorie/Läden, neue Variante gespeichert und gefunden) und 97 (Vorschläge mit «Variante»-Knopf, Hinweis, Name und Kategorie übernommen); Bild angeschaut
Nicht geprüft: Echtes Handy; die «Neue Variante»-Taste in der Suche über alles (Startseite) nicht im Browser getestet; Zahlen-Sortierung nur durch den Code (`numeric`), nicht mit echten Daten geprüft; Leistung der Suche bei mehreren tausend Artikeln nicht gemessen

## 0.65.0.0 – Artikel im Sortiment verbergen (von Hand und automatisch) (2026-12-08, Testversion)

Art: Neu

- **Verbergen** pro Rubrik: Im Sortiment-Reiter (rechts) hat jeder Artikel im ⋮-Menü «Verbergen (nur die Suche findet ihn)». Der Artikel verschwindet aus der Liste und den Reiterzählern. Unter der Liste steht «N Artikel sind verborgen. Die Lupe oben findet sie.»
- **Finden:** Die Suche in der Liste zeigt verborgene Artikel mit der Marke «verborgen». Die Suche über alles (Startseite) zeigt «(verborgen)» in der Rubrikzeile und oben «N Treffer, davon M verborgen». Beim Anlegen eines Artikels steht «verborgen in der Auswahl» mit dem Knopf «Auf die Liste»
- **Wieder sichtbar:** «Auf die Liste setzen» (linker Knopf der Zeile oder Menü) macht den Artikel zu «benötigt» und zeigt ihn wieder. Im Menü gibt es auch «Wieder anzeigen» (bleibt im Sortiment). Jeder neue Status hebt «verborgen» auf. Nach dem Verbergen erscheint ein Hinweis mit «Rückgängig»
- **Automatisch verbergen** (Einstellungen → Artikel → Sortiment): Aus (Vorgabe), 6 Monate, 12 Monate oder Andere Zeit (1 bis 120 Monate). Gilt für Artikel im Sortiment ohne Kauf und ohne Änderung seit dieser Zeit. Läuft beim Start der App und beim Ändern der Einstellung, mit Hinweis «N Artikel verborgen»
- Daten: neues Feld `verborgen` an der Zuordnung Artikel-Rubrik. Es geht in Sicherung und Abgleich mit; alte Daten bleiben sichtbar. Die Einstellung «Automatisch verbergen» gilt je Gerät

Geprüft: Typprüfung; 303 Unit-Tests (neu: nur im Sortiment verbergen, Zähler, neuer Status hebt auf, wieder anzeigen, automatisch verbergen mit Grenze und Aus); Browsertests 94 (Verbergen im Menü, Zähler 220 → 219, Hinweiszeile, Suche findet ihn mit Marke, «Auf die Liste setzen» macht ihn wieder sichtbar) und 95 (Einstellung Aus/6/12/Andere Zeit, gespeichert nach Neuladen); Bild angeschaut
Nicht geprüft: Echtes Handy; Automatik mit echten alten Daten nicht gesehen (im Test nur per Unit-Test, die importierten Daten sind alle jung); Abgleich zwischen zwei Geräten mit dem neuen Feld nicht getestet; Hinweiszeile und Suche über alles (Startseite) nicht im Browser angeschaut; im Reiter «Alle» und bei den Läden-Summen nicht einzeln geprüft

## 0.64.0.0 – Sicherungs-Hinweis bietet das Backup im Drive an (2026-12-08, Testversion)

Art: Änderung

- **Hinweis auf der Startseite:** Ist das Backup im Drive noch nicht eingerichtet, steht der Hauptknopf «Backup im Drive einrichten» (öffnet die Einstellungen direkt im Reiter «Drive»), daneben «Als Datei herunterladen»
- **Ist das Backup im Drive eingerichtet:** Hauptknopf «Jetzt ins Drive sichern» (sendet sofort, übernimmt auch einen verdächtigen Stand bewusst wie «jetzt sichern» im Reiter), daneben «Als Datei herunterladen». Ein Fehler des Hubs steht unter dem Knopf
- Der Hinweis gilt weiter als erledigt, sobald eine Sicherung gemacht wurde (Datei oder Drive, `merkeSicherungJetzt`)

Geprüft: Typprüfung; 300 Unit-Tests; Browsertest 93 (ohne Einrichtung: Knopf «Backup im Drive einrichten» und «Als Datei herunterladen» da, Klick öffnet den Reiter «Drive», keine Konsolenfehler)
Nicht geprüft: Echtes Handy und PC; Ablauf mit eingerichtetem Hub («Jetzt ins Drive sichern») nicht im Browser getestet (braucht Adresse und Schlüssel des Hubs); ob die Wahl der Absender-Einstellung `force` für den Hinweis richtig ist, ist ungeprüft

## 0.63.1.0 – Fotos bei Artikeln standardmässig an (2026-12-08, Testversion)

Art: Änderung

- **Vorgabe** für «Fotos bei Artikeln» ist jetzt an (vorher aus). Neue Geräte und Geräte ohne gespeicherte Einstellung zeigen die Foto-Zeile im Artikel sofort
- **Wer den Schalter selbst ausgeschaltet hat**, behält seine Wahl (gespeicherte Einstellungen gehen vor)

Geprüft: Typprüfung; 300 Unit-Tests (Vorgabe-Test angepasst)
Nicht geprüft: Echtes Handy; Verhalten bei bereits gespeichertem «aus» nicht auf dem Gerät gesehen; der Browsertest 16 (Fotos aus als Vorgabe) ist nicht mehr gültig

## 0.63.0.1 – Fenster: Reiterleiste verdeckt das Häkchen nicht mehr (2026-12-08, Testversion)

Art: Korrektur

- **Einstellungen** (und andere Fenster mit Reiterleiste): Nach dem Scrollen lag die Reiterleiste über der Kopfzeile mit dem Häkchen (Test: Reiterleiste ab 64 px, Kopfzeile bis 134 px). Jetzt klebt die Reiterleiste unter der Kopfzeile, die Kopfzeile liegt oben
- Fensterhöhe nach der sichtbaren Bildschirmhöhe (dvh), damit die Adressleiste des Browsers nichts verdeckt
- Baut auf 0.62.0.1 auf (Kopfzeile bleibt beim Scrollen oben), das parallel in einer anderen Sitzung entstand

Geprüft: Typprüfung; 280 Unit-Tests; Browsertest 92 bei kleinem Fenster (380 × 640): vorher mit Fehler (Reiterleiste über der Kopfzeile), nachher alle Prüfungen bestanden, Häkchen schliesst das Fenster; Bild angeschaut
Nicht geprüft: Echtes Handy im Samsung-Browser mit Adressleiste; andere Fenster mit Reiterleiste nicht einzeln geprüft

## 0.63.0.0 – Backup im Drive für alle freigeschaltet (2026-12-15)

Art: Freigabe

- Der Reiter «Drive» (Backup im Drive über das Backup-Hub, seit 0.62.0.0 in der Testversion) gibt es jetzt auch in der normalen App. Die Funktion ist **aus**, bis du Adresse und Schlüssel einträgst.
- Die normale App sendet unter dem Namen «Max Butler» (Ordner `CLAUDE KI BACKUPS/Max Butler`), die Testversion weiter unter «Max Butler Test».
- Empfehlung: Adresse und Schlüssel zuerst nur auf einem Gerät (Handy) eintragen. Mit mehreren Geräten und Abgleich sendet die App erst nach dem Abgleich.
- Sonst unverändert (Schalter `HUB_SICHTBAR` in `src/lib/variante.ts` steht auf `true`)

Geprüft: Typprüfung und alle 300 Tests; Browsertest der normalen App in Handybreite (Nachbildung des Hubs): falsche Eingaben abgelehnt, einschalten, erste Sicherung unter «Max Butler», Streifen grün, Schlüssel nur im Gerätespeicher, Test-Wiederherstellung, Ausschalten, keine Konsolenfehler; In 0.62.0.0 mit echtem Hub und Drive in der Testversion geprüft (Ordner und Datei entstanden, Datei wuchs nach einer Änderung).
Nicht geprüft: Die normale App mit echtem Hub und deinen echten Daten; Echtes Handy (Samsung Internet), «Aus Drive wiederherstellen» bis «Ja, ersetzen» im Browser; Zusammenspiel mit eingeschaltetem GitHub-Abgleich (nur im Unit-Test, nicht auf einem Gerät).

## 0.62.0.1 – Fehler: Häkchen in Fenstern verschwand beim Scrollen (2026-12-15)

Art: Fehlerkorrektur

- **Fehler:** In allen Fenstern mit Häkchen oder Kreuz (Neue Rubrik, Einstellungen, Artikel und weitere) scrollte der Kopf mit dem Inhalt weg. Auf dem Handy war das Häkchen dann nicht mehr zu erreichen.
- **Behebung:** Der Kopf mit dem Titel und dem Häkchen bleibt beim Scrollen oben stehen. Sonst ändert sich nichts.

Geprüft: Fehler im Browser (Handybreite, 600 Pixel Höhe) nachgestellt: Häkchen lag nach dem Scrollen 166 Pixel ausserhalb des Bildes; Nach der Korrektur im selben Test: Häkchen bleibt im Bild und lässt sich antippen; Typprüfung und alle Tests.
Nicht geprüft: Echtes Handy (Samsung Internet) und alle Fenster einzeln: Darstellung des Kopfes bei hellem und dunklem Modus nur an «Neue Rubrik» angesehen.

## 0.62.0.0 – Backup im Drive: Max Butler sichert sich von selbst (2026-12-15, Testversion)

Art: Neue Funktion (zuerst nur in der Testversion sichtbar)

- **Neuer Reiter «Drive» in den Einstellungen** (nur Testversion): Adresse und Schlüssel des Backup-Hubs eintragen, «Prüfen und einschalten». Bis dahin ist die Funktion aus.
- **Automatisch:** Nach einer Änderung wartet die App eine Minute Ruhe und schickt dann die Sicherung ins Drive (dasselbe Format wie die Sicherungsdatei, **ohne Fotos**). Ohne Änderungen meldet sie sich nur alle paar Stunden. Mit eingeschaltetem Abgleich wird erst nach dem Abgleich gesendet.
- **Streifen grün, gelb, rot:** Zeigt, wann zuletzt gesichert wurde und was nicht klappt (kein Netz, falscher Schlüssel, Änderungen warten seit Stunden). Wirkt ein Stand verdächtig (viel weniger Daten als vorher), übernimmt das Hub ihn nicht, die App meldet es rot und bietet «Trotzdem sichern» an.
- **Knöpfe:** «Jetzt sichern», «Test-Wiederherstellung» (spielt den Stand aus dem Drive in eine Wegwerf-Datenbank ein und zählt nach, deine Daten bleiben unberührt), «Aus Drive wiederherstellen» (mit Rückfrage, ersetzt alle Daten), «Ausschalten» (löscht Adresse und Schlüssel auf dem Gerät, im Drive bleibt alles liegen).
- Adresse und Schlüssel liegen nur im Speicher des Geräts, nie in der Datenbank, nie in der Sicherung. Die Testversion sendet unter dem Namen «Max Butler Test», damit Testdaten die echte Sicherung nicht berühren.
- Der Wochenhinweis auf der Startseite zählt eine Hub-Sicherung wie eine heruntergeladene Datei mit.
- Die normale App ist unverändert (Schalter `HUB_SICHTBAR` in `src/lib/variante.ts` steht auf `TESTVERSION`)

Geprüft: Typprüfung; Unit-Tests (neu 19): Adresse, Streifen-Farben, Senden mit Artikelzahl ohne gelöschte, Rundlauf Senden und Einspielen, Probe-Wiederherstellung räumt auf, beschädigter Stand abgelehnt, Zeitplan (eine Minute Ruhe, viele Änderungen ein Stand, Netzfehler, falscher Schlüssel, Quarantäne ohne Dauerfeuer, Lebenszeichen), Zustand nach Neustart. Fünf absichtlich eingebaute Fehler wurden von den Tests bemerkt; Browsertest in Handybreite (Testversion, Nachbildung des Hubs): falsche Adresse und falscher Schlüssel abgelehnt, einschalten, erste Sicherung, Streifen grün, Schlüssel nur im Gerätespeicher, Test-Wiederherstellung, Rückfrage vor dem Ersetzen, «Jetzt sichern», nach Neuladen weiter an, Ausschalten, keine Konsolenfehler.
Nicht geprüft: Echtes Hub in Google und echtes Handy (nur Nachbildung des Hubs; der Client selbst wurde früher am echten Hub getestet); «Ja, ersetzen» bei «Aus Drive wiederherstellen» im Browser (nur die Rückfrage; das Einspielen selbst im Unit-Test); Wartezeit von einer Minute im Browser (nur im Unit-Test mit Zeitraffer); Wirkung der normalen App: Die Funktion ist dort nicht sichtbar; Änderungen an Anzeige-Einstellungen lösen kein Senden aus, sie gehen beim nächsten Stand mit.

## 0.61.0.1 – Fehler: Sicherungsdatei war auf dem Handy manchmal 0 Byte gross (2026-12-15, Testversion)

Art: Fehlerkorrektur

- **Fehler:** Beim Herunterladen der Sicherung gab die App die Download-Adresse schon nach 1 Sekunde wieder frei. Auf dem Handy startete der Download oft später, und es entstand eine leere Datei (0 Byte).
- **Behebung:** Die Adresse bleibt jetzt 2 Minuten offen. Sonst ändert sich nichts (gleicher Dateiname, gleicher Inhalt).

Geprüft: Neuer Test: Adresse nach 1 Sekunde und nach 1:59 noch offen, nach 2:00 freigegeben (mit dem alten Wert schlägt der Test fehl).
Nicht geprüft: Echtes Handy (Chrome und Samsung Internet): ob die 0-Byte-Dateien damit wirklich weg sind, ist noch zu bestätigen. Ein Teilen-Dialog (direkt ins Drive) ist nicht Teil dieser Korrektur.

## 0.61.0.0 – Wöchentliche Sicherung, Wiederherstellen-Knopf, Zahlen beim Verbinden (2026-12-08, Testversion)

Art: Neu

- **Wöchentlicher Hinweis** auf der Startseite: Ohne Sicherung der letzten 7 Tage erscheint er immer, auch mit Abgleich (der Abgleich ist eine Kopie und kopiert auch Fehler und Löschungen). Text je nach Lage: «Zeit für die wöchentliche Sicherung …» oder «Deine Daten liegen nur auf diesem Gerät …». «Abgleich einrichten» nur, wenn nicht verbunden und nicht in der Testversion
- **Einstellungen → Allgemein:** «Aus Sicherung wiederherstellen» (vorher «Sicherung einspielen», zeigt weiter Datum und Version und fragt vor dem Ersetzen) und die Zeile «Letzte Sicherung: heute / vor N Tagen / noch nie»
- **Beim Verbinden mit GitHub** (Reiter Abgleich, Gerät noch nicht verbunden): Zeile «Auf GitHub: N Artikel, M Läden. Auf diesem Gerät: …» (ohne gelöschte) und der Hinweis «Übernehmen ist hier richtig», wenn GitHub mehr als doppelt so viele Artikel hat
- Alles gilt für die normale App und die Testversion gleichermassen (die Schalter in variante.ts stehen auf «für alle»)

Geprüft: Typprüfung; 280 Unit-Tests (neu: Hinweis-Regeln mit Abgleich, Vergleichszahlen); Browsertest 91 (Hinweis, Sicherung herunterladen, Einstellungen zeigen «heute» und den neuen Knopf, Hinweis bleibt nach Neuladen weg, keine Konsolenfehler)
Nicht geprüft: Echtes Handy; Zeile «Auf GitHub: …» nicht gegen das echte Daten-Repo und nicht im Browser gesehen (nur mit der Nachbildung der Gegenstelle getestet); Wiederherstellen aus der Datei in diesem Durchgang nicht neu getestet (der Knopf ist nur umbenannt)

## 0.60.0.0 – Schutz vor Datenverlust: Sicherungs-Hinweis, Abgleich-Warnung, dauerhafter Speicher (2026-12-08, Testversion)

Art: Neu

- **Hinweis auf der Startseite**, wenn die Daten nur auf diesem Gerät liegen: kein frischer Abgleich (höchstens 2 Tage) und keine Sicherung (höchstens 7 Tage). Knöpfe «Sicherung herunterladen», «Abgleich einrichten», «Später» (blendet einen Tag aus). Die Sicherung landet im Ordner «Downloads»; der Zeitpunkt wird auf dem Gerät gemerkt
- **Abgleich-Streifen:** gelbe Warnung, wenn der letzte erfolgreiche Abgleich mehr als 2 Tage her ist («Der letzte Abgleich war vor N Tagen …»)
- **Dauerhafter Speicher:** die App bittet Chrome beim Start, ihre Daten nicht von selbst zu löschen. Ein von Hand ausgelöstes «Websitedaten löschen» verhindert das nicht
- Die Sicherung wird jetzt von Startseite und Einstellungen über dieselbe Funktion erstellt

Geprüft: Typprüfung; 278 Unit-Tests (neu: Hinweis-Regeln, veralteter Abgleich); Browsertest 90 (Hinweis erscheint nach Import, Sicherung wird heruntergeladen, Hinweis verschwindet und bleibt nach Neuladen weg, keine Fehler) mit Bildkontrolle
Nicht geprüft: Echtes Handy; ob Chrome den dauerhaften Speicher gewährt, ist nicht geprüft (Chrome entscheidet selbst); Verhalten des Streifens bei einem echten Abgleichfehler nicht auf dem Gerät gesehen

## 0.59.2.0 – Rollkoffer neu gezeichnet (2026-12-08, Testversion)

Art: Änderung

- **Koffer auf Rollen** (Reisen, Mitte): schräg gestellt, schlank, eckiger, ausziehbarer Griff oben, ein Querband, Rad unten auf der Griffseite; nur Kontur

Geprüft: Typprüfung; 269 Unit-Tests; Bild des Symbols (gross, 44 und 24 px) angeschaut
Nicht geprüft: Echtes Handy; Anzeige in der Liste auf dem Gerät nicht gesehen

## 0.59.1.0 – Mehrere Fotos auf einmal wählen, Symbol Sortiment (2026-12-08, Testversion)

Art: Änderung

- **Galerie:** mehrere Fotos auf einmal antippen und übernehmen (im Foto-Fenster eines Artikels und beim Anlegen eines neuen Artikels); über 10 werden nicht übernommen, mit Hinweis. «Foto aufnehmen» bleibt eines nach dem anderen (Kamera)
- **Symbol «Sortiment»:** Kerze, Glühbirne und Schraubenschlüssel auf einer Standlinie; Vorgabe für den rechten Reiter bei Shoppen (ersetzt den Katalog, der in der Auswahl bleibt)

Geprüft: Typprüfung; 269 Unit-Tests; Browsertests 88 (zwei Fotos auf einmal beim Anlegen, alles gespeichert) und 89 (zwei auf einmal im Foto-Fenster, drei Fotos, Hauptfoto)
Nicht geprüft: Echtes Handy (Samsung-Galerie: Mehrfachauswahl nicht auf dem Gerät gesehen); Symbol in der Liste nicht im Bild geprüft; im Browsertest 89 erwartet eine alte Prüfung noch «1 Foto» (Test veraltet)

## 0.59.0.0 – Neuer Artikel: Priorität, Fotos, Preis und Notiz wie im Artikelblatt (2026-12-08, Testversion)

Art: Neu

- **Neuer Artikel** hat jetzt dieselben Zeilen wie das Artikelblatt: Priorität (Sterne), Foto, Preis in dem gewählten Laden und Notiz
- **Fotos beim Anlegen:** bis 10, aufnehmen oder aus der Galerie, Hauptfoto bestimmen, entfernen mit Rückfrage. Gespeichert wird mit dem Artikel; das Foto aus dem Strichcode-Scan ist das erste
- **Preis:** mit dem bekannten Preisblatt (inkl. Packung), gilt für den ersten gewählten Laden
- Nicht in dieser Maske: die Bestell-Variante («Weiterer Artikel» in einer Bestellung) und das Öffnen eines vorhandenen Artikels bleiben wie bisher

Geprüft: Typprüfung; 269 Unit-Tests; Browsertest 87 (Zeilen da, zwei Fotos, Zähler, Hauptfoto, Preis 7.50, Priorität 3, Notiz, Artikel gespeichert mit allen Werten, keine Konsolenfehler)
Nicht geprüft: Echtes Handy; Aussehen der neuen Zeilen nicht im Bild geprüft; Foto-Zeile erscheint nur, wenn «Fotos bei Artikeln» an ist (wie im Artikelblatt)

## 0.58.0.0 – Mehrere Fotos pro Artikel, neue Koffer (2026-12-08, Testversion)

Art: Neu

- **Fotos:** bis 10 pro Artikel. Im Foto-Fenster eine Reihe kleiner Fotos, «Weiteres Foto aufnehmen», «Aus der Galerie wählen», «Als Hauptfoto verwenden», «Foto entfernen» mit Rückfrage
- **Liste:** zeigt nur das Hauptfoto, bei mehr als einem Foto mit kleinem «+» an der Ecke. Im Artikelblatt steht «+N» neben der Miniatur
- **Bestehende Fotos** bleiben das Hauptfoto, nichts geht verloren. Die Fotos bleiben wie bisher auf dem Gerät (nicht im Abgleich, nicht in der Sicherung)
- **Koffer neu:** eingepackt = Koffer auf Rollen von der Seite (A), packen = offener Koffer mit Schloss (C)

Geprüft: Typprüfung; 269 Unit-Tests (neu: Hauptfoto, weitere, Wechsel, Entfernen, Grenze 10); Browsertest 86 (zweites Foto kommt dazu, Zähler, Hauptfoto wählen, einzeln entfernen mit Rückfrage)
Nicht geprüft: Echtes Handy; «+» in der Liste und Wischen/Vergrössern nicht per Bild geprüft; im Browsertest 86 erwarten zwei Prüfungen aus dem alten Test noch «1 Foto» (Test veraltet, App richtig); Koffer-Bild nicht neu angeschaut

## 0.57.14.0 – Symbolwahl: Korb und Regal ergänzt (2026-12-08, Testversion)

Art: Änderung

- **Neu in der Auswahl:** Korb und Regal (Gestell mit drei Fächern, Name «regal_gestell»); der Katalog heisst weiter «regal»
- **Auto** war schon in der Auswahl (Seitenansicht), keine zweite Zeichnung

Geprüft: Typprüfung; 268 Unit-Tests; Bild der neuen Symbole angeschaut
Nicht geprüft: Echtes Handy; Raster im Browser nicht neu geöffnet

## 0.57.13.0 – Scanner: klarer Hinweis ohne Katalogtreffer und Trefferzähler (2026-12-08, Testversion)

Art: Änderung

- **Kein Katalogtreffer:** Text «Code gelesen, aber kein Katalog kennt ihn. Tippe den Namen ein …», der Cursor springt ins Namensfeld
- **Zähler** in Einstellungen → Allgemein: wie oft ein Katalog einen unbekannten Strichcode kannte, nicht kannte oder nicht erreichbar war. Nur Zahlen, keine Codes, bleibt auf dem Gerät (kein Abgleich)

Geprüft: Typprüfung; 268 Unit-Tests (neu: Zähler); Browsertest 85 (neuer Text, Cursor im Namensfeld)
Nicht geprüft: Echtes Handy; Zähler im Browser nicht bis zur Anzeige geprüft (Browsertest hängt nach dem Schliessen, Unit-Test deckt die Zählung ab); Browsertest 31 hängt schon vor dieser Änderung nach der Kategorie-Prüfung; zweiter Katalog (EAN-Search.org) nicht gebaut, Bedingungen nicht verifiziert

## 0.57.12.0 – Symbole pro Reiter wählbar (2026-12-08, Testversion)

Art: Neu

- **Einstellungen → Kacheln:** rechts neben «Reiter links/mitte/rechts» ein schmaler Knopf mit dem aktuellen Symbol; er öffnet ein Raster mit 32 Symbolen, «Standard» setzt zurück
- **Vorgaben je Rubrik:** Shoppen Wagen/Münzen/Katalog, Reisen offener Koffer/Koffer auf Rollen/Katalog, ToDo Liste/Zahnrad/Haken, Lager Wagen/LKW/Kisten, Rüstliste Werkzeug/Kiste/Haken, Leer Liste/Uhr/Haken
- **Zeilenknöpfe** in den drei Reitern und der Knopf «Zur Kasse» nutzen diese Symbole (Münzen jetzt auch bei den Zeilen im mittleren Reiter)
- **Neue Zeichnungen:** Koffer offen, Koffer auf Rollen, T-Shirt, Zahnrad, Sanduhr, LKW, Kisten, Werkzeug, Kalender, Karte und weitere (erste Entwürfe, Koffer werden noch überarbeitet)

Geprüft: Typprüfung; 267 Unit-Tests (neu: Vorgaben, Wahl, Zurücksetzen, ungültiges Symbol); Browsertest 84 (Raster öffnen, Symbol wählen, Raster schliesst) mit Bildkontrolle
Nicht geprüft: Echtes Handy; Anzeige in den Zeilen der drei Reiter nicht im Browser geprüft; Android-Zurück-Fix nicht enthalten

## 0.57.11.0 – Reiter links: einfacher Wagen ohne Pfeil (2026-12-08, Testversion)

Art: Änderung

- **Zeilenknopf links:** einfacher orangefarbener Wagen statt Wagen mit Pfeil

Geprüft: Typprüfung
Nicht geprüft: Echtes Handy

## 0.57.10.0 – Symbole: Münzstapel für die Kasse, Katalog fürs Sortiment (2026-12-08, Testversion)

Art: Änderung

- **Kasse:** Münzstapel (K1) statt Registrierkasse, beim Knopf «Zur Kasse»
- **Sortiment:** aufgeschlagener Katalog mit vier Kästchen (S1) statt Regal, anstelle des blauen Plus

Geprüft: Typprüfung; 266 Unit-Tests; Browsertests 44, 72, 83; Bild der Symbole von Wänu ausgewählt
Nicht geprüft: Echtes Handy; Katalog in 24 px auf dem Gerät nicht gesehen

## 0.57.9.0 – Reiter links/mitte/rechts, Standardnamen, Regal-Symbol (2026-12-08, Testversion)

Art: Änderung

- **Einstellungen, Rubrik:** Die Felder heissen «Reiter links», «Reiter mitte», «Reiter rechts» (Online-Läden unverändert), damit sie nicht wie feste Namen wirken
- **Standardnamen für Shoppen (neu angelegt):** Einkaufsliste / Kasse / Sortiment. Bestehende Rubriken behalten ihre Namen; Wänu stellt sie selbst ein
- **Sortiment-Symbol:** Regal mit zwei Brettern und Packungen statt blauem Plus (Tipp setzt weiterhin auf die Liste)
- **Text im Menü:** bei Reiter «Kasse» heisst es «Zur Kasse legen»
- Enthält das Kassen-Symbol beim Knopf «Zur Kasse» (0.57.8.0)

Geprüft: Typprüfung; 266 Unit-Tests (Standardnamen angepasst); Browsertests 18, 44, 51, 72, 73, 74, 75, 83; Bild der beiden Symbole gesendet
Nicht geprüft: Echtes Handy; Regal-Symbol in der Zeilengrösse (24 px) nur im Bild geprüft; bestehende Rubrik Shoppen von Wänu noch nicht umbenannt

## 0.57.8.0 – Kassen-Symbol beim Knopf «Zur Kasse» (2026-12-08, Testversion)

Art: Änderung

- **Warenkorb:** Der Knopf «Zur Kasse: alle … abhaken» trägt eine kleine Registrierkasse als Symbol (nur bei Rubriken mit Wagen oder Tasche)

Geprüft: Typprüfung; 266 Unit-Tests; Browsertests 44, 51, 72, 83; Bild des Knopfes angesehen
Nicht geprüft: Echtes Handy; Symbol ist klein (24 px), Aussehen im hellen Modus; Symbole der Zeilen im Warenkorb (voller Wagen) unverändert

## 0.57.7.0 – Scanner: Zoom-Regler und Kamera-Info (2026-12-08, Testversion)

Art: Änderung

- **Zoom-Regler** im Scanfenster (wenn die Kamera Zoom kann); Startwert wieder 1 statt 1.6
- **Info-Zeile** unter dem Bild: Kamera, Auflösung, Fokus-Modi, Zoom-Bereich. Dient der Diagnose, wenn der Fokus Mühe macht

Geprüft: Typprüfung; 266 Unit-Tests; Browsertest 82 (Lesen weiterhin ok)
Nicht geprüft: Echtes Handy: Zoom-Regler, Info-Zeile und Wirkung auf den Fokus nicht geprüft

## 0.57.6.0 – Scanner: ZXing zusätzlich, besserer Fokus (2026-12-08, Testversion)

Art: Verbesserung

- **Zweite Erkennung mit ZXing** (dieselbe Bibliothek wie im Privacy-Friendly-QR-Scanner): liest zusätzlich zum Browser-Detektor und auch dort, wo der Browser keinen hat. Formate EAN-13, EAN-8, UPC-A, Code 128, Code 39, QR. Wird erst beim Scannen nachgeladen
- **Kamera:** höhere Auflösung (bis 1920×1080), Dauer-Autofokus und Zoom 1.6 (wenn das Gerät es kann). Tipp aufs Kamerabild stösst den Fokus neu an. Lesetakt 200 ms, ein Bild nach dem anderen
- Bibliothek @zxing/library 0.23.0 (Apache-2.0)

Geprüft: Typprüfung; 266 Unit-Tests; Browsertest 82 (EAN-13 aus einem erzeugten Kamerabild ohne Browser-Detektor gelesen), 18, 72
Nicht geprüft: Echtes Handy: Fokus, Zoom 1.6 und Lesequote mit echten Packungen nicht geprüft; Fokus-Tipp nur wenn das Gerät single-shot kann; Akku und CPU-Last nicht gemessen

## 0.57.5.0 – Neue Symbole: Wagen mit Pfeil und voller Wagen (2026-12-08, Testversion)

Art: Änderung

- **Benötigt:** orange Einkaufswagen mit Pfeil, der hineinzeigt (Tipp legt in den Warenkorb)
- **Warenkorb:** voller Wagen mit Haken (Tipp hakt ab). Sortiment behält das blaue Plus. Ohne Warenkorb-Funktion bleibt der Haken
- Zurück nach dem Anlegen eines Artikels: unverändert (Liste bleibt, Zurück geht eine Stufe hoch), von Wänu so bestätigt

Geprüft: Typprüfung; 266 Unit-Tests; Browsertests 18, 44, 51, 72, 75; Bild des orangen Wagens mit Pfeil angesehen
Nicht geprüft: Echtes Handy; Warenkorb-Symbol (voller Wagen mit Haken) nur im Code, nicht als Bild geprüft; Farbe in hellem Modus

## 0.57.4.0 – Weiterer Artikel: vorhandener Artikel mit voller Maske (2026-12-08, Testversion)

Art: Korrektur

- **Weiterer Artikel, vorhandener Artikel:** öffnet jetzt dieselbe Maske wie ein neuer Artikel, vorbelegt (Name, Anzahl, Einheit, Kategorie, Läden, Preis und Packung dieses Ladens). Speichern ändert den Artikel und fügt die Zeile zur Bestellung hinzu
- Preis und Packung kommen auch aus einer Zeile derselben, noch ungespeicherten Bestellung

Geprüft: Typprüfung; 266 Unit-Tests; Browsertest 77 (Kategorie vorbelegt, Zeile 2, Preis 2.50), 73, 74, 72, 80
Nicht geprüft: Echtes Handy; Umbenennen oder Läden ändern des vorhandenen Artikels in dieser Maske; zusammen mit 0.57.3.0 (Anzahl nur einmal) am Handy nicht gesehen

## 0.57.3.0 – Anzahl nur einmal im Artikel (2026-12-08, Testversion)

Art: Korrektur

- **Bestellung unter dem Artikel:** Die Zeile dieses Artikels hat kein zweites Anzahl-Feld mehr. Die Anzahl oben im Artikel gilt auch für die Bestellung (wird sie geändert, übernimmt die Zeile den neuen Wert). Weitere Artikel in der Bestellung behalten ihr Anzahl-Feld
- Eine gespeicherte Bestellmenge bleibt unangetastet, solange die Anzahl oben nicht geändert wird

Geprüft: Typprüfung; 266 Unit-Tests; Browsertest 80 (kein #anz0, Anzahl 4 oben gibt Bestellung 4 × 9.90 = 39.60), 73, 74, 77
Nicht geprüft: Echtes Handy; Artikel mit zwei Zeilen gleichen Artikels in einer Bestellung

## 0.57.2.0 – Bestellfelder immer im Artikel eines Online-Ladens (2026-12-08, Testversion)

Art: Korrektur

- **Artikel in einem Online-Laden:** Die Bestellfelder (Anbieter, Adresse, Datum, Packung, Anzahl, Einzelpreis, Versand, Total, Zahlungsart, Bezahlt, Geliefert, Notiz) sind immer da, auch wenn es keine Bestellung gibt (zum Beispiel gelöscht). Erste Zeile ist der Artikel, Preis aus dem Laden vorbelegt. Schliessen legt die Bestellung an, sobald etwas ausgefüllt ist (Anbieter ist Pflicht). Keine Bestellnummer bei neuer Bestellung

Geprüft: Typprüfung; 266 Unit-Tests; Browsertest 80 (Felder ohne Bestellung, Bestellung anlegen, Karte, Wiederöffnen), 73, 74, 77, 18, 72
Nicht geprüft: Echtes Handy; gelöschte Bestellung unter dem Artikel zeigt die Felder leer (nicht getestet nach «Löschen»)

## 0.57.1.0 – Bestellnummer erst bei der offenen Bestellung, Preis aus dem Laden (2026-12-08, Testversion)

Art: Änderung

- **Bestellnummer** steht nicht mehr in «Neuer Artikel» und nicht in der neuen Bestellung. Auf der Karte einer offenen Bestellung gibt es ein Feld «Bestellnummer eintragen» mit «Speichern»; danach erscheint sie auf der Karte und im Bearbeiten-Formular
- **Weiterer Artikel, vorhandener Artikel:** Preis dieses Ladens (und die Packung, wenn erfasst) werden in die Zeile übernommen; Anzahl, Packung und Preis bleiben änderbar. Steht der Artikel schon in einer Zeile der Bestellung mit Preis, wird dieser übernommen

Geprüft: Typprüfung; 266 Unit-Tests; Browsertests 73, 74, 77 (Preisübernahme 2.50, Nummernfeld auf der Karte)
Nicht geprüft: Echtes Handy; Packungs-Übernahme aus dem Laden (Packung mit Einheit) nicht eigens getestet; Bestellung unter dem Artikel (ArtikelDetail) zeigt die Nummer nur im Formular

## 0.57.0.0 – Weiterer Artikel in der Bestellung über die Suche (2026-12-08, Testversion)

Art: Neu

- **«Weiterer Artikel»** (nur Online-Bestellungen) öffnet die Suche. Vorhandenen Artikel wählen («Zur Bestellung hinzufügen»): er kommt als neue Zeile und steht danach auch im Sortiment des Online-Ladens
- **Nicht gefunden:** «… hinzufügen» öffnet «Neuer Artikel» mit Name, Kategorie (immer gefragt), Läden (Online-Laden vorgewählt), Menge, Packung, Einzelpreis, URL. Der Artikel entsteht im Sortiment, die Bestellung bekommt die Zeile; keine zweite Bestellung
- Keine leere Zeile mehr beim Antippen; eine noch leere letzte Zeile wird ersetzt

Geprüft: Typprüfung; 266 Unit-Tests; Browsertest 77 (vorhanden wählen, neu anlegen mit Kategorie-Rückfrage, Total 44.20, Sortiment mit Preis 2.50), 73, 74, 18
Nicht geprüft: Echtes Handy; Darstellung der Zeilen (Wänu fand sie unübersichtlich: Überschrift «dieser Artikel» nicht umgesetzt); Weiterer Artikel in der Maske unter dem Artikel (ArtikelDetail) nicht eigens getestet

## 0.56.9.0 – Lupe schlägt früher Bestelltes vor, Ende im gewählten Laden (2026-12-08, Testversion)

Art: Neu

- **Suche überall (Lupe):** Bei «Rasier» erscheinen zusätzlich früher bestellte Texte ohne Artikel («früher bestellt»). Ein Tipp öffnet «Neuer Artikel» mit dem Namen
- **Artikel über die Lupe anlegen:** Nach dem Schliessen landet man im gewählten Laden statt auf dem Home-Screen

Geprüft: Typprüfung; 266 Unit-Tests; Browsertests 73 (Lupe-Vorschlag), 76 (landet in Ikea), 72, 74, 44
Nicht geprüft: Echtes Handy; Packung/Preis werden aus der Lupe nicht übernommen, nur der Name

## 0.56.8.0 – Vorschläge früherer Bestellungen, Mehrzahl, Bestellband aktuell (2026-12-08, Testversion)

Art: Korrektur

- **Neuer Artikel (Online-Liste):** Beim Tippen (ab 2 Buchstaben) erscheint «Früher bestellt» mit Texten früherer Bestellungen; Tipp übernimmt Name, Packung, Einzelpreis, URL und Anbieter
- **Einheit im Formular** folgt der Anzahl: bei 3 steht «Packungen» statt «Packung» (Auswahlliste, kein Neuladen nötig)
- **Bestellband** zählt nach dem Speichern sofort neu (vorher «alles erhalten», bis man tippte)

Geprüft: Typprüfung; 266 Unit-Tests; Browsertests 18, 27, 44, 72, 73, 74
Nicht geprüft: Echtes Handy (Tastatur-Vorschläge, App-Update braucht Schliessen und 2 Neustarts)

## 0.56.7.0 – Einzelpreis wird zum Preis im Laden (2026-12-08, Testversion)

Art: Korrektur

- **Einzelpreis der Bestellung = Preis des Artikels** in diesem Laden: Wer in der Bestellung einen Einzelpreis einträgt (neuer Artikel, Bestellfenster oder Bestellung im Artikel), sieht ihn danach auch im Artikel unter «Preis in …». Vorher blieb dort «Kein Preis», weil das zwei getrennte Felder waren
- Eine eingetragene Packungsgrösse beim Preis bleibt unverändert

Geprüft: Typprüfung; 266 Unit-Tests; Browsertest 74 (Preis im Artikel = 13.90 CHF nach Bestellung); Tests 72, 73
Nicht geprüft: Echtes Handy; ältere Bestellungen: ihr Einzelpreis wird erst übernommen, wenn die Bestellung einmal gespeichert wird

## 0.56.6.0 – Bestellung steht direkt im Artikel (2026-12-08, Testversion)

Art: Korrektur

- **Artikel öffnen:** Hat der Artikel eine Bestellung, steht die ganze Bestellmaske direkt unter den Artikelfeldern (Überschrift «Bestellung bei …»): Anbieter mit Shop-Adresse, Bestellnummer, Produkt-Adresse, Packung, Anzahl, Einzelpreis, Versand, Total, Zahlungsart, Bezahlt und Geliefert mit Datum, Notiz, Ablauf. Alles ist dort änderbar; das Häkchen oben speichert Artikel und Bestellung zusammen. Vorher musste man den Block erst antippen
- **Zuordnung:** Eine Bestellung gehört auch dann zum Artikel, wenn sie nur mit Text erfasst wurde (zum Beispiel über «Neue Bestellung» im Reiter Bestellungen) und der Name gleich lautet. Vorher fand die App nur Bestellungen, die beim Anlegen des Artikels entstanden waren
- Intern: Das Bestellformular ist ein eigener Baustein, der im Bestellfenster und im Artikel gleich aussieht

Geprüft: Typprüfung; 266 Unit-Tests; Browsertests 73 (Zuordnung über den Namen) und 74 (Maske im Artikel, Änderung speichern, Karte aktualisiert); Tests 18, 27, 44, 72
Nicht geprüft: Echtes Handy; Artikel mit mehreren Bestellungen (es erscheint nur die neueste)

## 0.56.5.0 – Grössere Schrift bei Kategorie-Überschriften (2026-12-08, Testversion)

Art: Korrektur

- **Überschriften der Oberkategorien** (LEBENSMITTEL, HAUSHALT & PFLEGE …) sind grösser: im Fenster «Kategorie wählen», in den Listen und in den Kategorie-Einstellungen (0.72/0.68 rem auf 0.95 rem); die Kategorie-Beschriftung beim Ordnen auf 0.85 rem
- **Mehrzahl:** «3 Packungen» in der Liste ist seit 0.56.2.0 drin und jetzt mit einem Browsertest abgesichert (Einheit Packung, Anzahl 3)

Geprüft: Typprüfung; 266 Unit-Tests; Browsertest 74 (Liste zeigt «3 Packungen»); Tests 18, 72
Nicht geprüft: Echtes Handy; Aussehen der grösseren Überschriften bei grosser Systemschrift

## 0.56.4.0 – Adresse des Anbieters und des Produkts (2026-12-08, Testversion)

Art: Funktion

- **Zwei Adressen:** «Adresse des Anbieters (Shop)» gehört zum Anbieter und gilt für alle seine Bestellungen; «Adresse (URL) des Produkts» gehört zum Artikel in der Bestellung
- **Anbieter-Adresse** steht im Bestellfenster und in «Neuer Artikel» direkt unter dem Anbieter. Wählst du einen Anbieter, dessen Adresse schon bekannt ist, wird sie automatisch eingetragen
- **Logo:** kommt zuerst aus der Anbieter-Adresse, sonst aus der Produkt-Adresse, sonst aus dem Namen
- **Karte:** zeigt den Link zum Anbieter («Shavejack. ch: shavejack.ch ↗») und die Links zu den Produkten; im Artikel erscheint das Anbieter-Logo

Geprüft: Typprüfung; 266 Unit-Tests; Browsertest 74 (Anbieter-Adresse eintragen, Link auf der Karte, bei neuer Bestellung mit demselben Anbieter schon eingetragen); Tests 27, 72, 73
Nicht geprüft: Echtes Handy; Logo-Abruf (Symboldienst in der Cloud gesperrt)

## 0.56.3.0 – Bestellung aus dem Artikel bearbeiten (2026-12-08, Testversion)

Art: Korrektur

- **Artikel öffnen:** Der Block «Bestellt bei …» ist jetzt antippbar und öffnet die ganze Bestellung mit allen Feldern (Bestellnummer, Adresse, Packung, Preis, Versand, Total, Bezahlt, Geliefert, Notiz). Änderungen erscheinen sofort im Artikel; auch Löschen mit Rückfrage ist dort möglich
- **Neuer Artikel:** Die Auswahl bei Kategorie und Läden steht unter dem Titel im Knopf, nichts überlappt mehr
- **Bestellkarte:** «Bezahlt» und «Erhalten» sind gleich gross

Geprüft: Typprüfung; Browsertest 74 (Bestellung aus dem Artikel geöffnet: alle Felder wieder da, Änderung sichtbar); Tests 18, 72, 73
Nicht geprüft: Echtes Handy; Darstellung der Knöpfe bei sehr langen Laden-Namen

## 0.56.2.0 – Bestellband, Papierkorb auf der Karte, Mehrzahl (2026-12-08, Testversion)

Art: Funktion

- **Bestellungen** sind kein Reiter mehr, sondern ein breites, auffälliges Band unter den Reitern (rot mit «N offen», solange etwas nicht geliefert ist)
- **Papierkorb-Symbol** auf jeder Bestellkarte, mit Rückfrage («Bestellung bei … vom … wirklich löschen?»), danach Rückgängig
- **Bestellnummer:** steht auf der Karte deutlich («Bestellnummer …») und im Formular weiter oben, gleich nach Anbieter bzw. vor der Adresse
- **Artikel öffnen:** Im Artikel steht jetzt, bei wem und wann er bestellt wurde (Logo aus der Adresse, Datum, geliefert/bezahlt, Bestellnummer, Adresse als Link). Vorher fehlte die Adresse beim erneuten Öffnen
- **Mehrzahl bei Einheiten:** «1 Packung», aber «3 Packungen», «2 Rollen», «5 Dosen», «2 Tuben». Masseinheiten (kg, g, l, m, Stk) bleiben. Eigene Hauptwörter bekommen die übliche Endung (Lieferung → Lieferungen)

Geprüft: Typprüfung; 266 Unit-Tests (neu: Mehrzahl); Browsertests 73, 74 (Papierkorb mit Rückfrage, Nein, Artikel-Detail mit Bestellung), 27, 44, 46, 51 (an das Band angepasst)
Nicht geprüft: Echtes Handy; das Logo von shavejack.ch (der Symboldienst ist in der Cloud gesperrt, die App zeigt, was der Dienst liefert); Mehrzahl in der Liste nur per Unit-Test; Testversion-Läufe 26 und 28 nach dieser Änderung

## 0.56.1.0 – Neuer Artikel: Online-Angaben und Auswahl im Knopf (2026-12-08, Testversion)

Art: Korrektur

- **Neuer Artikel in einem Online-Laden** hat jetzt dieselben Angaben wie die Bestellung: Packung, Einzelpreis, Versandkosten oder «Kostenloser Versand», Total (wird gerechnet, überschreibbar), Bestellnummer, Bezahlt mit Datum, Geliefert mit Datum, Notiz. Vorher stand dort nur «Betrag»
- **Kategorie und Läden:** Die Auswahl steht jetzt im Knopf selbst, in derselben Schrift wie der Anbieter (vorher fehlte der Text)

Geprüft: Typprüfung; 261 Unit-Tests; Browsertest 74 (Neuer Artikel mit Preis, Versand, Nummer, Bezahlt, Karte in Bestellungen); Tests 18, 28 (Testversion), 51, 72, 73
Nicht geprüft: Echtes Handy; Aussehen bei langen Läden-Namen (der Text wird gekürzt)

## 0.56.0.0 – Online-Bestellung: Preise, Versand, Ablauf (2026-12-08, Testversion)

Art: Funktion

- **Artikelzeilen:** Name, Packung (freier Text, z. B. «Packung à 4 Stk.»), Anzahl, Einzelpreis und Adresse je Artikel; mehrere Artikel pro Bestellung
- **Versand:** Versandkosten oder Schalter «Kostenloser Versand»; das **Total** rechnet die App (Anzahl × Preis + Versand) und lässt sich überschreiben («Neu rechnen»)
- **Bestellnummer** als eigenes, sichtbares Feld; **Notiz** gross (5 Zeilen)
- **Bezahlt** als Ankreuzfeld, beim Ankreuzen erscheint das Datum (heute vorgeschlagen); ebenso **Geliefert** mit Datum
- **Ablauf** (Bestellt, Bezahlt, Geliefert mit Daten) im Bestellfenster und auf jeder Karte; auf der Karte Knöpfe «Bezahlt» und «Erhalten»
- **Karte** neu: Logo und Anbieter oben, Artikel gross in eigenen Zeilen (voller Name lesbar), dazu Packung, Preis, Versand, Nummer
- **Logo:** erscheint automatisch, sobald eine Adresse (URL) eingetragen ist (Anbieter und Adressfeld); sonst bekannter Anbietername, sonst Buchstabe
- **Löschen** mit Rückfrage («Bestellung bei … vom … wirklich löschen?»), danach Rückgängig
- **Vorschläge** ab dem 2. Buchstaben für den Artikelnamen (früher bestellt und eigene Artikelliste, Packung wird übernommen); Packung und Adresse als Auswahl früherer Eingaben
- Das alte Feld «Betrag» heisst jetzt «Total». Alte Bestellungen bleiben gültig

Geprüft: Typprüfung; 261 Unit-Tests (neu: Total-Rechnung); Browsertest 73 (Artikel, Packung, Preis, Versand gratis/mit, Total, Bestellnummer, Bezahlt-Datum, Karte, Vorschläge, Löschen mit Rückfrage); Tests 27, 44, 46, 51
Nicht geprüft: Echtes Handy; Logo-Abruf (Google-Symboldienst ist in der Cloud gesperrt, nur der Ersatzbuchstabe geprüft); Vorschläge für Laden- und Artikelnamen ausserhalb der Bestellung (Neuer Artikel hat sie schon)

## 0.55.1.0 – Neuer Artikel, Suche und Zurück-Knopf (2026-12-08, Testversion)

Art: Korrektur

- **Neuer Artikel:** Die Meldung «Zum Speichern fehlt noch: Kategorie» blieb stehen, auch nachdem die Kategorie gewählt war. Sie zeigt jetzt den aktuellen Stand; ist alles da, steht dort «nochmals schliessen speichert»
- **Artikel-Fenster:** Der Läden-Knopf zeigt jetzt den gewählten Laden als Text (war leer)
- **Suche in der Liste:** zeigt die Treffer aus allen Reitern (Einkauf, Warenkorb, Auswahl), nicht nur aus dem offenen
- **Reiterleiste:** haftet genau unter der Kopfzeile, auch bei grosser Schrift (Höhe wird gemessen, vorher fest 104 px); der Fund wird nicht mehr überdeckt
- **Zurück-Knopf:** Chrome überspringt Verlaufseinträge, die ohne Berührung angelegt wurden. Der Puffer wird deshalb erst bei der ersten Berührung angelegt. Zurück schliesst auch die Suchzeile

Geprüft: Typprüfung; Unit-Tests; Browsertest 72 (Kategorie-Meldung, Speichern, Läden-Wert, Suche ab 2 Buchstaben, Reiterleiste, Zurück schliesst Fenster); Tests 18, 27
Nicht geprüft: Echtes Android-Handy (Zurück-Knopf und Verlaufs-Verhalten von Chrome nur im Desktop-Browser geprüft); Online-Bestellung mit Anbieter-Feldern

## 0.55.0.0 – Normale Version und Testversion gleich (2026-12-08, Testversion)

Art: Freigabe

- **Alle Funktionen aus 0.43.0.0 bis 0.54.4.0 sind jetzt auch in der normalen Version.** Knopfzeile (oben/unten, Reihen, Reihenfolge), 2 oder 3 Spalten, Seiten mit Wischen, Einstellungen → Kacheln (Name, Farbe, Stufe, Schriftfarbe, Reiternamen, Sichtbarkeit), Farbmischer für Kacheln und Akzent, runder Rückgängig-Knopf, Papierkorb, Zurück-Knopf von Android, Schriftgrössen je Wort
- **Bleibt nur in der Testversion:** eigene Datenbank, rotes Band, kein Abgleich
- **Papierkorb:** leert in der normalen Version nach 30 Tagen von selbst (einstellbar: Nie, 7, 30, 90 Tage). Alles, was vor über 30 Tagen gelöscht wurde, wird beim ersten Start endgültig entfernt
- Die Versionsnummer ist in beiden Versionen gleich. Für die nächste neue Funktion steht in `variante.ts` wieder `TESTVERSION`

Geprüft: Typprüfung; 257 Unit-Tests; alle Browsertests der Testversion; die Browsertests der normalen Version, die die alte Oberfläche erwarteten (7, 11, 12, 15, 17, 30, 34, 35, 38, 39, 43, 44), an die neue angepasst und bestanden. Ausnahme: smoke21 (datumsabhängig) und sechs alte Fehlläufer (6, 9, 14, 16, 23, 24).
Nicht geprüft: Echtes Handy; die normale Version mit echten Daten (nur leere Testdaten); automatisches Leeren des Papierkorbs bei alten Einträgen (nur Unit-Test)

## 0.54.4.0 – Rahmen der gewählten Stufe und Schrift wieder da (2026-12-08, Testversion)

Art: Fehlerbehebung

- **Behoben:** In 0.54.1.0 gingen bei sechs Regeln versehentlich die Rahmen verloren: die gewählte Schriftgrössen-Stufe, das gewählte Wort, die gewählte Schrift, der Rahmen beim Ziehen eines Knopfes und der Rahmen beim Antippen eines Ladens. Das war auch in der normalen Version so
- Neuer Test, der leere Regeln in den Stylesheets meldet

Geprüft: Typprüfung; 257 Unit-Tests (6 neu: keine leeren Regeln, Rahmen der Stufe und des Wortes); Browsertest Schriftgrössen; Screenshot der Schriftgrössen vorher angesehen.
Nicht geprüft: Echtes Handy; alle Browsertests nicht erneut komplett (nur die zu Schriftgrössen, Farbmischer, Papierkorb)

## 0.54.3.0 – Messing-Rahmen um Knöpfe ohne Farbe (2026-12-08, Testversion)

Art: Korrektur

- **Der Rahmen um graue Knöpfe ist jetzt in der Akzentfarbe (Messing)** statt grau: Wertknöpfe, graue Knöpfe wie «Zurückholen», «Löschen …», «Standard», und die Knöpfe – und +. Wechselt der Akzent, wechselt der Rahmen mit
- Eingeschaltete «Ein»-Knöpfe haben einen etwas dunkleren Rand, damit er neben der Füllung sichtbar bleibt
- Gilt auch in der normalen Version

Geprüft: Typprüfung; Screenshot im Dunkelmodus angesehen (Ein und Aus); Browsertests Farbmischer, Schriftgrössen, Reiterleiste.
Nicht geprüft: Helles Design (nur dunkel angesehen); Akzent «Blau», «Grün», «Bordeaux» (nur per Variable); echtes Handy

## 0.54.2.0 – Reiterleiste der Einstellungen bleibt oben (2026-12-08, Testversion)

Art: Neue Funktion

- **Die Reiterleiste in den Einstellungen bleibt beim Scrollen oben stehen.** Du wechselst den Bereich, ohne zuerst nach oben zu scrollen
- Gilt für alle Fenster mit Reiterleiste, auch in der normalen Version

Geprüft: Typprüfung; neuer Browsertest (Fenster scrollt, Leiste bleibt am oberen Fensterrand, Reiterwechsel aus der gescrollten Stelle; Screenshot angesehen); alle Browsertests.
Nicht geprüft: Echtes Handy mit dem Finger; andere Fenster mit Reiterleiste ausser den Einstellungen

## 0.54.1.0 – Rahmen auch um eingeschaltete Knöpfe (2026-12-08, Testversion)

Art: Korrektur

- **Auch die farbigen «Ein»-Knöpfe haben jetzt den gleichen 2-Pixel-Rahmen** wie die grauen Knöpfe. Vorher hatten sie einen Rahmen in der Farbe des Knopfes, der nicht zu sehen war
- Gilt auch in der normalen Version

Geprüft: Typprüfung; Screenshot im Dunkelmodus und im hellen Modus angesehen; Browsertests Farbmischer und Schriftgrössen.
Nicht geprüft: Echtes Handy

## 0.54.0.0 – Schriftgrössen je Wort einstellbar (2026-12-08, Testversion)

Art: Neue Funktion

- **Einstellungen → Darstellung → Schriftgrösse:** in jeder der drei Stufen (klein, mittel, gross) sind **Kachelname («Shoppen»), Laden («Migros») und Notiz einzeln** einstellbar
- **Bedienung:** Die gewählte Stufe ist umrandet, darin das gewählte Wort. Tipp auf ein Wort umrandet es, − und + ändern dann nur dieses Wort in dieser Stufe
- **Notiz nie unter 85 %**, damit sie lesbar bleibt (Kachel und Laden weiter ab 70 %)
- **Bisherige Einstellungen bleiben:** Wer eine Stufe schon verstellt hatte, behält diese Grösse für alle drei Wörter, nur die Notiz hat 85 % als Untergrenze
- **Läden-Grösse** gilt für Laden- und Artikelnamen, **Notiz-Grösse** für die Zeile darunter (Menge, Sterne, Notiz, Laufschrift). Die Zeile «3 Artikel» in der Kachel folgt dem Kachelnamen
- «Grössen zurücksetzen» stellt alle neun Werte auf Standard. In der normalen Version bleibt der eine Wert pro Stufe

Geprüft: Typprüfung; 253 Unit-Tests (2 neu: Übernahme der alten Werte, Untergrenze Notiz); neuer Browsertest (ein Wort umrandet, Notiz 85 % mit Untergrenze, Kachel und Laden unverändert, Migros einzeln, Stufe gross einzeln, Zurücksetzen; Screenshot angesehen); alle Browsertests der Testversion.
Nicht geprüft: Echtes Handy mit dem Finger; Aussehen der Zeilen in Läden und Listen bei sehr unterschiedlichen Werten (nur die CSS-Variablen geprüft, nicht jede Zeile angesehen); Dunkelmodus der Umrandung

## 0.53.2.0 – Farbfeld, Zurück-Beschriftung, Rahmen um graue Knöpfe (2026-12-08, Testversion)

Art: Korrektur

- **Farbfeld (Kacheln und Akzent):** Wischen nach oben oder unten scrollt nur noch die Seite und ändert die Farbe nicht mehr. Die Farbe ändert sich nur durch einen **Tipp** oder durch **waagrechtes Ziehen**. Mit der Maus wie bisher sofort
- **Kein Kreis vorgewählt:** Solange die Farbe keine eigene Mischung ist, steht im Farbfeld kein Kreis. Er erscheint erst, wenn du bewusst eine Stelle wählst
- **Zurück-Knopf von Android:** die Werte heissen jetzt «Bleibt in der App» und «Beendet die App» statt «In der App» und «Wie bisher»
- **Knöpfe ohne Farbe haben einen Rahmen:** die Wertknöpfe (z. B. «2 Spalten», «Dunkel») und die grauen Knöpfe («Standard», «+ Farbe merken» …) sind jetzt umrandet (2 Pixel, so dick wie der Rahmen der gewählten Schriftgrösse), auch die Knöpfe – und +. Das gilt auch in der normalen Version
- Die Sättigung lässt sich mit dem Finger nur per Tipp einstellen (senkrechtes Ziehen scrollt), die Helligkeit per Regler darunter

Geprüft: Typprüfung; Unit-Tests; neuer Browsertest mit Touch-Ereignissen (senkrechtes Wischen ändert nichts und setzt keinen Kreis, Tipp wählt, Kreis erscheint, Farbe ändert sich); Browsertests Farbmischer, Akzent, Zurück-Schalter wiederholt.
Nicht geprüft: Echtes Handy mit dem Finger (nur simulierte Touch-Ereignisse); Gefühl beim waagrechten Ziehen

## 0.53.1.0 – Einstellungen wieder mit Reiterleiste (2026-12-08, Testversion)

Art: Korrektur

- **Die Übersicht aus grossen Knöpfen (0.53.0.0) ist zurückgenommen.** Die Einstellungen öffnen wieder direkt mit der Reiterleiste, wie vor 0.53.0.0. Grund: Die Übersicht brauchte einen Klick mehr, das war nicht gewollt
- Alles andere aus 0.51.0.0 bis 0.52.0.0 bleibt

Geprüft: Typprüfung; Unit-Tests; Browsertests der Testversion (Kacheln, Papierkorb, Schrift, Zurück-Schalter, Knopfzeile).
Nicht geprüft: Finger auf dem Handy

## 0.53.0.0 – Einstellungen als Übersicht (2026-12-08, Testversion)

Art: Neue Funktion

- **Einstellungen öffnen mit einer Übersicht aus grossen Knöpfen** (zwei Spalten, mit Kurzbeschreibung): Allgemein, Darstellung, Läden, Artikel, Einheiten, Kacheln, Papierkorb, Knöpfe
- Ein Tipp öffnet den Bereich mit Titel; **«‹ Übersicht»** führt zurück. Die Reiterleiste entfällt in der Testversion
- In der normalen Version bleibt die Reiterleiste unverändert

Geprüft: Typprüfung; 251 Tests; neuer Browsertest (acht Bereiche, zwei Spalten, Öffnen, Zurück zur Übersicht, Kacheln; Screenshot angesehen); die vier Browsertests, die Reiter anklickten, an die Übersicht angepasst und bestanden. Alle älteren Browsertests (ausser den sechs schon vorher fehlerhaften 6, 9, 14, 16, 23, 24) bestanden, auch für 0.51.0.0 und 0.52.0.0.
Nicht geprüft: Finger auf dem Handy; Android-Zurück im Bereich (schliesst die Einstellungen, geht nicht zur Übersicht); Dunkelmodus der grossen Knöpfe

## 0.52.0.0 – Kacheln: Stufe, Schriftfarbe, Reiternamen, Zurücksetzen (2026-12-08, Testversion)

Art: Neue Funktion

- **Einstellungen → Kacheln → «Stufe»:** ein Knopf schaltet durch blass, hell, mittel, kräftig, satt (gleicher Farbton). Zeigt «eigene», wenn die Farbe zwischen den Stufen liegt
- **«Schriftfarbe»:** automatisch (nach Kontrast), weiss oder dunkel, pro Kachel. Die Wahl steckt in der Farbe (vierter Teil), bleibt also beim Verschieben des Farbmischers erhalten
- **«Reiternamen»** direkt bei der Kachel: benötigt, Warenkorb, vorhanden, Online-Läden (bei Abos nicht). Gespeichert wird beim Verlassen des Feldes; «Farbe, Reiter und Löschen …» bleibt zusätzlich
- **«Alle eigenen Farben zurücksetzen …»** mit Rückfrage: jede Kachel behält ihren Farbton, Stufe und Schriftfarbe gehen auf Standard
- Stufe und Schriftfarbe machen aus der Kachel eine eigene Farbe. Ältere App-Versionen zeigen sie nur ungefähr

Geprüft: Typprüfung; 251 Tests (3 neu für Stufen und Schriftfarbe, ein alter Schrifttest auf sechs Schriften angepasst); neuer Browsertest (Stufe schaltet, Farbe ändert sich, Schriftfarbe ändert Text, Stufe bleibt, Reitername gespeichert, Zurücksetzen mit Rückfrage; Screenshot angesehen). Ältere Tests: gesammelt am Ende von 0.54.0.0.
Nicht geprüft: Finger auf dem Handy; Aussehen der Stufen im Dunkelmodus; Anzeige des neuen Reiternamens im Laden (nur in der Datenbank geprüft); Rücksetzen aller Namen auf die Vorlage (gibt es nicht, weil Rubriken keine feste Vorlage kennen)

## 0.51.0.0 – Atkinson Hyperlegible und Zurück-Schalter (2026-12-08, Testversion)

Art: Neue Funktion

- **Neue Schrift «Atkinson Hyperlegible»** in der Schriftwahl (Kacheln, Läden, Notizen), besonders gut lesbar, liegt in der App (offline da). Sie steht auch in der normalen Version zur Wahl
- **Einstellungen → Darstellung → «Zurück-Knopf von Android»: In der App / Wie bisher.** In der App (Standard, Testversion): Zurück schliesst Fenster und geht eine Ebene hoch. Wie bisher: Zurück verlässt die App sofort, der Puffer im Verlauf wird abgebaut

Geprüft: Typprüfung; 248 Tests; neuer Browsertest (Atkinson wählbar, Schriftdatei geladen, Schalter schaltet, bei «Wie bisher» verlässt Zurück die App sofort); Browsertest Zurück-Knopf wiederholt; Screenshot der Schrift gemacht. Ältere Tests: gesammelt am Ende von 0.54.0.0.
Nicht geprüft: Echter Android-Zurück-Knopf auf dem Handy; Aussehen der Schrift auf dem Handy

## 0.50.0.0 – Papierkorb (2026-12-08, Testversion)

Art: Neue Funktion (zuerst nur in der Testversion sichtbar)

- **Einstellungen → Papierkorb:** alles, was du löschst (Artikel, Läden, Rubriken, Abos, Bestellungen), landet dort und lässt sich **zurückholen**
- **Löschen … fragt immer nach** («Endgültig? Ja / Nein»); **«Papierkorb leeren …»** fragt ebenfalls
- **Automatisch leeren nach:** Nie / 7 / 30 / 90 Tage (Standard 30), ein Knopf schaltet weiter
- Endgültig gelöscht: Inhalt (Name, Notiz, Fotos …) wird entfernt, eine leere Marke bleibt, damit der Abgleich andere Geräte nicht wieder auffüllt
- Gelöschte Läden holen ihre Listeneinträge mit zurück

Geprüft: Typprüfung, 248 Tests (6 neu für den Papierkorb), neuer Browsertest in der Testversion (zwei Rubriken löschen, Liste, Zurückholen, «Nein» bei endgültig, Leeren mit Rückfrage, leere Marke in der Datenbank), alle älteren Tests.
Nicht geprüft: Finger auf dem Handy, automatisches Leeren nach Ablauf der Tage (nur im Unit-Test), Abgleich mit einem zweiten echten Gerät.

## 0.49.0.0 – Rückgängig als kleiner runder Knopf (2026-12-08, Testversion)

Art: Neue Funktion (zuerst nur in der Testversion sichtbar)

- **Einstellungen → Darstellung → «Rückgängig-Knopf»: Ein / Aus.** Ein (Standard): nach dem Löschen oder Abhaken erscheint ein **kleiner runder Knopf mit ↶**, **6 Sekunden** lang. Tippen macht es rückgängig. Die Meldung mit Text in der Mitte, die Zeilen verdeckt hat, fällt weg
- **Verschiebbar:** den Knopf mit dem Finger an eine andere Stelle ziehen, das Gerät merkt sich die Stelle. Ziehen macht nichts rückgängig. Was passiert ist, steht im Beschriftungstext des Knopfes (für Vorlesehilfen), nicht auf dem Bildschirm
- **Aus:** weder Knopf noch Hinweise, also auch kein Rückgängig
- **Andere Meldungen** («Gespeichert», «Sortierung ...», «Schrift ...») sind jetzt eine kurze einzeilige Meldung ganz unten (bei Knopfzeile unten knapp darüber), 4 Sekunden. Bei «Aus» entfallen sie
- **Fehlermeldungen** bleiben immer sichtbar (rote Zeile unten), auch bei «Aus»

Geprüft: Typprüfung, 242 Tests, neuer Browsertest in der Testversion (Knopf statt Meldung, Beschriftung, Verschieben ohne Rückgängig, Tipp holt die Rubrik zurück, nach 6 Sekunden weg, Stelle gemerkt, «Aus» ohne Knopf und Meldung; Screenshot angesehen), alle älteren Tests.
Nicht geprüft: Ziehen und Tippen mit dem Finger auf dem Handy, Verhalten bei Drehen des Geräts (der Knopf wird in den Bildschirm zurückgeholt, aber nicht getestet), Fehlermeldungen in der Praxis (rote Zeile nur im Code, nicht ausgelöst).

## 0.48.0.0 – Farbmischer für die Akzentfarbe (2026-12-08, Testversion)

Art: Neue Funktion (zuerst nur in der Testversion sichtbar)

- **Einstellungen → Darstellung → Akzentfarbe:** unter den vier Farbquadraten steht der Farbmischer (Farbfeld und Helligkeit ab 15 %, wie bei den Kacheln). Beim Ziehen ändert sich die ganze App sofort (Häkchen, Knöpfe, Markierungen), gespeichert wird beim Loslassen. Der Mischer startet bei der jetzigen Akzentfarbe
- **«Standard»** setzt auf Messing zurück. Die vier Quadrate (Messing, Tannengrün, Blau, Bordeaux) bleiben
- **Schrift auf dem Akzent** (z. B. im gefüllten «Ein»-Knopf) wird nach Kontrast hell oder dunkel gewählt
- Eine gemischte Akzentfarbe ist im hellen und im dunklen Modus gleich. Sie gilt pro Gerät und wird nicht abgeglichen
- Noch offen: ob der Standard statt Messing ein Hellblau wie in Zeit Butler werden soll (deine Entscheidung)

Geprüft: Typprüfung, neuer Browsertest in der Testversion (Ziehen ändert den Akzent sofort, bleibt nach dem Loslassen und nach dem Neuladen, Schrift hell oder dunkel, «Standard» zurück auf Messing, Palette-Quadrate gehen weiter; Screenshot angesehen), alle älteren Tests.
Nicht geprüft: Handy mit dem Finger. Zu helle oder zu blasse Akzentfarben (z. B. Gelb auf Weiss) sind schlecht lesbar; die Schrift auf dem Akzent wird angepasst, Text in Akzentfarbe auf hellem Grund nicht.

## 0.47.0.0 – Farbmischer für die Kacheln (2026-12-08, Testversion)

Art: Neue Funktion (zuerst nur in der Testversion sichtbar)

- **Farbmischer in Einstellungen → Kacheln** (wie in Zeit Butler): ein Feld mit dem Farbton waagrecht und der Sättigung senkrecht, darunter die Helligkeit (mindestens 15 %). Die Probekachel oben ändert sich beim Ziehen sofort, gespeichert wird beim Loslassen
- **Textfarbe automatisch:** auf hellen Farben steht dunkler, auf dunklen heller Text (Kontrast wie bisher berechnet)
- **«Standard»** setzt die Kachel auf die Farbe der Palette zurück (gleicher Farbton wie jetzt)
- **«+ Farbe merken»** legt die gemischte Farbe in eine Reihe (bis 12, pro Gerät); Tippen verwendet sie, × entfernt sie
- **Datenformat:** eine eigene Farbe wird als «Farbton:Sättigung:Helligkeit» (z. B. 210:70:80) bei der Rubrik gespeichert und mit dem Abgleich übertragen. Für gemischte Farben gilt die Farbsperre «jede Farbe nur einmal» nicht. Die Palette der 14 Farben im Fenster «Rubrik bearbeiten» bleibt
- **Spalten-Knopf mit Symbol:** statt der Ziffer zeigt er 2 oder 3 schmale senkrechte Rechtecke, und zwar die Anzahl, auf die der Tipp umschaltet
- Eine gemischte Farbe ist in hellem und dunklem Modus gleich (die Palettenfarben passen sich an)

Geprüft: Typprüfung, 242 Tests (neu: Lesen und Prüfen von «H:S:V», Umrechnung HSV in RGB, Textfarbe hell und dunkel, Standardfarbe), neuer Browsertest in der Testversion (Ziehen ändert sofort, bleibt nach dem Loslassen, kleine Kachel gleich, Helligkeit 40 % mit hellem Text, Minimum 15 %, merken, Standard, gemerkte Farbe, nach Neuladen auf dem Startbildschirm, entfernen; Screenshot angesehen), Browsertests der Testversion und der normalen App.
Nicht geprüft: Ziehen mit dem Finger auf dem echten Handy (das Feld sperrt das Scrollen, ist aber nur im Browsertest mit der Maus geprüft), Abgleich einer gemischten Farbe auf ein zweites Gerät. Ein altes Gerät ohne dieses Update zeigt eine gemischte Farbe nur näherungsweise (Farbton ohne Sättigung). Noch offen: Stufen (blass bis kräftig), Schriftfarbe wählbar, «Alle eigenen Farben zurücksetzen», Farbmischer für den Akzent.

## 0.46.1.0 – Knopfzeile unten gilt überall (2026-12-08, Testversion)

Art: Änderung der Bedienung (zuerst nur in der Testversion)

- **«Lage der Knopfzeile: Unten» gilt jetzt auch in Rubrik, Laden und Abos:** die Knöpfe Zurück, Home, Sortieren, Suche, Rechner und «+» stehen dann am unteren Bildschirmrand, wie auf dem Startbildschirm. Vorher blieben sie dort oben
- Summen- und Kassenleiste in den Listen rutschen darüber, der Inhalt bekommt unten Platz
- Die Einstellung bleibt «Oben» als Standard und gilt pro Gerät

Geprüft: Typprüfung, neuer Browsertest in der Testversion (Rubrik: Knöpfe unten, Home-Knopf, zurück auf «Oben»; Screenshot angesehen), Browsertests der Testversion, drei Tests der normalen App.
Nicht geprüft: Laden- und Abos-Seite unten im Browsertest (gleiche Regel, aber nicht einzeln angesehen), Summen- und Kassenleiste, Handy. In der Testversion verdeckt das rote Band «TESTVERSION» unten rechts etwas vom «+».

## 0.46.0.0 – Android-Zurück-Knopf in der App (2026-12-08, Testversion)

Art: Neue Funktion (zuerst nur in der Testversion aktiv)

- **Zurück-Knopf und Zurück-Geste von Android bleiben in der App:** Zurück schliesst zuerst das oberste offene Fenster (Einstellungen, Suche, Artikel ...), danach geht es eine Ebene hoch (Liste → Rubrik → Startbildschirm)
- **Auf dem Startbildschirm:** das erste Zurück zeigt «Nochmals zurück zum Beenden», erst ein zweites Zurück innerhalb von 2 Sekunden verlässt die App. Aus Versehen draussen ist man so nicht mehr
- Technik: Die App legt einen Puffer-Eintrag im Browserverlauf an und fängt das popstate-Ereignis ab. Den Android-Knopf selbst kann keine Web-App abschalten, nur abfangen

Geprüft: Typprüfung, neuer Browsertest in der Testversion (Fenster schliessen, Rubrik → Start, Hinweis, zweites Zurück verlässt die App), Browsertests der Testversion und der normalen App.
Nicht geprüft: Echtes Android-Handy (Zurück-Knopf und Gestennavigation, installierte PWA gegenüber Browser-Tab), Fenster, die nicht das übliche Fenster-Bauteil nutzen, schliessen sich eventuell nicht. Ein Schalter «Wie bisher» in den Einstellungen fehlt noch.

## 0.45.0.0 – Einstellungen → Kacheln (2026-12-08, Testversion)

Art: Neue Funktion (zuerst nur in der Testversion sichtbar)

- **Neuer Reiter «Kacheln»** in den Einstellungen: oben eine Reihe kleiner Kacheln zum Wählen (die gewählte hat einen Ring), darunter eine **Probekachel**, dann **Name** (speichert beim Verlassen des Feldes; doppelte Namen werden abgelehnt), **Auf der Startseite: Sichtbar / Versteckt** und der Knopf «Farbe, Reiter und Löschen …», der das bekannte Fenster «Rubrik bearbeiten» öffnet (Farbe, Namen der Reiter wie «vorhanden» und «am Lager», Löschen mit Rückfrage)
- **Versteckte Rubriken** stehen nicht auf dem Startbildschirm, bleiben aber erhalten, behalten ihren Platz in der Reihenfolge und sind hier wieder einblendbar. Die Einstellung gehört zur Rubrik und wird mit dem Abgleich übertragen (ältere App-Stände ignorieren sie)
- **Lange halten auf der Kachel nur noch zum Verschieben:** loslassen ohne Bewegung öffnet kein «Rubrik bearbeiten» mehr, der Hinweis unter den Kacheln sagt, wo man es findet
- Noch nicht in dieser Version: Farbmischer mit «Farbe merken», Stufen, Schriftfarbe, Zurücksetzen (kommt als Nächstes)

Geprüft: Typprüfung, Browsertest in der Testversion (drei Kacheln, Halten und Loslassen öffnet nichts, Wahl, Probekachel, Umbenennen, Verstecken und Einblenden, Bearbeiten-Fenster; Screenshot angesehen), Browsertests der Testversion und der normalen App.
Nicht geprüft: Echtes Handy. Der Abgleich der neuen Eigenschaft «versteckt» zwischen zwei Geräten.

## 0.44.1.0 – Einstellungen: ein Knopf für mehrere Möglichkeiten (2026-12-08)

Art: Änderung der Bedienung

- **Ein Knopf pro Einstellung:** Statt Schalter und Auswahlreihen steht rechts ein Knopf mit dem aktuellen Wert. Jeder Tipp schaltet zur nächsten Möglichkeit (Aus → Ein, System → Hell → Dunkel, Aus → Laufschrift → Wechselnd, Notiz Aus → Text → Symbol → Laufschrift). «Ein» ist farbig gefüllt
- **Schrift:** ein Knopf je Bereich (Kacheln, Läden, Notiz), der Name steht in der Schrift selbst; Tippen schaltet zur nächsten. Mehr als 6 Möglichkeiten werden zu einer Auswahlliste (wird mit weiteren Schriften wichtig)
- **Ordnung:** «Spalten der Kacheln» und «Seiten mit Wischen» stehen unter Darstellung → Kacheln, die Knopfzeile (Lage, Reihen, Rechner, Spalten-Knopf, Reihenfolge) unter Knöpfe
- Nicht umgestellt: die Reihe der drei Schriftgrössen mit − und +, Akzent-Farbquadrate, Sortier- und Rhythmus-Reihen in anderen Fenstern

Geprüft: Typprüfung, Tests der Einstellungen (Hell/Dunkel, Vorschauzeile, Notiz, Schriften, Knopfzeile, Seiten) in der Testversion und der normalen App; vier ältere Tests an die neuen Knöpfe angepasst.
Nicht geprüft: Bedienung mit dem Finger auf dem echten Handy. Die Auswahlliste ab 7 Möglichkeiten ist noch nirgends im Einsatz.

## 0.44.0.0 – Startbildschirm in Seiten mit Wischen und Punkten (2026-12-08, Testversion)

Art: Neue Funktion (zuerst nur in der Testversion sichtbar)

- **Seiten:** Einstellungen → Knöpfe → «Seiten mit Wischen». Der Startbildschirm hat Seiten mit je 3 Zeilen (6 Kacheln bei 2 Spalten, 9 bei 3 Spalten). Seitlich wischen oder auf einen **Punkt** unter den Kacheln tippen; der gefüllte Punkt zeigt die aktuelle Seite. «Rubrik hinzufügen» steht als letzte Kachel
- Nur auf dem Startbildschirm, nicht in den Rubriken (dort wischt man zwischen Läden-Liste und Laden)
- Verschieben der Kacheln (1 Sekunde halten und ziehen) geht innerhalb einer Seite, nicht über den Rand auf die nächste Seite. Das ist eine bekannte Einschränkung
- Ausgeschaltet (Standard) bleibt alles wie bisher. Gilt pro Gerät

Geprüft: Typprüfung, 237 Tests, neuer Browsertest in der Testversion (7 Rubriken: zwei Seiten, zwei Punkte, 6 Kacheln auf Seite 1, Tipp auf Punkt 2, «hinzufügen» zuletzt, zurück auf Seite 1, Kachel öffnet; Screenshot angesehen), Browsertests der Testversion und der normalen App.
Nicht geprüft: Wischen mit dem Finger auf dem echten Handy (im Test per Scrollen ausgelöst), Verschieben nahe dem Rand der Seite. Die sechs seit 0.43.0.0 bekannten Altlast-Tests (smoke6, 9, 14, 16, 23, 24) fehlen weiterhin.

## 0.43.0.0 – Knopfzeile wählbar, 2 oder 3 Spalten (2026-12-08, Testversion)

Art: Neue Funktion (zuerst nur in der Testversion sichtbar)

- **Knopfzeile auf dem Startbildschirm:** Einstellungen → Knöpfe. Lage **oben** (wie bisher in der Kopfzeile) oder **unten** am Bildschirmrand, **1 Reihe (4 Knöpfe)** oder **2 Reihen (8 Knöpfe)**. Die Einstellungen sind immer dabei; passt nicht alles, entfallen die letzten der anderen Knöpfe
- **Reihenfolge ändern:** am Griff ≡ ziehen oder mit ▲ ▼ verschieben
- **Neue Knöpfe:** Preisrechner (Rechner-Symbol) und Spalten 2/3. Der Spalten-Knopf zeigt den **nächsten** Zustand (bei 2 Spalten die «3», bei 3 die «2»)
- **2 oder 3 Spalten** für die Kacheln (Einstellungen → Knöpfe oder per Knopf). Bei 3 Spalten sind Kachel, Rand und Symbol kleiner
- Die Knöpfe haben keine Beschriftung (nur Symbole, für Vorlesehilfen steht der Name im aria-label)
- Standard bleibt wie bisher: oben, eine Reihe, 2 Spalten, ohne Rechner und Spalten-Knopf. Gilt pro Gerät, wird nicht abgeglichen

Geprüft: Typprüfung, 237 Tests (neu: Auswahl und Reihenfolge der Knöpfe, Bereinigung), neuer Browsertest in der Testversion (Standard 4 Knöpfe/2 Spalten, 3 Spalten, Leiste unten, 2 Reihen mit Rechner und Spalten-Knopf, Rechner öffnet, Spalten-Knopf schaltet zurück, Reihenfolge, bleibt nach Neuladen; Screenshot angesehen), alle bisherigen Browsertests.
Nicht geprüft: Echtes Handy (Ziehen am Griff mit dem Finger, Leiste unten mit Gestenleiste/Tastatur). Ziehen der Knöpfe direkt auf dem Startbildschirm gibt es noch nicht, nur in den Einstellungen.

## 0.42.0.0 – Preisrechner: mehr Zeilen, Einheit nach unten, Sortieren (2026-12-06)

Art: Neue Funktion

- **Einheit steht auf «Stk».** Vorher stand sie auf «g»
- **Wählst du bei einer Zeile eine andere Einheit, übernehmen die Zeilen darunter sie.** Hast du in einer Zeile selbst etwas gewählt, bleibt ihre Einheit stehen, auch wenn darüber etwas wechselt. Eine neue Zeile übernimmt die Einheit der vorigen
- **Weitere Zeilen:** Der Rechner beginnt mit A und B. Ist die letzte Zeile ausgefüllt (Preis und Menge), kommt die nächste dazu (C, D ... bis J). Wird die vorletzte und letzte Zeile wieder ganz leer, geht die überzählige weg. «Felder leeren» setzt auf zwei Zeilen und «Stk» zurück
- **Sortieren oben im Rechner:** «↑ günstigste» ordnet die Zeilen nach dem Preis pro 100 g, 100 ml oder Stück mit der günstigsten in A, «↓ teuerste» mit der teuersten in A. Die günstigste Zeile ist wie bisher grün (steht sie in A, ist A grün). Zeilen ohne vollständige Angaben stehen danach unten, die leere Zeile am Schluss. Die Pfeile sind gesperrt, bis zwei Angebote vollständig sind
- **Die Zeilen springen nicht beim Tippen**, sondern nur, wenn du auf einen Pfeil tippst. Sonst würde die Zeile, in der du schreibst, unter dem Finger wegrutschen. Ändert sich danach ein Preis, ist der Pfeil nicht mehr als gewählt markiert

Geprüft: Typprüfung, 233 Tests (neu: Reihenfolge aufsteigend und absteigend, Gleichstand, Zeilen ohne Preis), neuer Browsertest (Start mit zwei Zeilen, «Stk», Einheit nach unten, eigene Wahl bleibt, C und D erscheinen, Ergebnisse 8.49 / 8.85 / 10.00, beide Pfeile, grüne Zeile, leere Zeile am Ende, leeren, gesperrte Pfeile; Screenshot angesehen), alle bisherigen Browsertests der normalen App und der Testversion. Zwei ältere Tests rechneten mit der Einheit «g» als Start und wurden angepasst.
Nicht geprüft: Echtes Handy mit der Bildschirmtastatur (auf deinem Screenshot verdeckt sie unten Platz, mit mehr Zeilen scrollt das Fenster). Die Obergrenze von 10 Zeilen ist meine Annahme.

## 0.41.0.1 – Fehler: Nach dem Bezahlen stand das heutige Datum (2026-12-04)

Art: Fehlerbehebung

- **Fehler:** Hast du ein Abo am Fälligkeitstag als bezahlt abgehakt (Wingo am 04.12.), stand in der Liste weiter «Nächste Zahlung 04.12.2026». Die App suchte die nächste Fälligkeit «heute oder später» und fand dabei den heutigen, schon bezahlten Tag
- **Behebung:** Ist das Abo bis heute oder darüber hinaus bezahlt, zeigt die Liste die Zahlung danach: «Nächste Zahlung 04.01.2027». Gilt auch für jährliche Abos (Folgejahr) und kurze Monate (letzter Tag des Monats). Die Sortierung der Liste nach nächster Zahlung nimmt dasselbe Datum
- Ein Abo, das du heute neu anlegst und dessen Tag heute ist, gilt als bis heute bezahlt und zeigt jetzt ebenfalls das Datum danach. Offene Abos (rot, «Fällig seit …») und die Zahlungen im Plan ändern sich nicht

Geprüft: Typprüfung, 229 Tests (neu: monatlich, offen, nie bezahlt, jährlich, Monatsende), Browsertest (Abo mit Fälligkeit heute und Vormonat bezahlt: rot, nach «Bezahlt» steht der Folgemonat), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy mit deinen echten Abos. Die «Liste pro Monat» habe ich nicht angefasst: Sie zeigt die Fälligkeiten pro Monat, nicht «Nächste Zahlung».

## 0.41.0.0 – Symbole für Läden (2026-12-03)

Art: Neue Funktion

- **Jeder Laden und jede Liste kann ein Symbol haben.** Im Fenster «Laden bearbeiten» und beim Anlegen steht das Feld **«Website (für das Symbol)»**, zum Beispiel `migros.ch`, mit Vorschau. Das Symbol steht vor dem Namen in der **Läden-Liste**, im **Kopf des geöffneten Ladens**, im Fenster **«Wo gibt es den Artikel?»** und in der **Suche überall**
- **Statt des Farbquadrats:** Das Farbquadrat vor den Läden ist weg. Hat der Laden kein Symbol, steht ein Kreis mit dem Anfangsbuchstaben. Hast du dem Laden eine Farbe gegeben, hat der Kreis diese Farbe, sonst eine aus dem Namen
- **Vorschlag aus dem Namen:** Rund 30 bekannte Läden (Migros, Coop, Coop Pronto, Migrolino, Toom, Denner, Volg, Lidl, Aldi, Landi, Jumbo, Hornbach, Bauhaus, Ikea, Manor, Digitec, Galaxus, Brack, Amazon ...). Bestehende Läden zeigen das Symbol sofort, **ohne dass etwas gespeichert wird**. Gespeichert wird die Website erst, wenn du im Fenster etwas änderst
- **Mehrere Anbieter im Namen** («Coop & Jumbo Do-it», «Landi & Volg», «Online (Amazon, Brack, Digitec)») bekommen **keinen** Vorschlag, weil die App nicht raten kann, welcher gemeint ist. Dort steht der Buchstabe, bis du von Hand eine Website einträgst
- Gleiche Technik wie bei den Abos: weisser Grund, zweite Quelle bei Google, Zwischenspeicher (jetzt bis 200 Symbole). Die Website geht mit dem Abgleich auf alle Geräte
- Der Buchstabe im Symbol steht jetzt per Gestaltung (nicht mehr als Text) im Kreis. Der Name des Ladens bleibt damit rein, Suche und Vorlesehilfen sehen nur den Namen

Geprüft: Typprüfung, 224 Tests (neu: Vorschläge, mehrdeutige Namen, Anzeige, Website anlegen, ändern, leeren), Browsertest mit nachgebauten Antworten (Migros, Coop, Toom mit Symbol, Brocki und mehrdeutige Namen mit Buchstabe, Vorschlag im Fenster, Schliessen ohne Änderung speichert nichts, Website von Hand, neuer Laden «Landi» mit Vorschlag, Kopf im Laden; Screenshots angesehen), alle bisherigen Browsertests der normalen App und der Testversion. Drei ältere Tests prüften das Farbquadrat der Läden und wurden auf den Buchstaben im Kreis umgestellt.
Nicht geprüft: Die echten Dienste von Google (von hier nicht erreichbar), also ob für jeden deiner Läden ein gutes Bild kommt. Die Symbole im Fenster «Wo gibt es den Artikel?» und in der Suche habe ich nur über den gemeinsamen Baustein geprüft, nicht mit eigenem Browsertest. Offline-Zwischenspeicher nicht ohne Netz durchgespielt. Das Löschen eines Vorschlags geht nicht: Ein Laden mit bekanntem Namen und leerem Feld zeigt immer den Vorschlag.

## 0.40.0.1 – Fehler: Symbole fehlten oder waren schwarz (2026-12-03)

Art: Fehlerbehebung

- **Weisser Grund:** Das Symbol sitzt jetzt auf einem weissen Quadrat. Dunkle Symbole (Spotify) verschwinden nicht mehr im dunklen Hintergrund
- **Zweite Quelle:** Liefert Google nichts oder nur ein kleines Bild (unter 32 px), fragt die App den zweiten Dienst von Google (faviconV2, ab 16 px). Erst wenn beide nichts haben, steht der Buchstabe. Auch dieser Dienst wird zwischengespeichert
- **Vorschläge:** «Google One» → `google.com`, «RoboForm» → `roboform.com`

Geprüft: Typprüfung, 221 Tests, Browsertest mit nachgebauten Antworten (zweite Quelle, Buchstabe, weisser Grund), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Die echten Dienste von Google (von hier nicht erreichbar). Ob Pricelabs und RoboForm damit ein Bild bekommen, zeigt erst dein Gerät. Fehlt es weiter, trage unter «Website» die Adresse ein, die im Browser-Tab das richtige Symbol zeigt.

## 0.40.0.0 – Symbole für Abos (2026-12-03)

Art: Neue Funktion

- **Jedes Abo kann ein Symbol haben.** Im Abo steht ein neues Feld **«Website (für das Symbol)»**, zum Beispiel `spotify.com`. Die App holt das Symbol der Website (das kleine Bild im Browser-Tab) über den Symboldienst von Google und zeigt es links vor dem Namen: in der Abo-Liste (44 px) und in der **Liste pro Monat** (32 px). Das Feld zeigt rechts eine Vorschau
- **Vorschlag aus dem Namen:** Tippst du einen bekannten Anbieter, trägt die App die Website selbst ein (Spotify, Netflix, Microsoft OneDrive, Google One, Evernote, Claude, Wingo, Pricelabs und rund 20 weitere). Du kannst sie ändern oder leeren. Hast du das Feld einmal selbst angefasst, überschreibt der Name es nicht mehr
- **Ohne Bild:** Gibt es keine Website, kein Bild, kein Netz oder ist das Bild sehr klein (unter 24 px, zum Beispiel das Weltkugel-Symbol, das Google liefert, wenn es nichts findet), steht stattdessen ein Kreis mit dem Anfangsbuchstaben in einer Farbe aus dem Namen
- **Eingabe wird bereinigt:** Aus `https://www.Spotify.com/de/` wird `spotify.com`. Eine unbrauchbare Adresse wird mit einer Meldung abgelehnt
- **Wenig Anfragen:** Die Vorschau fragt erst, wenn das Feld kurz ruht und eine ganze Adresse da steht, nicht bei jedem Buchstaben. Beim Tippen von `tippen.ch` geht genau eine Anfrage hinaus. Zu Google geht nur die Adresse der Website, nie Name, Betrag oder die Adresse der App (Referrer wird nicht mitgeschickt)
- **Bleibt gespeichert:** Das Bild liegt nach dem ersten Laden im Zwischenspeicher der App (ein Jahr, bis 80 Symbole) und erscheint auch offline
- **Abgleich:** Die Website steht im Abo und geht mit dem Abgleich auf PC und Handy mit. Die Bilder holt jedes Gerät selbst. Ältere Abos haben keine Website und zeigen den Buchstaben, bis du eine einträgst

Geprüft: Typprüfung, 221 Tests (neu: Website bereinigen, Vorschläge, Adresse, Speichern, Ändern und Leeren), Browsertest mit nachgebauten Antworten des Symboldienstes (Vorschlag «Spotify» → `spotify.com`, Symbol im Formular, Bild in der Liste, 16-px-Bild und nicht erreichbares Bild zeigen den Buchstaben, ohne Website keine Anfrage, nur eine Anfrage beim Tippen, nur bereinigte Adressen, Liste pro Monat, Bearbeiten und Leeren; Screenshots angesehen), alle bisherigen Browsertests der normalen App und der Testversion. Die Tests der Testversion (smoke26, smoke28) ignorieren den Netzfehler für die Symbole, weil meine Umgebung Google nicht erreicht.
Nicht geprüft: **Der echte Symboldienst von Google.** Meine Umgebung erreicht ihn nicht. Ob Google für deine Anbieter gute Bilder liefert (Spotify, OneDrive, Wingo ...) und das Weltkugel-Symbol wirklich unter 24 px bleibt, siehst du erst auf dem Handy. Ebenso der Zwischenspeicher für den Offline-Betrieb: Er ist eingerichtet, aber nicht ohne Netz durchgespielt.

## 0.39.1.1 – Fehler: Kachel «Abos» meldete «Noch leer» (2026-12-03)

Art: Fehlerbehebung

- **Fehler:** Die Kachel der Rubrik «Abos» auf dem Startbildschirm zeigte «Noch leer», obwohl Abos erfasst waren. Die Kachel zählte die **offenen Zahlungen** (rote Abos) und schrieb dafür «Artikel». Waren alle Abos bezahlt oder automatisch, stand dort immer «Noch leer»
- **Behebung:** Die Kachel zählt jetzt die **Abos selbst**: «3 Abos» (bei einem «1 Abo»). Sind Zahlungen offen, steht dahinter «· 2 offen». Ohne Abos steht «Noch keine Abos». Die Beschriftung für Vorlesehilfen stimmt ebenfalls
- Gelöschte Abos zählen weder bei den Abos noch bei den offenen mit. Vorher wurden gelöschte, noch nicht bezahlte Abos bei den offenen mitgezählt

Geprüft: Typprüfung, 217 Tests (neu: Zählung der Abos pro Rubrik, gelöschte nicht, offene getrennt), Browsertest (leere Abos-Rubrik «Noch keine Abos», nach dem Eintragen von drei Abos mit einem gelöschten und einem automatischen steht «3 Abos · 2 offen», Screenshot angesehen), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy mit deinen echten Abos. Die anderen Rubriken zählen weiter nur, was du brauchst («benötigt»), und schreiben «Artikel» dafür. Das ist unverändert.

## 0.39.1.0 – Pfeile an Reiterleisten (2026-12-03)

Art: Neue Funktion

- **Reiterleisten, die nicht ganz ins Fenster passen, haben einen Pfeil nach links und nach rechts.** Das sind die Einstellungen (sieben Reiter) und die Laden-Reiter bei vier oder mehr Reitern (Online-Laden, Warenkorb, «Alle»). Ein Klick schiebt die Leiste um etwa zwei Reiter. Der Rand läuft mit einem sanften Übergang aus, damit man sieht, dass es weitergeht
- **Die Pfeile erscheinen nur, wo es etwas zu scrollen gibt.** Ganz links fehlt der linke Pfeil, ganz rechts der rechte. Passt die Leiste ganz ins Fenster, gibt es keine Pfeile
- **Das Mausrad** über der Leiste schiebt sie seitlich (nur wenn sie überläuft). Am PC kann man nicht wischen, am Handy geht das Wischen wie bisher
- Der Warenkorb ist damit auch auf dem Handy bequem wieder einschaltbar (Einstellungen → Artikel → «Warenkorb»), ohne dass der Reiter «Bestellungen» oder «Alle» verschwindet: Man schiebt oder tippt den Pfeil
- Neue Komponente `ReiterLeiste.svelte`, die beide Leisten verwendet

Geprüft: Typprüfung, 216 Tests, Browsertest bei 380 und 1100 px Fensterbreite (nur rechter Pfeil am Anfang, Klick schiebt die Leiste, danach der linke Pfeil, am Ende nur noch der linke, Mausrad schiebt, ein Reiter lässt sich weiter wählen, Online-Laden mit fünf Reitern: Pfeil genau dann, wenn es überläuft; Screenshots angesehen), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy und echter PC mit Maus oder Touchpad (das Mausrad habe ich nur im Browsertest simuliert). Die App-Spalte ist am PC höchstens 440 px breit, auch in einem sehr breiten Fenster. Die Pfeile erscheinen dort bei fünf Reitern, anders als bei deinem Bild mit weniger Reitern.

## 0.39.0.0 – Erster Buchstabe schon beim Tippen gross (2026-12-03)

Art: Neue Funktion

- **Der Name eines Artikels beginnt schon beim Tippen mit einem grossen Buchstaben**, nicht erst nach dem Speichern. Das gilt im Feld «Name» von «Neuer Artikel» und im Artikelblatt. Das zweite und jedes weitere Wort bleibt, wie du es tippst («Milch bio vollrahm» bleibt so)
- **Schalter:** Einstellungen → Artikel → **«Erster Buchstabe gross»**, Standard an. Ausgeschaltet bleibt der erste Buchstabe beim Tippen so, wie du ihn schreibst. **Beim Speichern ist er trotzdem immer gross**, das war schon vorher so und gilt unabhängig vom Schalter
- Die Schreibmarke bleibt beim Umschreiben an ihrer Stelle. Beginnt der Text mit einem Leerzeichen, wird er nicht verändert (das Leerzeichen entfernt erst das Speichern). Ziffern am Anfang bleiben, wie sie sind
- Gilt nicht für Namen von Rubriken, Läden und Kategorien: Dort wird der erste Buchstabe wie bisher beim Speichern gross

Geprüft: Typprüfung, 216 Tests (neu: nur der erste Buchstabe wird gross, zweites Wort bleibt, Leerzeichen und Ziffern bleiben), Browsertest («milch» wird beim Tippen sofort «Milch», «milch bio vollrahm» bleibt «Milch bio vollrahm», Schreibmarke bleibt beim Umschreiben, Schalter steht standardmässig an, ausgeschaltet bleibt «brot» klein, im Artikelblatt «käse und brot» wird «Käse und brot»; Screenshot kontrolliert), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy mit SwiftKey. Dort kann die Tastatur den Buchstaben zusätzlich selbst gross schreiben oder beim Ersetzen kurz flackern.

## 0.38.1.0 – Kategorien im Auswahlfenster neutral (2026-12-03)

Art: Regeländerung

- Die Kategorien im Fenster «Kategorie wählen» haben keine farbige Fläche mehr. Die Fläche ist neutral (wie die Zeilen sonst in der App), die **Farbe steht nur noch im Punkt** vor dem Namen. Das passt besser zum Rest der App
- Die Farbflächen gab es seit 0.10.0.0, in 0.37.1.0 wurden sie unbeabsichtigt kräftiger, in 0.38.0.2 wieder matt gemacht. Jetzt sind sie neutral. Der Auswahlzustand (Rahmen und Haken) und die Reihenfolge per Halten und Ziehen sind unverändert
- Die Farbwahl bei «Kategorie bearbeiten» (Farbkreise) bleibt, wie sie ist

Geprüft: Typprüfung, 214 Tests, Browsertest in hellem und dunklem Modus (zwölf Kategorien: alle Flächen genau neutral, zwölf verschiedene Punktfarben, Text mit Kontrast mindestens 5,4 zu 1, Screenshots angesehen), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy. Das Ziehen zum Ordnen im neutralen Fenster (die Funktion ist unverändert, im Test nicht ausgeführt).

## 0.38.0.2 – Kategorien im Auswahlfenster wieder matt (2026-12-03)

Art: Layout (Korrektur)

- **Fehler von 0.37.1.0:** Die Kategorien im Fenster «Kategorie wählen» waren plötzlich so bunt wie die Kacheln. Das war nie beschlossen. Du hattest die Farbstufe für die Kacheln der Rubriken gewählt («Zeile 4»), ich habe sie fälschlich für alles übernommen, was die Kachelfarbe benutzt, auch für diese Kategorieflächen, und im Änderungstext ausserdem geschrieben, es gelte für «die Kategorien im Auswahlfenster». Das hätte ich nicht tun sollen, ohne zu fragen
- **Jetzt:** Die Kategorieflächen haben wieder die matten Farben von vorher (hell: Sättigung 62 %, Helligkeit 83 %; dunkel: 42 %, 25 %) mit der normalen Textfarbe. Die Kacheln der Rubriken, die Farbquadrate bei Rubrik und Laden und die Farbkreise in der Auswahl bleiben bei der gewählten Stufe

Geprüft: Typprüfung, 214 Tests, Browsertest in hellem und dunklem Modus (zwölf Kategorien haben genau die matte Farbe, Text mit Kontrast mindestens 5,4 zu 1, Screenshot angesehen), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy. Das Fenster «Kategorie bearbeiten» zeigt die Farbkreise weiter in der kräftigeren Stufe, die Fläche der Kategorie im Auswahlfenster ist matt (leichter Unterschied zur Vorschau dort).

## 0.38.0.1 – Haken grün, Plus blau (2026-12-03)

Art: Layout

- Das Symbol links bei jedem Artikel hat jetzt eine Farbe, damit man in der gemischten Liste «Alle» sofort sieht, wo er steht: **Haken und Wagen grün** (das brauchst du, tippen zum Abhaken), **Plus blau** (das hast du, tippen zum Auf-die-Liste-Setzen, gestrichelter Rand wie bisher). Das gilt in allen Reitern, nicht nur in «Alle»
- Farben: hell Grün `#27704a` und Blau `#1f5fa8`, dunkel Grün `#6ccb97` und Blau `#7ab4f0`. Die Symbole sind weniger blass (Deckkraft 0,8 statt 0,4). Kontrast zum Knopf mindestens 6 zu 1

Geprüft: Typprüfung, 214 Tests, Browsertest in hellem und dunklem Modus (alle Haken gleich grün, alle Plus gleich blau, Kontrast gemessen, Screenshot angesehen), alle bisherigen Browsertests der normalen App.
Nicht geprüft: Echtes Handy. Der Fall mit eingeschaltetem Warenkorb (Wagen ist dann grün wie der Haken).

## 0.38.0.0 – Reiter «Alle» (2026-12-03)

Art: Neue Funktion

- **Neuer Reiter «Alle»** in jedem Laden: Er zeigt Einkauf, Auswahl (und den Warenkorb, falls er an ist) zusammen in einer Liste, nach Kategorien gruppiert wie sonst. Das Symbol links zeigt bei jedem Artikel, wo er steht: Wagen oder Haken für das, was du brauchst, gestricheltes Plus für das, was du hast. Ein Tipp darauf wechselt den Zustand, und du bleibst im Reiter «Alle»
- **Ein- und ausblenden:** Einstellungen → Artikel → **«Reiter «Alle»»**. Standard: aus, damit sich für dich nichts ändert, bis du ihn willst. Er steht ganz rechts, in Online-Läden vor «Bestellungen»
- Der Zähler hinter «Alle» ist die Summe der anderen Reiter. Die Suche im Laden gilt auch in «Alle», ohne Treffer steht dort «Kein Treffer»
- Die Summenzeile zeigt «Alle» nicht an, weil eine Summe über beide Zustände nichts aussagt
- Bei vier oder mehr Reitern gilt die kleinere Schrift und die Leiste ist wischbar (zum Beispiel Online-Laden mit Warenkorb und «Alle»)

Geprüft: Typprüfung, 214 Tests (Standard «aus»), Browsertest (kein Reiter im Standard, Einschalten, Zähler gleich der Summe, 214 Artikel in einer Liste mit Wagen und Plus, Antippen wechselt den Zustand und bleibt in «Alle», Suche ohne Treffer, Online-Laden mit fünf Reitern, Ausschalten; Screenshot angesehen), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy. Die Übersicht bei sehr vielen Artikeln (214 im Test) und das Verschieben von Artikeln per Ziehen innerhalb der gemischten Liste.

## 0.37.3.0 – Messing aus der Farbauswahl (2026-12-03)

Art: Regeländerung

- **Messing (Farbton 40) fehlt in der Auswahl.** Es sah fast gleich aus wie Orange (25), nur etwas weniger orange. Die Auswahl hat jetzt **14 Farben**
- **Bestehendes bleibt:** Eine Rubrik, ein Laden oder eine Kategorie mit Messing behält die Farbe. In «Rubrik bearbeiten» und in den Laden-Optionen steht sie als «Bisherige Farbe», gewählt und weiter speicherbar. Die Farbe 40 bleibt gültig
- **Die Vorlage «Shoppen» nimmt jetzt Orange (25)** statt Messing. Das betrifft nur neu angelegte Rubriken aus dieser Vorlage, bestehende bleiben, wie sie sind

Geprüft: Typprüfung, 214 Tests (angepasst: 14 Farben, Messing fehlt, Orange da, Messing 40 bleibt gültig, Vorlage Shoppen auf Orange), alle Browsertests der normalen App und der Testversion (angepasst: Farbzahlen in smoke38 und smoke42).
Nicht geprüft: Echtes Handy. Ob dir die verbliebenen Töne bei Orange, Gelb und Olive nebeneinander noch zu ähnlich sind.

## 0.37.2.1 – Online-Laden: gleiche Schriftgrösse bei ausgeblendetem Warenkorb (2026-12-03)

Art: Layout

- In Online-Läden stand die Reiterleiste immer in der kleineren Schrift für vier Reiter (0,76 rem), auch wenn der Warenkorb ausgeblendet war und nur drei Reiter da sind. Jetzt gilt die kleinere Schrift **nur noch bei vier sichtbaren Reitern**. Mit ausgeblendetem Warenkorb haben Online-Läden dieselbe Schrift wie jeder andere Laden (0,86 rem)
- Das Wort bricht bei drei Reitern ebenfalls nicht um, notfalls lässt sich die Leiste wischen

Geprüft: Typprüfung, 214 Tests, Browsertest bei 412 und 360 px (Warenkorb an: vier Reiter in kleiner Schrift; Warenkorb aus: drei Reiter, Schrift 13,76 px wie in einem normalen Laden, kein Umbruch), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy. Bei eingeschaltetem Warenkorb und Online-Laden bleibt die Schrift klein.

## 0.37.2.0 – Reiter der Online-Bestellungen umbenennen, kein Umbruch mehr (2026-12-03)

Art: Neue Funktion

- **Der Reiter «Bestellungen» lässt sich umbenennen.** In «Rubrik bearbeiten» (Kachel halten) steht unter den drei Reiternamen ein neues Feld **«Reiter der Online-Läden»**. Es gilt für alle Online-Läden dieser Rubrik. Standard bleibt «Bestellungen»; ein leeres Feld oder der Standardname setzt es zurück. Bei Abos gibt es das Feld nicht
- **Kein Umbruch mehr bei vier Reitern:** In Online-Läden bricht das Wort «Bestellungen» nicht mehr um (vorher stand «Bestellung» und darunter «en 1»). Die Schrift in der Leiste ist etwas kleiner (0,76 rem), jedes Wort steht in einer Zeile mit dem Zähler. Wird es zu eng, lässt sich die Leiste seitlich wischen, und ein angetippter Reiter rollt voll ins Bild
- Neu im Datenmodell: `bezeichnungBestellungen` an der Rubrik (nur gesetzt, wenn du einen eigenen Namen vergibst). Ein Gerät mit älterer Version zeigt weiter «Bestellungen»

Geprüft: Typprüfung, 214 Tests (neu: Standardname, Umbenennen mit Leerzeichen, andere Änderungen lassen ihn stehen, Zurücksetzen mit Standardnamen und leerem Feld), Browsertest bei 380 und 340 px Breite (vier Reiter in einer Zeile, nichts überlappt, Feld zeigt den Standard, Umbenennen auf «Aufträge» wirkt im Laden, leeres Feld stellt zurück, der angetippte Reiter liegt voll im Bild), Screenshots angesehen, alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy. Bei 340 px und deinen längeren Reiternamen (Verfügbar, Warenkorb, Sortiment) ist die Leiste vermutlich etwas breiter als das Fenster und lässt sich wischen. Auf einem Handy mit 412 px sollte alles ohne Wischen passen, das habe ich nicht gemessen.

## 0.37.1.2 – Farbquadrate ohne Rahmen (2026-12-03)

Art: Layout

- Die **Farbquadrate bei Rubrik und Läden haben keinen Rahmen mehr**, alle gleich. Sie sind 14 px gross und nur noch in der Kachelfarbe gefüllt
- Die **Farbkreise in der Auswahl** («Rubrik bearbeiten», Laden-Optionen, Kategorie) behalten ihren Rand (hell im dunklen Modus, dunkel im hellen), mit ihm erkennt man die gewählte Farbe

Geprüft: Typprüfung, 213 Tests, Browsertest in hellem und dunklem Modus (15 Quadrate in neun Farbtönen: alle ohne Rahmen und 14 px gross, Farbkreise weiter gerahmt), Screenshot angesehen, alle bisherigen Browsertests der normalen App.
Nicht geprüft: Echtes Handy.

## 0.37.1.1 – Fehler: Farbquadrate und Farbkreise unterschiedlich gerahmt (2026-12-03)

Art: Fehlerbehebung

- **Fehler:** Seit 0.37.1.0 hatten bei den Läden einige Farbquadrate einen weissen Rand, andere keinen (im dunklen Modus bei Gelb, Grün und Türkis). Die Ursache lag bei mir: Ich hatte als Rand die Textfarbe der Kachel genommen. Die ist auf hellen Farben dunkel und auf dunklen hell, also verschwand der Rand dort im dunklen Hintergrund. Dasselbe galt für die Farbkreise in der Auswahl
- **Behebung:** Der Rand hat eine eigene Farbe: im dunklen Modus immer hell, im hellen immer dunkel, im Ton der jeweiligen Farbe. So sehen alle Quadrate und Farbkreise gleich gerahmt aus

Geprüft: Typprüfung, 213 Tests (neu: Rand ist in beiden Modi für alle Farbtöne gleich hell oder dunkel), Browsertest in hellem und dunklem Modus (15 Farbkreise und 14 Läden-Quadrate mit acht Farbtönen, gemessene Randhelligkeit überall gleich), Screenshot angesehen, alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy.

## 0.37.1.0 – Farben: Stufe 4 statt matt oder grell (2026-12-03)

Art: Regeländerung

- **Alle Kachelfarben sind kräftiger als vorher, aber weniger grell als die kräftigen Einzelfarben.** Gewählt wurde die Stufe 4 aus der Vorschau von Wänu. Hell: Sättigung 86 %, Helligkeit 62 %. Dunkel: Sättigung 66 %, Helligkeit 43 %. Vorher (matt): hell 62/83, dunkel 42/25
- **Das gilt überall, wo diese Farben vorkommen:** Kacheln, Farbauswahl, die kleinen Farbquadrate bei Rubrik und Laden, und die Kategorien im Auswahlfenster
- **Die Textfarbe passt sich dem Hintergrund an:** Auf hellen Farben (Gelb, Grün, Türkis) steht dunkler Text, auf dunklen (Blau, Violett im dunklen Modus) heller. Name, Symbol und Zähler haben auf allen Kacheln mindestens 4,2 zu 1 Kontrast (gemessen für jeden Farbton in hell und dunkel; Namen sind gross und fett, dafür verlangt WCAG 3 zu 1). Knapp ist es bei Orange im dunklen Modus (4,2) und bei Königsblau im hellen (4,7)
- **Die drei kräftigen Einzelfarben aus 0.36.0.0 (Orange, Gelb, Königsblau kräftig) gibt es nicht mehr in der Auswahl.** Sie wären jetzt überflüssig und wirkten grell. Hat eine Rubrik oder ein Laden eine davon gespeichert, bleibt sie gültig und zeigt den normalen Ton (Farbton + 360 ist derselbe Ton), dazu steht sie als «Bisherige Farbe» in der Auswahl
- Neu im Code: `farben.ts` berechnet die Textfarbe, `thema.svelte.ts` merkt sich, ob dunkel gerade dargestellt wird, und der Test `farben.test.ts` prüft Kontrast und dass die Zahlen in `app.css` zur Stufe passen

Geprüft: Typprüfung, 212 Tests (neu: Kontrast für alle Farbtöne in hell und dunkel, Textfarbe passend zur Helligkeit, Farbton über 360, CSS-Zahlen stimmen mit der Stufe überein), Browsertest in hellem und dunklem Modus mit neun Farbtönen auf den Kacheln (Kontrast gemessen), Screenshots angesehen, alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy (Farben auf dem Display können abweichen). Wie die Kategorien im Auswahlfenster mit der neuen Stufe aussehen (nur der Code und die Browsertests, nicht angeschaut). Die Stufe 4 hat bei Cyan im hellen Modus einen sehr hellen Ton, der dir vielleicht noch zu grell ist.

## 0.37.0.0 – Neue Farben für alle (2026-12-03)

Art: Neue Funktion (Freischaltung)

- **Die erweiterte Farbauswahl ist in der normalen App sichtbar** (`FARBEN_SICHTBAR = true`): 15 Farben und die drei kräftigen (Orange, Gelb und Königsblau kräftig) für Rubriken und Läden, 15 Farben für Kategorien. Vorher gab es 9
- **Rubriken: jede Farbe nur einmal.** In «Rubrik bearbeiten» sind Farben, die eine andere Rubrik hat, ausgegraut, und die App meldet es auch beim Speichern. Eine neue Rubrik nimmt die erste freie Farbe, wenn die der Vorlage vergeben ist. Läden und Kategorien dürfen Farben mehrfach nehmen
- **Bestehende Rubriken behalten ihre Farbe.** Eine Farbe, die es in der Auswahl nicht mehr gibt (zum Beispiel das frühere Grün bei ToDo), erscheint als «Bisherige Farbe», gewählt und weiter speicherbar
- **Das gilt für alle Geräte mit dieser Version.** Auf einem Gerät mit einer älteren Version erscheint eine kräftige Farbe als die normale Farbe desselben Tons. Es geht nichts kaputt
- Die Unit-Tests der Sperre rufen sie jetzt ausdrücklich auf oder ab, statt sich auf die Vorgabe zu verlassen. In db.test.ts ist die Testfarbe von Shoppen jetzt Karmin statt Grün, weil Grün bei ToDo vergeben ist

Geprüft: Typprüfung, 207 Tests, alle Browsertests der normalen App (Auswahl mit 18 Farben, Sperre, «Bisherige Farbe», kräftige Farben, Laden-Optionen mit 19 Schaltflächen) und der Testversion.
Nicht geprüft: Echtes Handy. Ob eine deiner Rubriken in der normalen App schon eine doppelte Farbe hat: Sie bleibt, und erst beim nächsten Ändern greift die Sperre.

## 0.36.1.0 – Farbquadrat bei der Rubrik, Läden in den Farben der Kacheln (2026-12-03)

Art: Regeländerung

- **Titelzeile einer Rubrik** (zum Beispiel «Shoppen»): Vor dem Namen steht jetzt ein Farbquadrat in der Farbe der Rubrik. Dasselbe gilt für die Rubrik «Abos»
- **Die Farbquadrate bei den Läden** (Ladenliste und Titelzeile des Ladens) haben jetzt **dieselben Farben wie die Kacheln und die Farbauswahl**: Füllung in der Kachelfarbe (hell pastellig, dunkel gedämpft) mit einem Rand in der Symbolfarbe. Vorher waren es satte Mitteltöne, die nicht zu den Kacheln passten
- **Läden: dieselbe Auswahl wie die Rubriken.** In der Testversion stehen in den Laden-Optionen auch die drei kräftigen Farben (Orange, Gelb, Königsblau kräftig) zur Auswahl. In der normalen App bleibt es bei den bisherigen 9 Farben
- Kategorien behalten ihre Punkte und Farben wie bisher

Geprüft: Typprüfung, 207 Tests, Browsertest in hellem und dunklem Modus (Quadrat bei «Shoppen» hat genau die Farbe der Kachel, Läden-Quadrate stimmen mit Kacheln gleichen Farbtons überein, Screenshot angesehen), Laden-Optionen in der Testversion (19 Schaltflächen, «Orange kräftig» gibt ein kräftig oranges Quadrat) und in der normalen App (10), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy. Ein Laden mit einer kräftigen Farbe in der Ladenliste auf einem kleinen Quadrat (der Kontrast zum dunklen Hintergrund ist dort gut, nur auf dem Screenshot gesehen).

## 0.36.0.1 – Einstellungen: Probe in den Grössenzeilen (2026-12-03)

Art: Layout

- In **Einstellungen → Darstellung → Schriftgrösse** zeigt jede der drei Zeilen (klein, mittel, gross) eine **Probe**: «Shoppen» in der Kachel-Schrift, «Migros» in der Läden-Schrift und «Notiz» in der Notiz-Schrift, jeweils in genau der Grösse dieser Stufe. Mit «−» und «+» wird die Probe sofort grösser oder kleiner, und wenn du oben eine andere Schrift wählst, ändert sie sich ebenfalls sofort. Vorher war das Fenster über der App und du musstest es schliessen, um die Wirkung zu sehen
- Die Probe nimmt die Grösse der Schrift in der App (Kachelname 1,45 rem, Ladenname 1 rem, Notiz 0,85 rem, mal Faktor der Stufe). Auf der echten Kachel kann der Name kleiner sein, wenn ein anderer Rubrikname sehr lang ist, weil dort alle Namen gleich gross sein müssen

Geprüft: Typprüfung, 207 Tests, Browsertest (Proben in den gewählten Schriften, wachsen von klein über mittel bis gross, «+» ändert nur die Probe dieser Stufe, Schriftwechsel wirkt sofort, Screenshot angesehen), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy.

## 0.36.0.0 – Kräftige Farben für Rubriken (Testversion) (2026-12-03)

Art: Neue Funktion (nur in der Testversion sichtbar, Schalter `FARBEN_SICHTBAR`)

- **Drei kräftige Farben** am Ende der Farbauswahl in «Rubrik bearbeiten»: **Orange kräftig**, **Gelb kräftig**, **Königsblau kräftig**. Die normalen Farben sind für alle gleich pastellig (hell) oder gedämpft (dunkel). Eine kräftige Farbe bringt eigene Sättigung, Helligkeit und Textfarben mit und sieht in hellem und dunklem Modus gleich aus
- Der Kachelname, das Symbol und der Zähler haben auf den kräftigen Kacheln ihre eigene Farbe (auf Orange und Gelb dunkel, auf Königsblau weiss). Der Kontrast liegt bei mindestens 5,6 zu 1 (Orange: Name 6,2, Zähler 5,6; Gelb: 11,8 und 10,2; Königsblau: 7,8 und 6,7)
- Die Farbsperre gilt auch für sie: Hat eine Rubrik «Orange kräftig», ist es für die anderen gesperrt. «Orange» (pastellig) und «Orange kräftig» sind zwei verschiedene Farben
- Nur für Rubriken. Läden und Kategorien haben weiter die 15 normalen Farben
- Gespeichert wird der Farbton plus 360 (385, 420, 585). Ein älteres Gerät ohne diese Version zeigt dort die normale Farbe, nichts geht kaputt

Geprüft: Typprüfung, 207 Tests (neu: kräftige Farben, Stil, nicht im Angebot der normalen App, Speichern und Sperre), Browsertest in der Testversion in hellem und dunklem Modus (18 Farben in der Auswahl, drei Rubriken kräftig gefärbt, Kontrast gemessen, Sperre, bleibt nach Neuladen, Screenshots angesehen) und in der normalen App (9 Farben), alle bisherigen Browsertests.
Nicht geprüft: Echtes Handy (Farben auf dem Display können abweichen). Kräftige Farben bei Läden und Kategorien gibt es nicht. Die Hellblau- und Grüntöne bleiben pastellig.

## 0.35.1.1 – Fehler: «Unbekannte Farbe» beim Speichern einer Rubrik (2026-12-03)

Art: Fehlerbehebung

- **Fehler:** In der Testversion liess sich eine Rubrik nicht mehr speichern, wenn sie eine Farbe hatte, die es in der Auswahl nicht mehr gibt (Meldung «Unbekannte Farbe.»). Das betraf Farben, die du mit 0.35.0.0 gewählt hast (Lindgrün, Frischgrün), nachdem 0.35.1.0 sie aus der Auswahl genommen hatte. Ich hatte die Prüfung an die jeweilige Liste gebunden und nicht bedacht, dass gespeicherte Werte älterer Versionen gültig bleiben müssen
- **Behebung:** Jeder Farbton von 0 bis 360 gilt als gültig, bei Rubriken und bei Läden. Die Farbe bleibt erhalten, in «Rubrik bearbeiten» steht sie als «Bisherige Farbe». Die Farbsperre bleibt unverändert
- Kategorien prüften schon so und waren nicht betroffen

Geprüft: Typprüfung, 205 Tests (neu: Rubrik und Laden mit einer Farbe, die nicht mehr in der Auswahl steht, speichern weiter), Browsertest in der Testversion (Frischgrün 120 direkt in die Datenbank geschrieben, «Bisherige Farbe» gewählt, Name ändern, schliesst ohne Fehler, Farbe bleibt), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy.

## 0.35.1.0 – Farbauswahl: 15 Farben mit Königsblau, ein Grün (Testversion) (2026-12-03)

Art: Regeländerung (nur in der Testversion sichtbar)

- Die erweiterte Auswahl hat jetzt **15 Farben** statt 18: **Lindgrün, Frischgrün und Grün sind weg**, **Smaragd bleibt** (dazu Olive als Gelbgrün). **Marine ist durch Königsblau ersetzt** (Farbton 225, Marine lag fast gleich). Orange und Gelb gab es schon
- Hat eine Rubrik, ein Laden oder eine Kategorie eine Farbe, die in der Auswahl fehlt (zum Beispiel das frühere Grün bei ToDo), bleibt sie erhalten und erscheint in «Rubrik bearbeiten» und in den Laden-Optionen als zusätzliche Farbe «Bisherige Farbe», gewählt und wählbar. Das frühere Grün bleibt gültig und wird nicht abgelehnt
- Die Farbsperre für Rubriken meldet nur noch Farben, die in der Auswahl stehen. Eine Farbe, die nicht mehr angeboten wird, hat nur die Rubrik, die sie schon hat

Geprüft: Typprüfung, 204 Tests (Farbtests angepasst: 15 Farben, Lindgrün und Frischgrün weg, Königsblau da, die bisherigen 9 inklusive Grün bleiben gültig), Browsertest in der Testversion (15 Farben, «Bisherige Farbe» bei ToDo, Königsblau und Smaragd da, Lindgrün, Frischgrün und Grün weg) und in der normalen App (9 Farben), Screenshot angesehen, alle bisherigen Browsertests.
Nicht geprüft: Echtes Handy. Orange, Gelb und Königsblau in kräftigerem Ton: Alle Kacheln haben eine gemeinsame Sättigung und Helligkeit (hell: pastellig, dunkel: gedämpft). Ein kräftiges Orange oder Gelb gibt es damit nicht.

## 0.35.0.1 – Einstellungen: eigener Reiter «Darstellung» (2026-12-03)

Art: Layout

- Neuer Reiter **«Darstellung»** in den Einstellungen (zweiter Reiter nach «Allgemein»). Dort stehen jetzt: Hell oder dunkel, Akzentfarbe, Begrüssung mit Butler, die drei Schriften (Kacheln, Läden, Notiz) und die Schriftgrösse klein, mittel, gross
- «Allgemein» enthält nur noch den Namen und die Daten (Sicherung herunterladen und einspielen)
- Die Reiterleiste hat jetzt sieben Reiter und lässt sich seitlich wischen
- Die Browsertests smoke5, smoke15 und smoke35 sind an die neue Aufteilung angepasst

Geprüft: Typprüfung, 204 Tests, alle Browsertests der normalen App.
Nicht geprüft: Echtes Handy.

## 0.35.0.0 – 18 Farben, jede Farbe nur einmal pro Rubrik (Testversion) (2026-12-03)

Art: Neue Funktion (nur in der Testversion sichtbar, Schalter `FARBEN_SICHTBAR` in `src/lib/variante.ts`)

- **18 statt 9 Farben** für Rubriken, Läden und Kategorien, geordnet nach dem Farbkreis: Rot, Orange, Messing, Gelb, Olive, Lindgrün, Frischgrün, Smaragd, Grün, Türkis, Himmelblau, Blau, Marine, Indigo, Violett, Magenta, Rosa, Karmin. Die bisherigen 9 sind alle dabei, bestehende Rubriken, Läden und Kategorien behalten ihre Farbe
- **Rubriken: jede Farbe nur einmal.** In «Rubrik bearbeiten» sind Farben, die eine andere Rubrik schon hat, ausgegraut und nicht wählbar (der Name der Rubrik steht im Namen der Schaltfläche, für Vorlesehilfen). Die eigene Farbe bleibt wählbar. Auch die App prüft es beim Speichern und meldet «Diese Farbe hat schon «Name».»
- **Neue Rubrik:** Ist die Farbe der Vorlage schon vergeben, bekommt die neue Rubrik die erste freie Farbe des Farbkreises
- **Läden und Kategorien** dürfen Farben beliebig mehrfach nehmen
- Bestehende doppelte Farben werden nicht angetastet, die Sperre greift erst beim nächsten Ändern
- In der normalen App ändert sich nichts: 9 Farben, keine Sperre

Geprüft: Typprüfung, 204 Tests (neu: 18 eindeutige Farben und die bisherigen 9 dabei, Sperre mit eigener Farbe, frei gewordener Farbe und neuer Rubrik, ohne Sperre wie bisher, Läden und Kategorien mit gleicher Farbe), Browsertest in der Testversion (18 Farben, zwei gesperrt, Meldung nennt die Rubrik, Indigo wählen, danach in der anderen Rubrik gesperrt, frei gewordene Farbe wählbar) und in der normalen App (9 Farben, keine gesperrt), Screenshots hell und dunkel angesehen, alle bisherigen Browsertests.
Nicht geprüft: Echtes Handy. Ob alle Farben im Kategorienfenster gut aussehen (nur Rubrik bearbeiten angeschaut). Die vier Grüntöne (Lindgrün, Frischgrün, Smaragd, Grün) liegen nah beisammen und sind bei Kacheln schwer auseinanderzuhalten. Das Gelb ist hell vor weissem Grund.

## 0.34.0.1 – Schriftgrösse heisst klein, mittel, gross (2026-12-03)

Art: Text

- Die drei Stufen des AAA-Knopfs heissen jetzt **klein, mittel, gross** (vorher normal, gross, sehr gross). Das gilt für die Meldung beim Antippen, die Beschriftung des Knopfs und für die Einstellungen («Schriftgrösse: klein, mittel, gross»). Die Werte bleiben: 90, 100 und 110 %
- Die Browsertests smoke13 und smoke35 sind an die neuen Namen angepasst. In smoke13 war zudem eine Erwartung veraltet: Seit 0.32.0.0 sind alle Kachelnamen gleich gross, bestimmt vom längsten Wort

Geprüft: Typprüfung, 201 Tests, alle Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy.

## 0.34.0.0 – Schriften und Schriftgrössen global in den Einstellungen (2026-12-03)

Art: Neue Funktion (ersetzt die Schrift pro Rubrik und pro Laden aus 0.32.0.0)

- **Einstellungen → Allgemein → «Schrift»:** drei Auswahlen für die ganze App, je mit denselben fünf Schriften: **Kacheln (Rubriken)** (Kacheln und Titelzeile der Rubrik), **Läden** (Ladenliste und Titelzeile des Ladens) und **Notiz** (Notiztext in der Artikelzeile, in der Laufschrift und in den Notizfeldern)
- **Neue Schriftenauswahl, deutlich verschieden:** Manrope (Standard), Bebas Neue, Roboto Slab, Space Mono, Caveat. Outfit, Space Grotesk und Sora aus 0.32.0.0 sind weg, sie sahen zu ähnlich aus. Gespeicherte Werte dieser drei fallen auf Manrope zurück
- **Grösse pro Stufe des AAA-Knopfs:** «Grösse pro Stufe» zeigt A normal, A gross und A sehr gross mit je einem Wert in Prozent und «−» / «+» in 5-%-Schritten (70 bis 160 %). Vorgaben wie bisher: 90, 100, 110 %. Tippen auf «−», «+» oder den Namen der Stufe schaltet diese Stufe ein, du siehst die Wirkung sofort. «Grössen zurücksetzen» stellt 90/100/110 wieder her
- Die Auswahl pro Rubrik und pro Laden fällt weg. Die Felder aus 0.32.0.0 bleiben unsichtbar in den Daten und werden ignoriert, die bisherige Wahl (zum Beispiel Bebas Neue bei «ABOS») gilt nicht mehr
- Die Einstellungen gelten pro Gerät und gehen nicht in den Abgleich (wie AAA und die anderen Anzeige-Schalter). Alles auf Standard zurücksetzen setzt auch Schriften und Grössen zurück
- Die Schriftdateien (nur Latein) wiegen zusammen rund 125 KB

Geprüft: Typprüfung, 201 Tests (neu: Standardwerte, gültige und ungültige Schriften und Faktoren, Runden auf 5 %, Schrift-Variablen), Browsertest (drei Auswahlen mit fünf Schriften, Wirkung auf Kacheln, Läden, Titelzeilen, Faktor sofort angewendet, Zurücksetzen, bleibt nach dem Neuladen, Kachelnamen gleich gross, Screenshots angesehen), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy. Notiztext in Caveat und Space Mono in der Artikelzeile nur über die Schrift-Variable, nicht als Screenshot mit sichtbarer Notiz. Aussehen aller Schriften im dunklen Modus und bei 160 %.

## 0.33.0.0 – Einheit an Ort und Stelle anlegen (2026-12-03)

Art: Neue Funktion

- In der Einheiten-Auswahl steht ganz unten **«+ Neue Einheit …»**. Ein Tipp öffnet unter dem Feld ein Namensfeld, «Ergänzen» (oder Enter) legt die Einheit an und wählt sie gleich aus. «Abbrechen» lässt die bisherige Auswahl stehen
- Gilt in «Neuer Artikel», im Artikelblatt (Detail), in der Schnell-Anzahl und im Scan-Fenster für bekannte Artikel. Nicht in den Preisfenstern und im Preisrechner: Dort braucht der Vergleich Einheiten mit Umrechnung
- Es gelten dieselben Regeln wie in den Einstellungen: Der Name wird mit grossem Anfangsbuchstaben gespeichert, einen vorhandenen Namen meldet die App
- Die vier Felder teilen sich eine Komponente (`EinheitWahl.svelte`)

Geprüft: Typprüfung, 197 Tests, Browsertest in «Neuer Artikel» (letzter Eintrag, Auswahl springt zurück, Fokus im Namensfeld, vorhandener Name wird gemeldet, neu mit Enter, die Einheit ist gewählt und liegt einmal in der Datenbank, das Fenster bleibt offen, Abbrechen; Screenshot angesehen), alle bisherigen Browsertests der normalen App und der Testversion.
Nicht geprüft: Echtes Handy (die Auswahlliste des Handys ist ein eigenes Element, ihr Aussehen kann ich nicht sehen). Die drei anderen Fenster (Artikelblatt, Schnell-Anzahl, Scan) sind nur durch den gemeinsamen Code und die bestehenden Browsertests abgedeckt, nicht je einzeln mit der neuen Auswahl durchgespielt.

## 0.32.1.0 – «hinzufügen» auch beim Suchen im Laden (2026-12-03)

Art: Regeländerung

- Die Lupe in einem Laden bot bisher nie «+ hinzufügen» an, die Suche überall dagegen immer. Das wirkte unregelmässig. Jetzt steht auch im Laden «Name» hinzufügen, wenn es den Namen in dieser Liste noch nicht gibt: ohne Treffer unter der Meldung, mit Treffern unter der Trefferliste. Ein Tipp öffnet «Neuer Artikel» mit dem Namen vorausgefüllt
- Bei genau vorhandenem Namen und bei leerem Suchfeld erscheint die Zeile nicht
- Das ändert eine frühere Entscheidung (0.4.0.0: «Die Lupe im Laden filtert nur diese Liste»). Der Browsertest smoke4 verlangte das Gegenteil und ist angepasst

Geprüft: Typprüfung, 197 Tests, Browsertest (ohne Treffer, vorbelegter Name, genau vorhandener Name, Teilname mit Treffern, leeres Feld) und alle bisherigen Browsertests der normalen App.
Nicht geprüft: Echtes Handy mit Tastatur. Ob der Name auch dann angeboten wird, wenn der Artikel in einem anderen Laden schon existiert: Er wird angeboten, das Fenster «Neuer Artikel» schlägt den vorhandenen Artikel dann selbst vor, das habe ich hier nicht eigens geprüft.

## 0.32.0.0 – Schriften für Rubriken und Läden, einheitliche Kachelgrösse (2026-12-03)

Art: Neue Funktion

- **Schrift wählen** bei Rubriken («Rubrik bearbeiten») und Läden/Listen (halten): Manrope, Outfit, Space Grotesk, Sora und Bebas Neue. Die Schrift gilt für den Namen auf der Kachel, in der Ladenliste und in den Titelzeilen. Die Auswahl zeigt jeden Namen in seiner Schrift
- **Neuer Standard ist Manrope** statt Fraunces. Bestehende Rubriken und Läden sehen deshalb nach dem Update anders aus, bis du eine Schrift wählst. «Max Butler» oben und die Begrüssung bleiben in Fraunces
- **Die Kachelnamen sind jetzt gleich gross:** Alle nehmen die kleinste Grösse, die für das längste Wort nötig ist (vorher schrumpfte nur der lange Name). Untergrenze weiter 14 px
- Die Schriften liegen in der App (nur die lateinische Teilmenge, rund 100 KB zusätzlich) und gehen mit dem Abgleich mit. Ein Gerät mit einer älteren Version zeigt die Standardschrift

Geprüft: Typprüfung, 197 Tests (neu: Schrift speichern, Unbekanntes ablehnen, Name ändern lässt die Schrift), Browsertest (alle Kachelnamen gleich gross, vier Schriften auf den Kacheln geladen, kein Name ragt über den Rand, Laden in Outfit, Screenshot angesehen), alle bisherigen Browsertests der normalen App und der Testversion. smoke29 war veraltet (verlangte noch das Kreuz in den Einstellungen) und ist angepasst.
Nicht geprüft: Echtes Handy. Aussehen jeder Schrift in jeder Kachelgrösse und im hellen und dunklen Modus (nur ein Screenshot hell mit vier Schriften angesehen). Wie die Schriften bei sehr langen Namen aussehen.

## 0.31.0.0 – Listen verschieben, Rüstliste, Reiter umbenennen (2026-12-03)

Art: Neue Funktion

- **Liste in eine andere Rubrik verschieben:** Laden/Liste halten, dann «In andere Rubrik verschieben …». Zur Auswahl stehen alle Rubriken ausser der eigenen und «Abos». Status, Anzahl, Einheit und Preise ziehen mit, Bestellungen eines Online-Ladens auch. Mit «Rückgängig» im Hinweis geht alles zurück
  - Artikel, die in der alten Rubrik nur in dieser Liste standen, verschwinden dort. Artikel, die dort noch in einer anderen Liste stehen, bleiben mit ihrem Status
  - Steht der Artikel in der Zielrubrik schon über eine andere Liste, behält er dort seinen Status
  - Heisst in der Zielrubrik schon eine Liste gleich, wird das Verschieben abgelehnt. Die Liste landet unten und nicht angeheftet
- **Neue Vorlage «Rüstliste»:** Reiter Rüsten, Bereit, Erledigt
- **Rubrik bearbeiten:** Die drei Reiterwörter lassen sich jetzt ändern (nicht bei Abos)
- Der leere Mittelreiter sagt «Nichts unter «Reitername».» statt immer «Noch nichts im Warenkorb.»

Geprüft: Typprüfung, 196 Tests (neu: Verschieben mit Status, Anzahl, Einheit, Preis, angeheftet und Rückgängig; Kette ToDo → Lager → Reisen → Shoppen; Ablehnung bei Abos, gleichem Namen, unbekannter Rubrik; Zielzeile bleibt; Reiterwörter und Vorlage), Browsertest (Verschieben, Rückgängig, Reiter der Rüstliste, geänderter Reiter «Im Auto»), alle bisherigen Browsertests.
Nicht geprüft: Echtes Handy. Das Mitziehen der Bestellungen eines Online-Ladens und Lager-Listen mit Bestand sind weder per Test noch im Browser geprüft.

## 0.30.1.1 – Einstellungen: Häkchen statt Kreuz (2026-12-03)

Art: Layout

- Das Einstellungsfenster schliesst jetzt wie alle anderen Fenster mit dem Häkchen statt dem Kreuz. Die Schalter dort speichern ohnehin sofort

Geprüft: Typprüfung, Browsertest (Häkchen im Einstellungsfenster, Reiter überlappen nicht).
Nicht geprüft: Echtes Handy.

## 0.30.1.0 – «Zur Kasse» nur noch beim Shoppen (2026-12-03)

Art: Regeländerung

- Der Knopf unter dem mittleren Reiter hiess überall «Zur Kasse: alle N abhaken». Das passt nur zum Einkauf. Bei Reisen, ToDo, Lager und anderen Rubriken heisst er jetzt «Alle N abhaken»; beim Shoppen bleibt «Zur Kasse»
- Die leere Klammer «1 ( )» in der Mengenzeile bleibt: Sie zeigt, dass für den Artikel noch keine Einheit gewählt ist

Geprüft: Typprüfung, 193 Tests, Browsertests: Reisen (Ferien Inland, «Alle 1 abhaken») und Shoppen (smoke17, «Zur Kasse: alle 1 abhaken · CHF 5.50»).
Nicht geprüft: Echtes Handy. Ein eigenes Wort für Reisen (z. B. «ins Auto geladen») gibt es noch nicht.

## 0.30.0.1 – Einstellungen: Reiter scrollbar (2026-12-03)

Art: Layout

- Die Reiterleiste in den Einstellungen (Allgemein, Läden, Artikel, Einheiten, Knöpfe, Abgleich) überlappte auf schmalen Handys. Sie lässt sich jetzt seitlich wischen, jeder Reiter hat genug Platz, der gewählte wird ins Bild gerollt

Geprüft: Typprüfung, Browsertest bei 360 px Breite (keine Überlappung, Leiste scrollbar, Scrollen zum gewählten Reiter, Screenshot kontrolliert).
Nicht geprüft: Echtes Handy (Chrome Android).

## 0.30.0.0 – Strichcode-Scanner für alle (2026-12-03)

Art: Neue Funktion (Freischaltung)

- **Der Strichcode-Scanner ist in der normalen App sichtbar:** Scan-Symbol neben dem «+» in jedem Laden. Funktion wie in der Testversion (0.29.1.0): Strichcodes und QR-Codes lesen, bekannte Artikel sofort erkennen, unbekannte aus den freien Katalogen vorbefüllen oder Namen und Foto selbst erfassen
- Auf dem Handy mit Chrome an einer Milchflasche getestet: Nummer richtig gelesen, Name, Menge und Bild aus dem Katalog
- Die Kamera braucht in Chrome einmalig die Erlaubnis für `waenu.github.io`. Ohne Kamera lässt sich die Nummer von Hand eintippen
- Produkte, die kein Katalog kennt (Haushalt, Baumarkt), erfasst du einmal mit Name und Foto. Ab dem zweiten Scan sind sie bekannt

Geprüft: Typprüfung, 193 Tests, alle Browsertests der normalen App (smoke27: Scan-Symbol da) und der Testversion (smoke31), dazu der Handytest mit der Milch.
Nicht geprüft: Scannen im Laden unterwegs, die Trefferquote bei Schweizer Haushalts- und Baumarktware (die freien Kataloge kennen sie meist nicht).

## 0.29.1.0 – Scanner liest zuverlässiger, Katalog-Diagnose (2026-12-03)

Art: Fehlerbehebung. Weiter nur in der Testversion.

- **Fehllesung behoben:** Ein Test an der Heidi-Milch (Code `7610200390998` auf der Flasche) las die App als `500904390998`, ein 12-stelliger UPC-Code mit denselben letzten sechs Ziffern. Damit fand kein Katalog das Produkt. Der Scanner hört jetzt nur noch auf EAN-13, EAN-8, Code 128/39 und QR (UPC-A/E fehlen, ein UPC-A wird als EAN-13 mit führender 0 gelesen)
- **Prüfziffer:** EAN-Lesungen zählen nur, wenn die Prüfziffer stimmt
- **Zwei gleiche Lesungen hintereinander:** Eine Nummer gilt erst, wenn zwei aufeinanderfolgende Kamerabilder sie gleich ergeben. So gehen einzelne Fehllesungen nicht durch
- **Die gelesene Nummer steht im Scan-Fenster** («Gelesen: …»), damit du sie mit der Packung vergleichen kannst
- **Katalog:** Bei 12 Ziffern wird auch mit vorangestellter 0 gefragt, bei 13 Ziffern mit führender 0 auch ohne sie
- **Klare Meldungen:** «Nicht im Katalog» (kein Katalog kennt es) gegen «Katalog nicht erreichbar» (Netzfehler oder gesperrt). Unter dem Status steht, wie jeder Katalog geantwortet hat. Dazu der Link «Nummer im Web suchen» (Google, neuer Tab)

Geprüft: Typprüfung, 193 Tests (neu: Prüfziffer der Milchflasche, Lesefilter, Formate ohne UPC, Schreibweisen der Nummer, Antwortarten «gefunden», «nicht gefunden» und «nicht erreichbar»), alle Browsertests der normalen App und der Testversion (smoke31 erweitert: Lesung mit falscher Prüfziffer wird ignoriert, gelesene Nummer sichtbar, Diagnosezeile, Web-Link, Netzfehler).
Nicht geprüft: die echte Kamera mit der Heidi-Milch (ob jetzt `7610200390998` gelesen wird), die echten Kataloge (Erreichbarkeit und Trefferquote), Fehllesungen bei anderem Licht oder Winkel.

## 0.29.0.0 – Strichcode-Scanner (2026-12-03)

Art: Neue Funktion. **Zuerst nur in der Testversion sichtbar** (`SCANNER_SICHTBAR` in `src/lib/variante.ts`). Nur für das Handy gedacht.

- **Scan-Symbol neben dem «+»** in jedem Laden. Es öffnet die Kamera und liest Strichcodes (EAN, UPC, Code 128/39) und QR-Codes. Die Erkennung macht Chrome auf Android selbst. Darunter lässt sich die Nummer von Hand eintippen (mit Prüfziffer-Kontrolle bei EAN)
- **Kennt die App den Code** (sie hat ihn früher einem Artikel zugeordnet): Der Artikel öffnet sich sofort mit seinem Foto. Es bleiben Anzahl und Einheit (vorgeschlagen sind die letzten Werte). Das Häkchen setzt ihn auf die Liste dieses Ladens, auch wenn er in dieser Rubrik oder diesem Laden noch nicht stand oder schon abgehakt war. «Nicht auf die Liste setzen» verwirft
- **Kennt sie ihn nicht:** «Neuer Artikel» öffnet sich, die App fragt der Reihe nach Open Food Facts, Open Products Facts und Open Beauty Facts (frei, ohne Schlüssel). Bei einem Treffer sind **Name (mit Marke und Menge, z. B. «Dispersionsfarbe weiss Jumbo 2.5 l») und Produktbild** schon ausgefüllt. Als Kategorie wird die zuletzt benutzte vorgeschlagen, der Laden ist der aktuelle. Es bleiben Anzahl und Einheit
- **Kein Treffer:** Der Name bleibt leer, die App sagt es und bietet «Foto aufnehmen» an. Der Code wird mit dem Artikel gespeichert, beim nächsten Scan ist er bekannt
- **Nur die Nummer geht ins Netz**, an die Kataloge, sonst nichts. Der Katalog-Zugriff hat ein Zeitlimit von 6 Sekunden je Katalog, ohne Netz oder bei Fehlern gilt «nicht gefunden»
- Kamera gesperrt oder kein Detektor im Browser: eine verständliche Meldung, Eintippen bleibt möglich
- Das Foto bleibt wie alle Fotos auf dem Gerät (nicht im Abgleich). Die Strichcode-Nummern gehören zum Artikel und gehen über den Abgleich mit

Geprüft: Typprüfung, 185 Tests (neu: Prüfziffer, Normalisieren, Zuordnen und Umhängen, Katalog-Antworten mit Mengen, Reihenfolge und Fehlern, Zeitlimit, Bild laden, Artikel auf die Liste in einem anderen Laden und nach dem Abhaken), alle Browsertests der normalen App (kein Scan-Symbol dort, smoke27) und der Testversion (smoke31 mit künstlicher Kamera, nachgebautem Detektor und nachgebauten Katalogen: erster Scan mit Katalog, zweiter Scan, unbekannt mit Foto, Eintippen mit falscher Prüfziffer, Kamera gesperrt, kein Detektor).
Nicht geprüft: die echte Kamera und die Erkennung auf dem Handy (Licht, Schärfe, Chrome-Unterstützung), die echten Kataloge (Erreichbarkeit aus dem Browser, Trefferquote bei Schweizer und Baumarkt-Produkten, Bildzugriff), der Scan-Ablauf im Laden unterwegs.

## 0.28.0.0 – Einheiten verwalten, Häkchen in allen Fenstern (2026-12-02)

Art: Neue Funktion und Funktionsänderung

- **Einheiten verwalten:** Neuer Reiter «Einheiten» in den Einstellungen. Einheiten **umbenennen**, **ergänzen** und per **Halten und Ziehen selbst ordnen**. Umschalter **A–Z, Häufig, Eigene** wie bei den Läden. «keine» steht in allen Auswahllisten immer ganz oben, auch bei A–Z und Häufig
- **Neue Standardreihenfolge:** Stk, ml, cl, dl, l, m, g, kg, dann Dose, Packung, Tafel, Tube. In allen Auswahllisten (neuer Artikel, Artikelblatt, Anzahl, Preis und Packung, Preisrechner) gilt diese Reihenfolge
- **«cm» und «Zweige» fallen weg.** Einmalige Anpassung beim ersten Start: Mengen in cm werden in m umgerechnet (0.01 je cm), Artikel mit «Zweige» wechseln zu «keine». Auf dem zweiten Gerät kommt die Änderung über den Abgleich
- Messeinheiten (g, kg, ml, cl, dl, l, m, Stk) lassen sich umbenennen und ordnen, aber **nicht löschen**, weil der Preisvergleich mit ihnen rechnet. Eigene Einheiten lassen sich löschen: Artikel damit wechseln zu «keine». Die Schreibweise bleibt, wie sie eingegeben wird («l» und «L» sind zwei verschiedene Namen)
- **Häkchen statt Kreuz und kein Speichern-Knopf in allen Fenstern mit Eingaben:** Anzahl, Notiz, Preis und Packung, Laden bearbeiten, Rubrik bearbeiten, Kategorie bearbeiten, neuer Laden, neue Rubrik, Einheit. Sie speichern beim Schliessen automatisch. Ungültige Eingaben bleiben offen und melden den Fehler, mit «Ohne Speichern schliessen». Bei der Läden-Auswahl entfällt «Fertig»
- **Abos:** kein Preisrechner-Knopf mehr in der Kopfzeile
- Die Einheiten-Reihenfolge (Eigene, A–Z, Häufig) geht über den Abgleich mit

Geprüft: Typprüfung, 174 Tests (neu: Reihenfolge, A–Z, Häufig, Eigene, ergänzen, umbenennen, löschen, Anpassung von cm und Zweige inkl. Umrechnung, einmaliges Laufen), alle Browsertests der normalen App (smoke3 bis smoke25, smoke27, smoke29, smoke30) und der Testversion (smoke26, smoke28). Neu im Browser: Reiter, Reihenfolge nach dem Import mit alten Daten, A–Z, Häufig, Ergänzen, Umbenennen, Ziehen, Löschen, Auswahlliste, Häkchen und Speichern beim Schliessen in sieben Fenstern, Abos ohne Rechner. 
Nicht geprüft: Darstellung auf dem echten Handy, die Anpassung mit deinen echten Daten auf beiden Geräten (nur mit dem Importstand von rShopping), Ziehen mit dem Finger (nur Maus).

## 0.27.0.0 – Bestellungen und Abos für alle (2026-12-02)

Art: Neue Funktion (Freischaltung)

- **Online-Bestellungen und Abos sind in der normalen App sichtbar:** Reiter «Bestellungen» im Online-Laden und die Vorlage «Abos» für neue Rubriken. Funktion und Aussehen sind wie in der Testversion
- Die **Testversion** bleibt unter `/max-butler/test/` bestehen, für die nächsten neuen Funktionen. Die Schalter dafür sind in `src/lib/variante.ts`
- **Hinweis:** Die Testversion hat eigene Daten. Was dort eingetragen wurde (zum Beispiel Abos), ist in der normalen App nicht vorhanden und muss dort neu erfasst werden. Eine Sicherung aus der Testversion in die normale App einzuspielen würde alle Daten der normalen App ersetzen und ist dafür nicht gedacht

Geprüft: Typprüfung, 166 Tests, alle Browsertests der normalen App (smoke3 bis smoke25, smoke27 mit neuen Erwartungen: Reiter «Bestellungen» da, Vorlage «Abos» da, echte Datenbank, smoke29).
Nicht geprüft: Darstellung auf dem echten Handy, die Datenbank-Erweiterung auf einem echten Gerät mit deinen Daten (nur mit nachgebauten Daten: Upgrade von Version 2 auf 3 im Test).

## 0.26.1.0 – Häkchen statt «Fertig», Zurück-Pfeil neben Home, Wischen zum Start (2026-12-02)

Art: Funktions- und Layoutänderung

- **Häkchen statt Kreuz** oben rechts in den Fenstern, die automatisch speichern: «Neuer Artikel», Artikelblatt, «Bestellung» und «Abo». Das Häkchen zeigt, dass beim Schliessen gespeichert wird. Der Knopf «Fertig» ist überall weg. Fenster ohne Speichern (Einstellungen, Auswahllisten) behalten das Kreuz. Fehlt etwas Nötiges, bleibt das Fenster offen und nennt es, mit «Ohne Speichern schliessen»
- **Vorschlag antippen:** In «Neuer Artikel» ist ein Vorschlag, der schon auf der Liste steht, jetzt antippbar. Das Fenster schliesst, die Liste springt zum Artikel und markiert ihn, auch wenn alle Gruppen aufgeklappt sind
- **Kategorie wählen:** alle Gruppen sind beim Öffnen zugeklappt, nur die Gruppe der schon gewählten Kategorie steht offen
- **Zurück-Pfeil** steht jetzt in der zweiten Kopfzeile links neben dem Home-Knopf. Der Titel hat die ganze erste Zeile
- **Wischen:** Nach rechts wischen führt überall eine Ebene zurück, auch in der Läden-Liste (zum Startbildschirm) und in der Abos-Rubrik. Nach links wischen öffnet weiter einen Laden

Geprüft: Typprüfung, 166 Tests, alle Browsertests der normalen App (smoke3 bis smoke25, smoke27, neu smoke29) und der Testversion (smoke26, smoke28). Neu: Häkchen statt Kreuz, kein «Fertig», Pfeil neben Home mit der Position, anklickbarer Vorschlag mit Markierung und Scrollen, alle Gruppen zu. Fünf ältere Tests wurden ans neue Verhalten angepasst (Speichern beim Schliessen, Kategorien zuerst aufklappen, Wischen zum Start).
Nicht geprüft: Darstellung auf dem echten Handy, das Häkchen in den Schnell-Fenstern (Preis, Anzahl, Notiz, Priorität: dort gibt es weiter einen Speichern-Knopf).

## 0.26.0.0 – Online-Felder im neuen Artikel, automatisch speichern, Abos pro Monat (2026-12-02)

Art: Neue Funktion und Fehlerbehebung. Die Online-Funktionen sind weiter nur in der Testversion sichtbar.

- **Online-Läden, «Neuer Artikel»:** zusätzlich Anbieter, Adresse (URL), Bestelldatum (heute vorgeschlagen, frei änderbar), Betrag, Zahlungsart und Status. Sobald etwas davon ausgefüllt ist, entsteht mit dem Artikel auch die Bestellung, mit dem gewählten Datum. Fehlt der Anbieter, sagt das Fenster es. Ohne Bestellangaben entsteht nur der Artikel
- **Immer automatisch speichern:** «Neuer Artikel» (in allen Läden), «Bestellung» und «Abo» speichern beim Schliessen (Kreuz, daneben tippen, Escape). «Speichern» heisst jetzt «Fertig». Ein leeres Formular wird nicht gespeichert und schliesst ohne Meldung. Fehlt etwas Nötiges, bleibt das Fenster offen, nennt, was fehlt, und bietet «Ohne Speichern schliessen» an
- **Abos, «Liste pro Monat»:** saubere Liste aller Abos per Ende Monat mit Total. **Jährliche Abos pro rata** (ein Zwölftel). Ein Abo zählt ab dem Monat der Anlage bis vor seiner Löschung. Das ist eine eigene Rechnung, getrennt von der Abrechnung: In «Rechnung vergleichen» stehen jährliche Abos nur im Monat der Zahlung, so wie die Karte sie belastet. Ein Hinweis dort erklärt es
- **«Sonstiges» ganz unten** in allen Kategorielisten
- **Testversion mit rotem «TEST»-Band im Symbol**, damit sie auf dem Home-Screen von der normalen App zu unterscheiden ist
- **Fehler behoben (seit 0.25.0.0):** Eine neue Stilregel für Vorschläge in Bestellungen überschrieb die des Fensters «Neuer Artikel». Der Hinweis «Diesen Artikel gibt es schon» erschien dadurch schmal und zerhackt, auch in der normalen App. Behoben, der Name der neuen Regel ist jetzt eigen
- Die vier Reiter im Online-Laden ragen nicht mehr über den Rand

Geprüft: Typprüfung, 166 Tests (neu: Pro-rata-Liste inkl. Anlage und Löschung, Trennung von der Kartenabrechnung, Monate, «Sonstiges» zuletzt), alle Browsertests der normalen App (smoke3 bis smoke27, drei an das automatische Speichern angepasst: dort stand «Speichern gesperrt») und der Testversion (smoke26 und smoke28: Online-Felder, Bestellung mit Datum und Adresse, Fehlermeldungen beim Schliessen, leeres Formular, Reiter im Bild, «Sonstiges» unten, Abos pro rata).
Nicht geprüft: die Darstellung auf dem echten Handy, das Test-Symbol auf dem Home-Screen (nur das Manifest), «Bestellung beim Artikel» im Artikelblatt (die Bestellung steht im Reiter «Bestellungen»).

## 0.25.0.0 – Online-Bestellungen, Abos und Testversion (2026-12-02)

Art: Neue Funktion. **Zuerst nur in der Testversion sichtbar**, die normale App bleibt unverändert.

- **Testversion** unter `/max-butler/test/` (eigene Adresse, eigene Datenbank `max-butler-test`, kein Abgleich, roter Hinweis «TESTVERSION»). Sie lässt sich separat installieren. Mit «Sicherung herunterladen» in der normalen App und «Sicherung einspielen» in der Testversion kommen die echten Daten zum Ausprobieren dazu. Die echten Daten bleiben dabei unberührt
- **Bestellungen** im Laden «Online …»: neuer Reiter «Bestellungen». Pro Bestellung Anbieter (grosse Auswahl, immer nur einer, Temu, Amazon, Brack, Digitec, Galaxus, eigene ergänzbar), Datum (heute vorgeschlagen), Betrag in CHF, Zahlungsart (Twint, Debit, Kreditkarte, Rechnung, eigene ergänzbar), Status und beliebig viele Positionen mit Text oder Artikel aus der Artikelliste und der Adresse (URL) der Seite. Nicht erhaltene Bestellungen sind **rot**, der Reiter zeigt ihre Zahl in Rot. «Erhalten» macht verknüpfte Artikel zu «vorhanden»
- **Monatsübersicht:** je Monat und Zahlungsart die Summe aus Bestellungen und Abos, ein Feld «Betrag laut Rechnung» mit Differenz und das Kästchen «Rechnung geprüft» (zum Vergleich mit der Rechnung per Post)
- **Abos** als eigene Rubrik (Vorlage «Abos»): Name, Betrag, monatlich oder jährlich (mit Monat), Tag, Zahlungsart und das Kästchen «wird automatisch bezahlt». Von Hand bezahlte Abos werden rot, sobald sie fällig sind, bis du «Bezahlt» tippst. Summen pro Monat und pro Jahr (jährliche geteilt durch 12). Ein neues Abo ist nicht gleich rot
- Alles nur in CHF, so wie es abgebucht wird. Gespeichert wird nur der Name der Zahlungsart, nie Kartennummern oder IBAN
- Neue Tabellen (Datenbank Version 3): Anbieter, Zahlungsarten, Abos. Die Datenbank der normalen App wird beim nächsten Start erweitert, vorhandene Daten bleiben. Die neuen Tabellen gehen über den Abgleich mit. Die Vorgaben haben feste Ids, damit sie auf zwei Geräten nicht doppelt entstehen
- Der Abgleich wird von Gerätewerten (Anzeige, «zuletzt benutzt», Begrüssung) nicht mehr ausgelöst

Geprüft: Typprüfung, 161 Tests (Fälligkeiten inkl. kurze Monate und Schaltjahr, Abos rot/bezahlt/automatisch, Monatssummen in Rappen, Bestellungen anlegen/ändern/erhalten, Adressprüfung, Upgrade der Datenbank von Version 2 auf 3 mit vorhandenen Daten, Abgleich der neuen Tabellen), alle Browsertests der normalen App (smoke3 bis smoke27, neue Funktionen dort unsichtbar) und der Testversion (smoke26: Anbieterwahl, Bestellung mit zwei Positionen und Adressen, rot und «Erhalten», Monatsübersicht mit Differenz, Abos rot/automatisch/bezahlt/löschen).
Nicht geprüft: die Testversion unter ihrer echten Adresse auf GitHub Pages (lokal nur mit Basis `/`, gebaut mit Basis `/max-butler/test/` kontrolliert), Installation der Testversion als zweite App auf dem Handy, das Zusammenspiel der zwei Service Worker (siehe Hinweis in der README), die Darstellung auf dem echten Handy. Nicht gebaut: Erinnerungen vor der Fälligkeit (die App kann ohne Server nicht zuverlässig benachrichtigen), Fremdwährungen.

## 0.24.0.0 – Begrüssung mit Sprüchen (2026-12-02)

Art: Neue Funktion

- Der Startbildschirm begrüsst mit einem der **19 Sprüche**, die Wänu ausgewählt hat («Stets zu Diensten, Durchlaucht.», «Du schon wieder?», «Kaffee zuerst, dann Befehle.» …) statt mit «Guten Morgen, Wänu.». Datum und «Max Butler zu Diensten.» bleiben
- Der Spruch wird **bei jedem App-Start** zufällig gewählt, nie derselbe wie beim letzten Start (auf dem Gerät gemerkt, nicht abgeglichen). Beim Zurückgehen auf den Start bleibt er stehen
- Ein `{name}` im Spruch wird durch den Namen aus den Einstellungen ersetzt. Die 19 gewählten Sprüche brauchen es nicht, die Sprüche mit «Wänu» (Runde 3) sind noch nicht ausgewählt und nicht eingebaut
- Der Schalter «Begrüssung» in den Einstellungen schaltet die Begrüssung weiter ganz aus
- Nicht mehr da: die Tageszeit-Anrede «Guten Morgen/Tag/Abend»

Geprüft: Typprüfung, 137 Tests (Auswahl ohne Wiederholung, Zufallswerte an den Rändern, Namensersatz), alle Browsertests (smoke3 bis smoke25), neu: Spruch aus der Liste, Datum und Untertitel, gleicher Spruch beim Zurückgehen, 12 Neustarts nie zweimal derselbe, längster Spruch höchstens drei Zeilen. Ein Test mit festem Datum (Token-Vorwarnung) rechnet jetzt mit dem aktuellen Datum.
Nicht geprüft: Darstellung auf dem echten Handy, Verhalten mit dem Namen «{name}» in einem Spruch (kein gewählter Spruch nutzt ihn), Zufallsverteilung über viele Wochen.

## 0.23.0.0 – Suche öffnet den gewählten Laden, Läden sortieren (2026-12-02)

Art: Neue Funktion

- **Suche überall:** Jeder Laden im Ergebnis ist einzeln antippbar und öffnet genau diesen Laden (unterstrichen als Hinweis). Ein Tipp auf die Zeile daneben öffnet den **günstigsten** Laden, wenn Preise erfasst sind, sonst den ersten. Bisher öffnete jeder Tipp den ersten Laden der Liste
- **«Wo gibt es den Artikel?»** hat einen Umschalter: «Wie in der Läden-Liste» (wie bisher), «A–Z» und «Zuletzt benutzt» (zuletzt geöffnete Läden zuerst, nie geöffnete am Schluss). Die Wahl bleibt auf dem Gerät gespeichert
- «Zuletzt benutzt» heisst: der Laden wurde zuletzt geöffnet. Das merkt sich jedes Gerät für sich, es wird nicht abgeglichen
- Der Abgleich wird von Änderungen an Gerätewerten (Anzeige, Theme, «zuletzt benutzt») nicht mehr ausgelöst, nur von Daten und den abgeglichenen Sortierungen

Geprüft: Typprüfung, 131 Tests, alle Browsertests (smoke3 bis smoke24). Neu: Tipp auf den zweiten und den ersten Laden, Tipp neben den Namen ohne und mit Preisen (günstigster), die drei Sortierungen, Merken der Wahl nach Neuladen, «zuletzt geöffnet» zuoberst.
Nicht geprüft: auf dem echten Handy (Treffsicherheit beim Tippen auf die Laden-Namen in der Suche), «zuletzt benutzt» im Sinn von «zuletzt gekauft» (gibt es nicht).

## 0.22.0.0 – Wischen zwischen Läden-Liste und Laden (2026-12-02)

Art: Neue Funktion

- **Einen Laden nach links wischen** öffnet ihn (Läden-Liste). **Im Laden nach rechts wischen** führt zurück. Die Zeile gleitet beim Wischen mit dem Finger mit und springt zurück, wenn der Wisch zu kurz ist
- Zählt erst ab 60 Pixel und nur, wenn die Bewegung überwiegend waagrecht ist. Senkrechtes Scrollen, schräge Bewegungen, Halten und Ziehen zum Verschieben bleiben unverändert. Die äussersten 24 Pixel am Rand sind frei (Androids eigene Zurück-Geste). In Fenstern (Einstellungen, Artikelblatt …) wird nicht gewischt
- Gilt nur für Finger und Stift, nicht für die Maus. Schalter «Wischen» unter «Knöpfe», standardmässig an
- Im Artikelblatt steht die **Kategorie** jetzt rechts neben «Kategorie» (wie «Kein Foto» und «Kein Preis»), lange Namen werden gekürzt

Geprüft: Typprüfung, 131 Tests (neu: Erkennung von Achse und Richtung), alle Browsertests (smoke3 bis smoke23). Neu mit echten Touch-Ereignissen: zu kurz, schräg, senkrecht, vom Rand, nach rechts in der Läden-Liste, Laden öffnen, im Laden zurück, über Artikelzeilen, im Fenster, Schalter aus, Tippen wie bisher.
Nicht geprüft: das Gefühl auf dem echten Handy (Empfindlichkeit, Zusammenspiel mit Androids Gesten), Wischen mit der Samsung-Randleiste, Kategorie im Artikelblatt im Browsertest (nur Aussehen im Screenshot des Nutzers).

## 0.21.0.0 – Notiz-Symbol, Kopfzeile mit Home und Preisrechner, Summe im Warenkorb (2026-12-01)

Art: Neue Funktion

- **Notiz in der Liste** hat einen Schalter mit vier Stellungen: Aus, Text, Symbol (Standard) und Laufschrift. Beim Symbol (kleiner Notizblock) öffnet ein Tipp die Notiz. Die Laufschrift steht in einer eigenen Zeile unter dem Namen. Der alte Schalter «an» wird zu «Text», damit sich auf Geräten mit gespeichertem Wert nichts unerwartet ändert
- **Menge mit Einheit:** Ohne gesetzte Einheit steht «1 ( )», eine leere Klammer als Hinweis. Der Preis steht als «CHF 4.25»
- **Kopfzeile in zwei Zeilen** bei Läden und Artikellisten: oben Pfeil und Name, darunter die Knöpfe. Neu: **Haus** (direkt zum Startbildschirm) und **Preisrechner** (zwei Angebote vergleichen, ohne Artikel). Beide lassen sich unter «Knöpfe» ausschalten
- **Summe je Laden im Warenkorb** (Schalter «Summe je Laden (Warenkorb)», standardmässig aus). Artikel ohne Preis werden gezählt: «CHF 3.50 (1 ohne Preis)»
- Die Summe je Laden im Einkauf zeigt jetzt ebenfalls «CHF»
- Fehler behoben: Der Reiter «Einkauf | Warenkorb | Auswahl» blieb beim Scrollen unter der zweizeiligen Kopfzeile hängen, der Abstand passt jetzt

Geprüft: Typprüfung, 125 Tests, alle Browsertests (smoke3 bis smoke22), neu: Kopfzeile, Home, Rechner (500 g für 7.50 gegen 650 g für 8.10), Menge mit Klammer, CHF, Notiz in allen vier Stellungen, Symbol öffnet die Notiz, Knöpfe ausschaltbar, Warenkorb-Summe. Bestehende Tests an die neuen Standardwerte angepasst.
Nicht geprüft: Laufschrift im Lauf (nur Aussehen im Standbild), die Darstellung auf dem echten Handy, sehr lange Namen mit Sternen, Preis und Symbol in einer Zeile.

## 0.20.0.0 – Abgleich über ein privates GitHub-Repo (2026-12-01)

Art: Neue Funktion

- Neuer Reiter «Abgleich» in den Einstellungen: Repo, Token (nur einfügen, wird nie angezeigt) und Ablaufdatum von Hand. «Prüfen und einschalten» prüft den Zugang mit einer Leseanfrage, bevor etwas gespeichert wird
- Je Tabelle eine Datei in `daten/` im Daten-Repo. Je Zeile gewinnt die spätere Änderung, gelöschte Einträge bleiben gelöscht. Sortierungen (Läden, Kategorien, Artikel) gehen mit, Gerätewerte (Name, Theme, Schrift, Anzeige) nicht. Nicht abgeglichen werden Fotos und die Anforderungen
- Auslöser: App-Start, Rückkehr in die App, Netz wieder da, alle 30 Sekunden bei offener App und 4 Sekunden nach einer Änderung
- Konfliktschutz über die Prüfsumme der Datei: bei 409 neu lesen, zusammenführen, erneut schreiben (höchstens 4 Versuche)
- Neues Gerät: Auf GitHub liegen schon Daten, also gleicht das Gerät erst ab, wenn du wählst «GitHub-Daten übernehmen» (ersetzt lokal, Normalfall) oder «Zusammenführen». So entstehen keine doppelten Startrubriken
- Streifen auf dem Startbildschirm nur bei Problemen: rot (Token abgelaufen, Rechte fehlen, Repo nicht gefunden) mit «Token erneuern», gelb (Vorwarnung 14 Tage, Ablaufdatum fehlt, keine Verbindung, Gerät noch nicht verbunden). Im Reiter steht der Zustand im Klartext mit dem Zeitpunkt der letzten Übertragung
- Der Token liegt nur im `localStorage` dieses Geräts, nicht in der Datenbank, der Sicherung oder auf GitHub
- Die App arbeitet bei jedem Fehler lokal weiter, nichts wird blockiert

Geprüft: Typprüfung, 125 Tests (Zusammenführen, Konflikt, Fehlercodes 401/403/404/409, Netzfehler, Token nicht im Anfragetext), Browsertest mit zwei Geräten gegen eine Nachbildung der GitHub-Schnittstelle (Einrichten, falscher Token, Übernahme auf dem zweiten Gerät, automatisches Hochladen, spätere Änderung gewinnt, 401/403/offline, Token erneuern, Vorwarnung, Sicherung ohne Token).
Nicht geprüft: die echte GitHub-Schnittstelle (nur nachgebaut, aus der Entwicklungsumgebung nicht erreichbar), echter Token und Ablauf, Abgleich zwischen echtem Handy und PC, Anfragelimits, leeres Repo ohne README (Anleitung verlangt eines), Menü-Namen bei GitHub.

## 0.19.1.3 – Summe je Laden standardmässig aus (2026-12-01)

Art: Layout

- Die Summe hinter jedem Laden in der Ladenliste (z. B. «8.95» bei Landi & Volg) ist jetzt ausgeschaltet. Einschalten: Einstellungen, Schalter «Summe je Laden». Die Gesamtsumme unter der Einkaufsliste bleibt
- Auf Geräten, auf denen der Wert schon gespeichert ist, einmal von Hand ausschalten

Geprüft: Typprüfung, 110 Tests. Nicht geprüft: Anzeige im Browser.

## 0.19.1.2 – Token-Anleitung ergänzt (2026-12-01)

Art: Text

- `docs/github-token-abgleich.md` übernimmt die Ergänzungen aus dem Projekt Tschentomat (dort gebaut und geprüft): Das **Ablaufdatum liest der Browser nicht selbst** (der Header von GitHub ist für JavaScript nicht sichtbar), es wird von Hand eingetragen. Ob der Token noch gilt, prüft eine **billige Leseanfrage** und sie erkennt einen abgelaufenen Token auch ohne Datum. Die Vorwarnung 14 Tage vorher gibt es nur mit dem eingetragenen Datum, sonst einen gelben Hinweis «Trage das Ablaufdatum ein». Die Anzeige hat **drei Zustände** (grün, gelb, rot) und einen Knopf «Token erneuern». Bei Max Butler wird der Zeitpunkt der letzten erfolgreichen Übertragung angezeigt
- Auf eine E-Mail von GitHub vor dem Ablauf verlässt sich die App nicht
- Die App selbst ändert sich nicht

**Geprüft**

- Typprüfung und Tests unverändert (110 Tests, 0 Fehler). Die inhaltlichen Aussagen zum Header, zur Leseanfrage und zu den Antwortcodes stammen aus dem Projekt Tschentomat und sind von mir nicht selbst nachgeprüft

**Nicht geprüft**

- Alles, was die Anleitung als «offen» listet (Token ohne Ablauf, Anfragelimits, Erreichbarkeit der Schnittstelle, Menü-Namen)
- Auf GitHub: 0.19.1.1 ist hochgeladen, diese Version wartet auf dein «push»

## 0.19.1.1 – Anleitung zum Token (2026-12-01)

Art: Text

- Neue Datei `docs/github-token-abgleich.md`: Einrichten des Zugangsschlüssels (Token) für den Abgleich über ein privates GitHub-Repo, Sicherheit, was beim Ablauf passiert, Erneuern in vier Schritten, Fehlerbilder (401, 403, 404, 409) und die Anforderungen an die App. Die Datei ist projektunabhängig und lässt sich für Tschentomat übernehmen
- Die App selbst ändert sich nicht

**Geprüft**

- Typprüfung und Tests unverändert (110 Tests, 0 Fehler)

**Nicht geprüft**

- Die Menü-Namen bei GitHub in der Anleitung (aus meinem Wissen, nicht an den aktuellen Bildschirmen geprüft)
- Ob ein Token ohne Ablauf möglich ist und ob der Browser das Ablaufdatum lesen darf
- Auf GitHub: 0.19.1.0 ist hochgeladen, diese Version wartet auf dein «push»

## 0.19.1.0 – Preis pro Packung (2026-12-01)

Art: funktionelle Änderung

- **Packungsgrösse zum Preis:** Im Preisblatt gibt es die freiwillige Zeile «Packung enthält»: Menge und Einheit (zum Beispiel 12 Stk). Die App zeigt gleich den **Grundpreis** («= 1.08 CHF pro Stk», bei Gewicht pro 100 g, bei Volumen pro 100 ml). In der Liste steht «13.00 (12 Stk)»
- **Die Suche überall vergleicht den Grundpreis:** «12 Batterien für 13.00» (1.08 pro Stk) schlägt «6 für 9.00» (1.50 pro Stk), obwohl 9.00 allein tiefer ist. Der Laden mit dem tiefsten Grundpreis ist grün, der Grundpreis steht hinter dem Laden
- **Faire Vergleiche:** g und kg bzw. ml und l werden umgerechnet. Stück wird nicht mit Gramm verglichen. Läden **ohne** Packungsangabe werden nur untereinander nach dem Preis verglichen und nie mit Läden mit Packung gemischt
- Der Vergleichsrechner wählt Stück, wenn der Artikel eine nicht messbare Einheit wie «Packung» hat, und «Preis übernehmen» setzt jetzt auch Menge und Einheit des gewählten Angebots als Packungsgrösse
- Die **Summe** bleibt Preis mal Anzahl der Packungen
- Ein Preis ohne Packung bleibt möglich, und ein gelöschter Preis löscht auch die Packung. Datenmodell: zwei freiwillige Felder am Preis je Laden, bestehende Daten und Sicherungen bleiben gültig
- `KONZEPT.md`: Der Sync gilt zuerst nur für Wänu (ein Konto, mehrere Geräte). Die Mehrbenutzer-Regeln (Abschnitt 20) sind zurückgestellt, weil Marianne mit Notizzetteln einkauft

**Geprüft**

- 110 automatische Tests (neu: Grundpreis, Vergleich pro Stück mit dem Beispiel 12 für 13.00 gegen 6 für 9.00, g und kg, Stück gegen Gramm, kein Mischen mit und ohne Packung, Prüfungen der Packungsangabe, Löschen), Typprüfung ohne Fehler
- Browsertest in 380 px Breite mit deinen Daten (14 Prüfungen): Eingabe 13.00 für 12 Stk mit Live-Grundpreis, Anzeige in der Liste, gespeichert beim erneuten Öffnen, Migros 9.00 für 6 Stk, die Suche zeigt 1.08 und 1.50 pro Stk und Coop ist grün (nicht Migros), «Preis übernehmen» im Rechner (6.00 und 8 Stk, 0.75 pro Stk, danach ist Migros grün), ungültige Menge, Packung ohne Preis, Löschen, keine Konsolenfehler
- Alle früheren Browsertests laufen weiter durch
- Auf GitHub: 0.18.1.0 ist hochgeladen, 0.19.0.0 wartet auf dein «push»

**Nicht geprüft**

- Die Eingabe der Packung mit der Handy-Tastatur
- Selbst angelegte Einheiten (nur die Standardeinheiten sind getestet; bei «sonstige» wird nur gleich benannt verglichen)
- Mehrere Packungsgrössen für denselben Artikel im selben Laden (es gibt eine Packung je Laden)
- Safari, iOS und andere Browser

## 0.19.0.0 – Günstigster Laden (2026-12-01)

Art: Funktion

- **Suche überall:** Hat ein Artikel in mindestens zwei Läden einen Preis, steht der Preis hinter dem Laden («Coop 3.50, Migros 2.90») und der **Laden mit dem günstigsten Preis ist grün hinterlegt** (Hinweis «günstigster Preis»). Bei gleichem Tiefstpreis sind alle grün. Mit nur einem Preis oder lauter gleichen Preisen wird nichts hervorgehoben, weil es nichts zu vergleichen gibt
- Das Datenmodell liefert die Preise je Laden beim Artikel mit (`Vorkommen.preise`), und `guenstigsteListen` entscheidet über die Hervorhebung
- `KONZEPT.md` hat einen neuen Abschnitt 20 mit den Regeln für mehrere Benutzer (deine Entscheide von heute). Die Reihenfolge der Sync-Versionen verschiebt sich um eins: Konto wird 0.20.0.0

**Geprüft**

- 107 automatische Tests (neu: Preise je Laden, günstigster Laden ab zwei Preisen, gleiche Tiefstpreise, alle gleich viel), Typprüfung ohne Fehler
- Browsertest in 380 px Breite mit deinen Daten (9 Prüfungen): ohne Preise nichts grün, mit einem Preis nichts grün, mit Coop 3.50 und Migros 2.90 ist nur «Migros 2.90» grün (grüner Text auf grünem Grund), Hinweis beim Darüberfahren, die Reisen-Zeile ohne Preise bleibt unberührt, Tipp öffnet den Laden am Artikel, keine Konsolenfehler
- Auf GitHub: 0.18.1.0 ist hochgeladen

**Nicht geprüft**

- Die Anzeige bei sehr vielen Läden mit Preisen in einer Zeile (die Zeile bricht um)
- Der Vergleich über verschiedene Rubriken hinweg (er gilt über alle Läden des Artikels, auch Reisen und Shoppen gemeinsam)
- Das Hervorheben an anderen Stellen (zum Beispiel in der Läden-Auswahl des Artikelblatts), das gibt es noch nicht
- Safari, iOS und andere Browser

## 0.18.1.0 – Auswahl-Knöpfe, Quadrate für Läden, «Laden hinzufügen» (2026-12-01)

Art: funktionelle Änderung

- **Kategorie und Läden im Artikelblatt sind Knöpfe** mit nur dem Titel («Kategorie ›», «Läden ›»). Das zweite Feld darunter mit der Auswahl ist weg, die Auswahl siehst du erst nach dem Tippen. Preis und Foto sind gleich gestaltet und zeigen ihren kurzen Wert rechts im Knopf. Beim neuen Artikel zeigt ein Häkchen, dass die Kategorie gewählt ist, und eine Zahl, wie viele Läden gewählt sind
- **Farbe eines Ladens als abgerundetes Quadrat** statt Kreis, in der Läden-Liste und vor dem Namen oben in der Kopfzeile des Ladens. Die Kategorien bleiben rund
- **«Laden hinzufügen»** statt «Läden hinzufügen»: Die Überschrift, der Knopf oben, «Laden anlegen» und «Laden löschen» stehen in der Einzahl (bei Listen: «Liste»)

**Geprüft**

- 104 automatische Tests, Typprüfung ohne Fehler
- Alle Browsertests laufen durch (Prüfungen zu den Knöpfen und zur Farbe der Läden angepasst)

**Nicht geprüft**

- Das Feld mit der Android-Vorschlagsleiste unter dem Namensfeld (auf deinem Handyfoto «EIGENE» mit dem Google-Symbol): Sie kommt von Android, nicht von der App. Das Feld hat schon «autocomplete=off»; ob die Leiste damit verschwindet, hängt von der Tastatur ab. Ich kann es hier nicht prüfen
- Safari, iOS und andere Browser

## 0.18.0.0 – «+» oben, Vorschläge, Sortierer, feste Reiter, Kategorien als Liste (2026-12-01)

Art: Funktion

- **«+» steht oben in der Kopfzeile** neben der Lupe (wie bei den Läden). Der schwebende Knopf unten rechts ist weg. Ein Tipp öffnet direkt **«Neuer Artikel»**, der aktuelle Laden ist schon gewählt
- **Vorschläge beim Namen:** Tippst du einen Namen, die App zeigt Artikel, die es schon gibt (gelb markiert). Steht er schon in diesem Laden, sagt sie das. Steht er woanders, ordnet «Zu Coop & Jumbo Do-it» ihn diesem Laden zu, ohne einen neuen anzulegen. Die frühere Suche vor dem Formular entfällt. «Neue Kategorie» gibt es weiter in der Kategorie-Auswahl, eine neue Rubrik über die gestrichelte Kachel
- **Sortierer im Laden** in der Kopfzeile: nach Kategorie (mit Gruppen), **A–Z** oder **nach Priorität** (flache Listen). Der Modus steht im Knopf und unter dem Titel («SHOPPEN · A–Z») und gilt für diesen Laden allein. Der Schalter «Sortieren» unter Einstellungen → Knöpfe gilt jetzt für Läden und Artikel
- **«Einkauf | Warenkorb | Auswahl» bleiben beim Scrollen** unter der Kopfzeile stehen, ebenso das Suchfeld der Liste
- **Kategorie-Auswahl als Liste:** Die Oberkategorien (Lebensmittel, Haushalt & Pflege, Garten & Baumarkt …) sind einklappbar, beim Öffnen ist die Gruppe der gewählten Kategorie offen, dazu «Alle aufklappen». Jede Kategorie ist eine Zeile über die volle Breite und niedriger (56 statt über 110 px) mit den Beispielartikeln darunter. Halten zum Bearbeiten und Ziehen zum Verschieben (jetzt senkrecht) gehen wie bisher
- Die frühere Suche im Laden (SuchSheet) ist entfernt; die Lupe oben filtert weiter die Liste, die Suche überall findet alles

**Geprüft**

- 104 automatische Tests, Typprüfung ohne Fehler
- Browsertest in 380 px Breite mit deinen Daten (27 Prüfungen): kein schwebender Knopf, «+» rechts neben der Lupe, Formular ohne Suchfeld davor, Laden vorgewählt, Vorschläge (steht schon hier, steht in einem anderen Laden, ganz neu), ein Tipp ordnet zu, Reiter bleiben beim Scrollen bei y = 64, Sortierer mit drei Modi und Titel, A–Z alphabetisch, Priorität mit den meisten Sternen zuerst, Sortierung bleibt nach Neuladen und gilt nur im einen Laden, Oberkategorien einklappbar, Zeilen 348 von 380 px breit und 56 px hoch, keine Konsolenfehler
- Alle früheren Browsertests laufen weiter durch (die alten Abläufe über den «+»-Knopf mit der Suche mussten angepasst werden)
- Auf GitHub: 0.16.0.0 und 0.17.0.0 sind hochgeladen, die Tags liegen auf origin

**Nicht geprüft**

- Bedienung mit dem Daumen auf dem Handy (die Lage des «+» oben rechts ist jetzt schwerer zu erreichen als unten rechts; das ist dein Wunsch, ich wollte es nur sagen)
- Sehr lange Vorschlagslisten (es werden höchstens 5 angezeigt)
- Sortierung innerhalb der Gruppen nach Priorität (gibt es nicht: «nach Priorität» ist eine flache Liste)
- Safari, iOS und andere Browser

## 0.17.0.0 – Warenkorb (2026-12-01)

Art: Funktion

- **Mittlerer Status «Im Warenkorb»:** Ein Artikel geht von «Einkauf» in den Warenkorb und von dort auf «vorhanden». Die Liste hat dafür einen dritten Reiter zwischen «Einkauf» und «Auswahl». Der Knopf links trägt im Einkauf ein Warenkorb-Symbol (legt in den Warenkorb), im Warenkorb ein Häkchen (hakt ab), in der Auswahl ein Plus
- **Zur Kasse:** Im Warenkorb steht unten eine feste Zeile «Zur Kasse: alle 3 abhaken · CHF 12.50». Ein Tipp hakt alle Artikel dieses Ladens auf einmal ab, mit **einem** «Rückgängig» für alle. Die Summe zeigt, was im Korb liegt
- **Menü (⋮):** Im Einkauf «In den Warenkorb legen» und «Direkt als vorhanden abhaken», im Warenkorb «Abhaken» und «Zurück auf die Liste»
- **Der Reiter heisst je Rubrik anders:** Shoppen «Im Warenkorb», Reisen «Eingepackt», ToDo «In Arbeit», Lager und Leer «Unterwegs». Ältere Rubriken bekommen den Namen nach ihrem Symbol
- **Zähler:** Die Zahl auf der Kachel und hinter den Läden zählt nur, was noch zu kaufen ist (im Warenkorb gilt nicht mehr). Die Suche zeigt «schon im Warenkorb» bzw. den Reiter beim Treffer
- **Ausschaltbar:** Einstellungen → Artikel → «Warenkorb» (Vorgabe an). Aus: zwei Reiter wie früher, Abhaken geht direkt auf «vorhanden», Artikel, die gerade im Warenkorb liegen, stehen wieder im Einkauf und gehen nicht verloren
- Datenmodell: neuer Status und ein neuer Verlaufseintrag «Warenkorb», ein optionales Feld für den Reiternamen je Rubrik. Bestehende Daten und Sicherungen bleiben gültig. Der Status «bestellt» bleibt für Online-Bestellungen reserviert

**Geprüft**

- 104 automatische Tests (neu: Status benötigt → Warenkorb → vorhanden, Anforderung bleibt im Warenkorb, Zähler, Zur Kasse und Rückgängig mehrerer Artikel, nichts halb geändert bei einem Fehler, Namen je Rubrik), Typprüfung ohne Fehler
- Browsertest in 380 px Breite mit deinen Daten (25 Prüfungen): drei Reiter, Symbole, in den Warenkorb legen, Meldung, Kassenzeile mit Summe, Menüs, zurück auf die Liste, direkt abhaken, Rückgängig, drei in den Warenkorb und an die Kasse, Rückgängig der Kasse, Start-Kachel zählt 101 statt 104, Suche, «Eingepackt» bei Reisen, Warenkorb ausschalten (zwei Reiter, Artikel bleibt sichtbar, Abhaken direkt), keine Konsolenfehler
- Alle früheren Browsertests laufen weiter durch (Menüerwartung angepasst: neun statt acht Einträge)

**Nicht geprüft**

- Der Ablauf im echten Laden mit dem Handy (Tippen im Gehen, Daumenreichweite der Kassenzeile)
- Mehrere Personen am selben Warenkorb (das kommt mit dem Sync, dann wird auch geklärt, wessen Warenkorb es ist)
- Artikel in mehreren Läden: der Status gilt für die ganze Rubrik, ein Artikel im Warenkorb von Coop liegt also auch bei Migros im Korb. So ist es auch beim Abhaken, es ist aber im Warenkorb ungewohnter
- Safari, iOS und andere Browser

## 0.16.0.0 – Fotos bei Artikeln (2026-12-01)

Art: Funktion

- **Fotos sind eine Option** (Einstellungen → Artikel → «Fotos bei Artikeln», Vorgabe aus). Ist sie aus, ändert sich nichts und es wird kein Platz gebraucht
- **Foto aufnehmen** (Rückkamera des Handys) oder **aus der Galerie wählen**. Das Foto wird sofort auf dem Gerät auf höchstens 1000 Pixel Kantenlänge verkleinert (JPEG, meist unter 150 KB; die Drehung der Kamera wird berücksichtigt). Ein neues Foto ersetzt das alte, «Foto entfernen» löscht es
- **Wo man es sieht:** als kleine Miniatur vor dem Namen in der Liste (Tipp darauf öffnet das Foto), im Artikelblatt als Zeile «Foto» mit Miniatur, im Schnellmenü (⋮) als «Foto …»
- **Einstellungen** zeigen die Zahl der Fotos und den Platz («3 Fotos, zusammen 241 KB») und haben «Alle Fotos löschen» mit Rückfrage
- **Fotos sind nicht in der Sicherungsdatei** (sie wäre sonst riesig). Sie liegen nur auf diesem Gerät. Löschst du die App-Daten, sind sie weg. Die Datenbank bekommt dafür eine zusätzliche Tabelle, bestehende Daten bleiben unberührt

**Geprüft**

- 100 automatische Tests (neu: Zielgrösse, speichern, ersetzen, entfernen, alle löschen, Fotos nicht in der Sicherung), Typprüfung ohne Fehler
- Browsertest in 380 px Breite mit einem 1600 × 1200 Testbild (21 Prüfungen): Vorgabe aus, einschalten, Foto aus der Galerie wird auf 1000 × 750 verkleinert, Aufnehmen nutzt die Rückkamera, Miniatur in der Liste, Artikelblatt, Ersetzen, die Sicherung (16 Tabellen, 1551 KB) enthält keine Fotos, Zahl und Platz in den Einstellungen, alle löschen mit Rückfrage, einzeln entfernen, keine Konsolenfehler
- Alle früheren Browsertests laufen weiter durch

**Nicht geprüft**

- **Die Kamera des Handys.** Im Test habe ich nur die Galerie-Auswahl mit einer Datei nachgestellt. Ob Android bei «Foto aufnehmen» die Kamera öffnet und ein echtes Handyfoto (4000 × 3000, gedreht) richtig verkleinert, zeigt nur dein Handy
- Viele Fotos (die Zeit zum Laden der Miniaturen bei hunderten Fotos)
- Das Speichern bei sehr knappem Speicher des Handys
- Safari, iOS und andere Browser

## 0.15.0.0 – Kontrolltafel mit Schaltern (2026-12-01)

Art: Funktion

- **Einstellungen als Kontrolltafel** mit vier Reitern: **Allgemein** (Name, Hell/Dunkel, Akzentfarbe, Begrüssung, Sicherung), **Läden**, **Artikel**, **Knöpfe**. Jeder Schalter hat eine kurze Erklärung. Die Schalter ändern nur die Anzeige, nie die Daten. «Alles auf Standard zurücksetzen» unten. Die Wahl bleibt gespeichert
- **Läden:** Zeile unter dem Laden-Namen mit drei Möglichkeiten: **Aus** (Vorgabe), **Laufschrift** (alle benötigten Artikel laufen durch, nur wenn der Text nicht in die Zeile passt und nur, solange sie im Bild ist, bei «weniger Bewegung» des Handys steht sie still) oder **Wechselnd** (alle 2 Sekunden der nächste Artikel, versetzt je Zeile). Dazu Schalter für den Zähler und die Summe je Laden
- **Artikel:** Gruppen eingeklappt, ⋮-Menü, Prioritätssterne, Preis, Notiz und Gesamtsumme in der Liste sind einzeln abschaltbar. Der Tipp auf den Namen öffnet weiter den Artikel
- **Knöpfe:** Sortieren, Hier suchen, Suche überall, Schriftgrösse «AAA» und Hell/Dunkel sind einzeln abschaltbar. Die Einstellungen bleiben immer erreichbar
- **Vorgabe:** alles an wie bisher, nur die Zeile unter den Läden ist aus (die frühere Vorschau mit den ersten drei Namen gibt es nicht mehr). Die Schalter gelten für alle Rubriken gemeinsam
- Behoben (zeigte sich im schnellen Test): Verlässt man eine Läden- oder Artikelseite, während sie noch lädt, gab es einen Fehler in der Konsole

**Geprüft**

- 96 automatische Tests (neu: Vorgaben, gültige und ungültige gespeicherte Schalter), Typprüfung ohne Fehler
- Browsertest in 380 px Breite mit deinen Daten (27 Prüfungen): vier Reiter, Vorgaben, Laufschrift läuft (11 Zeilen, danach 7 nur bei zu langem Text) und zeigt alle 35 Namen von Adelboden, wechselnd ändert sich nach 2,5 Sekunden, Zähler aus, Gruppen eingeklappt aus, Sterne, ⋮ und Notiz aus, Namen antippen öffnet weiter den Artikel, Knöpfe auf Start und bei den Läden verschwinden, bleiben nach Neuladen, Zurücksetzen, keine Konsolenfehler
- Alle früheren Browsertests laufen weiter durch
- Auf GitHub: 0.14.0.0 ist hochgeladen, der Tag `v0.14.0.0` liegt auf origin

**Nicht geprüft**

- Die Laufschrift und das Wechseln auf dem Handy (Akku, Ruhe in der Liste, Lesbarkeit). Meine Empfehlung bleibt «Aus», bis du es gesehen hast
- Wirkung der Schalter bei eingespielter Sicherung einer älteren Version (fehlende Schalter bekommen die Vorgabe, getestet nur im Unit-Test)
- «Namen antippen zum Bearbeiten» und «Neue Artikel sind benötigt» aus rShopping gibt es bewusst nicht
- Safari, iOS und andere Browser

## 0.14.0.0 – Gruppen einklappen und verschieben, Suche springt zum Artikel (2026-12-01)

Art: Funktion

- **Gruppen (Kategorien) in der Artikelliste eines Ladens sind einklappbar.** Standard: alle eingeklappt, du siehst Farbpunkt, Name und Zahl je Gruppe. Tipp auf den Kopf klappt die Gruppe auf oder zu. Oben rechts steht «Alle aufklappen» bzw. «Alle zuklappen». Bei einer Suche in der Liste sind alle Gruppen offen, damit Treffer sichtbar sind. Die Überschriften der Oberkategorien bleiben als Trennung
- **Gruppen verschieben:** eine eingeklappte Gruppe 1 Sekunde halten und ziehen, die anderen weichen ab etwa einem Drittel Überdeckung aus. **Die Reihenfolge gilt für diesen Laden allein** (so wie du durch den Laden gehst), andere Läden behalten ihre. Aufgeklappte Gruppen lassen sich nicht verschieben
- **Suche überall springt zum Artikel:** Tipp auf ein Suchergebnis (zum Beispiel «Araldit») öffnet den Laden, wechselt auf den richtigen Reiter (Einkauf oder Auswahl), klappt nur die Gruppe des Artikels auf, scrollt ihn in die Mitte und hinterlegt seinen Namen gelb. Vorher landete man nur irgendwo in der Liste
- Die Halten-und-Ziehen-Steuerung erkennt jetzt auch Elemente, bei denen nur ein Teil (der Kopf) berührt wird und das Ganze (die Gruppe) verschoben wird. Die Überdeckung wird am kleineren der beiden Elemente gemessen, damit auch ein kleiner Kopf eine hohe, aufgeklappte Nachbargruppe treffen kann
- Die Beschriftungen im Artikelblatt (Priorität, Kategorie, Läden, Preis) sehen jetzt wie die übrigen aus

**Geprüft**

- 93 automatische Tests (neu: Reihenfolge je Laden speichern, anwenden, Teilmengen einordnen), Typprüfung ohne Fehler
- Browsertest in 380 px Breite mit deinen Daten (22 Prüfungen): alle Gruppen eingeklappt, Köpfe und Überschriften, auf- und zuklappen, alle auf- und zuklappen, aufgeklappte Gruppe lässt sich nicht verschieben, Platzhalter, Nachbargruppen weichen sofort aus, Reihenfolge bleibt nach Neuladen und gilt nur im einen Laden, Suche nach «Araldit» (Name gelb hinterlegt, im sichtbaren Bereich, nur seine Gruppe offen) und nach einem Artikel aus der Auswahl (richtiger Reiter), keine Konsolenfehler
- Alle früheren Browsertests laufen weiter durch. Sie klappen die Gruppen jetzt zuerst auf, weil die Standardansicht eingeklappt ist
- Beim Testen gefunden und behoben: Beim Verschieben einer Gruppe weichen die anderen nicht aus, weil das berührte Element (Kopf) und das bewegte (Gruppe) verschieden sind
- Auf GitHub: 0.13.0.0 und 0.13.0.1 sind hochgeladen, die Tags liegen auf origin

**Nicht geprüft**

- Halten und Ziehen der Gruppen mit dem Finger auf dem Handy (Maus im Test)
- Eingeklappt als Standard bleibt bei jedem Öffnen eines Ladens gleich (der Zustand wird nicht gespeichert). Das ist ein Entscheid, den du in der Kontrolltafel (0.15.0.0) ändern kannst
- Ausblenden einzelner Gruppen in einem Laden (kommt später, wie besprochen)
- Safari, iOS und andere Browser

## 0.13.0.1 – Kacheln gleich gross, Schrift kleiner (2026-12-01)

Art: Fehlerkorrektur

- **Alle Kacheln gleich gross.** Eine Rubrik mit langem Namen (auf dem Handyfoto «BESTAND» bei «sehr gross») machte ihre Kachel höher, weil das Wort mitten drin umbrochen wurde («BESTAN/D»). Jetzt bleibt jede Kachel quadratisch. Die Schrift des Namens wird so weit verkleinert, dass das Wort in die Kachel passt (nicht unter 14 px). Nur ein extrem langes Wort («Sonderangebotsaktionen») darf zuletzt noch umbrochen werden
- **Schrift kleiner:** Die Stufen waren auch in der kleinsten Stufe zu gross. Jetzt: normal 90 %, gross 100 %, sehr gross 110 % der Grundgrösse (vorher 100 %, 110 %, 122 %), und der Kachelname hat eine kleinere Grundgrösse (Shoppen: 20,9 / 23,2 / 25,5 px statt 24 / 26,4 / 29,3 px). Das gilt auch für die Texte in den Läden und Listen, weil sie dieselbe Stufe nutzen. Die Abstände zwischen den Stufen sind gleich geblieben

**Geprüft**

- 91 automatische Tests, Typprüfung ohne Fehler
- Browsertest in 360 px Breite: mit der Rubrik «BESTAND» und mit einem sehr langen Namen sind alle Kacheln auf allen drei Stufen gleich gross (158 × 158), «BESTAND» steht in einer Zeile, die Schrift liegt bei 20,9 / 23,2 / 25,5 px, kein Name ragt über den Rand, keine Konsolenfehler
- Die früheren Browsertests zu Schrift, Läden und Kacheln laufen weiter durch (Erwartungswerte der Schriftgrössen angepasst)
- Auf GitHub: 0.13.0.0 ist hochgeladen, der Tag `v0.13.0.0` liegt auf origin

**Nicht geprüft**

- Ob die neuen Grössen für dich passen, das zeigt nur dein Handy (ich habe nach unten angepasst, wie du gesagt hast)
- Kacheln bei Schrifteinstellungen des Handys, die über die der App hinausgehen
- Safari, iOS und andere Browser

## 0.13.0.0 – Läden bearbeiten (2026-12-01)

Art: Funktion

- **Laden halten und loslassen** öffnet die Optionen: Name ändern (bleibt in der Rubrik eindeutig), Farbe (neun Farben oder keine, als Farbpunkt vor dem Namen), Oben anheften (wie bisher, bis zu 3) und Laden löschen. Halten und ziehen verschiebt wie bisher
- **Löschen** fragt nach und nennt die Zahl der Artikel im Laden und davon die, die in der Rubrik sonst nirgends stehen (sie verschwinden aus der Rubrik, bleiben aber als Artikel und in anderen Rubriken erhalten). «Rückgängig» bringt den Laden mit allen Artikeln zurück. Der Name darf beim Zurückholen nicht inzwischen vergeben sein
- Datenmodell: neues optionales Feld für die Farbe der Liste. Bestehende Daten und Sicherungen bleiben gültig

**Geprüft**

- 91 automatische Tests (neu: umbenennen, Farbe, doppelter Name, weich löschen mit und ohne Artikel nur in diesem Laden, zurückholen, Name vergeben), Typprüfung ohne Fehler
- Browsertest in 380 px Breite mit den 14 Läden (16 Prüfungen): Optionen öffnen, doppelter Name, Umbenennen, Farbpunkt, Farbe bleibt nach Neuladen, Farbe entfernen, Rückfrage mit Zahlen, Löschen (13 statt 14 Läden), Artikel bleiben auffindbar, Rückgängig bringt den Laden mit allen 17 Artikeln zurück, keine Konsolenfehler
- Frühere Browsertests laufen weiter durch
- Auf GitHub: 0.12.0.0 ist hochgeladen, der Tag `v0.12.0.0` liegt auf origin

**Nicht geprüft**

- Halten, Loslassen und Ziehen der Läden mit dem Finger auf dem Handy (Maus im Test; die Steuerung ist dieselbe wie bei den Kacheln und Kategorien)
- Löschen eines Ladens mit sehr vielen Artikeln (getestet mit 52)
- Safari, iOS und andere Browser

## 0.12.0.0 – Schnellmenü, Preise und Vergleichsrechner (2026-12-01)

Art: Funktion

- **Schnellmenü (⋮)** hinter jedem Artikel, am rechten Rand wie bei rShopping: Abhaken (in der Auswahl «Auf die Liste setzen»), Anzahl …, Preis …, Priorität …, Kategorie …, Verfügbar bei …, Notiz …, Artikel löschen. Jeder Eintrag öffnet nur das eine Feld und speichert sofort mit «Gespeichert» und «Rückgängig». Löschen ist ebenfalls rückgängig zu machen. Das Menü bleibt im Bildschirm (klappt nach oben, wenn unten kein Platz ist)
- **Anzahl:** mit Minus- und Plus-Knopf und Einheit. **Priorität:** Tipp auf einen Stern speichert und schliesst, nochmals auf den gewählten Stern: keine Priorität
- **Preis pro Artikel und Laden** (CHF), im Menü und im Artikelblatt («Preis in Migros»). Eingabe wie «7.50», auch als Rechnung wie «6*1.5». Der Preis steht unter dem Namen in der Liste
- **Vergleichsrechner** im Preisblatt: zwei Angebote untereinander (Preis, Menge, Einheit). Es zeigt den Preis pro 100 g, 100 ml oder Stück, markiert das günstigste («17 % günstiger») und sagt beim anderen «20 % teurer». g und kg, ml und l werden umgerechnet. Gewicht gegen Volumen meldet «nicht vergleichbar». «Preis übernehmen» setzt den Preis eines Angebots ins Feld
- **Summe:** Unter der Einkaufsliste steht «Summe: CHF …» (Preis × Anzahl der Artikel im Einkauf), dazu «· N ohne Preis». In der Läden-Liste steht die Summe bei jedem Laden. Abgehakte Artikel zählen nicht mit
- Auf eine eigene Zahlentastatur wie bei rShopping verzichte ich bewusst: Das Handy zeigt für die Felder die Zahlentastatur mit Dezimalpunkt

**Geprüft**

- 88 automatische Tests (neu: Preis je Laden, ungültige Preise, Summe mit und ohne Preis, abgehakte Artikel, einzelne Felder ändern und rückgängig machen), Typprüfung ohne Fehler
- Browsertest in 380 px Breite mit den 814 Artikeln (neu 32 Prüfungen): alle acht Menüeinträge und jede Aktion mit Rückgängig, Menü im Bildschirm, Escape, Plus-Knopf, Sterne, Notiz, Kategorie, Läden, Rechner (7.50 für 500 g gegen 8.10 für 650 g ergibt 1.50 und 1.25 pro 100 g, günstigste 17 %, teurere 20 %), kg gegen g, Gewicht gegen Volumen, Preis übernehmen, ungültiger Preis, Rechnung «6*1.5», Artikelblatt, Summe 10.00 bei Anzahl 2, Summe in der Läden-Liste, abhaken und löschen aus dem Menü, keine Konsolenfehler
- Alle früheren Browsertests laufen weiter durch. Eine Schwelle im Test musste angepasst werden: Das Artikelblatt ist durch die Preiszeile höher (849 px statt unter 800 px) und scrollt

**Nicht geprüft**

- Das Menü und die Schnellblätter mit dem Finger auf dem Handy (Tastatur, Lage des Menüs am Bildschirmrand)
- Preise in anderen Währungen (es gibt nur CHF, 2 Nachkommastellen)
- Summe über mehrere Läden oder über die ganze Rubrik (gibt es noch nicht)
- Safari, iOS und andere Browser

## 0.11.0.0 – Läden sortieren, verschieben und anheften (2026-12-01)

Art: Funktion

- **Sortier-Knopf** in der Kopfzeile der Läden-Seite. Er zeigt den aktuellen Modus: drei Striche = eigene Reihenfolge, «A–Z» = alphabetisch, «123» = nach Häufigkeit. Jeder Tipp schaltet weiter (eigene → A–Z → Häufigkeit → eigene), eine Meldung nennt den Modus, und unter dem Titel steht er auch («LÄDEN · A–Z»). Die Wahl gilt je Rubrik
- **Nach Häufigkeit** ist die Vorgabe. Gezählt werden die Einträge im Verlauf je Laden (anlegen, abhaken, rückgängig). Bei Gleichstand ist es alphabetisch, bei neuen Daten ohne Verlauf also zuerst A–Z
- **Verschieben:** Zeile 1 Sekunde halten und ziehen, wie bei den Kacheln (Platzhalter, die nächste Zeile weicht ab etwa einem Drittel Überdeckung aus). Danach gilt «eigene Reihenfolge», bis der Sortier-Knopf einen anderen Modus wählt. Wählst du später wieder «eigene», kommt deine verschobene Reihenfolge zurück
- **Anheften:** Zeile halten und loslassen ohne Ziehen öffnet die Optionen, dort «Oben anheften» bzw. «Nicht mehr oben anheften». Bis zu 3 pro Rubrik stehen immer oben, in jedem Modus, mit einer Pinnnadel. Verschoben wird nur innerhalb der Angehefteten bzw. der übrigen
- Datenmodell: Pins und eigene Reihenfolge liegen in der bereits vorhandenen Tabelle der persönlichen Reihenfolge (pro Benutzer)

**Geprüft**

- 84 automatische Tests (neu: Sortiermodi, Häufigkeit, eigene Reihenfolge bleibt und kommt zurück, Pins mit Grenze 3 in jedem Modus), Typprüfung ohne Fehler
- Browsertest in 380 px Breite mit den 14 Läden aus der Datei (25 Prüfungen): Vorgabe, drei Modi mit Anzeige und Meldung, Halten und Ziehen mit Platzhalter, unter einem Drittel passiert nichts, danach weicht die Nachbarzeile aus, Reihenfolge bleibt nach Neuladen, eigene Reihenfolge kommt nach A–Z und Häufigkeit zurück, anheften bis 3, das vierte wird abgelehnt, Angeheftete oben in A–Z, ungeheftete verdrängen keine angehefteten, lösen, Pins bleiben nach Neuladen, kurzer Tipp öffnet den Laden, keine Konsolenfehler
- Alle früheren Browsertests laufen weiter durch
- Auf GitHub: 0.10.0.0 ist hochgeladen, der Tag `v0.10.0.0` liegt auf origin

**Nicht geprüft**

- Halten und Ziehen der Läden mit dem Finger auf dem Handy (nur mit der Maus; bei den Kacheln hat es funktioniert)
- Zählung nach Häufigkeit mit echter Benutzung über längere Zeit (die importierten Daten haben keinen Verlauf)
- Läden umbenennen oder löschen (gibt es noch nicht)
- Safari, iOS und andere Browser

## 0.10.0.0 – Kategorien verwalten, Artikelblatt kurz (2026-12-01)

Art: Funktion

- **Artikelblatt:** Kategorie und Läden stehen hinter je einem Button (Zeile mit Pfeil). Das Blatt ist wieder kurz (Name, Anzahl, Einheit, Priorität, Notiz). Dasselbe gilt für «Neuer Artikel»
- **Automatisch speichern:** Änderungen im Artikelblatt werden beim Schliessen gespeichert (X, Tippen daneben, «Fertig», Escape). Es erscheint «Gespeichert» mit «Rückgängig» (stellt den Stand von vor dem Öffnen her). Geht die App in den Hintergrund, wird eine gültige Änderung still gespeichert. Ist etwas ungültig (Name leer oder doppelt, Anzahl 0, kein Laden), schliesst das Blatt nicht und zeigt den Fehler, dazu «Änderungen verwerfen». Ohne Änderung kommt keine Meldung
- **Kategorie wählen:** eigenes Blatt, nach Oberkategorie gruppiert, 2 Kacheln pro Reihe. Unter dem Namen stehen klein die bekanntesten Artikel, zum Beispiel «Glace, Erbsen, …» (Priorität, dann Häufigkeit, dann Alphabet). Kurzer Tipp wählt aus
- **Kategorie bearbeiten:** 1 Sekunde halten und loslassen: Name, Farbe, Oberkategorie, Löschen. Löschen fragt nach, die Artikel wechseln nach «Ohne Kategorie», «Rückgängig» bringt alles zurück. «Ohne Kategorie» ist fest, nur die Farbe lässt sich ändern. «+ Neue Kategorie» in jeder Gruppe
- **Kategorien verschieben:** nach dem Halten ziehen, die Nachbarn weichen ab etwa einem Drittel Überdeckung aus (innerhalb einer Oberkategorie; in eine andere Gruppe über «Bearbeiten»)
- **Läden wählen:** eigenes Blatt mit Häkchen, nach Rubrik gruppiert
- Kontrast der leeren Sterne im dunklen Modus verbessert. Die Meldung unten blockiert keine Taps mehr. Escape schliesst nur das oberste Blatt

**Geprüft**

- 80 automatische Tests (neu: Kategorien anlegen, ändern, löschen und zurückholen, verschieben, Beispielartikel), Typprüfung ohne Fehler
- Browsertest in 380 px Breite mit den 814 Artikeln (neu 26 Prüfungen): Neuer Artikel mit Buttons, Blatt ohne langes Scrollen, Beispielartikel in 23 Kategorien, Auswahl per Tipp, Läden-Auswahl, automatisches Speichern mit «Gespeichert», Rückgängig (Kategorie, Anzahl, Läden), leerer Name hält das Blatt offen, Verwerfen, kein Hinweis ohne Änderung, Kategorie umbenennen, Farbe, doppelter Name, löschen und Rückgängig, neue Kategorie, Platzhalter, Nachbar weicht aus, Reihenfolge bleibt nach Neuladen, keine Konsolenfehler
- Alle früheren Browsertests laufen weiter durch (angepasst auf die neuen Buttons)
- Beim Testen gefunden und behoben: «Rückgängig» nach dem automatischen Speichern schlug fehl, weil das Blatt schon weg war

**Nicht geprüft**

- Halten und Ziehen der Kategorien mit dem Finger auf dem Handy (nur mit der Maus; bei den Kacheln hat es funktioniert)
- Speichern beim Wechsel in eine andere App (der Hintergrund-Zweig ist nicht im Browsertest enthalten)
- Oberkategorien selbst bearbeiten (kommt später)
- Safari, iOS und andere Browser

## 0.9.0.0 – Feinschliff nach dem Handytest (2026-12-01)

Art: Funktion

- **Schriftgrösse:** «AAA» skaliert nur noch die Texte in den Kacheln, in den Läden und in den Artikellisten, und kleiner als vorher (gross +10 %, sehr gross +22 %; vorher +18 % und +38 % auf alles). Kopfzeile, Begrüssung, Datum und Titel der Seiten bleiben gleich
- **AAA-Zeichen:** Es zeigt drei A in drei Grössen, das gewählte ist fett, die anderen sind normal. Die Zeichen selbst wachsen nicht mehr mit. «Max Butler» in der Kopfzeile bricht nicht mehr um
- **Suche:** Der gefundene Teil ist gelb hinterlegt (Suche überall, «+»-Suche, Lupe in der Liste). Umlaute und Gross/Klein zählen wie bei der Suche. Die Lupe in der Liste weist darauf hin, wenn der Treffer im anderen Reiter liegt
- **Kacheln verschieben:** Die gehobene Kachel folgt dem Finger, an ihrer Stelle bleibt ein gestrichelter Platzhalter. Ab etwa einem Drittel Überdeckung machen die anderen Kacheln sofort Platz, und die Kachel bleibt dort liegen, wo der Platzhalter ist. Nimmt der Browser die Berührung doch an sich, gilt die bisherige Anordnung als abgesetzt statt zurückzuspringen
- **Kachelfarben:** Die gewählte Farbe ist jetzt auch im hellen Modus deutlich sichtbar (Kachel kräftiger eingefärbt, Symbol und Text passend). Die Farbpunkte in «Rubrik bearbeiten» zeigen die Kachelfarbe

**Geprüft**

- 75 automatische Tests (neu: Hervorhebung mit Umlauten, Gross/Klein, Wortanfang), Typprüfung ohne Fehler
- Browsertest in 360 und 380 px Breite: Kopfzeilentexte gleich gross auf allen Stufen, Kachel +10 % und +22 %, Läden und Artikelnamen skaliert, Seitentitel unverändert, AAA-Zeichen gleich gross und gewähltes fett, Hervorhebung gelb in drei Suchen, Platzhalter beim Anheben, unter 1/3 Überdeckung bleibt alles, ab etwa 1/3 weicht die Nachbarkachel sofort aus, Reihenfolge bleibt nach Neuladen, Farbe Grün im hellen Modus (Farbton 150, Sättigung 0,63), keine Konsolenfehler
- Alle früheren Browsertests laufen weiter durch

**Nicht geprüft**

- **Verschieben mit dem Finger auf dem Handy.** Dein Handytest hat gezeigt, dass die Kachel am alten Ort landete. Die Ursache habe ich nicht gesehen. Ich vermute, dass der Browser die Berührung als Scrollen übernommen hat. Das ist jetzt anders aufgefangen, aber nur mit der Maus nachgestellt
- Farbwirkung im dunklen Modus (ich habe die Werte geändert, aber nur im hellen Modus als Bild angesehen)
- Safari, iOS und andere Browser

## 0.8.0.0 – Artikel bearbeiten (2026-12-01)

Art: Funktion

- Tipp auf den Namen eines Artikels in einer Liste öffnet das Blatt «Artikel» (das Häkchen links bleibt zum Abhaken)
- Änderbar: Name (bleibt eindeutig), Anzahl und Einheit (gelten für die Rubrik, aus der du kommst), Kategorie (farbige Kacheln), Priorität mit 1 bis 5 Sternen (nochmals auf den gewählten Stern tippen setzt zurück), Notiz
- «Wo gibt es den Artikel?»: Läden und Listen aller Rubriken zum An- und Abhaken, auch neue Rubriken. Wird in einer Rubrik der letzte Laden abgewählt, verschwindet der Artikel dort (mit Hinweis), seine Daten in den anderen Rubriken bleiben. Mindestens ein Laden bleibt Pflicht
- Priorität gilt pro Artikel. In der Liste stehen unter dem Namen Menge, Sterne und Notiz
- Artikel löschen mit Rückfrage und Rückgängig (weich: bleibt in der Datenbank und in der Sicherung)
- Behoben: Wird ein Artikel aus einer Rubrik entfernt und später über die Suche wieder aufgenommen, geht das jetzt (die frühere Zuordnung wird wieder belebt)

**Geprüft**

- 71 automatische Tests (neu: Name, Priorität, Notiz, Menge, Läden über mehrere Rubriken, Entfernen und Wiederaufnahme ohne doppelte Zeilen, Prüfungen vor dem Schreiben, weich löschen und zurückholen), Typprüfung ohne Fehler
- Browsertest in 380 px Breite mit den 814 Artikeln (19 Prüfungen): Öffnen per Tipp, Kategorie wechseln, Menge, Sterne, Notiz, Umbenennen, Zuordnung zu Coop und zu Adelboden (Reisen), Fundorte in der Suche, Entfernen aus Shoppen mit Hinweis, Wiederaufnahme über «+», Speichern gesperrt ohne Laden, doppelter Name abgelehnt, Löschen und Rückgängig, keine Konsolenfehler
- Regressionstests von 0.3.0.0 bis 0.7.0.0 bestanden
- Auf GitHub: Pushes bis 0.6.0.0 angekommen, die Tags bis v0.5.0.0 liegen auf origin. Die Läufe auf GitHub sind von mir nicht geprüft

**Nicht geprüft**

- Echtes Android-Handy (Tastatur im Blatt, Scrollen bei langem Blatt)
- Mehrere Artikel gleichzeitig bearbeiten oder Massenänderungen (gibt es noch nicht)
- Eigene Kategorien anlegen, umbenennen oder verschieben (kommt in 0.9.0.0)
- Safari, iOS und andere Browser

## 0.7.0.0 – Kacheln verschieben (2026-12-01)

Art: Funktion

- Kachel 1 Sekunde halten (vorher 0,5 s): sie hebt sich an und vibriert kurz. Loslassen ohne Bewegung öffnet «Rubrik bearbeiten», Ziehen auf eine andere Kachel und Loslassen verschiebt sie. Die Reihenfolge bleibt gespeichert
- Die Zielkachel wird beim Ziehen gestrichelt markiert. Ein kurzes Halten (unter 1 s) löst nichts aus, ein kurzer Tipp öffnet die Rubrik
- Hinweistext unter den Kacheln

**Geprüft**

- 66 automatische Tests (neu: Reihenfolge speichern, falsche Listen ablehnen), Typprüfung ohne Fehler
- Browsertest in 360 px Breite (19 Prüfungen): 0,6 s Halten löst nichts aus, nach 1 s ist die Kachel angehoben, Zielkachel markiert, verschoben, kein Bearbeiten nach dem Verschieben, Reihenfolge bleibt nach Neuladen, Bearbeiten, Umbenennen, Farbe, Löschen und Rückgängig wie in 0.6.0.0, keine Konsolenfehler
- Regressionstest von 0.5.0.0 bestanden

**Nicht geprüft**

- Verschieben mit dem Finger auf einem echten Android-Handy: im Test nur mit der Maus. Ob der Browser das Scrollen beim Ziehen wirklich unterdrückt (das ist per Code vorgesehen), zeigt erst das Handy
- Verschieben bei sehr vielen Kacheln (Scrollen während des Ziehens)
- Safari, iOS und andere Browser

## 0.6.0.0 – Kacheln bearbeiten (2026-12-01)

Art: Funktion

- Langer Druck (ca. 0,5 s) auf eine Kachel öffnet «Rubrik bearbeiten»: umbenennen, Farbe aus 9 Tönen wählen, löschen. Ein kurzer Tipp öffnet die Rubrik wie bisher
- Löschen fragt nach (mit Zahl der Läden und Artikel) und lässt sich danach mit «Rückgängig» zurückholen. Die Artikel bleiben erhalten, Läden und Zuordnungen bleiben im Hintergrund erhalten. Der Name muss eindeutig bleiben, auch beim Zurückholen
- Shoppen zeigt einen Einkaufswagen (bestehende Daten wechseln automatisch), die Symbole auf den Kacheln sind grösser (52 statt 36 px)

**Geprüft**

- 64 automatische Tests (neu: umbenennen, Farbe, doppelter Name, weich löschen, zurückholen, Name inzwischen vergeben), Typprüfung ohne Fehler
- Browsertest in 360 px Breite (13 Prüfungen): Symbolgrösse, Einkaufswagen, kurzer Tipp öffnet, langer Druck bearbeitet, umbenennen, Farbe, doppelter Name abgelehnt, Rückfrage vor dem Löschen, löschen, Rückgängig, bleibt nach Neuladen, keine Konsolenfehler
- Regressionstests von 0.4.0.0 und 0.5.0.0 bestanden
- Push von 0.5.0.0 ist auf origin angekommen, Tag `v0.4.0.0` liegt dort

**Nicht geprüft**

- Langer Druck mit dem Finger auf einem echten Android-Handy (im Test nur mit der Maus; Vibration und das Kontextmenü des Browsers sind ungeprüft)
- Gelöschte Rubriken mit vielen Läden und Artikeln: ihre Daten bleiben unsichtbar in der Datenbank (und in der Sicherung). Eine endgültige Löschung gibt es noch nicht
- Safari, iOS und andere Browser

## 0.5.0.0 – Schrift und Dunkelmodus auf dem Startbildschirm (2026-12-01)

Art: Funktion

- Knopf «AAA» in der Kopfzeile des Startbildschirms: schaltet die Schriftgrösse durch (normal, gross, sehr gross). Die Wahl bleibt gespeichert und gilt in der ganzen App
- Knopf Mond/Sonne daneben schaltet zwischen Hell und Dunkel um. Er richtet sich nach dem, was gerade sichtbar ist (auch bei «System»), und ist mit der Wahl in den Einstellungen verbunden
- Kacheln und Kopfzeile bleiben bei grosser Schrift in 360 px Breite ohne seitliches Scrollen (Kachelraster korrigiert)

**Geprüft**

- 61 automatische Tests, Typprüfung ohne Fehler
- Browsertest in 360 px Breite (12 Prüfungen): drei Stufen mit 16, 18,9 und 22,1 px, kein seitliches Scrollen, Stufe und Dunkelmodus bleiben nach Neuladen, Rückschalten auf Hell, Einstellungen zeigen dieselbe Wahl, keine Konsolenfehler
- Regressionstest von 0.4.0.0 bestanden
- Workflows von 0.3.0.0 sind durchgelaufen, Tag `v0.3.0.0` liegt auf origin. Der Push von 0.4.0.0 ist angekommen, dessen Läufe sind von mir nicht geprüft

**Nicht geprüft**

- Echtes Android-Handy (Touch, Systemschrift, Tastatur)
- Schriftstufen «gross» und «sehr gross» in den Listen, in den Formularen und in der Suche nur teilweise angesehen (nur Startbildschirm als Bild geprüft)
- Safari, iOS und andere Browser

## 0.4.0.0 – Artikel überall hinzufügen (2026-12-01)

Art: Funktion

- Globale Lupe (Start, Rubrikseite): Ohne Treffer, und auch unter den Treffern, steht «+ «Name» hinzufügen»
- Das Formular «Neuer Artikel» zeigt alle Läden und Listen, gruppiert nach Rubrik (Shoppen · Läden, Reisen · Listen, ToDo · Listen). Mindestens eine Auswahl ist Pflicht. Der Artikel wird einmal angelegt (global) und steht in jeder gewählten Rubrik auf «benötigt»
- Aus einer Liste heraus ist deren Laden schon angehakt, aus der Rubrikseite steht die Rubrik zuoberst
- Lupe in der Kopfzeile eines Ladens filtert nur diese Liste (beide Reiter, Zähler passen sich an). Das «+» unten rechts sucht weiterhin in allen Artikeln und legt neue an

**Geprüft**

- 61 automatische Tests (neu: Artikel in mehreren Rubriken anlegen, Pflichtfelder und falsche Zuordnung), Typprüfung ohne Fehler
- Browsertest in Handybreite mit der echten Datenmenge (814 Artikel): «+ hinzufügen» ohne Treffer, Name vorausgefüllt, Gruppen Shoppen/Reisen/ToDo, Speichern gesperrt ohne Kategorie oder Liste, Anlegen in Migros und Adelboden, Kacheln 105 und 8, Fundorte in 2 Rubriken, Coop-Filter zeigt keinen Artikel aus der Migros, Filter zeigt nur passende, «+» sucht weiter überall, keine Konsolenfehler
- Regressionstest von 0.3.0.0 bestanden
- Workflows von 0.3.0.0: Push ist auf origin angekommen, die Läufe auf GitHub sind von mir nicht geprüft

**Nicht geprüft**

- Echtes Android-Handy (Touch, Tastatur, Scrollen)
- Zeitpunkt nach dem Speichern: Kacheln zählen auf dem Startbildschirm kurz verzögert um (im Test nach ca. 0,5 s richtig)
- Safari, iOS und andere Browser

## 0.3.0.0 – Suche überall (2026-12-01)

Art: Funktion

- Lupe auf dem Startbildschirm und auf der Rubrikseite: Sofort-Suche über alle Rubriken
- Jeder Treffer zeigt, wo der Artikel steht (Rubrik, Reiter, Läden bzw. Listen); ein Tipp öffnet die Liste
- Skript `scripts/rshopping_zu_sicherung.py` verarbeitet mehrere rShopping-Sicherungen auf einmal (Einkaufen, Reisen, ToDo) zu einer Sicherung. Gleiche Artikel in mehreren Rubriken werden ein Artikel mit je einem Status, eigene Kategorien aus Reisen kommen unter «Reise & Freizeit», Tippfehler in Listennamen lassen sich mit `--ersetze` korrigieren

**Geprüft**

- 59 automatische Tests (neu: Fundorte eines Artikels), Typprüfung ohne Fehler
- Browsertest in Handybreite mit allen drei rShopping-Sicherungen (814 Artikel nach Zusammenführen): Kacheln 104 / 7 / 16, Suche «zahnpaste» findet Shoppen und Reisen, Treffer öffnet die Liste, 7 Reise-Listen, Tippfehler «Tagesaudflug» korrigiert, Reise-Kategorien unter «Reise & Freizeit», ToDo mit 16 offenen Aufgaben, keine Konsolenfehler
- Regressionstest der Abläufe von 0.2.0.0 (26 Prüfungen) bestanden
- Workflows von 0.2.0.0 sind auf GitHub durchgelaufen, der Tag `v0.2.0.0` liegt auf origin

**Nicht geprüft**

- Echtes Android-Handy (Touch, Tastatur, Scrollen)
- Suche mit sehr vielen Treffern auf dem Handy
- Kategorien bearbeiten (kommt als Nächstes)
- Safari, iOS und andere Browser

## 0.2.0.0 – Läden und Artikel (2026-12-01)

Art: Funktion

- Läden (bzw. Listen) einer Rubrik anlegen, als Liste mit Zähler und Vorschau der ersten Artikel
- Artikel anlegen mit Pflichtfeldern (Name, Anzahl, Kategorie, mindestens ein Laden), Einheit optional
- Sofort-Suche mit «+ hinzufügen», sortiert nach Häufigkeit und zuletzt benutzt; Treffer aus anderen Rubriken lassen sich übernehmen
- Reiter Einkauf und Auswahl; Abhaken gilt in allen Läden der Rubrik, die Zuordnung bleibt; Rückgängig; «Auch diesem Laden zuordnen?»
- 15 Startkategorien in 4 Oberkategorien, Auswahl als farbige Kacheln (3 pro Reihe); bestehende Installationen bekommen sie beim nächsten Start nachgeliefert
- Kachel am Start zeigt die Zahl der Artikel auf der Liste
- Skript `scripts/rshopping_zu_sicherung.py`: wandelt eine rShopping-Sicherung in eine Sicherung für Max Butler um (Läden, Artikel, Kategorien nach Nummer, Anzahl, Einheit, Notiz, Barcodes, Preise, höchste Priorität; gleich benannte Artikel werden zusammengeführt, Grössenangaben kommen in die Notiz)
- Neu im Datenmodell: Farbe der Kategorie, Position der Rubrik

**Geprüft**

- 58 automatische Tests (11 neue für Kategorien, Läden, Artikel, Status, Zähler, Suche), Typprüfung ohne Fehler
- Browsertest in Handybreite, 26 Prüfungen in zwei Läufen: Läden und Artikel anlegen, Pflichtfelder, doppelte Namen, quadratische Kategorie-Kacheln, Sofort-Suche («sc» findet nur Schokolade und Schraube), Abhaken gilt überall, Rückgängig, Neuladen, Artikel anlegen im Offline-Modus, keine Konsolenfehler
- Echte rShopping-Sicherung (662 Artikel nach Zusammenführen, 14 Läden, 984 Zuordnungen) in der gebauten App eingespielt. Die Zähler je Laden stimmen mit dem Original überein (Abweichungen von höchstens 1 durch zusammengeführte Namen), ein Laden mit 244 Artikeln öffnet in 128 ms
- Workflows von 0.1.0.0 (Seite veröffentlichen, Version taggen) laufen auf GitHub durch, der Tag `v0.1.0.0` liegt auf origin
- Beim Testen gefunden und behoben: fehlende Symbole (Häkchen, Lupe)

**Nicht geprüft**

- Echtes Android-Handy (Touch, Tastatur, Scrollen, Dauer bei vielen Artikeln)
- Kategorien ändern, verschieben und einfärben (kommt in 0.3.0.0)
- Zwei Rubriken mit demselben Artikel in der Oberfläche (die Datenfunktion ist getestet)
- Safari, iOS und andere Browser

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
