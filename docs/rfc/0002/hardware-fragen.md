# RFC 0002 – Offene Hardwarefragen

**Sprachen / Languages:** [Deutsch](hardware-fragen.md) · [English](hardware-fragen.en.md) · [Français](hardware-fragen.fr.md) · [Español](hardware-fragen.es.md) · [中文](hardware-fragen.zh.md) · [Русский](hardware-fragen.ru.md)

*Bei Zweifeln gilt die deutsche Fassung.* Zurück zu [RFC 0002](../0002-fisch-traeger.md).

Ansprechpartner: **Henry Dankert**, Advanced Senior Hardware Developer (Diplom-Elektroingenieur, TU Dresden), Supporter von love-bln-world. Antworten bitte als Kommentar zum Pull Request oder direkt in diese Datei.

## Chip

1. Reicht NTAG 424 DNA (256 Byte NDEF-Datei) für zwei Fische zu je 112 Byte plus NDEF-Kopf, oder ist DESFire EV3 die sicherere Wahl?
2. Lässt sich die zufällige Kennung (Random ID) bei NTAG 424 DNA so einstellen, dass Android und iPhone den Chip trotzdem als NDEF lesen?
3. Wie verhält sich der Chip, wenn er beim Schreiben weggezogen wird? Gibt es einen Schutz gegen halb geschriebene Daten (Tearing), oder muss die Software das abfangen?
4. Wie viele Schreibvorgänge hält der Chip aus? Pro Clubbesuch sind es etwa zwei.
5. Gibt es offene, prüfbare Alternativen zu NXP, die dieselben Eigenschaften haben?

## Bauform

6. Welche Bauform passt in einen Club: Armband (Silikon, Stoff), Schlüsselanhänger, Karte, Aufkleber? Was hält Schweiß, Bier, Waschmaschine und eine Nacht auf der Tanzfläche aus?
7. Wie weit lässt sich der Chip realistisch lesen, mit normalen Lesegeräten und mit gezielt gebauter Technik? (Frage nach heimlichem Auslesen in der Schlange.)
8. Kann man Stick und Chip in einem Gegenstand vereinen, etwa einen USB-Stick mit eingebautem NFC-Chip, ohne dass die beiden Speicher durcheinandergeraten?

## Lesegeräte

9. Welches USB-Lesegerät empfiehlst du für Rechner zuhause (macOS, Windows, Linux) mit offenen Treibern (PC/SC, libnfc)?
10. Welches Lesegerät für den Kescher im Club: robust, kontaktlos zu reinigen, mit Rückmeldung per Licht oder Ton, die man bei lauter Musik und Dunkelheit wahrnimmt?
11. Stören Metall (Theke, Gitter) oder starke Lichtanlagen und Funk im Club das Lesen?

## Kosten und Beschaffung

12. Grobe Stückkosten für Chip, Bauform und Lesegerät bei 100, 1.000 und 10.000 Stück, damit Clubs planen können (nur Größenordnung, keine Angebote).
13. Gibt es Hersteller, die Chips ohne vorab gesetzte Schlüssel liefern, damit Schlüssel nur bei der Clubcommission entstehen?
