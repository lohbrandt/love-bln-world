# Clownfisch-Riff in Safari

Die Seiten liegen in `src/web/`; die Dateiliste unten bezieht sich auf diesen Ordner.

Dieselben Clownfische und Anemonen wie im Panorama, aber als Webseite: Safari zeichnet sie
flüssig (60–120 Bilder pro Sekunde statt etwa 5 in iSH), mit voller Farbschattierung und mit dem
**Mikrofon des iPads**. Der Mac wird dafür nicht gebraucht.

## Starten

1. **Am Mac** (aus dem Projektordner): `ipad/ipad web`. Das kopiert die Seite nach
   `/root/riff-web` in iSH und startet dort einen kleinen Webserver, der nur auf dem iPad selbst
   erreichbar ist (`127.0.0.1:8000`). iSH muss dafür offen sein.
2. **Am iPad: iSH und Safari nebeneinander** (Split View): in iSH oben auf `···` tippen,
   „Split View“, dann Safari wählen. Grund: iPadOS hält iSH an, sobald es nicht sichtbar ist, und
   dann antwortet der Webserver nicht.
3. In Safari `http://localhost:8000` öffnen.
4. **Antippen zum Starten**, dann das Mikrofon **erlauben**.
5. Safari groß ziehen. iSH darf jetzt verschwinden, die Seite ist geladen.

**Wie eine App:** In Safari Teilen → **Zum Home-Bildschirm**. Die Seite merkt sich ihre Dateien
(Service Worker); danach startet das Riff vom Home-Bildschirm im Vollbild, auch ohne iSH.

## Bedienen

| Taste (iPad-Tastatur) | |
|---|---|
| `D` | Demo an/aus (erfundene Musik statt Mikrofon) |
| `+` / `-` | Mikrofon empfindlicher / unempfindlicher |
| `F` | Vollbild, wenn Safari es erlaubt |
| `M` | Messanzeige an/aus (auch mit `?messen` hinten in der Adresse) |
| `G` | Leuchten an/aus (auch mit `?glanz=0`); spart Grafikleistung |
| `R` | Register der Fisch-Börse ein/aus: wer lebt, wer geboren wurde, wer fort ist |
| `Shift`+`H` | Kescher an/aus (nur am Mac mit Börsenordner, siehe Fisch-Börse) |
| `B` | im Kescher-Modus: einen Fisch vom Stick zurückbringen |
| `Esc` | Kescher beenden |
| `H` oder Tippen | Hilfe |

### Was der Klang bewirkt

| Klang | Wirkung |
|---|---|
| Bass | Die Strömung in der Anemone wird stärker. Der Schwanz schlägt kräftiger. |
| Tiefe Bässe (40 bis 100 Hz) | Der Bauch wölbt sich kurz nach außen, wie ein Herzschlag (Pochen). Das dauert etwa 0,25 s. |
| Mitten | Die Fische schwimmen schneller und ziehen weiter hinaus. Sie stehen nie still: Sie streifen durchs Riff mit Felsen und Korallen, kommen immer wieder kurz zur Anemone und ziehen dann zur anderen Seite weiter. Je lauter die Musik, desto weiter die Ausflüge; die Kamera folgt und schwenkt um die Anemone. Ab und zu schwimmt ein Fisch frontal auf dich zu: Er kommt groß ins Bild und dreht vorher ab. Die Kamera folgt in der Tiefe nur langsam, damit er nicht aus dem Bild läuft. |
| Höhen | Die Fische glänzen stärker. Das Plankton glitzert, wenn die Höhen laut sind. Bei Hi-Hat-Einsätzen seufzt ein Fisch: Er bläht sich kurz auf, sinkt ein wenig ab und steigt eine große Blase auf (`O`). Etwa bei jedem dritten Seufzer folgen ein oder zwei kleine Blasen. Höchstens alle 2,2 s je Fisch. |
| Takt/BPM | Der Schwanz schlägt im Takt; alle Fische, auch die Schwärme, schlagen dann im selben Moment. Ohne Musik schwimmt jeder in seinem eigenen Rhythmus. Bei Musik mit Takt tanzen die Fische: Auf jeden Schlag zucken sie mit dem Bauch, auf die Eins stärker. Der Tanz beginnt nach rund 3,5 s Takt, egal wie laut die Musik ist. Die beiden tanzen als Paar: Sie umkreisen einander, schwimmen nebeneinander her, tanzen vor und zurück, steigen in einer Spirale auf oder gehen auseinander und finden wieder zusammen. Die Figur wechselt auf der Eins und geht weich in die nächste über. Das Paar wandert dabei langsam durchs Riff, die Kamera bleibt zwischen ihm und dem großen Fisch. Jeder Fisch lässt gelegentlich einen Schlag aus, damit sie nicht synchron wirken. Beim Erkunden gibt es nur einen leichten Bauch-Shimmy. In der Infozeile steht der Takt: `T1` bis `T4`, bei fehlendem Takt `T-`. |
| Höhepunkt | Die Stelle wird laut und dicht. Das Paar tanzt weiter, aber mit größeren Figuren (1,4-mal so weit): weitere Kreise, weiteres Auseinandergehen. |
| Ruhige Stelle | Die Musik wird leise, läuft aber weiter. Die Fische bleiben näher an der Anemone und kuscheln: Sie nähern sich langsam, stupsen sich mit den Nasen an und schmiegen sich dann Seite an Seite, etwa 3 bis 6 s. Danach ist 15 s Pause. Die Infozeile zeigt dann `kuscheln`. |
| Knall | Nur ein plötzlicher Ausreißer (Klatschen), kein gleichmäßiger Bass-Schlag. Der Fisch erschrickt und flüchtet schnell zur Mitte der Anemone, zwischen ihre Arme. Dort wird er getröstet: Beide Fische schmiegen sich 3 bis 6 s in die Tentakel, und die Anemone umarmt sie. Die Infozeile zeigt `ruhen`. Alle Anemonen ziehen sich zusammen. |
| Stille | Nach 4 s ohne Ton treiben die Fische langsam um die Anemone. Sie stehen nie ganz still, die Bewegung wird nur ruhiger. |

Ein Knall bricht jede Begegnung sofort ab. Die Demo klatscht alle 20 s einmal. Die Musik steuert also Tempo, Schwanzschlag und Verhalten; die Tabelle zeigt, was jeder Teil
bewirkt. Während das Riff läuft, sperrt sich das iPad nicht (Wake Lock), solange Safari vorn ist.

## Anemonen

Die große Anemone in der Mitte ist ruhiger geworden. Sie hat 16 dicke Arme statt 28 und bleibt gleich groß. Sie wiegt sich weich im Takt: Eine ganze Wiegung dauert zwei Schläge. Ihr Höhepunkt liegt kurz vor dem Schlag, bei 120 BPM etwa 88 ms früher. Sie tanzt also voraus, die Fische folgen ihr. Sie ist das Zuhause der Fische: Von hier brechen sie zu ihren Ausflügen auf und hierher kehren sie zurück.

Kehrt ein Fisch heim, schmiegt er sich 3 bis 6 s zwischen die Tentakel. Die Anemone umarmt ihn: Die Arme nahe am Fisch biegen sich zu ihm und lassen ihn danach langsam wieder los. Die Infozeile zeigt dann `heim`.

Fünf kleinere Schmuck-Anemonen stehen auf dem Sand, links, rechts und hinten. Sie sind rosa, violett, orange, grün und wieder rosa. Sie tanzen mit, jede mit eigenem Versatz, damit es nicht im Gleichschritt aussieht. Die Fische beachten sie nicht. Beim Knall ziehen sich alle Anemonen zusammen.

## Nachwuchs

Die beiden Clownfische bekommen Junge. Etwa eine halbe Minute nach dem Start schwimmt das Paar an den Fuß der großen Anemone, auf den Sand rechts neben ihr. Der kleine Fisch putzt dort den Platz: Er pickt mit gesenkter Nase. Dann ziehen beide dreimal dicht über den Platz hin und her, einer hinter dem anderen, schräg vorn an der Anemone vorbei. Mit jeder Bahn liegen mehr Eier da, am Ende etwa 40 orange Punkte. Das dauert rund 20 Sekunden. Das Laichen beginnt nur, wenn die Fische gerade nicht tanzen, kuscheln oder in der Anemone liegen. Bei Tanzmusik warten sie auf die nächste ruhigere Stelle. Kommt 45 Sekunden lang keine, laichen sie mitten im Tanz. Es geschieht auch ganz ohne Musik und im Panorama.

Das Gelege reift 40 bis 60 Sekunden und wird dabei heller. Etwa alle 12 bis 20 Sekunden kommt abwechselnd einer der Eltern vorbei, stellt sich dicht über die Eier und fächelt ihnen mit schnellem Schwanzschlag frisches Wasser zu. In den letzten 10 Sekunden funkeln einzelne Eier silbrig. Dann schlüpfen in wenigen Sekunden sechs Jungfische, jeder mit einer kleinen Blase.

Die Jungfische sind winzige Clownfische. Sie wuseln als lockere Gruppe dicht über und vor der Anemone, weichen den Eltern aus und schlagen bei Musik im Takt mit. Nach etwa einer Minute sind sie ein Stück gewachsen. Beim Knall stieben sie auseinander und verstecken sich kurz zwischen den Armen. Jedes Junge bleibt etwa 2 Minuten im Riff, das eine etwas kürzer, das andere etwas länger (100 bis 140 Sekunden). Dann zieht es aus: Es schwimmt zügig zur Seite aus dem Bild, abwechselnd nach links und rechts. Im Panorama zieht er dabei über die Monitore bis zum Rand. Sind alle fort, laicht das Paar nach 1 bis 2 Minuten wieder. Es gibt immer nur ein Gelege und höchstens sechs Junge.

Beim Laichen lässt sich das Paar von einem Knall nicht vertreiben: Es legt weiter, bis das Gelege voll ist. So kommt der Nachwuchs auch in einem lauten Zimmer. Die Jungfische erschrecken weiterhin.

Mit der Fisch-Börse (siehe unten) laicht nur das Paar, das gerade ein Date hat. Von jedem Gelege bleiben zwei Junge im Riff und werden nach fünf Minuten erwachsen; die anderen vier ziehen aus wie beschrieben.

Zum Anschauen ohne Warten: Die Seite mit `?laichen` öffnen (auch `panorama.html?laichen`). Dann laufen alle Zeiten des Nachwuchses zehnmal so schnell.

## Fisch-Börse

Im Riff leben bis zu acht erwachsene Clownfische, und keiner gleicht dem anderen: Länge, Dicke, Streifen, Farbe, Flossen, Mut, Tanzliebe und Rhythmus sind Erbgut. Jeder Fisch hat einen zufälligen Namen ohne Geschlecht und ohne Rolle.

**Was man sieht**

- **Singles und Dates.** Zwei zufällige Fische haben ein Date an der Anemone (60 bis 90 Sekunden): Sie tanzen, kuscheln und laichen wie das Paar bisher. Die anderen sind Singles und ziehen um die Anemone, die Mutigen weiter hinaus. Danach ist ein anderes Paar dran.
- **Nachwuchs.** Die Jungen erben gemischt von beiden Eltern, mit kleinen Abweichungen. Zwei je Gelege bleiben und werden erwachsen.
- **Enden.** Jeder Fisch lebt höchstens 10 bis 90 Minuten (auch das ist Erbgut), dann zieht er auf Wanderschaft. Alle paar Minuten kommt ein großer blauer Raubfisch durchs Bild; er holt, wer weit von der Anemone schwimmt. Ein Knall (Klatschen) verscheucht ihn. Seltener senkt sich eine Angelschnur; mutige Fische schwimmen zum Haken, und wer anbeißt, fährt mit nach oben. Zwei Fische bleiben immer; sind es weniger als drei, wandert einer zu.
- **Register** (Taste `R`): Geburten und Abgänge mit Namen, Generation, Eltern und Ende. Unten steht „@lohbrandt · gebaut mit Claude Code“.

Der Bestand übersteht Neuladen und im Panorama den Wechsel des Leiters (er liegt im Speicher des Browsers).

**Schalter in der Adresse**

| Schalter | Wirkung |
|---|---|
| (keiner) | Börse an |
| `?boerse` | Börse zehnmal so schnell (zum Anschauen und Vorführen) |
| `?boerse=0` | Börse aus: das Riff mit dem festen Paar wie früher |

**Fische mitnehmen und zurückbringen (am Mac)**

Der Kescher braucht den Mac, denn nur dessen Server kann Dateien schreiben. `python3 src/riff.py panorama` (oder am Mac `src/panorama`) startet ihn mit dem Börsenordner `boerse-demo/` (anderer Ordner, zum Beispiel ein USB-Stick: `python3 src/riff.py panorama --stick /Volumes/STICK`).

1. `Shift`+`H`: Der Mauszeiger wird zum Kescher.
2. Auf einen Fisch klicken: Er verlässt das Riff und liegt als Datei `fisch-….json` im Ordner (Name, Generation, Erbgut). Höchstens **zwei** Fische je Ordner.
3. `B`: Der älteste Fisch aus dem Ordner schwimmt wieder ins Riff und kann sich dort paaren. Höchstens **einer** je Ordner kommt zurück; seine Datei liegt danach in `zurueck/`.
4. `Esc` oder noch einmal `Shift`+`H` beendet den Kescher.

Im Panorama geht das in jedem Fenster. Die letzten zwei Fische lassen sich nicht fangen. Ist das Riff voll (acht), wartet der Rückkehrer auf dem Stick. Auf dem iPad allein gibt es keinen Kescher.

Zu Hause zeigt `python3 src/riff.py zuhause --stick ORDNER` den Fisch vom Stick (Seite `zuhause.html`); Schritt für Schritt in sechs Sprachen unter `docs/installation/`. Zu Hause wird der Fisch gepflegt und kann sterben (Tamagotchi, `pflege.js`); der Zustand liegt nur im Browser, in ganzen Tagen. Noch nicht gebaut: die Anleitung auf dem Stick.

**Was der Club braucht**

- mehrere Bildschirme oder Beamer nebeneinander an einem Mac (einer geht auch)
- den Mac mit Maus und Tastatur an einem Platz, den Gäste erreichen
- dort eine USB-Schnittstelle (USB-A und USB-C, zur Not über einen Hub)
- Ton: das Mikrofon des Macs im Raum reicht, besser ein Signal vom Mischpult
- kein Internet, keine Konten, keine Daten über Gäste; Kosten: keine

Das Konzept steht in `docs/superpowers/specs/2026-12-08-fisch-boerse-design.md`. Das Riff ist gemeinfrei (Public Domain, CC0 1.0, siehe `LICENSE`); nur die mitgelieferten Bibliotheken Yuka und broadcast-channel stehen unter MIT.

## Seepferdchen

Zwei Seepferdchen-Paare wohnen im Riff: eines an der Koralle links hinten, eines an der Koralle rechts hinten. Jedes Paar tanzt für sich. Ohne Musik halten sich beide Tiere eines Paars mit eingerolltem Schwanz an ihrer Koralle fest und schaukeln sacht. Nach etwa 3 s Musik lösen sie sich, steigen auf und tanzen aufrecht miteinander, mit denselben Figuren wie die Fische, nur langsamer. Dabei wandern sie gemächlich zwischen ihrer Koralle und der Nachbarkoralle. Ab und zu, auf einer Eins, haken sie die Schwänze ein und halten sich einen Schlag lang fest. Mit der Musik färben sie sich um (Balzfarbe) und leuchten leicht im Takt. Sie tanzen dabei wie Menschen: Auf jedem Schlag zucken zuerst die Schultern, und das Zucken läuft in einem halben Schlag den Körper hinab bis in die Schwanzspitze. Der Schwanz rollt sich auf dem Schlag ein und danach wieder aus, auf der Eins stärker. Der Kopf wackelt je Schlag abwechselnd nach links und rechts. Ist 6 s keine Musik oder knallt es, kehren sie zur nächsten Koralle zurück und halten sich wieder fest. Beim Knall geht das schnell, auch wenn sie schon auf dem Rückweg sind.

## Seesterne

Fünf Seesterne liegen im Riff: drei vorn auf dem Sand, zwei auf Felsen. Sie krabbeln sehr langsam umher, die Arme wellen dabei. Auf jeden Schlag leuchten sie kurz auf, auf die Eins heller, jeder mit einem kleinen eigenen Versatz. Ohne Takt leuchten sie bei kräftigen Einsätzen. Beim Knall rollen sie die Arme ein und strecken sie langsam wieder aus.

## Besuch der Ohrenqualle

Ab und zu schaut eine helle Ohrenqualle im Riff vorbei. Sie hat eine leuchtend blaue, durchscheinende Glocke und vier helle Tentakel. Etwa alle 1 bis 3 Minuten Musik taucht sie auf und tanzt 15 bis 25 s. Dabei pulsiert sie im Bass. Dann verlässt sie das Bild mit einer kräftigen Zusammenziehung, nach oben links oder rechts, nie nach unten. Ein Knall schickt sie sofort weg. Die Fische beachten sie nicht; die Qualle weicht ihnen aus.

## Neon-Quallen

Zweite Szene auf denselben Dateien: schwebende Neon-Quallen statt Clownfische. Nach `ipad/ipad web`
in Safari `http://localhost:8000/quallen.html` öffnen (Starten und Mikrofon wie oben).

| Taste | |
|---|---|
| `D` | Demo an/aus |
| `+` / `-` | Mikrofon empfindlicher / unempfindlicher |
| `M` | Messanzeige: fps, Bildabstand in ms, skala (auch mit `?messen`) |
| `G` | Leuchten an/aus |
| `S` | Schwimmer: sofort eine Gruppe hereinschicken |
| `F` | Vollbild |
| `H` oder Tippen | Hilfe |

| Klang | Wirkung |
|---|---|
| Bass | Jeder Bass-Einsatz lässt die Quallen einmal pulsieren (Glocke zieht sich zusammen, Schub nach oben). |
| Mitten | Die Quallen ziehen ihre Kreisbahnen weiter und schneller. |
| Höhen | Die Funken zwischen den Tentakeln glitzern stärker, der Schwanz der Schwimmer schlägt schneller. |
| Takt/BPM | Pulse laufen im erkannten Takt. |
| Knall | Klatschen färbt alle Quallen um und lässt sie kurz aufblitzen. |
| Stille | Die Quallen schweben ruhig weiter und leuchten schwach; das Bild wird nie schwarz. Die Schwimmer treiben träge. |

Alle 20 bis 40 s schwimmt eine Gruppe heller, ungelenker „Spermien“ (3 bis 8) vom Rand durchs Bild, unter den Quallen. Sie ruckeln, drehen um, schwimmen manchmal rückwärts oder im Kreis und prallen an den Glocken ab (Festival-Humor). Taste `S` schickt sofort eine Gruppe.

Der Qualitätsregler senkt die Auflösung (skala 1, 0,75, 0,5), wenn das iPad nicht mitkommt, und hebt sie wieder.
Die Seite passt sich beim Drehen und in Split View der Größe an.

## Am Mac über mehrere Monitore (Panorama)

Ein durchgehendes Riff über alle Monitore nebeneinander: Die Tiere schwimmen auf dem nächsten
Monitor weiter, wie ein Bildschirmschoner. Dazu ein kleines Festival: Zur Musik tanzen alle, im
Aufbau sammeln sie sich, wenn der Bass zurückkommt, stieben alle auseinander.

**Starten**

1. Am Mac (im Projektordner): `python3 src/riff.py panorama` oder `src/panorama`. Das startet einen kleinen Webserver
   (nur auf diesem Rechner, Port 8010, mit `PANORAMA_PORT` änderbar) und öffnet `panorama.html`.
2. Je Monitor ein Fenster: das Fenster auf den Monitor ziehen, für den nächsten Monitor ein weiteres
   Fenster mit derselben Adresse öffnen (`⌘N` bzw. die Adresse in einen neuen Tab und den Tab
   herausziehen). Welche Monitore mitmachen, bestimmt man so selbst.
3. In jedem Fenster **Starten** klicken (Vollbild). Ein Fenster wird **Leiter**: es hört das
   Mikrofon, rechnet das ganze Riff und schickt jedes Bild an die anderen. Die anderen zeigen ihren Teil.
4. Mikrofon im Leiter-Fenster erlauben, oder mit `D` die Demo (ein erfundenes Techno-Set, 88 s) laufen lassen.
   Ohne Mikrofon und ohne Demo hört das Riff Stille: die Tiere schwimmen frei, die Statuszeile zeigt „Kein Mikrofon“.

**Tasten**

| Taste | |
|---|---|
| `D` | Demo an/aus (gilt für alle Fenster) |
| `+` / `-` | Mikrofon empfindlicher / unempfindlicher (alle Fenster) |
| `G` | Leuchten an/aus (alle Fenster) |
| `M` | Messanzeige dieses Fensters: im Leiter Bilder/s, Rechnen, Senden, Malen (ms) und Dichte; im Zuschauer Bilder/s, Malen und das Alter des Bildes (ms) |
| `F` | Vollbild |
| `H` | Hilfe |
| `←` / `→` | Feinabgleich: dieses Fenster etwas kleiner / größer (0.7…1.5) |
| `↑` / `↓` | Feinabgleich: dieses Fenster etwas höher / tiefer (±40 Zeilen) |

Der Feinabgleich gleicht Monitore mit verschiedener Pixeldichte aus, damit ein Fisch über die Kante
hinweg gleich groß bleibt und auf gleicher Höhe weiterschwimmt. Er wird je Monitorlage gespeichert.

Adresszusätze: `?demo` (Demo gleich an), `?fenster` (kein Vollbild), `?messen` (Messanzeige an),
`?dpr=1` (weniger Pixel, schneller auf 5K-Monitoren), `?glanz=0` (Leuchten aus).

**Was im Track passiert**

| Im Track | Auf den Monitoren |
|---|---|
| **Groove** (Bassdrum läuft) | Alle tanzen im Takt: Krebse winken mit den Scheren, Fischschwärme wogen, Quallen pulsieren, Seesterne blitzen, Schildkröten schlagen die Flossen im halben Takt. Ab und zu läuft eine Welle über alle Monitore. |
| **Langsam** (unter etwa 125 Schlägen je Minute) | weiche, weite Bewegungen, viel Schweben |
| **Schnell** (darüber) | flinker, die Schwärme enger |
| **Aufbau** (Bassdrum weg, Musik läuft) | Auf jedem Monitor zieht sich eine Traube zusammen, wird enger und unruhiger, das Leuchten nimmt zu. |
| **Bass kommt zurück** | Alle stieben auseinander, Lichtblitz auf allen Monitoren, danach einige Takte besonders wild. |
| **Stille zwischen zwei Tracks** | Alle sinken zur Ruhe. Beim ersten Schlag wachen sie auf. |
| **Klatschen im Raum** | kurzer Schreck, dann geht es weiter |

**Bewohner im Panorama:** das Clownfisch-Paar in der Mitte, zwei kleine Fischschwärme in eigener
Farbe, Seepferdchen-Paare, Seesterne, mehrere Quallen, Krebse am Boden und große Schildkröten, die
von außen ins Bild kommen und es wieder verlassen. Sie schwimmen auf Fischhöhe mitten durchs Riff
und sind nach 8 bis 15 Sekunden wieder da.

**Verdeckte Fenster** (anderer Tab im Vordergrund, minimiert, ganz überdeckt) hält der Browser an. Ein solches Fenster gibt
die Leitung ab und zählt nicht mehr zum Panorama; wird es wieder sichtbar, macht es als Zuschauer wieder mit. Bleibt
trotzdem alles schwarz, läuft irgendwo noch ein altes Panorama-Fenster: alle schließen und neu öffnen.

**Schließt man das Leiter-Fenster**, übernimmt nach etwa 3 Sekunden ein anderes Fenster und beginnt
mit einem frischen Riff. Ein geschlossenes Zuschauer-Fenster fällt nach 3 Sekunden aus der Rechnung;
die übrigen zeigen dann das Riff in ihrer Breite.

## Wenn etwas hakt

- **Ruckelt (Messanzeige unter 60 fps)**: `G` drücken (Leuchten aus) oder `http://localhost:8000/?messen&dpr=1` (halbe Auflösung) und vergleichen.
- **Nach `ipad/ipad web` leer oder alt**: Seite ein zweites Mal laden; die erste Ladung kann noch vom alten Vorrat kommen.

- **„Safari erlaubt das Mikrofon hier nicht“**: Die Adresse muss genau `http://localhost:8000`
  sein, nicht die WLAN-Adresse des iPads oder des Macs. Safari erlaubt das Mikrofon nur auf
  `https://` oder `localhost`.
- **Mikrofon abgelehnt**: Einstellungen → Apps → Safari → Mikrofon → Fragen/Erlauben; oder in
  Safari links in der Adressleiste „aA“ → Website-Einstellungen → Mikrofon.
- **Seite lädt nicht**: iSH war nicht sichtbar. iSH nach vorn holen, `ipad/ipad web` erneut, dann
  Split View.
- **Fische reagieren kaum**: `+` drücken (das iPad-Mikrofon ist leiser als gedacht).

## Neue Fassung aufs iPad

`ipad/ipad web` erneut. Der Wert `STAND` in `src/web/sw.js` ist jetzt `riff-3d-24`; mit jeder neuen Fassung auch `ipad/VERSION` erhöhen. Für eine bereits zum
Home-Bildschirm hinzugefügte Seite diesen Wert erhöhen, sonst zeigt sie noch eine Weile die alte
Fassung.

## Dateien

- `index.html` – Seite: Canvas, Mikrofon, Tasten, Messanzeige
- `riff.js` – Verhalten und Aussehen (aus `../riff/riff.py` übertragen)
- `klang.js` – Equalizer: Bass, Mitten, Höhen, Takt und Knall aus dem Mikrofon
- `raum.js` – Kamera und Lage im Raum (3D-Projektion)
- `raster.js` – Zeichen, Farben und Tiefe des Rasters
- `fisch3d.js` – Clownfisch als Punktwolke mit Licht
- `anemone3d.js` – Anemonen aus Federketten, die große und die Schmuck-Anemonen
- `yuka.min.js` – Yuka (Steuerverhalten für Spielfiguren, MIT-Lizenz, Stand 1059130 von github.com/Mugen87/yuka)
- `bewegung.js` – Bewegung aller Tiere mit Yuka: Umherstreifen, Heimzug, Folgen, Abstand halten, gewichtet und weich
- `tanz.js` – Paartanz: Figuren im Takt für Fische und Seepferdchen
- `verhalten.js` – Zustände (ruhen, erkunden, tanzen, flucht) als weiche Regler; Ausflüge, Heimkehr und Paartanz
- `stimmung.js` – erkennt Höhepunkt und ruhige Stelle aus der Musik
- `begegnung.js` – Abläufe des Paars: Kuscheln und Laichen
- `brut.js` – Nachwuchs der Clownfische: Gelege, Schlüpfen, Jungfische, Auszug
- `leben.js` – Fisch-Börse: Erbgut, Namen, Lebenslauf, Dates, Register, Fischdatei, Speichern
- `boerse.js` – Fisch-Börse in der Szene: Körper der Erwachsenen, Singles, Platzwechsel, Nachwuchs
- `jagd.js` – Raubfisch und Angler
- `register.js` – Register als Text, Schalter aus der Adresse, Bestand im Speicher des Browsers
- `kescher.js` – Kescher: Fisch am Mauszeiger finden, in den Börsenordner legen, einen zurückholen
- `szene3d.js` – baut die Szene aus allen Teilen zusammen
- `qualle3d.js` – die helle Ohrenqualle: Besuch, Tanz, Abgang
- `seepferd3d.js` – Seepferdchen als Punktwolke (Ringelschwanz, Balzfarbe)
- `seepferde.js` – ein Seepferdchen-Paar (die Szene legt zwei an): festhalten, lösen, tanzen, einhaken, zurück
- `seestern3d.js` – Seesterne: krabbeln, leuchten im Takt, einrollen beim Knall
- `maler.js` – malt das Raster auf den Canvas
- `welt.js` – Weltmaße (einzeln oder als Panorama) und die Besetzung: wo Felsen, Korallen und Tiere wohnen
- `panorama.html`, `panorama.js` – Seite des Panoramas: Fenster, Leiter und Zuschauer, Tasten, Messanzeige
- `fenster.js` – Anordnung der Fenster zu einem Raster, Ausschneiden des eigenen Teils, Feinabgleich
- `verbund.js` – Verbindung der Fenster (Leiterwahl, Bilder, Tasten); dazu `broadcast-channel.min.js` (Bibliothek broadcast-channel, MIT-Lizenz)
- `regie.js` – Festival-Regie: Groove, Aufbau, Rückkehr des Basses, Stille, Tempo, Welle, Sammelpunkte
- `schwarm.js` – kleine Fischschwärme (Zusammenhalt, Ausrichtung, Trennung mit Yuka)
- `quallenzug.js` – mehrere Quallen, über die Breite verteilt
- `krebs3d.js`, `krebse.js` – Krebse: Gestalt und Verhalten am Boden
- `schildkroete3d.js`, `schildkroeten.js` – Schildkröten: Gestalt und Zug auf Fischhöhe durchs Riff
- `quallen.html` – Seite der Neon-Quallen; dazu `quallen.js` (Schwarm, Regler), `quallen-netz.js` (Netz) und `leuchtbild.js` (WebGL)
- `../riff_server.py` – Webserver am Rechner; mit `--boerse ORDNER` nimmt er Fische an und gibt einen zurück, mit `--zuhause ORDNER` zeigt er den Fisch vom Stick (Tests: `tests/python/`)
- `sw.js` – merkt sich die Dateien für den Start ohne iSH
- `riff.test.js` und die anderen `*.test.js` – Tests, am Rechner: `npm run test:unit`; Browser-Tests: `npm run test:e2e`

## Mikrofon-Empfindlichkeit

Die Empfindlichkeit stellt sich von selbst ein. Sie steigt langsam, solange Musik mit Schlägen läuft, und sinkt schnell bei lauter Musik. In echter Stille bleibt sie stehen. So ruhen die Fische weiter, wenn wirklich nichts spielt.

Nachstellen: am iPad senkrecht wischen (nach oben = empfindlicher), mit Tastatur `+` und `−`. Die Infozeile zeigt `Empfindlichkeit auto x… Korrektur x…`. Beide Werte merkt sich Safari für den nächsten Start.

Die Musik sollte aus einem Lautsprecher in 0,5 bis 2 m Abstand kommen. Was das iPad selbst abspielt, hört sein Mikrofon kaum.

