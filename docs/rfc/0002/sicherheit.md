# RFC 0002 – Sicherheit und Datenschutz

**Sprachen / Languages:** [Deutsch](sicherheit.md) · [English](sicherheit.en.md) · [Français](sicherheit.fr.md) · [Español](sicherheit.es.md) · [中文](sicherheit.zh.md) · [Русский](sicherheit.ru.md)

*Bei Zweifeln gilt die deutsche Fassung.* Zurück zu [RFC 0002](../0002-fisch-traeger.md).

## 1. Was geschützt werden soll

| Was                                   | Warum                                                       |
|---------------------------------------|-------------------------------------------------------------|
| Anonymität der Gäste                  | RFC 0001, Abschnitt 7: keine personenbezogene Speicherung   |
| Begrenzte Gesamtzahl der Fische       | RFC 0001, 3.2: die Grenze legt der CCC fest                 |
| Jeder Fisch existiert nur einmal      | Fisch-Börse v2: im Aquarium oder auf einem Träger, nie beides |

## 2. Angreifer, mit denen wir rechnen

- **Gast, der Fische vermehren will**, ohne in den Club zu gehen: kopiert Dateien oder Chips, erfindet Fische.
- **Fremdes Lesegerät** in der Nähe (Handy in der Schlange): will Gäste wiedererkennen.
- **Neugieriger oder kompromittierter Club**: will Besuche einzelner Gäste über Abende oder Clubs verknüpfen.

## 3. Fälschen und Kopieren

| Angriff                         | Stick                         | einfacher Chip (NTAG 215/216) | sicherer Chip (NTAG 424 DNA, DESFire) |
|---------------------------------|-------------------------------|-------------------------------|---------------------------------------|
| Fisch erfinden                  | Signatur verhindert es        | Signatur verhindert es        | Signatur verhindert es                |
| Fisch kopieren                  | trivial                       | einfach (Bytes kopieren)      | nur mit dem Chip-Schlüssel            |
| Kopie im Club einsetzen         | Club erkennt Doppel nur mit Verzeichnis | dito                 | Chip beweist Echtheit per AES-Abfrage, wenn der Club den Schlüssel kennt |

Folgerungen:

- Jeder Club MUSS beim Einchecken prüfen, ob die Kennung des Fischs gerade schon schwimmt. Innerhalb eines Clubs mit einer lokalen Liste, über Clubs hinweg nur mit einem gemeinsamen Verzeichnis.
- Die Kennung wird bei jeder Ausgabe neu vergeben. Eine Kopie ist damit spätestens nach dem nächsten Clubbesuch des Originals wertlos.
- Sichere Chips verschieben das Problem auf die Schlüsselverwaltung. Pro Chip ein eigener Schlüssel, abgeleitet aus einem Hauptschlüssel, ist üblich; den Hauptschlüssel hält die Clubcommission, nicht jeder Club; das System und das Verzeichnis verwaltet der CCC (beides vorbehaltlich ihrer Zustimmung). Ein einziger Schlüssel in allen Clubs ist abzulehnen.
- Es gibt keinen vollständigen Kopierschutz, solange zuhause offline und ohne Konto gelesen wird. Das ist gewollt: Zuhause vermehren sich Fische nicht, also schadet eine Kopie dort nicht.

## 4. Anonymität

- Auf keinem Träger stehen Name, Geburtsdatum, Mailadresse, Ticket oder Ausweis. Der "Name" ist der Name des Fischs, frei gewählt.
- Die UID eines einfachen NFC-Chips ist fest und weltweit eindeutig. Club-Software DARF sie NICHT speichern oder protokollieren. Im Pilot SOLL die zufällige Kennung (Random ID) der sicheren Chips eingeschaltet sein.
- Die Kennung des Fischs wechselt bei jeder Ausgabe. Damit lässt sich ein Fisch nicht über viele Abende verfolgen.
- Kescher-Rechner speichern keine Uhrzeiten einzelner Übergaben, nur Zählerstände pro Abend.
- Der Chip ist ohne Akku und nur auf wenige Zentimeter lesbar. Ein Lesen "im Vorbeigehen" aus größerer Entfernung ist mit Spezialtechnik nicht ausgeschlossen; die Reichweite soll Henry Dankert einschätzen.

## 5. Vorschlag für das spätere Verzeichnis (Blockchain)

Nur als Diskussionsgrundlage für Clubcommission und CCC. Verwalter des Verzeichnisses ist der CCC, den Hauptschlüssel für die Chips hält die Clubcommission (vorbehaltlich ihrer Zustimmung); die Umsetzung obliegt dem CCC (RFC 0001, 7).

- Eintrag "geboren": Hash des Fischs (SHA-256 über Kurzform und Signatur), Hashes der Eltern, Club, Tag. Keine Personen.
- Eintrag "an Land" / "im Riff": nur Hash und Zustand, ohne Uhrzeit feiner als der Tag.
- Kontingent: wie viele Fische pro Land höchstens leben dürfen, öffentlich nachprüfbar.
- Ob eine Blockchain dafür nötig ist oder ein gemeinsam signiertes Verzeichnis der Clubkommission reicht, soll ausdrücklich mitgeprüft werden.
- Risiko: Ein öffentliches Verzeichnis von Hashes kann trotzdem Bewegungsmuster verraten, wenn Kennungen stabil bleiben. Deshalb der Wechsel der Kennung bei jeder Ausgabe.
