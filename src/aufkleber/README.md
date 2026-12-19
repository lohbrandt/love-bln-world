# Aufkleber

Druckfertige Aufkleber für Love BLN World. Die Fische und die Anemone kommen direkt aus der Riff-App (`src/web`):
ändert sich dort die Optik, ändern sich die Aufkleber mit.

## Erzeugen

```sh
python3 src/aufkleber/aufkleber.py --sprache de -o aufkleber-de.svg
```

Sprachen: `de`, `en`, `fr`, `es`, `zh`, `ru`. Braucht Python 3 und Node (für die Fische).

## Ebenen

Die SVG hat sieben Inkscape-Ebenen, jede einzeln ein- und ausblendbar:

1. `hintergrund` – Wasser, 2 mm über den Schnitt hinaus (Beschnitt)
2. `riff` – Anemone aus der App
3. `nebenfische` – kleine Clownfische, die zum Hauptfisch schauen
4. `hauptfisch` – der Clownfisch in der Mitte
5. `text` – „LOVE BLN WORLD“ oben, Regel 2 unten
6. `qr` – optional, eine fertige QR-SVG (`"qr_svg"` in der Vorlage)
7. `schneidekontur` – Schnittlinie in Sonderfarbe

## Anpassen

Alles steht in einer Vorlage (`vorlagen/standard.json`): Form (`rund` oder `rechteck`), Größe in mm, Wasserfarben,
Texte je Sprache, sichtbare Ebenen, Name der Schneidekontur und die Lage der Fische (`fischbild`).
Für einen Club die Vorlage kopieren und nur das Nötige ändern:

```sh
python3 src/aufkleber/aufkleber.py --vorlage vorlagen/mein-club.json --sprache en -o club-en.svg
```

## Kontrast, Schrift, Leserichtung

- **Kontrast:** Jedes Zeichen und jeder Text erreicht auf der hellsten Stelle des Wassers mindestens WCAG 2.2 AA
  (Vorlage `kontrast`, Standard 4,5:1). Zu dunkle Zeichen der App werden so wenig wie nötig aufgehellt, der Farbton
  bleibt. Eine Textfarbe, die das nicht schafft, bricht mit einer Fehlermeldung ab.
- **Schrift:** Vorlage `schrift` (`familie`, `gewicht`, `versalien`, `sperrung`) oder `--schrift NAME`. Standard ist
  Steffens Optik: Jost in Versalien mit weiter Sperrung (frei, SIL Open Font License; auf dem Rechner installieren).
  Die Fische bleiben immer in einer Monospace-Schrift, sonst zerfällt das Zeichenraster.
- **Leserichtung:** Vorlage `leserichtung` oder `--leserichtung` mit `ltr` (links nach rechts) oder `rtl`.

## Für die Druckerei

1. SVG in Inkscape öffnen und prüfen.
2. Den Namen der Schneidekontur auf das Datenblatt der Druckerei setzen (Vorlage: `schneidekontur.name`).
3. Text in Pfade umwandeln (Bearbeiten → Alles auswählen in allen Ebenen, dann Pfad → Objekt in Pfad), damit die
   Druckerei keine Schriften braucht. Für Chinesisch muss vorher eine chinesische Schrift installiert sein.
4. Als PDF speichern: `inkscape aufkleber-de.svg --export-type=pdf --export-filename=aufkleber-de.pdf`
