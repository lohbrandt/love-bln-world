# RFC 0001 – Anonymität: Bedrohungsmodell und Datenminimierung

**Sprachen / Languages:** [Deutsch](anonymitaet.md) · [English](anonymitaet.en.md) · [Français](anonymitaet.fr.md) · [Español](anonymitaet.es.md) · [中文](anonymitaet.zh.md) · [Русский](anonymitaet.ru.md)

*Bei Zweifeln gilt die deutsche Fassung.* Zurück zu [RFC 0001](../0001-love-bln-world.md), Abschnitt 7.

Status: Entwurf zur Kommentierung, vor allem durch den Chaos Computer Club. Nichts davon ist unabhängig geprüft. Wo der heutige Code etwas anderes tut als hier gefordert, steht das ausdrücklich dabei (Abschnitt 5).

Die Schlüsselwörter MUSS, DARF NICHT, SOLL, SOLL NICHT und KANN sind wie in RFC 0001, Abschnitt 2, zu verstehen.

## 1. Worum es geht

RFC 0001 verspricht: Clubbesuche werden nicht personenbezogen gespeichert oder getrackt. Dieses Dokument macht daraus prüfbare Aussagen. Es sagt, gegen wen geschützt wird, welche Daten an welchem Ort liegen, welche Kennungen es gibt und wo die Grenzen sind.

Bezug: [RFC 0002, Sicherheit und Datenschutz](../0002/sicherheit.md) behandelt Fälschen und Kopieren auf Stick und Chip. Hier geht es um Anonymität über alle Teile hinweg: Träger, Club, Verzeichnis und Zuhause.

## 2. Schutzziele

1. **Keine Person im System.** Kein Teil der Software kennt Name, Ausweis, Ticket, Mailadresse, Telefonnummer, Konto oder Gesicht eines Clownfischs.
2. **Unverknüpfbarkeit von Besuchen.** Wer die Daten von zwei Clubabenden hat, SOLL NICHT feststellen können, dass derselbe Clownfisch zweimal da war. Das gilt für einen einzelnen Club über mehrere Abende und für mehrere Clubs untereinander.
3. **Datenminimierung.** Gespeichert wird nur, was eine Regel aus RFC 0001 zwingend braucht (höchstens 2 Fische, Vermehrung nur im Club, Lebensdauer 1 Jahr, begrenzte Gesamtzahl, „Vertrauen entzogen“). Zeit höchstens auf den Tag genau.
4. **Zuhause offline.** Zuhause werden keine Daten verschickt, und es braucht kein Konto.
5. **Prüfbarkeit.** Jede Aussage in Abschnitt 7 lässt sich am offenen Quellcode prüfen, möglichst als automatischer Test.

## 3. Nicht-Ziele: was dieses Konzept nicht leistet

Ehrlich vorweg, damit niemand mehr erwartet:

- **Die Tür sieht dich.** Wer einen Club betritt, ist dort körperlich anwesend. Türsteher, Personal, andere Gäste und gegebenenfalls Kameras des Clubs sehen dich. Software kann das nicht anonymisieren und versucht es nicht.
- **Ticket und Bezahlung** liegen außerhalb dieses Systems. Ein personalisiertes Ticket verrät deinen Besuch, egal was die Fische tun.
- **Dein Handy** verrät deinen Aufenthaltsort an Mobilfunk, Betriebssystem und Apps. Das liegt außerhalb dieses Systems.
- **Kein Schutz gegen einen Angreifer, der alles zugleich beobachtet** (Netz, Club, Verzeichnis, Kameras).
- **Keine Rechtsberatung.** Ob Fischdaten nach der DSGVO personenbezogen sind, ist nicht geklärt (Abschnitt 8).

Das Ziel ist bescheidener: Die Fische sollen keine zusätzliche Spur erzeugen, die es ohne sie nicht gäbe.

## 4. Bedrohungsmodell

| Angreifer | Was er sieht oder hat | Was er erreichen will | Was wir dagegen tun |
|---|---|---|---|
| A1 Fremdes Lesegerät (Handy in der Schlange) | den Träger auf wenige Zentimeter | Gast wiedererkennen, Club und Tag des letzten Besuchs lesen | zufällige Chip-Kennung (RFC 0002); Club und Tag aus den lesbaren Daten nehmen (offen, 8.3); Fisch selbst bleibt lesbar (Grenze, 6) |
| A2 Neugieriger Club | alles, was sein Kescher liest und schreibt | eigene Stammgäste über Abende verfolgen | Kennung wechselt bei jeder Ausgabe; keine Uhrzeiten; keine Chip-UID speichern; aber: Name und Erbgut bleiben gleich (6.2) |
| A3 Mehrere Clubs, die Daten zusammenlegen | ihre Kescher-Daten | Wege eines Gastes durch die Stadt | wie A2; das Verzeichnis darf keine Brücke bilden (6.3) |
| A4 Betreiber des Verzeichnisses | alle Einträge, Reihenfolge, Zeitpunkt des Eingangs | Bewegungsmuster von Fischen | keine Club-Kennung bei „schwimmt“ und „an Land“ (Entscheidung im Verzeichnis-Prototyp); Tagesgenauigkeit; Eingangszeit ist das offene Problem (6.4) |
| A5 Öffentlicher Leser des Verzeichnisses | was veröffentlicht wird | wie A4 | wie A4; Veröffentlichung gebündelt (7, P9) |
| A6 Beschlagnahme eines Kescher-Rechners oder des Verzeichnisses | den Speicher zu einem Zeitpunkt | wer war wann da | was nicht gespeichert ist, kann nicht herausgegeben werden; Löschfristen (5) |
| A7 Finder oder Dieb eines Trägers | Stick oder Chip | Rückschluss auf die Person | auf dem Träger steht keine Person; Fischname frei gewählt (Risiko: echter Name, 6.2) |
| A8 Kompromittierte Software (Update, Abhängigkeit) | was das Programm sieht | heimlich mitschreiben oder senden | offener Code, keine Abhängigkeiten aus dem Netz im Browser, Python nur Standardbibliothek (eine Ausnahme, RFC 0002); Prüfung durch Dritte, bevorzugt CCC |

Annahme: Clubs halten sich im Normalfall an die Regeln, sind aber neugierig (A2). Wo ein Club absichtlich betrügt, hilft nur, dass er Daten gar nicht erst bekommt.

## 5. Datenkatalog: was wo liegt

„Heute“ bezeichnet den Stand des Codes auf `develop` (Dezember 2026). „Soll“ ist der Vorschlag dieses Dokuments.

| Ort | Heute gespeichert | Soll gespeichert | Wie lange |
|---|---|---|---|
| Träger (Stick) | Fisch als JSON-Datei; Dateizeit des Dateisystems auf die Sekunde | Fisch (RFC 0002, Kurzform); Dateizeit auf den Tag gerundet oder fest | bis zur nächsten Ausgabe |
| Träger (Chip) | noch nicht gebaut | Kurzform und Signatur, ohne Club und Tag im Klartext (offen, 8.3) | bis zur nächsten Ausgabe |
| Stick zuhause | `zuhause.json`: welcher Fisch schwimmt, welche Dateien schon gesehen wurden | dasselbe; enthält keine Zeit | solange der Gast will |
| Gerät zuhause (Browser) | Pflege des Fischs (`localStorage` „riff-pflege“): je Fisch der Tag der Ankunft vom Club, des letzten Fütterns und des letzten Wasserwechsels, nur als Kalendertag, höchstens zwei Fische | dasselbe; geht nicht auf den Stick und nicht an den Server | bis ein neuer Fisch kommt oder der Gast die Browserdaten löscht |
| Kescher im Club (Börse) | jede Fischdatei unverändert mit allen mitgeschickten Feldern (bis 4096 Byte); zurückgegebene Fische im Unterordner `zurueck/` | nur die bekannten Felder des Fischs; Zählerstände pro Abend | Fische im Aquarium: bis sie das Riff verlassen; Zählerstände: Abend |
| Riff-Bildschirm im Club | Zustand des Aquariums im Browser (`localStorage`) | dasselbe, ohne Uhrzeiten einzelner Übergaben | bis zum nächsten Abend |
| Verzeichnis | noch nicht gebaut (Prototyp in PR #20, noch nicht gemergt) | „geboren“ (Hash, Eltern-Hashes, Club, Land, Tag); „schwimmt“, „an Land“, „Vertrauen entzogen“ (Hash, Tag) | offen (8.5) |
| Server-Protokolle | der Riff-Server schreibt keine Zugriffsprotokolle | keine Protokolle mit Chip-UID, IP-Adressen von Gästen oder Uhrzeiten einzelner Übergaben | – |

Nie gespeichert werden DÜRFEN: Name, Ausweis, Ticketnummer, Mailadresse, Telefonnummer oder Gerätekennung einer Person; die feste UID eines Chips; Uhrzeiten einzelner Übergaben.

## 6. Kennungen und wie sie verknüpfen

Jede Angabe, die über zwei Begegnungen gleich bleibt, ist eine Kennung, ob sie so heißt oder nicht.

| Angabe | Bleibt gleich | Wer kann sie lesen | Bewertung |
|---|---|---|---|
| UID eines einfachen Chips | lebenslang | jedes Lesegerät | DARF NICHT gespeichert werden; im Pilot zufällige UID (RFC 0002) |
| Kennung des Fischs (8 Byte) | bis zur nächsten Ausgabe | jedes Lesegerät | wechselt bei jeder Ausgabe |
| Hash des Fischs (SHA-256 über Kurzform und Signatur) | bis zur nächsten Ausgabe | Verzeichnis, jeder Leser | wechselt mit der Kennung, siehe 6.3 |
| Name des Fischs | dauerhaft | jedes Lesegerät, Kescher-Anzeige | stabil; kann ein echter Name sein |
| Erbgut (9 Werte) | dauerhaft | jedes Lesegerät | stabil und fast immer eindeutig |
| Generation, Paarungen, Alter | wächst langsam | jedes Lesegerät | schwache Kennung, zusammen mit Erbgut stark |
| Signatur des Clubs | bis zur nächsten Ausgabe | jeder, der die Club-Schlüssel kennt | verrät den ausgebenden Club |
| Club und Ausgabetag in der Kurzform | bis zur nächsten Ausgabe | jedes Lesegerät | verrät Club und Tag des letzten Besuchs (offen, 8.3) |

### 6.1 Folgerung für den Träger

Der Fisch liegt frei lesbar auf dem Träger, damit er zuhause ohne Netz und ohne Konto funktioniert (RFC 0002). Wer den Träger liest, liest den Fisch. Das ist eine bewusste Entscheidung und eine Grenze: Die zufällige Chip-UID schützt nur, solange der Inhalt nicht selbst wiedererkennbar ist.

### 6.2 Der Fisch ist selbst ein Pseudonym

Die Kennung wechselt bei jeder Ausgabe, aber Name und Erbgut nicht. Ein Club, der Name und Erbgut der Fische speichert, erkennt Stammgäste wieder, auch ohne Kennung. Mögliche Gegenmittel, keines davon entschieden:

- Der Kescher DARF Name und Erbgut nicht über das Verlassen des Aquariums hinaus speichern (Prüfliste P3). Das schützt nur gegen ehrliche Clubs.
- Leichte Veränderung des Erbguts bei jeder Ausgabe („der Fisch wächst“). Erschwert Wiedererkennen, ändert aber das Aussehen und widerspricht vielleicht dem Gefühl, denselben Fisch zu haben.
- Namen nicht frei, sondern aus einer Liste würfeln, damit niemand versehentlich den eigenen Namen trägt.

### 6.3 Das Verzeichnis braucht eine feste Kennung, die Anonymität eine wechselnde

Drei Regeln verlangen, dass das Verzeichnis einen Fisch über Besuche hinweg wiedererkennt: Höchstalter 1 Jahr, „Vertrauen entzogen“ für 1 Jahr (RFC 0001, 4.1, vorgeschlagen in PR #19) und „ein Fisch schwimmt nie zweimal zugleich“. Bleibt der Hash gleich, verknüpft das Verzeichnis alle Besuche eines Fischs. Wechselt er, verliert das Verzeichnis den Fisch, oder es muss „alter Hash → neuer Hash“ festhalten, und dann ist die Kette wieder vollständig.

Das ist der Kern des Problems, und dieses Dokument löst es nicht. Bekannte Bausteine, die der CCC bewerten soll:

- **Blindsignaturen** ([RFC 9474](https://www.rfc-editor.org/rfc/rfc9474)): Der Club signiert beim Check-out einen Einmalwert, den er selbst nicht zu sehen bekommt. Beim nächsten Check-in legt der Träger diesen Wert vor, und das Verzeichnis prüft nur, ob er schon verbraucht ist. Doppel-Check-in bleibt erkennbar, Besuche sind nicht mehr verknüpfbar. Preis: Höchstalter und Sperre lassen sich so nicht mehr pro Fisch durchsetzen, nur über die Gültigkeit der Schlüssel (etwa ein Schlüssel pro Monat, was den Monat verrät).
- **Privacy Pass** ([RFC 9576](https://www.rfc-editor.org/rfc/rfc9576)): eine standardisierte Architektur für solche Einmalnachweise, gebaut für das Web. Ob sie zu einem Kescher ohne dauerhaftes Netz passt, ist offen.
- **„Vertrauen entzogen“ ohne Verzeichnis**: Der Club, der Vertrauen entzieht, gibt den Fisch beim Check-out nicht heraus. Damit braucht die Sperre keine feste Kennung, wirkt aber nur bei Fischen, die gerade im Aquarium sind, nicht bei denen, die die Person trägt.

Solange nichts davon entschieden ist, gilt: Stabile Hashes im Verzeichnis verknüpfen Besuche eines Fischs. Das MUSS im Pilot sichtbar gemacht werden und DARF NICHT als anonym beschrieben werden.

### 6.4 Zeit verrät mehr als der Tag

Auch wenn jeder Eintrag nur den Tag trägt, verraten Reihenfolge im Log und Zeitpunkt der Veröffentlichung die Uhrzeit. Gegenmittel: Einträge eines Tages sammeln, mischen und einmal am Tag veröffentlichen (P9). Preis: Doppel-Check-in in einem anderen Club fällt erst am nächsten Tag auf, wenn der Club nicht vorher eine nicht-öffentliche Abfrage stellen darf, die selbst wieder eine Spur ist.

## 7. Prüfliste

Jeder Punkt ist so formuliert, dass er sich als Test oder durch Lesen des Codes prüfen lässt. „Heute erfüllt“ bezieht sich auf `develop`, Dezember 2026.

| Nr. | Aussage | Heute erfüllt |
|---|---|---|
| P1 | Kein Programm des Projekts baut zuhause eine Netzverbindung nach außen auf. | ja (Server nur auf 127.0.0.1, Browser ohne Abrufe aus dem Netz); als Test noch nicht vorhanden |
| P2 | Der Kescher speichert von einem Fisch nur die bekannten Felder; alles andere wird verworfen. | nein: die Börse speichert die Datei unverändert |
| P3 | Name und Erbgut eines Fischs bleiben im Club nicht über das Verlassen des Aquariums hinaus gespeichert. | nein: zurückgegebene Fische bleiben in `zurueck/` |
| P4 | Dateien auf dem Träger tragen keine Zeit, die genauer ist als der Tag. | nein: die Dateizeit ist sekundengenau, und die Zuhause-App wertet sie aus |
| P5 | Keine Datei und kein Protokoll enthält eine Chip-UID. | ja (es gibt noch keinen Chip-Code) |
| P6 | Kein Eintrag im Verzeichnis enthält eine Uhrzeit oder eine Person. | im Prototyp vorgesehen (PR #20) |
| P7 | Einträge „schwimmt“, „an Land“ und „Vertrauen entzogen“ enthalten keinen Club. | im Prototyp vorgesehen (PR #20) |
| P8 | Die Kennung eines Fischs ist nach jeder Ausgabe neu und nicht aus der alten ableitbar. | noch nicht gebaut (RFC 0002) |
| P9 | Das Verzeichnis veröffentlicht höchstens einmal am Tag, gemischt. | noch nicht gebaut |
| P10 | Die Dokumentation beschreibt stabile Kennungen nicht als anonym. | dieses Dokument |
| P11 | Wer einem Fisch einen Namen gibt, sieht direkt am Namensfeld einen ruhigen Hinweis: Der Name ist für jedes Lesegerät in der Nähe lesbar und erscheint am Kescher, darum keinen echten Namen verwenden. Kein Dialog, der die Eingabe unterbricht. | noch kein Namensfeld; gilt, sobald es eins gibt |
| P12 | Die Zuhause-Seite zeigt auf Wunsch als Text alles, was auf dem Träger steht, und sagt, wer es lesen kann. | nein |

P2 bis P4 sind kleine Änderungen am Code und folgen testgetrieben in einem eigenen Pull Request.

Für P11 und P12 gelten die UI/UX-Regeln des Projekts (Hinweise am Objekt, ohne den Fokus zu stehlen, mit Ausweg). Weil das System keine personenbezogenen Daten erhebt, gibt es bewusst keinen Einwilligungsdialog: Eine Einwilligung, die nichts schützt, würde nur Sicherheit vortäuschen.

## 8. Offene Fragen

1. **Verknüpfbarkeit im Verzeichnis** (6.3): feste Kennung, Blindsignaturen, Privacy Pass oder Sperre nur im Club? Frage an den CCC.
2. **Name und Erbgut** (6.2): verändern, würfeln oder nur Speicherverbot?
3. **Club und Tag auf dem Träger**: aus der lesbaren Kurzform nehmen? Die Signatur verrät den Club trotzdem, solange jeder Club einen eigenen Schlüssel hat. Ein gemeinsamer Schlüssel je Region würde das verbergen, wäre aber genau der einzelne Angriffspunkt, den RFC 0002 ablehnt.
4. **Kleine Zahlen**: In einem kleinen Club mit wenigen Geburten am Tag kann ein „geboren“-Eintrag mit Club und Tag auf wenige Personen zeigen. Ab welcher Größe ist das hinnehmbar, oder werden Geburten erst gesammelt veröffentlicht?
5. **Löschen und Aufbewahrung**: Ein nur fortschreibbares Log und eine Blockchain können nichts löschen. Wie verträgt sich das mit Fehlern, mit einem Jahr Lebensdauer und mit dem Recht auf Löschung? Das ist der Hauptgrund, warum eine Blockchain hier nur eine offene Frage ist und kein Vorschlag.
6. **Rechtliche Einordnung**: Sind Fischdaten personenbezogen (pseudonym) oder anonym im Sinne der DSGVO? Das sollen Fachleute klären, nicht dieses Dokument.
7. **Unabhängige Prüfung**: Wer prüft Code und Betrieb, und wie oft? Vorschlag: der CCC, sofern er zustimmt.

## 9. Langfristige Idee: Blockchain

Im Projekt gibt es die langfristige Idee, eine Blockchain mit einem eigenen Anonymisierungskonzept weiterzuentwickeln. Dieses Dokument verspricht das nicht. Nach 6.3 und 8.5 ist ein öffentliches, unveränderliches Verzeichnis eher eine Gefahr für die Anonymität als eine Hilfe, solange die Kennungen verknüpfbar sind. Ob eine Blockchain nötig ist, entscheidet der CCC (RFC 0001, 3.2 und 7).
