# Abgleich über ein privates GitHub-Repo: Token, Ablauf, Erneuerung

Stand: 2026-12-01. Gilt für Max Butler und lässt sich 1:1 für Tschentomat übernehmen.

**Wichtig:** Ich konnte die aktuellen Bildschirme von GitHub nicht ansehen. Die Namen der Menüpunkte unten stammen aus meinem Wissen und können sich geändert haben. Was nicht verifiziert ist, steht im Abschnitt «Offen und ungeprüft».

## 1. Worum es geht

Die App speichert ihre Daten auf dem Gerät (offline nutzbar). Damit Handy und PC dieselben Daten haben, gleicht sie sich über ein **privates** GitHub-Repo ab, zum Beispiel `max-butler-daten`. Dafür braucht die App einen **Zugangsschlüssel** (Token). Der Token ist wie ein Passwort nur für dieses eine Repo.

- Kein eigener Server, keine Anmeldung per E-Mail, kein Gratisplan, der pausiert.
- Jede Änderung ist ein Commit. Die Geschichte ist die Sicherung.
- Das Daten-Repo ist **privat**. Das Code-Repo (mit der App) darf öffentlich sein, die Daten gehören dort nie hinein.

## 2. Einrichten (einmal)

1. Auf GitHub ein **neues Repo** anlegen, Name zum Beispiel `max-butler-daten`, Sichtbarkeit **Private**. Leer lassen (kein README nötig).
2. Einen **Token** erzeugen:
   1. Auf GitHub oben rechts auf das Profilbild, dann **Settings**.
   2. Links ganz unten **Developer settings**.
   3. **Personal access tokens**, dann **Fine-grained tokens**, dann **Generate new token**.
   4. **Token name:** zum Beispiel `max-butler-abgleich`.
   5. **Expiration:** das Ablaufdatum wählen (Empfehlung: das Maximum, meist ein Jahr). **Das Datum notieren.**
   6. **Repository access:** **Only select repositories**, dann nur `max-butler-daten` wählen.
   7. **Permissions, Repository permissions:** **Contents** auf **Read and write**. Alles andere bleibt auf «No access» (Metadata ist automatisch lesbar).
   8. **Generate token.** Den Token **jetzt kopieren**. GitHub zeigt ihn nur einmal.
3. In der App unter Einstellungen den Token **einfügen** (nicht abtippen) und das **Ablaufdatum** eintragen.
4. Auf dem zweiten Gerät (PC oder Handy) ebenso: denselben Token einfügen. Das Kopieren geht am PC per Zwischenablage, auf das Handy zum Beispiel über eine Nachricht an dich selbst (danach die Nachricht löschen).

## 3. Sicherheit

- Den Token **nie** in einen Chat, in eine E-Mail, in ein Repo, in einen Changelog oder in einen Commit schreiben. Er gehört nur in die App.
- Er gilt **nur für ein Repo** und kann nur dessen Dateien lesen und schreiben. Mehr nicht.
- **Handy verloren oder Token verdächtig:** auf GitHub unter Developer settings den Token **löschen** (Revoke). Er funktioniert sofort nicht mehr. Dann einen neuen erzeugen.
- Der Token liegt im Speicher der App auf dem Gerät. Wer das Gerät entsperrt in der Hand hat, kann ihn lesen. Deshalb nur diese minimalen Rechte.

## 4. Was passiert, wenn der Token abläuft

- **Die App öffnet sich ganz normal** und arbeitet mit den lokalen Daten weiter. Nichts geht verloren, nichts wird blockiert.
- Nur der **Abgleich steht still**. Änderungen bleiben auf dem Gerät als «noch nicht gesendet» markiert.
- Die App zeigt es **deutlich**: roter Punkt in der Kopfzeile, ein Streifen «Der Abgleich ist gestoppt: Dein Token ist abgelaufen. Tippe hier, um ihn zu erneuern.» und der Zustand im Klartext in den Einstellungen.
- **14 Tage vor Ablauf** meldet die App: «Dein Token läuft in 12 Tagen ab.» Dafür braucht sie das Ablaufdatum (entweder von GitHub mitgeliefert oder von dir beim Einrichten eingetragen).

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
2. Abgleich-Anzeige: grün (abgeglichen), grau (offline oder wartet), rot (Fehler). In den Einstellungen im Klartext mit Zeitpunkt.
3. Bei 401: Streifen mit Anleitung «Token erneuern», Eingabefeld für den neuen Token und das neue Ablaufdatum.
4. Warnung 14 Tage vor Ablauf, sobald das Datum bekannt ist.
5. Änderungen während einer Störung bleiben als «noch nicht gesendet» erhalten. Nach der Behebung werden sie gesendet und mit dem Stand der Gegenseite zusammengeführt (Zeitstempel je Zeile, die spätere Änderung gewinnt, gelöschte Einträge bleiben als gelöscht erhalten).
6. Konflikt (409): neu lesen, zusammenführen, erneut schreiben, höchstens einige Male, dann Meldung.
7. Den Token **nie** in Meldungen, Protokollen, Sicherungsdateien oder der Adresszeile anzeigen oder speichern. Die Sicherungsdatei enthält ihn nicht.
8. Abgleich nur beim Öffnen, beim Zurückkehren in die App, nach Änderungen (mit kurzer Wartezeit) und alle paar Sekunden, solange die App offen ist. Nicht öfter, damit das Anfragelimit von GitHub nicht erreicht wird.
9. Prüfungen: Die GitHub-Schnittstelle wird für Tests nachgebaut (Prüfsummen, Fehlercodes 401, 403, 404, 409). Den echten Abgleich zwischen zwei Geräten prüft Wänu mit der echten Verbindung.

## 6. Offen und ungeprüft

- Ob ein Fine-grained Token **ohne Ablauf** möglich ist, ist nicht geprüft. Auch dann wäre ein Ablaufdatum sinnvoll.
- Ob GitHub das Ablaufdatum des Tokens bei jeder Anfrage mitliefert und der **Browser** es lesen darf (sonst trägt man es von Hand ein), ist nicht geprüft.
- Ob GitHub vor dem Ablauf eine E-Mail schickt, ist nicht sicher. Die App verlässt sich nicht darauf.
- Die genauen Anfragelimits und die Grösse der Dateien über die Schnittstelle sind nicht geprüft. Die Daten werden deshalb in mehrere kleine Dateien (eine je Tabelle) aufgeteilt.
- Ob die GitHub-Schnittstelle aus der Entwicklungsumgebung erreichbar ist, ist ungeklärt. Bisher ging nur der Weg über Git.
- Die Namen der Menüpunkte bei GitHub (siehe Abschnitt 2) können abweichen.
