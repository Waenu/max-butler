# Universal List Manager (ULM) – Konzept v2

Stand: 2026-11-29 · Status: **von Wänu bestätigt, mit Erweiterung Online-Bestellungen (Abschnitt 11a)** · Arbeitstitel: Universal List Manager (ULM), App-Name: **Max Butler** (gewählt von Wänu) · Umsetzungsstand siehe Abschnitt 19

Dieses Dokument ersetzt das PDF «Projektkonzept». Es fasst die Besprechungen mit Wänu zusammen. Wo das PDF widerspricht, gilt dieses Dokument. Was nicht verifiziert ist, steht in Abschnitt 18.

---

## 1. Ziel

Eine eigene, Android-optimierte **PWA** (Progressive Web App) auf GitHub-Basis als Nachbau und Verbesserung von rShopping List. Kein APK nötig. Sie dient Silvan und Marianne gemeinsam, mit persönlichen Bereichen, Echtzeit-Abgleich und Offline-Betrieb.

Kernidee: **Ein globaler Artikelstamm.** Ein Artikel wird einmal erfasst und kann in beliebig vielen Rubriken und Listen (Läden) verwendet werden.

Verbesserungen gegenüber rShopping List (Auswahl): Sofort-Suche mit «+», zwei Benutzer mit Privat-Funktion, verschiebbare Kategorien (statt Nummern im Namen), Sortier-Dropdown über der Liste, Preisrechner mit Grundpreis, CHF statt €, Hell/Dunkel/Farben, Papierkorb.

## 2. Benutzer

- Zwei Benutzer: **Silvan** und **Marianne**, ein gemeinsamer Haushalt.
- Anmeldung mit eigenem Konto. Die Anmeldung bleibt auf dem Handy gespeichert. Die App erkennt den Benutzer, nicht das Gerät.
- **Einstellungen, Pins und Reihenfolgen sind persönlich** und folgen der Person auf jedes Gerät.
- Anzeige «Von mir / Von Marianne / Alle» im Laden (siehe 5).

## 3. Bedienkonzept

Begriffe: **Kachel** = grosses Quadrat zum Antippen. **Chip** = kleines, abgerundetes Feld, meist in einer Reihe (Filter). Vorschlag: Rubriken am Startscreen als Kacheln (2 Spalten × 3 Reihen, «+» als letzte Kachel), Chips für Kategorien und Gruppen, Läden als Liste. Bestätigt von Wänu.

**Bezeichnungen der Zustände** (Vorgabe pro Rubrik, jederzeit umbenennbar, «benötigt» und «vorhanden» waren Wänu zu sperrig): Shoppen **Einkauf / Auswahl**, Reisen **Packen / Auswahl**, ToDo **Offen / Erledigt**, Lager **Nachkaufen / Bestand**. Die Kachel zeigt «9 Artikel» (ToDo: «3 offen»). Intern heissen die Zustände in diesem Dokument und im Datenmodell weiterhin «benötigt» (= Tab 1, aktiv) und «vorhanden» (= Tab 2, Auswahl).

1. **Startscreen:** Rubriken als **Kacheln** (4–6, verschiebbar, pro Person). Beim ersten Start: **Reisen, Shoppen, ToDo** und ein **«+»** für weitere (siehe 9). Dazu ein **Zähler «Offene Bestellungen»** (siehe 11a).
2. **Rubrik gewählt:** Läden/Listen als **Liste mit Zähler** («Migros – 5 benötigt»). Verschiebbar per Griff (≡), bis zu **3 Pins** oben. Reihenfolge und Pins sind persönlich.
3. **Im Laden:** Tabs **Benötigt** und **Vorhanden** (in Rubriken mit Online-Händlern zusätzlich **Unterwegs**). Ein Artikel steht immer nur in einem der beiden. Filter nach Gruppen. Vorhanden ist nach Kategorien gegliedert (einklappbar, Oberkategorien). **Kategorie-Chips** blenden Kategorien in beiden Tabs ein oder aus (siehe 8).
4. **Sortier-Dropdown** (klein, über der Liste) mit 3 Favoriten (Voreinstellung wie in rShopping: Benötigt–Priorität–Namen / Namen–Benötigt–Kategorie / Priorität–Kategorie–Namen), «Eigene…» (3 Stufen) und «Manuell».
5. **Zwei Lupen:** grosse Lupe = globale Suche, kleine Lupe = nur im aktuellen Laden.
6. **Abhaken:** grosses Häkchen links. Nach dem Abhaken erscheint eine **Rückgängig-Meldung**, weil die Wirkung rubrikweit ist.
7. **Verschieben per Finger nur am Griff (≡)**, damit Scrollen und Wischen frei bleiben.
8. **Artikel antippen** öffnet die Details: Anzahl (+/−), Einheit, Priorität, Notiz, Kategorie und **Läden-Zuordnung** wie bei rShopping: Zeile «bei Landi & Volg» und Knopf «Andere Läden (n)», der eine eigene Ansicht mit allen Läden als Häkchen-Liste öffnet (mit Speichern und Abbrechen), auch rubrikübergreifend (z.B. Rotwein in Reisen › Adelboden und in den Läden von Shoppen). Zuordnen heisst nur «gibt es dort». Benötigt wird der Artikel erst, wenn er auf «benötigt» gesetzt wird. Ein Artikel behält in seiner aktuellen Rubrik mindestens einen Laden bzw. eine Liste.

## 4. Sofort-Suche und Schnellanlage

- Eingabe filtert den Artikelstamm sofort per **Präfix** (Gross/Klein egal, Umlaute mitgedacht: «ap» findet «Äpfel»). Danach Teilwort-Treffer.
- Sortierung der Treffer nach Häufigkeit **in der aktuellen Rubrik**, dann zuletzt benutzt.
- **Erster Buchstabe automatisch gross** (Tastatur-Hinweis plus Normalisierung beim Speichern).
- Kein Treffer: **«+ Mehl hinzufügen»**. Die Maske hat Name, Anzahl 1 und den aktuellen Laden vorausgewählt. Nur die Kategorie muss gewählt werden.
- Treffer antippen: Artikel wird benötigt, in allen seinen Läden. Gehört er dem aktuellen Laden noch nicht, fragt die App **«Auch diesem Laden zuordnen?»**.
- Hinweis bei ähnlichen Namen («7er Nuss» / «7ner Nuss») beim Anlegen. Keine Einträge ohne Namen.

## 5. Mehrere Benutzer im Laden

- Jede Aktivierung von «benötigt» speichert **wer** (Anforderung). Brauchen beide Milch: **ein Eintrag mit beiden Namen**, Menge von Hand.
- Kürzel (S / M) beim Artikel. Filter **Alle / Von mir / Von Marianne**, Voreinstellung **Alle** (verhindert Doppelkäufe).
- Der Verlauf speichert, wer gekauft hat, wann und wo.

## 6. Datenmodell

Alle IDs sind UUIDs (clientseitig erzeugt). Jede Tabelle hat `erstellt_am`, `geaendert_am`, `geloescht_am` (Papierkorb statt endgültigem Löschen).

| Entität | Wichtige Felder |
|---|---|
| **Benutzer** | Name, Konto, persönliche Einstellungen (JSON) |
| **Rubrik** | Name, Bezeichnung «benötigt»/«vorhanden» (umbenennbar), Bezeichnung der Listen (Laden, Lager, Ort …), Farbe, Besitzer, Freigabe für den anderen Benutzer |
| **Oberkategorie** (global) | Name, Position |
| **Kategorie** (global) | Oberkategorie (optional), Name, Farbe, Position |
| **Liste** (Laden, Reise, Projekt) | Rubrik, Name, Option «Online-Händler», Option «Bestand führen», optional «Bestand anzeigen von» (Entwurf, 12a) |
| **Benutzer-Liste** | Pin, persönliche Position, ausgeblendete Kategorien für die Auswahl (Entwurf) |
| **Einheit** | Name, Art (Gewicht, Volumen, Länge, Stück, Sonstige), optional Umrechnung in eine Basiseinheit |
| **Artikel** (global) | Name, normalisierter Name, **Kategorie**, Priorität (0–5), Notiz, Standardeinheit, Barcodes, Produktinfos, Foto, Sichtbarkeit (gemeinsam/privat), Besitzer |
| **Artikel-Rubrik** | Artikel, Rubrik, **Status** (benötigt / bestellt / vorhanden), Anzahl, Einheit, zuletzt gekauft von/am |
| **Artikel-Liste** | Artikel, Liste, Preis (optional), Gang (optional), Bestand, Mindestbestand (später) und «zuletzt geprüft am» (nur bei «Bestand führen», Entwurf) |
| **Anforderung** | Artikel, Rubrik, Benutzer, Zeitpunkt (wer hat «benötigt» gesetzt) |
| **Artikel-Reihenfolge** | Benutzer, Liste, Artikel, Position (nur bei Sortierung «Manuell», **pro Person**) |
| **Verlauf** | Artikel, Rubrik, Liste, Benutzer, Aktion, Zeit, Anzahl (speist Häufigkeit und Rückgängig) |
| **Bestellung** | Rubrik, Online-Händler (Liste), Datum, Nummer, Status (bestellt/erhalten), bezahlt (ja/nein), Betrag (optional), Notiz, Sichtbarkeit, Besitzer |
| **Bestellposition** | Bestellung, Artikel, Anzahl |

### Verbindliche Regeln

1. Artikel existieren unabhängig von Rubriken und Listen. Eine Namensänderung gilt überall.
2. **Der Status benötigt/vorhanden gilt pro Rubrik.** Abhaken macht den Artikel in der ganzen Rubrik «vorhanden», also in allen Läden weg. Die Laden-Zuordnung bleibt gespeichert.
3. Zahnpasta in Reisen und im Einkauf ist **derselbe Artikel mit zwei unabhängigen Status.**
4. Preis und Gang hängen am Laden. **Priorität und Notiz hängen am Artikel.**
5. **Kategorien, Oberkategorien und Einheiten gelten global.** Ein Artikel hat überall dieselbe Kategorie (Pinsel bleibt Pinsel, also Werkzeug). Das vermeidet doppeltes Erfassen in mehreren Rubriken.
6. Eine Liste löschen löscht keine Artikel. Hängt ein Artikel nur an dieser Liste, fragt die App, wohin er verschoben wird.
7. Eine **Rubrik löschen** entfernt Listen, Status, Zuordnungen, Preise und Kategorien dieser Rubrik. Die Artikel bleiben im Stamm (Archiv). Papierkorb 30 Tage.
8. Konflikte: «zuletzt geändert gewinnt». Abhaken gewinnt gegenüber Löschen.

## 7. Artikel: Pflicht und optional

| Pflicht | Optional |
|---|---|
| Name | Einheit, Priorität (Sterne), Notiz, Foto |
| Anzahl (Standard 1) | Preis pro Laden |
| Kategorie | Gang pro Laden (Option, pro Person zuschaltbar) |
| Mindestens ein Laden (bzw. eine Liste) | Barcode, Privat-Häkchen |

In der Liste sichtbar: Sterne klein, Notiz-Symbol (Antippen zeigt die Notiz).

## 8. Kategorien

- Frei anlegbar, **per Finger verschiebbar**. Keine Nummern im Namen.
- Optional eine **Oberkategorie** darüber (z.B. Lebensmittel › Getränke), einklappbar und blockweise verschiebbar.
- Zuweisung auch per Mehrfachauswahl («diese 12 Artikel in Kategorie X»).
- Kategorien gelten **global** für alle Rubriken. Reihenfolge global, eine eigene Reihenfolge pro Laden ist später möglich.
- **Kategorie-Chips** über der Liste mit Zähler («Klamotten 12 · Werkzeug 5»): Antippen blendet die Kategorie in **Benötigt und Vorhanden** ein oder aus. «Alle einblenden» mit einem Tipp.
- Eine Hinweis-Zeile zeigt, solange etwas ausgeblendet ist: «3 Kategorien ausgeblendet (14 Artikel)». Die Auswahl wird pro Liste und Person gespeichert. Feste Ansichten (z.B. «Koffer») später.
- **Kategorie-Auswahl beim Anlegen als Kacheln** (3 pro Reihe, quadratisch, Name über mehrere Zeilen lesbar) oder als Chips, umschaltbar (statt Dropdown), nach Oberkategorie gruppiert. Tippen wählt. Jede Kategorie hat eine **frei wählbare Farbe**, die in der Auswahl, in den Chips der Liste, in den Überschriften und in den Zeilen erscheint. **Lang drücken** öffnet Name, Farbe und «In diesem Laden ausblenden». **«Anordnen»** schaltet das Verschieben per Finger ein (Reihenfolge global). Name und Farbe gelten für alle Benutzer, auch für Marianne.
- **Pro Laden ausblenden** (nur in der Auswahl beim Anlegen, die Artikel bleiben unberührt): Kategorien, die es in diesem Laden nicht gibt, erscheinen nicht. «Alle Kategorien» zeigt sie bei Bedarf. Offen: persönlich (Vorschlag) oder für beide.
- **«Kategorie zurücksetzen»:** alle Artikel einer Kategorie in der Liste wieder auf benötigt (Packlisten wiederverwenden).
- Beispiel: Beim Kofferpacken Lebensmittel, Werkzeug und Chemie ausblenden, nur Klamotten abhaken. Danach alles einblenden, dann zeigt «Benötigt», was noch fehlt (Pinsel, Kleber, Stecker).

## 9. Rubriken

- Frei anlegbar, umbenennbar, löschbar (Papierkorb). Vorlagen: Shoppen (Einkauf/Auswahl), Reisen (Packen/Auswahl), ToDo (Offen/Erledigt), Lager (Nachkaufen/Bestand, Listen heissen «Lager», Bestand an) oder leer.
- Jede Rubrik gehört einer Person und lässt sich für die andere **freigeben**. Löschen: Wänu alles, Marianne nur ihre eigenen (bestätigt).
- Beim **ersten Start** gibt es die Kacheln **Reisen, Shoppen, ToDo** und ein **«+»** für weitere Rubriken. Das sind nur Startvorschläge: Rubriken, Läden und Listen sind immer selbst anlegbar, umbenennbar und löschbar.
- Rubrik «Lebensmittel» entfällt.
- **Adelboden** ist **eine** Liste in Reisen (Klamotten, Ferienbedarf, Holz fürs Chemine, Wein …), getrennt über die Kategorie-Chips (Abschnitt 8) statt über zwei Listen.

## 10. Privat und Freigabe

- **Privat-Häkchen am Artikel:** Der andere sieht ihn nirgends (Liste, Suche, «Beide»-Ansicht, Summen).
- Durchgesetzt wird es **auf dem Server** (Row Level Security), nicht nur in der App.
- Artikel aus einer nicht freigegebenen Rubrik tauchen in der Suche des anderen nicht auf. Beim Freigeben einer Rubrik werden ihre Artikel sichtbar, ausser sie sind ausdrücklich privat markiert.

## 11. Preis, Summe, Preisrechner

- Preis pro Laden, **Gesamtsumme** der benötigten Artikel (Preis × Anzahl) pro Laden und gesamt. Artikel ohne Preis werden gemeldet («3 Artikel ohne Preis»).
- **Preisrechner:** beliebig viele Zeilen (Menge und Preis), Einheiten umgerechnet (g/kg, ml/dl/l), Rechenausdrücke wie `6*1.5`, Punkt oder Komma. Ausgabe: Grundpreis, günstigste Zeile markiert, Differenz in Prozent und CHF.
  - Beispiel: 500 g für 7.50 = 1.50 CHF/100 g. 650 g für 8.10 = 1.25 CHF/100 g. Die zweite ist 16.9 Prozent günstiger.
- Eigene Einheiten (Meterware, Pack …) werden nur mit gleichen Einheiten verglichen, ausser eine Umrechnung ist hinterlegt.
- Ergebnis lässt sich als Preis bei Artikel und Laden speichern.
- Später: Warnung «anderswo günstiger».

## 11a. Online-Bestellungen (Erweiterung)

Für Online-Händler (z.B. Galaxus, Amazon, Digitec). Kein vollständiges Rechnungsmodul, nur der Bestell- und Zahlungsstatus.

1. Eine Liste lässt sich als **«Online-Händler»** markieren. Dort bedeutet Abhaken **«bestellt»** statt «gekauft».
2. Der Artikel verschwindet aus «Benötigt» **in allen Listen der Rubrik** und erscheint unter **«Unterwegs»** (Artikel-Status «bestellt»).
3. Es entsteht eine **Bestellung** mit Händler, Datum, Nummer (optional), Artikeln und Anzahl, Status **bestellt → erhalten**, **bezahlt ja/nein**, optional Betrag und Notiz.
4. Wird die Bestellung **erhalten**, werden ihre Artikel «vorhanden». Der Zahlstatus ist davon unabhängig (man kann bezahlen, bevor die Ware kommt, oder umgekehrt).
5. **Zähler auf dem Hauptbildschirm: «Offene Bestellungen».** Offen heisst: **nicht erhalten ODER nicht bezahlt** (Annahme, siehe 18). Gezählt werden Bestellungen, nicht Artikel. Antippen öffnet die Liste mit Filter «nicht erhalten» / «nicht bezahlt».
6. **Privat-Regel:** Eine Bestellung mit privaten Artikeln (Geschenk) ist privat. Sie erscheint weder in der Liste noch im Zähler des anderen.
7. Funktioniert offline (Status ändern, Zähler). Abgleich mit dem anderen Benutzer folgt beim nächsten Senden.

Später (Ideenlager, nicht Teil von 11a): Teillieferungen, Zahlungsfrist mit «überfällig», Rechnung als PDF/Foto, Monatsübersicht.

## 12. Einheiten

Selbst anlegbar, umbenennbar, löschbar, verschiebbar. Vorschläge: Stk, g, kg, ml, dl, l, m. Standardeinheit pro Artikel (Milch: Liter).

## 12a. Lager (Bestand an Orten) – bestätigt (Mindestbestand später)

Anlass: Man nimmt Dinge (z.B. Rasierschaum) nach Adelboden mit, obwohl dort noch Vorrat liegt.

- Eine Liste bekommt die Option **«Bestand führen»** (Adelboden: ein, Migros: aus). Die Liste ist dann der Lagerort.
- Pro Artikel in dieser Liste: **Anzahl am Lager** (leer oder 0 = nichts da) und «zuletzt geprüft am».
- Dritter Tab **«Am Lager»** (ersetzt den Warenkorb-Zwischenzustand von rShopping), nur in Listen mit der Option.
- **Zeichen mit Zahl** beim Artikel («Adelboden: 2») in dieser Liste und in Listen, die auf den Bestand verweisen («Bestand anzeigen von»). Persönliche Option: nur verknüpfter Ort / alle Orte / aus.
- Die Zahl wird von Hand gepflegt, keine automatische Abbuchung.
- **Wo es gebraucht wird:** nur in Listen mit der Option, z.B. Reisen › Adelboden oder eine Rubrik «Zuhause» mit Lagern wie Werkstatt und Kosmetik. Dort heissen die Listen **«Lager»** statt «Laden» (Bezeichnung pro Rubrik umbenennbar).
- **Mindestbestand mit Alarm (später, das Feld wird von Anfang an mitgeführt):** z.B. WC-Papier in Adelboden 10 Rollen, Mindestbestand 5. Fällt der Bestand beim Pflegen auf 5 oder darunter, zeigt die App einen Alarm und schlägt vor, den Artikel auf «benötigt» zu setzen (bei Adelboden: für den Koffer). Der Check läuft in dem Moment, in dem die Zahl geändert wird. Er braucht keinen Hintergrunddienst und funktioniert offline. Eine echte Push-Benachrichtigung (z.B. wenn Marianne den Bestand ändert) bräuchte eine Serverfunktion und käme erst später.
- **Bestätigt (Wänu):** Anzahl, **Inventur-Ansicht** (alle Artikel des Lagers mit grossen +/−-Knöpfen) und das **Zeichen mit Zahl** nur in Listen, die auf das Lager verweisen.

## 13. Fotos, Barcode, Produktinfos (Erweiterung)

- **Fotos** sind eine Option pro Person: eigene Fotos an/aus, Produktfotos aus/Vorschau/gross. Verkleinerung beim Speichern (ca. 1000 px, Vorschau ca. 30 KB). Anzeige des belegten Speichers und «Fotos aufräumen». Privat gilt auch für Fotos.
- **Barcode-Scanner** über die Kamera, Auswertung lokal. Erkennt Artikel über gespeicherte Codes. Unbekannter Code: neu anlegen oder einem Artikel zuordnen.
- **Produktinfos** aus Open Food Facts (abschaltbar): Name, Marke, Inhalt, Zutaten, Allergene, Nährwerte, Nutri-Score, Herkunft, Labels. Im Artikel gespeichert (offline abrufbar), Allergene hervorgehoben, Inhalt dient dem Preisrechner. Alles überschreibbar. Quellenangabe nach Lizenz.

## 14. Einstellungen (persönlich)

Eigene, durchsuchbare Einstellungsseite, gruppiert. Zum Start:

- Gang zeigen (aus/ein)
- Vorhanden-Tab: alle Artikel oder nur dieser Laden (Voreinstellung: alle)
- Sortier-Favoriten
- Hell / Dunkel / System, Akzentfarbe, Farbe pro Rubrik
- Prioritäten zeigen, Summe zeigen, Info- und Notiz-Symbole
- Fotos und Produktinfos (siehe 13)

Weitere Schalter werden später ergänzt. Die Liste der gewünschten Optionen geht Wänu am Dienstag mit mir durch.

## 15. Offline und Synchronisation

**Prinzip: lokal zuerst.** Die App arbeitet immer auf der lokalen Datenbank im Handy (Dexie/IndexedDB). Änderungen werden in eine Warteschlange gelegt und gesendet, sobald Netz da ist. Eine Anzeige zeigt «N Änderungen noch nicht gesendet».

| Funktion | Ohne Netz |
|---|---|
| Listen, Artikel, Suche (beide Lupen), Sortieren | Ja |
| Abhaken, benötigt setzen, Rückgängig | Ja (Marianne sieht es erst nach dem Senden) |
| Artikel, Läden, Kategorien anlegen und bearbeiten, verschieben | Ja |
| Preisrechner, Summe, Einstellungen, Hell/Dunkel | Ja |
| Eigene Fotos aufnehmen | Ja (Upload später) |
| Barcode scannen, Artikel über Code finden | Ja |
| Export als Sicherungsdatei | Ja |
| Bestellungen ansehen, Status ändern (bestellt/erhalten/bezahlt), Zähler | Ja |
| Echtzeit-Abgleich mit Marianne | Nein, holt sich nach |
| Erste Installation und **erste Anmeldung** | Nein |
| Rubrik freigeben, Rechte ändern | Nein (Server) |
| Produktinfos aus dem Internet | Nein |
| Fotos von Marianne, die nicht lokal liegen | Nein |
| App-Update | Nein |

Risiken, die wir abfangen:
- Handyverlust vor dem Senden: die Anzeige für ungesendete Änderungen macht es sichtbar.
- Android kann Websitedaten löschen: Speicher wird als «dauerhaft» angefordert, Daten liegen zusätzlich auf dem Server, regelmässiger Export.
- Zwei Personen ändern dasselbe offline: letzte Änderung gewinnt, Abhaken gewinnt gegenüber Löschen.

## 16. Technik

- **Frontend:** TypeScript, Vite, Svelte (oder Preact), PWA (`vite-plugin-pwa`, Service Worker).
- **Lokal:** Dexie (IndexedDB).
- **Backend:** Supabase (Postgres, Login, Echtzeit, Storage, Row Level Security).
- **Hosting:** GitHub Pages, Deployment über GitHub Actions. Das Repo ist öffentlich und enthält **keine Daten**. Im Code steht nur der öffentliche Anon-Key, die Sicherheit kommt von den Zugriffsregeln.
- Oberfläche auf Deutsch (Schweizer Schreibweise), Beträge in CHF.

## 17. Phasenplan

| Phase | Inhalt |
|---|---|
| 0 | Konzept bestätigen, GitHub-Zugang klären, Repo, Supabase-Projekt, Exportdatei von rShopping |
| 1 | Grundgerüst, PWA, Hell/Dunkel, Login, Haushalt, Einstellungsgerüst |
| 2 | **Kern:** Rubriken, Läden-Liste (Pins, Drag), Artikel mit Pflichtfeldern, Sofort-Suche, benötigt/vorhanden, globales Abhaken, Kategorien und Oberkategorien, Einheiten, Priorität, Notiz, Sortier-Dropdown, Rückgängig, Offline und Sync, Privat und Freigabe, Anzeige wer es braucht, **Export/Backup (JSON)**, Papierkorb, Kategorie-Chips mit Ein-/Ausblenden und Zurücksetzen |
| 3 | Preis pro Laden, Gesamtsumme, Preisrechner, Lager pro Ort (12a, Entwurf) |
| 4 | **Online-Bestellungen** mit Zähler auf dem Hauptbildschirm (11a) |
| 5 | Text-/CSV-Import zur Schnellerfassung (ein rShopping-Import entfällt, siehe 19) |
| 6 | Fotos (Option) |
| 7 | Barcode-Scanner und Produktinfos |
| 8 | Gang (Option), Mindestbestand mit Alarm, weitere Einstellungen |

**Zurückgestellt:** Verleih-Funktion, Warenkorb/Kasse, vollständige Rechnungs- und Zahlungsverwaltung mit Fristen und Monatsübersicht (aus dem PDF, später als eigenes Modul, mit Privat-Regel). Der einfache Bestell- und Zahlstatus ist ab Phase 4 dabei (11a). Nicht umsetzbar in einer PWA: «Sperrbildschirm übersteuern», zuverlässige Push-Erinnerungen ohne Server.

## 18. Offene Punkte und Annahmen

**Annahmen (bitte bestätigen oder korrigieren):**
1. **Bestätigt (2026-12-01):** Marianne hat ein eigenes Handy und meldet sich mit eigenem Konto an, per **E-Mail-Link**.
2. «Standort auf 1» bei der Anzahl bedeutet «Standard 1».
3. Sortierung «sowohl als auch» bedeutet: Standard Kategorie, Priorität, Namen, mit Umschalter.
4. Die Oberkategorien entsprechen vermutlich den Blöcken deiner Nummern (01–07, 11–13, 21 und mehr).
5. **Bestätigt (2026-12-01):** Wänu (Silvan) darf alles löschen, Marianne nur ihre eigenen Rubriken und Einträge.
6. **Offene Bestellungen** = nicht erhalten ODER nicht bezahlt (Wänu schrieb «nicht erhalten und nicht bezahlt», das lässt beide Lesarten zu).
7. Bestellte Artikel stehen in einem dritten Bereich **«Unterwegs»**, nicht in «Benötigt» oder «Vorhanden».
8. **App-Name: «Max Butler»** (von Wänu gewählt, «Max» steht für den grossen Umfang). Technischer Arbeitstitel bleibt ULM. Repo-Name-Vorschlag `max-butler`, am Dienstag mit GitHub klären. Mögliche Namenskollisionen wurden nicht geprüft.

**Nicht verifiziert** (vor dem Start prüfen):
- Supabase Gratis-Plan: Pausierung bei Inaktivität, Speicherlimit für Fotos, Region (Schweiz oder EU)
- GitHub Pages für private Repos: meines Wissens nur mit bezahltem Plan
- Browser-Unterstützung der Barcode-Erkennung, Lizenz und Abdeckung von Open Food Facts

**Noch offen:**
- **Sichtbarkeit nach Benutzer (Wunsch von Wänu, für später, braucht Anmeldung):** Legt Marianne oder Silvan einen Artikel an, ist er standardmässig **nur für den Anleger sichtbar**. Für alle nur auf ausdrücklichen Wunsch, über einen einfachen Schalter «Für alle sichtbar». Im Artikel steht dann eine Markierung (Fahne oder ähnlich). Das Datenmodell hat das Feld `sichtbarkeit` am Artikel schon (heute immer «gemeinsam»). Umsetzung zusammen mit Login und Sync, sonst gibt es nur einen Benutzer
- Teillieferungen bei Bestellungen: wie oft, und braucht es sie?
- Randfälle der Freigabe (Artikel in zwei Rubriken mit unterschiedlicher Freigabe)
- GitHub-Verbindung: wird am Dienstag mit Wänu geklärt, bis dahin nur lokale Arbeit ohne Repo

## 19. Stand der Umsetzung

Stand 2026-12-01. Das Repo ist `Waenu/max-butler`, die App läuft unter https://waenu.github.io/max-butler/ (Version 0.1.0.0 veröffentlicht, Tag `v0.1.0.0`).

- **0.1.0.0 Grundgerüst** (veröffentlicht): PWA, Startscreen, Rubriken anlegen, lokale Datenbank mit dem Datenmodell, Einstellungen, Sicherung herunterladen und einspielen.
- **0.26.0.0**: Online-Felder im neuen Artikel (erzeugen die Bestellung mit), automatisches Speichern, Abos pro Monat pro rata (getrennt von der Kartenabrechnung), «Sonstiges» unten.
- **0.25.0.0 Online-Bestellungen und Abos** (zuerst nur in der Testversion): Reiter «Bestellungen» im Online-Laden mit Anbieter, Zahlungsart, Status (rot bis erhalten), Positionen mit URL, Monatsübersicht mit Rechnungsvergleich. Rubrik «Abos» für wiederkehrende Zahlungen (monatlich/jährlich, automatisch oder von Hand). Nur CHF.
- **0.24.0.0 Begrüssung**: 19 Sprüche, zufällig bei jedem App-Start, Platzhalter für den Namen.
- **0.23.0.0 Suche und Läden**: Laden in der Suche einzeln antippbar, Läden-Fenster sortierbar (Liste, A–Z, zuletzt benutzt).
- **0.22.0.0 Wischen**: Laden nach links wischen öffnet, im Laden nach rechts zurück (Touch, Schalter).
- **0.21.0.0 Anzeige**: Notiz als Symbol/Text/Laufschrift, Kopfzeile zweizeilig mit Home und Preisrechner, Warenkorb-Summe je Laden.
- **0.20.0.0 Abgleich**: privates GitHub-Repo, eine Datei je Tabelle, Zusammenführen je Zeile über `geaendertAm`, Streifen und Token-Warnung (Anleitung: `docs/github-token-abgleich.md`).
- **0.19.1.0 Preis pro Packung**: Packungsgrösse zum Preis, Grundpreis, Vergleich pro Stück in der Suche.
- **0.19.0.0 Günstigster Laden**: Suche überall zeigt Preise je Laden, der günstigste ist grün.
- **0.18.0.0 Bedienung**: «+» oben, Vorschläge beim Namen, Sortierer im Laden, feste Reiter, Kategorie-Auswahl als einklappbare Liste.
- **0.17.0.0 Warenkorb**: mittlerer Status mit eigenem Reiter, Zur Kasse, ausschaltbar.
- **0.16.0.0 Fotos**: Option, aufnehmen oder Galerie, auf 1000 px verkleinert, nicht in der Sicherung.
- **0.15.0.0 Kontrolltafel**: Einstellungen mit Schaltern für Anzeige und Knöpfe, Vorschauzeile unter den Läden (aus, Laufschrift, wechselnd).
- **0.14.0.0 Gruppen einklappen und verschieben**: Kategorien im Laden einklappbar (Standard zu), Reihenfolge je Laden, Suche springt zum Artikel.
- **0.13.0.0 Läden bearbeiten**: Name, Farbe, anheften und löschen mit Rückgängig.
- **0.12.0.0 Schnellmenü und Preise** (hochgeladen): ⋮-Menü pro Artikel, Preis je Laden, Vergleichsrechner, Summe je Laden.
- **0.11.0.0 Läden sortieren** (hochgeladen): Sortier-Knopf (eigene, A–Z, Häufigkeit), Läden per Halten und Ziehen verschieben, bis zu 3 oben anheften.
- **0.10.0.0 Kategorien verwalten** (hochgeladen): Kategorie und Läden hinter Buttons im Artikelblatt, automatisches Speichern, Kategorien bearbeiten, löschen, anlegen und verschieben, Beispielartikel.
- **0.9.0.0 Feinschliff nach dem Handytest** (hochgeladen): Schriftstufen nur für Kacheln und Listen, gelbe Hervorhebung in der Suche, Kacheln machen beim Ziehen Platz, kräftigere Kachelfarben.
- **0.8.0.0 Artikel bearbeiten** (hochgeladen): Tipp auf den Namen öffnet das Blatt (Name, Menge, Kategorie, Priorität pro Artikel, Notiz, Läden aller Rubriken, löschen mit Rückgängig).
- **0.7.0.0 Kacheln verschieben**: Kachel 1 Sekunde halten, loslassen = bearbeiten, ziehen = verschieben.
- **0.6.0.0 Kacheln bearbeiten** (hochgeladen): langer Druck auf eine Kachel zum Umbenennen, Umfärben und Löschen (weich, mit Rückgängig), Einkaufswagen für Shoppen, grössere Symbole.
- **0.5.0.0 Schrift und Dunkelmodus** (hochgeladen): Knopf «AAA» (drei Stufen) und Hell/Dunkel-Schalter auf dem Startbildschirm.
- **0.4.0.0 Artikel überall hinzufügen** (hochgeladen): «+ hinzufügen» in der globalen Lupe, Formular mit Läden und Listen aller Rubriken (Artikel global, Status je Rubrik). Die Lupe in einem Laden filtert nur diese Liste.
- **0.3.0.0 Suche überall** (hochgeladen): Lupe am Start und auf der Rubrikseite, Treffer zeigen die Fundorte in allen Rubriken. Der rShopping-Import verarbeitet Einkaufen, Reisen und ToDo zusammen.
- **0.2.0.0 Läden und Artikel** (veröffentlicht, Tag `v0.2.0.0`): Läden einer Rubrik, Artikel mit Pflichtfeldern, Sofort-Suche, Einkauf/Auswahl, Abhaken gilt überall, Rückgängig, 15 Startkategorien in 4 Oberkategorien (Auswahl als Kacheln).
- **rShopping-Import:** Die Sicherungsdatei von rShopping (SQLite) lässt sich mit `scripts/rshopping_zu_sicherung.py` in eine Max-Butler-Sicherung umwandeln. Das war der Ersatz für die ursprünglich geplante Text-/CSV-Erfassung (Phase 5). Die erzeugte Datei enthält persönliche Daten und gehört nicht ins Repo.
- **Noch offen** (nach Konzept): Kategorien verwalten, Läden anpinnen und verschieben (Wunsch von Wänu: Griff mit drei waagrechten Strichen pro Laden, Verschieben per Finger, als Option), Preis und Summe, Bestellungen, Lager, Fotos, Barcode, Anmeldung und Abgleich mit Marianne.

## 20. Mehrere Benutzer: Regeln (Entscheide von Wänu, 2026-12-01) – ZURÜCKGESTELLT

**Stand 2026-12-01:** Marianne kauft mit Notizzetteln ein und wird die App wohl nicht nutzen. Der Sync gilt deshalb **zuerst nur für Wänu** (ein Konto, Handy und PC). Dieser Abschnitt bleibt als Plan für den Fall, dass später jemand mitmacht. Das Datenmodell bleibt dafür offen (Anleger, gemeinsam und privat).

Gilt ab dem Sync mit Marianne (Supabase, Anmeldung per E-Mail-Code). Die Regeln stehen **in der Datenbank** (Row Level Security), nicht nur in der App, und werden mit zwei simulierten Benutzern getestet.

**Bausteine**

| Baustein | Gehört | Sichtbar | Pro Person |
|---|---|---|---|
| Rubrik | dem Anleger | beide, ausser «nur für mich» | aktiv oder ausgegraut |
| Laden (Liste) | dem Anleger | beide, ausser «nur für mich» | aktiv oder ausgegraut |
| Artikel | dem Anleger | die bestehenden 814 Artikel von Wänu: für beide. Neue: nur für den Anleger, «für alle» auf Wunsch (Fahne im Artikel) | – |
| Zuordnung Artikel → Laden | jedem für sich | nur für den, der sie macht | persönlich |
| Status (benötigt, Warenkorb, vorhanden) | je Artikel und Rubrik | **gemeinsam** (Warenkorb gemeinsam), «wer braucht es» steht dabei | – |
| Preis | Artikel in einem Laden | für beide gleich (Annahme zu «Preis zu Laden») | – |
| Kategorie | dem Anleger | für beide, in der eigenen Auswahl ausgrauen; **privat** erst später | – |

**Regel «wer sieht einen Artikel in einem Laden»:** (1) der Artikel ist für ihn sichtbar, (2) **er selbst** hat ihn diesem Laden zugeordnet, (3) Laden und Rubrik sind für ihn sichtbar und nicht ausgegraut, (4) der Status passt zum Reiter.

**Entscheide**
1. **Marianne beginnt mit leeren Läden.** Tippt sie «Milch» und es gibt Milch schon, wählt sie den vorhandenen Artikel (Vorschlag beim Namen), sonst legt sie einen neuen an. Ihre Ansicht eines Ladens ist leer, bis sie zuordnet. Sie darf alles hinzufügen, was nicht privat ist.
2. **Bedarf geht nicht verloren:** Braucht Marianne etwas, das bei Wänu in keinem Laden steht, erscheint es in der Zeile **«Ohne Laden»** der aktiven Rubrik.
3. **Ausgrauen:** Ein ausgegrauter Eintrag (Rubrik oder Laden) wird mit einem **Tipp aktiviert**. Das Ausgrauen steht im Blatt «Bearbeiten» («Für mich ausgrauen»), weil der lange Druck dort schon bearbeitet und verschiebt.
4. **Vorgaben:** Rubriken und Läden sind standardmässig für beide sichtbar (für den anderen ausgegraut), mit dem Schalter «nur für mich». Artikel sind standardmässig nur für den Anleger sichtbar.
5. **Löschen:** Wänu darf alles löschen, Marianne nur ihre eigenen Einträge (Rubriken, Läden, Artikel). Fremde Rubriken und Läden kann sie nur ausgrauen.
6. Ein nicht privater Artikel in einer fremden, ausgegrauten Rubrik (zum Beispiel «Schuhe» in Mariannes «Mode») erscheint beim anderen **in keiner Liste**, nur als Vorschlag beim Namen.

**Reihenfolge der Sync-Versionen (neu):** 0.20.0.0 Konto (Anmelden per E-Mail-Code), 0.21.0.0 Hochladen, 0.22.0.0 Abgleich zwischen den Geräten von Wänu mit Realtime und Warteschlange, danach nach Bedarf Fotos in der Wolke und die Mehrbenutzer-Regeln dieses Abschnitts.

**Idee für Marianne (noch nicht gebaut):** «Als Zettel teilen» bei jedem Laden (Textliste für WhatsApp oder SMS) und eine Druckansicht, damit sie von der App profitiert, ohne sie zu bedienen.
