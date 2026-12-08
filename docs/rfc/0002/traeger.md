# RFC 0002 – Träger und Datenformat

**Sprachen / Languages:** [Deutsch](traeger.md) · [English](traeger.en.md) · [Français](traeger.fr.md) · [Español](traeger.es.md) · [中文](traeger.zh.md) · [Русский](traeger.ru.md)

*Bei Zweifeln gilt die deutsche Fassung.* Zurück zu [RFC 0002](../0002-fisch-traeger.md).

## 1. Die Kurzform eines Fischs (48 Byte)

Heute ist ein Fisch eine JSON-Datei von rund 440 Byte (Beispiel: `tests/e2e/stick/fisch-aaaaaaaa.json`). Für den Chip ist das zu groß, deshalb gibt es eine feste binäre Kurzform. Alle Zahlen Big-Endian.

| Byte  | Länge | Feld           | Inhalt                                                                 |
|-------|-------|----------------|------------------------------------------------------------------------|
| 0     | 1     | Version        | `1`                                                                    |
| 1     | 8     | Kennung        | Zufallszahl, bei jeder Ausgabe durch einen Club neu (siehe Sicherheit, 4) |
| 9     | 2     | Club           | Nummer des ausgebenden Clubs im Verzeichnis der Clubkommission        |
| 11    | 2     | Ausgabetag     | Tage seit 1. Januar 2026                                               |
| 13    | 16    | Name           | UTF-8, mit Nullbytes aufgefüllt (bei chinesischen oder kyrillischen Namen 5 bis 8 Zeichen) |
| 29    | 1     | Generation     | 0–255                                                                  |
| 30    | 2     | Alter          | in Riff-Tagen, wie heute `alter`                                       |
| 32    | 1     | Paarungen      | 0–255                                                                  |
| 33    | 9     | Erbgut         | `laenge`, `dicke`, `streifen`, `streifenBreite`, `farbe`, `flosse`, `mut`, `tanzliebe`, `rhythmus`, je 1 Byte (256 Stufen im heutigen Wertebereich) |
| 42    | 2     | Höchstalter    | wie heute `erbgut.hoechstalter`, ganzzahlig                            |
| 44    | 4     | reserviert     | Nullbytes                                                              |

Dazu kommt die **Signatur des Clubs** über diese 48 Byte: Ed25519, 64 Byte. Ein Fisch auf dem Träger braucht also 112 Byte, zwei Fische 224 Byte.

Folgen, die man kennen muss:

- Das Erbgut wird auf 256 Stufen gerundet. Ein Fisch sieht danach minimal anders aus als vorher. Für die Optik reicht das; ob es für die Vererbung reicht, wird im Code getestet.
- Prüfen der Signatur: im Browser mit Web Crypto (Ed25519, in aktuellen Browsern vorhanden), auf dem Rechner mit einer quelloffenen Python-Bibliothek für Ed25519. Die Python-Standardbibliothek kann Ed25519 nicht; für diese eine Aufgabe gilt deshalb eine Ausnahme von der Regel "nur Standardbibliothek" (Entscheidung von Steffen Lohbrandt, 8. Dezember 2026). Welche Bibliothek, wird bei der Umsetzung festgelegt.
- Club und Ausgabetag stehen im Klartext in der Kurzform und sind für jedes Handy in Reichweite lesbar. Das verrät Club und Tag und widerspricht "keine Besuchszeiten" ([RFC 0002](../0002-fisch-traeger.md), Abschnitt 5). Kennung und Signatur bleiben bis zur nächsten Ausgabe gleich; die Zufalls-UID des Chips verhindert Wiedererkennung dazwischen also nicht. Offene Frage: Club und Tag aus den lesbaren Daten nehmen?

## 2. Auf dem USB-Stick

Wie heute ein Ordner mit `fisch-<8 Zeichen>.json`. Neu ist ein Feld `kurzform` in jeder Datei, das die 112 Byte als Base64 enthält. Alte Dateien ohne `kurzform` bleiben lesbar, gelten aber als "nicht signiert" und dürfen sich im Club nicht vermehren, sobald die Prüfung eingeführt ist.

## 3. Auf dem NFC-Chip

Ein NDEF-Eintrag vom Typ "externer Typ" `love-bln-world.org:fisch` (Name vorläufig) mit Inhalt:

```
1 Byte  Anzahl Fische (0, 1 oder 2)
je Fisch 112 Byte (Kurzform + Signatur)
```

Höchstens 225 Byte Nutzdaten plus wenige Byte NDEF-Kopf.

| Chip              | freier Speicher für NDEF | AES-Schlüssel | zufällige Kennung | Eignung                     |
|-------------------|--------------------------|---------------|-------------------|-----------------------------|
| NTAG 213          | 144 Byte                 | nein          | nein              | zu klein für 2 Fische       |
| NTAG 215 / 216    | 504 / 888 Byte           | nein          | nein              | Tests und Entwicklung       |
| NTAG 424 DNA      | 256 Byte (NDEF-Datei)    | ja, 5 Stück   | ja                | Vorschlag für den Pilot     |
| MIFARE DESFire EV3| 2, 4 oder 8 KB           | ja            | ja                | Alternative, mehr Spielraum |

Angaben nach den Datenblättern von NXP; vor einer Bestellung prüft Henry Dankert die genauen Werte (siehe [Hardwarefragen](hardware-fragen.md)).

Warum NTAG 424 DNA für den Pilot: Speicher reicht knapp (2 Byte NLEN + 3 Byte Eintragskopf + 24 Byte Typname + 225 Byte Nutzdaten = 254 von 256 Byte; ein längerer Typname passt nicht mehr), Android und iPhone lesen ihn, und er kann die feste Seriennummer (UID) hinter einer Zufallszahl verbergen. Ohne diese Funktion ist die UID eine lebenslange Kennung, mit der jedes Lesegerät den Gast wiedererkennen kann.

## 4. Lesen zuhause

| Gerät                         | Weg                                                                                  | Stand                     |
|-------------------------------|--------------------------------------------------------------------------------------|---------------------------|
| Android-Handy                 | Web NFC in Chrome direkt in `zuhause.html`, ohne App, ohne Netz                      | machbar                   |
| Rechner mit USB-Lesegerät     | Hilfsprogramm liest den Chip und legt die Fische als Stick-Ordner ab; die App bleibt unverändert | machbar, braucht PC/SC (nicht in der Python-Standardbibliothek) |
| iPhone                        | eigene App mit Core NFC; Safari kann kein Web NFC                                    | später                    |

Die Zuhause-App sieht damit immer einen Ordner. Ob der aus einem Stick oder einem Chip stammt, ist ihr gleich.

## 5. Übergabe im Club

Lesegerät am Kescher (Bar, Eingang oder Garderobe, entscheidet der Club).

1. **Fisch ins Riff:** Gast legt den Chip auf. Der Club liest und prüft den Fisch, schreibt den Chip ohne diesen Fisch und liest ihn zur Kontrolle zurück. Erst dann schwimmt der Fisch im Aquarium.
2. **Fisch nach Hause:** Der Club schreibt den Fisch mit neuer Kennung und frischer Signatur auf den Chip, liest zurück und nimmt ihn erst dann aus dem Aquarium.
3. **Abgebrochenes Schreiben** (Chip zu früh weggezogen): Der Club handelt erst nach erfolgreichem Zurücklesen; das ist keine Garantie: Hat das Schreiben geklappt, das Zurücklesen aber nicht, hält der Club es für gescheitert, und der Fisch existiert doppelt (auf dem Chip und im Aquarium). Offen ist ein vorgemerkter Eintrag (Pending-Record) je Fisch-Kennung, der beim nächsten Auflegen geklärt wird. Ob der Chip selbst ein halb geschriebenes NDEF sicher verhindert, ist eine Hardwarefrage.
4. **Stick im Club:** gleiche Schritte über den USB-Anschluss am Kescher-Rechner, wie heute.
