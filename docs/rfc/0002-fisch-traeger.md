# RFC love-bln-world-0002: USB-Stick und NFC-Chip als Träger der Fische

**Sprachen / Languages:** [Deutsch](0002-fisch-traeger.md) · [English](0002-fisch-traeger.en.md) · [Français](0002-fisch-traeger.fr.md) · [Español](0002-fisch-traeger.es.md) · [中文](0002-fisch-traeger.zh.md) · [Русский](0002-fisch-traeger.ru.md)

*Bei Zweifeln gilt die deutsche Fassung.*

| Feld      | Wert                                                                                                   |
|-----------|--------------------------------------------------------------------------------------------------------|
| Dokument  | RFC love-bln-world-0002                                                                                |
| Status    | Entwurf, zur Kommentierung. Nichts davon ist gebaut.                                                   |
| Bezug     | [RFC 0001](0001-love-bln-world.md), Abschnitte 3.1, 3.2 und 7                                          |
| Autoren   | Steffen Lohbrandt; ausgearbeitet mit Claude, einem KI-Assistenten von Anthropic (keine Zugehörigkeit zu Anthropic) |
| Hardware  | Ansprechpartner: Henry Dankert, Advanced Senior Hardware Developer (Diplom-Elektroingenieur, TU Dresden) |
| Datum     | 8\. Dezember 2026                                                                                      |

## 1. Worum es geht

Ein Clownfisch trägt seine Fische, höchstens 2, vom Club nach Hause und wieder zurück. Heute ist der Träger ein USB-Stick: Der Club legt jeden Fisch als kleine Datei `fisch-<8 Zeichen>.json` (rund 440 Byte) auf den Stick, und die Zuhause-App (`src/riff.py zuhause --stick ORDNER`) liest sie von dort.

Dieses Dokument beschreibt, wie ein **NFC-Chip als zweiter, gleichwertiger Träger** dazukommt. Der USB-Stick bleibt. Ein Fisch DARF auf einem der beiden Träger liegen, nie auf beiden zugleich.

## 2. Ziele und Nicht-Ziele

Ziele:

- Stick und Chip sind gleichwertig: dieselben Fische, dieselben Regeln, dieselbe App.
- Zuhause funktioniert ohne Internet und ohne Konto.
- Gäste bleiben anonym. Weder Chip noch Stick tragen Angaben zur Person.
- Fälschen und Kopieren wird so schwer gemacht, wie es mit offener Software ehrlich möglich ist, und die Grenzen werden genannt.

Nicht-Ziele:

- Kein Bezahlen, kein Eintritt, keine Zugangskontrolle über den Chip.
- Keine Ortung, kein Tracking, keine Verknüpfung mit Ticket oder Ausweis.
- Die Form des gemeinsamen, signierten Verzeichnisses (etwa eine Blockchain) wird hier nicht festgelegt. Sie entscheidet nach RFC 0001, 3.2, der Chaos Computer Club, sofern er zustimmt.

## 3. Vorschlag in Kürze

1. **Ein Datenformat für beide Träger.** Jeder Fisch bekommt eine Kurzform von 48 Byte (Kennung, Name, Erbgut, Alter) und die Signatur des Clubs, der ihn ausgegeben hat (64 Byte). Zwei Fische passen so auf jeden der vorgeschlagenen Chips. Auf dem Stick liegt sie neben der heutigen JSON-Datei, auf dem Chip in einem NDEF-Eintrag. Details: [Träger und Datenformat](0002/traeger.md).
2. **Der Fisch selbst liegt auf dem Träger, nicht nur ein Verweis.** So funktioniert Zuhause offline, und niemand muss einen Server fragen, wer gerade welchen Fisch anschaut.
3. **Chip für den Pilot: NTAG 424 DNA**, als Alternative MIFARE DESFire EV3. Beide können AES-Schlüssel und eine zufällige Kennung (Random ID). Einfache Chips wie NTAG 215/216 reichen für Tests.
4. **Zuhause lesen:** Android-Handy direkt in der Zuhause-Seite (Web NFC im Chrome-Browser); Rechner mit USB-Lesegerät über ein kleines Hilfsprogramm, das den Chip in einen Ordner abbildet, damit die App unverändert bleibt. iPhone braucht eine eigene App (Core NFC) und kommt später. Das Handy ist dabei nur Lesegerät, kein Träger: Fische liegen nie im Handy und nie in einer Wallet.
5. **Übergabe im Club:** Lesegerät am Kescher. Auflegen, der Fisch wechselt ins Aquarium und der Platz auf dem Chip wird geleert, beim Gehen umgekehrt. Der Club gibt einen Fisch erst frei, wenn das Schreiben nachweislich geklappt hat.
6. **Fälschungsschutz durch Signatur, Kopierschutz durch den Club.** Details und Grenzen: [Sicherheit und Datenschutz](0002/sicherheit.md).

Das folgende Schichtenmodell fasst den Vorschlag zusammen: vom Fisch über Träger und Lesegerät bis zum späteren Verzeichnis.

```mermaid
flowchart TB
    subgraph L1["Fisch (Daten)"]
        F1["Kurzform, 48 Byte: Kennung, Name, Erbgut, Alter"]
        F2["Signatur des Clubs, der ihn ausgegeben hat, 64 Byte"]
    end
    subgraph L2["Träger: höchstens 2 Fische, ein Fisch nie auf beiden Trägern zugleich"]
        G1["USB-Stick: Kurzform neben der heutigen JSON-Datei"]
        G2["NFC-Chip: Kurzform in einem NDEF-Eintrag. Für den Pilot NTAG 424 DNA, als Alternative MIFARE DESFire EV3"]
    end
    subgraph L3["Lesegerät"]
        H1["Zuhause: Android-Handy (Web NFC im Chrome-Browser) oder Rechner mit USB-Lesegerät und Hilfsprogramm"]
        H2["Das Handy ist nur Lesegerät, kein Träger: Fische liegen nie im Handy und nie in einer Wallet"]
        H3["Später: iPhone mit eigener App (Core NFC)"]
        H4["Im Club: Lesegerät am Kescher, der Fisch wechselt ins Aquarium, beim Gehen umgekehrt"]
        H5["Offen: ob ein Club offline einchecken kann, ohne den Hauptschlüssel in jedes Lesegerät zu legen"]
    end
    subgraph L4["Gemeinsames, signiertes Verzeichnis: die Form entscheidet der CCC, hier nicht festgelegt"]
        K1["Verweis wird nicht gespeichert, sondern berechnet: SHA-256 über Kurzform und Signatur (32 Byte)"]
        K2["Nur Geburten, Kontingente und der Status „schwimmt / an Land“"]
        K3["Keine Personen, keine Besuchszeiten"]
        K4["Offen: was genau hineingehört, entscheiden Clubcommission und CCC, sofern sie zustimmen"]
    end
    L1 --> L2 --> L3 --> L4
```

## 4. Was das ehrlich leistet und was nicht

- Eine Signatur verhindert, dass jemand neue Fische erfindet. Sie verhindert NICHT, dass jemand die Bytes eines echten Fischs kopiert, weder auf dem Stick noch auf einem Chip, auch nicht auf einem sicheren, denn der Fisch liegt frei lesbar.
- Kopien zuhause sind harmlos: Dort vermehren sich Fische nicht (RFC 0001, 3.1).
- Entscheidend ist der Moment, in dem ein Fisch einen Club betritt. Dort MUSS geprüft werden, ob dieser Fisch gerade schon anderswo schwimmt. Innerhalb eines Clubs reicht dafür eine lokale Liste. Über Clubs hinweg braucht es ein gemeinsames Verzeichnis, und genau das ist die Aufgabe der späteren Blockchain.
- Chips mit geheimem Schlüssel (NTAG 424 DNA, DESFire) können beweisen, dass sie das Original sind. Das hilft aber nur, wenn die Schlüsselverwaltung sauber gelöst ist. Vorschlag, vorbehaltlich der Zustimmung beider: Den Hauptschlüssel hält die Clubcommission, das System und das Verzeichnis verwaltet der CCC. Ein einziger Schlüssel in allen Clubs wäre ein einziger Angriffspunkt und ist ausgeschlossen. Der Schlüssel beweist nur die Echtheit des Chips, nicht die Einmaligkeit des Fischs. Ob ein Club offline einchecken kann, ohne den Hauptschlüssel in jedes Lesegerät zu legen, ist offen (Online-Ableitung oder Sicherheitsmodul, siehe Sicherheit).

## 5. Spätere Anbindung an das Verzeichnis

Der Verweis auf das spätere Verzeichnis wird nicht gespeichert, sondern berechnet: SHA-256 über Kurzform und Signatur (32 Byte). Der Träger kommt damit ohne Netz und ohne zusätzlichen Speicher aus, und ein Club kann den Fisch später gegen das Verzeichnis prüfen. In das Verzeichnis gehören nur Geburten, Kontingente und der Status "schwimmt / an Land", keine Personen und keine Besuchszeiten. Die Form entscheidet der CCC (RFC 0001, 3.2), was genau hineingehört, Clubcommission und CCC. Vorschläge: [Sicherheit und Datenschutz](0002/sicherheit.md), Abschnitt 5.

## 6. Hardware

Ansprechpartner für Hardwarefragen ist Henry Dankert (Supporter, siehe RFC 0001). Die offenen Fragen an ihn stehen gesammelt in [Offene Hardwarefragen](0002/hardware-fragen.md).

## 7. Nächste Schritte

1. Henry Dankert beantwortet die Hardwarefragen; danach Wahl von Chip, Bauform und Lesegerät.
2. Kurzform und Signatur als Code (testgetrieben), Stick zuerst, weil er schon läuft.
3. Hilfsprogramm "Chip als Ordner" für Rechner mit Lesegerät; Web NFC in der Zuhause-Seite für Android.
4. Pilot mit wenigen Chips in einem Club.
5. Sicherheitskonzept und Verzeichnis mit Clubcommission und CCC, sofern sie zustimmen.
