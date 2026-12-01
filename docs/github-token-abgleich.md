# Abgleich über ein privates GitHub-Repo: Token, Ablauf, Erneuerung

Stand: 2026-12-01. Gilt für Max Butler und für Tschentomat.

**Herkunft der Ergänzungen:** Die Punkte zum Ablaufdatum, zur Prüfung des Tokens, zur Anzeige mit drei Zuständen und zum Testen kommen aus dem Projekt Tschentomat, wo der Token-Ablauf am 2026-12-01 gebaut und geprüft wurde. Sie sind unten als «geprüft bei Tschentomat» markiert.

**Wichtig:** Die Namen der Menüpunkte bei GitHub in Abschnitt 2 stammen aus meinem Wissen und sind für Max Butler nicht an den aktuellen Bildschirmen geprüft. Was nicht verifiziert ist, steht im Abschnitt «Offen und ungeprüft».

## 1. Worum es geht

Die App speichert ihre Daten auf dem Gerät (offline nutzbar). Damit Handy und PC dieselben Daten haben, gleicht sie sich über ein **privates** GitHub-Repo ab, zum Beispiel `max-butler-daten`. Dafür braucht die App einen **Zugangsschlüssel** (Token). Der Token ist wie ein Passwort nur für dieses eine Repo.

- Kein eigener Server, keine Anmeldung per E-Mail, kein Gratisplan, der pausiert.
- Jede Änderung ist ein Commit. Die Geschichte ist die Sicherung.
- Das Daten-Repo ist **privat**. Das Code-Repo (mit der App) darf öffentlich sein, die Daten gehören dort nie hinein.

## 2. Einrichten (einmal)

1. Auf GitHub ein **neues Repo** anlegen, Name zum Beispiel `max-butler-daten`, Sichtbarkeit **Private**. Haken bei **Add a README file** setzen (ein ganz leeres Repo ist ungeprüft, mit README geht es sicher).
2. Einen **Token** erzeugen:
   1. Auf GitHub oben rechts auf das Profilbild, dann **Settings**.
   2. Links ganz unten **Developer settings**.
   3. **Personal access tokens**, dann **Fine-grained tokens**, dann **Generate new token**.
   4. **Token name:** zum Beispiel `max-butler-abgleich`.
   5. **Expiration:** das Ablaufdatum wählen (Empfehlung: das Maximum, meist ein Jahr). **Das Datum notieren.**
   6. **Repository access:** **Only select repositories**, dann nur `max-butler-daten` wählen.
   7. **Permissions, Repository permissions:** **Contents** auf **Read and write**. Alles andere bleibt auf «No access» (Metadata ist automatisch lesbar).
   8. **Generate token.** Den Token **jetzt kopieren**. GitHub zeigt ihn nur einmal.
3. In der App unter Einstellungen den Token **einfügen** (nicht abtippen) und das **Ablaufdatum von Hand eintragen**. Das ist nötig: Die App kann das Datum nicht selbst lesen (siehe Abschnitt 6).
4. Das **erste** Gerät (mit deinen Daten) lädt beim Einschalten alles hoch.
5. Auf dem zweiten Gerät (PC oder Handy) ebenso den Token einfügen. Es gleicht erst ab, wenn du **«GitHub-Daten übernehmen»** wählst (ersetzt die Daten dieses Geräts, so entstehen keine doppelten Startrubriken). Das Kopieren geht am PC per Zwischenablage, auf das Handy zum Beispiel über eine Nachricht an dich selbst (danach die Nachricht löschen).

## 3. Sicherheit

- Den Token **nie** in einen Chat, in eine E-Mail, in ein Repo, in einen Changelog oder in einen Commit schreiben. Er gehört nur in die App.
- Er gilt **nur für ein Repo** und kann nur dessen Dateien lesen und schreiben. Mehr nicht.
- **Handy verloren oder Token verdächtig:** auf GitHub unter Developer settings den Token **löschen** (Revoke). Er funktioniert sofort nicht mehr. Dann einen neuen erzeugen.
- Der Token liegt im Speicher der App auf dem Gerät. Wer das Gerät entsperrt in der Hand hat, kann ihn lesen. Deshalb nur diese minimalen Rechte.

## 4. Was passiert, wenn der Token abläuft

- **Die App öffnet sich ganz normal** und arbeitet mit den lokalen Daten weiter. Nichts geht verloren, nichts wird blockiert.
- Nur der **Abgleich steht still**. Änderungen bleiben auf dem Gerät als «noch nicht gesendet» markiert.
- Die App zeigt es **deutlich** mit einem Streifen in **drei Zuständen**:
  - **grün:** alles in Ordnung, Zeitpunkt der letzten erfolgreichen Übertragung.
  - **gelb:** Vorwarnung («Dein Token läuft in 12 Tagen ab») oder fehlendes Datum («Trage das Ablaufdatum ein»).
  - **rot:** «Der Abgleich ist gestoppt: Dein Token ist abgelaufen. Tippe hier, um ihn zu erneuern.» Der Knopf **«Token erneuern»** führt direkt zum Eingabefeld.
- Dazu der Zustand im Klartext in den Einstellungen.
- **14 Tage vor Ablauf** meldet die App die Vorwarnung. Das geht **nur mit dem von Hand eingetragenen Datum**. Hat der Nutzer es nie eingetragen, zeigt die App den gelben Hinweis «Trage das Ablaufdatum ein».
- **Ob der Token noch gilt**, prüft die App unabhängig vom Datum mit einer **billigen Leseanfrage** (zum Beispiel auf eine Datei im Daten-Repo). So erscheint der rote Streifen auch dann, wenn nie ein Datum eingetragen wurde. Die Bedeutung der Antworten steht in Abschnitt 4a. (geprüft bei Tschentomat)

### Token erneuern (Schritte)

1. Auf GitHub: Settings, Developer settings, Fine-grained tokens, **Generate new token** (gleiche Einstellungen wie oben: nur dieses Repo, Contents Read and write, neues Ablaufdatum). Das Ablaufdatum **notieren**.
2. Den neuen Token in der App einfügen und das neue Ablaufdatum eintragen. Auf **jedem** Gerät.
3. Den **alten Token bei GitHub löschen**.
4. Die App sendet die wartenden Änderungen und holt, was auf dem anderen Gerät passiert ist. Haben beide Geräte dieselbe Zeile geändert, gewinnt die spätere Änderung.

Tipp: Eine **Kalender-Erinnerung zwei Wochen vor dem Ablaufdatum** anlegen.

## 4a. Fehlerbilder und was sie bedeuten

| Meldung von GitHub | Bedeutung | Was tun |
|---|---|---|
| 401, «Bad credentials» | Token abgelaufen, gelöscht oder falsch eingefügt | Token erneuern |
| 403 | Token hat nicht die Rechte (Contents Read and write fehlt) oder das Anfragelimit ist erreicht | Rechte prüfen, später nochmals |
| 404 | Repo-Name falsch, oder der Token hat keinen Zugriff auf dieses Repo | Name und «Only select repositories» prüfen |
| 409 | Gleichzeitig vom anderen Gerät geschrieben (Prüfsumme passt nicht) | Die App liest neu, führt zusammen und schreibt erneut. Keine Aktion nötig |
| keine Verbindung | offline | Nichts tun, der Abgleich holt es nach |

## 5. Anforderungen an die App (für die Entwicklung)

1. Die App darf **nie** wegen eines Abgleichfehlers blockieren oder Daten verlieren. Lokal ist immer die Arbeitskopie.
2. Anzeige mit drei Zuständen (grün, gelb, rot) als Streifen, dazu in den Einstellungen im Klartext. Bei Geräten, die miteinander abgleichen (zum Beispiel Max Butler zwischen Handy und PC): **den Zeitpunkt der letzten erfolgreichen Übertragung merken und anzeigen**. Bei Anwendungen ohne Abgleich zwischen Geräten (zum Beispiel Tschentomat mit stündlichen GitHub-Actions): den **letzten Lauf der Workflows** abfragen.
3. Bei 401: roter Streifen mit dem Knopf «Token erneuern», der direkt zum Eingabefeld für den neuen Token und das neue Ablaufdatum führt.
4. Vorwarnung 14 Tage vor Ablauf (gelb), nur mit dem von Hand eingetragenen Datum. Ohne Datum der gelbe Hinweis «Trage das Ablaufdatum ein». Zusätzlich die billige Leseanfrage, die einen abgelaufenen Token auch ohne Datum erkennt.
5. Änderungen während einer Störung bleiben als «noch nicht gesendet» erhalten. Nach der Behebung werden sie gesendet und mit dem Stand der Gegenseite zusammengeführt (Zeitstempel je Zeile, die spätere Änderung gewinnt, gelöschte Einträge bleiben als gelöscht erhalten).
6. Konflikt (409): neu lesen, zusammenführen, erneut schreiben, höchstens einige Male, dann Meldung.
7. Den Token **nie** in Meldungen, Protokollen, Sicherungsdateien oder der Adresszeile anzeigen oder speichern. Die Sicherungsdatei enthält ihn nicht.
8. Abgleich nur beim Öffnen, beim Zurückkehren in die App, nach Änderungen (mit kurzer Wartezeit) und alle paar Sekunden, solange die App offen ist. Nicht öfter, damit das Anfragelimit von GitHub nicht erreicht wird.
9. Prüfungen: Die GitHub-Antworten (200, 401, 403, 404, 409 und gegebenenfalls die Workflow-Läufe) werden für Tests nachgebaut. Den echten Token und die echten Läufe oder den echten Abgleich zwischen zwei Geräten kann nur der Besitzer prüfen.

## 6. Geklärt und offen

**Geklärt (bei Tschentomat geprüft, 2026-12-01)**

- **Das Ablaufdatum liest der Browser nicht selbst.** GitHub schickt es im Header `Github-Authentication-Token-Expiration`, aber dieser Header steht nicht in `Access-Control-Expose-Headers`. JavaScript in der App sieht ihn deshalb nicht. Das Datum muss beim Speichern des Tokens **von Hand** eingetragen werden.
- **Ob der Token noch gilt**, lässt sich mit einer billigen Leseanfrage prüfen (Antworten siehe 4a). Das braucht kein Datum.
- **Eine E-Mail von GitHub vor dem Ablauf ist ungeprüft.** Die App verlässt sich nicht darauf.

**Offen und ungeprüft (für Max Butler)**

- Ob ein Fine-grained Token **ohne Ablauf** möglich ist, ist nicht geprüft. Auch dann wäre ein Ablaufdatum sinnvoll.
- Die genauen Anfragelimits und die Grösse der Dateien über die Schnittstelle sind nicht geprüft. Die Daten werden deshalb in mehrere kleine Dateien (eine je Tabelle) aufgeteilt.
- Ob die GitHub-Schnittstelle aus der Entwicklungsumgebung erreichbar ist, ist ungeklärt. Bisher ging nur der Weg über Git.
- Die Namen der Menüpunkte bei GitHub (siehe Abschnitt 2) können abweichen.
