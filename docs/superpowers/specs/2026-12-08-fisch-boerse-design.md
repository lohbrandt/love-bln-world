# Fisch-Börse im Riff: Generationen, Speeddating, Mitnehmen und Mitbringen

Stand: 2026-12-08. Kostenlos und Open Source, von Claude und @lohbrandt.

## Konzept in Kürze (für den Club)

An der Wand schwimmt ein Riff aus Lichtzeichen, das auf die Musik hört: Clownfische tanzen im Takt.
Neu ist die **Single-Börse**. Im Riff leben mehrere Clownfische, keiner gleicht dem anderen. Der
Zufall führt immer wieder zwei zusammen. Sie tanzen als Paar, laichen, und die Jungen erben von
beiden. Danach trennen sie sich, und die nächsten zwei finden sich. Speeddating mal anders.

Kein Fisch lebt ewig: höchstens 10 bis 90 Minuten. Ein Raubfisch holt ihn, ein Angler, oder er
schwimmt aus dem Bild und geht auf Wanderschaft. Über einen Abend entstehen viele Generationen,
und man sieht, wie sich Farben, Streifen und Tanzstil verschieben. Ein Geburten- und Sterberegister
hält alles fest.

Gäste machen mit: Mit dem Kescher fängt man bis zu zwei Fische und nimmt sie auf einem USB-Stick
mit nach Hause (Tamagotchi-Prinzip). Beim nächsten Mal darf man einen Fisch wieder mitbringen. Er
ist im Riff dann wieder Single und mischt sein Erbgut unter die anderen.

Divers, ohne Diskriminierung: Die Fische haben zufällige Namen und kein Geschlecht und keine Rolle.
Jeder kann sich mit jedem paaren. Es gibt keine Namen von Menschen im Bild.

### Was der Club haben muss

- **Mehrere Bildschirme** nebeneinander (oder Beamer), an einem Mac. Das Riff zieht sich als
  Panorama über alle; je mehr Fläche, desto mehr sieht man von der Börse. Ein Bildschirm geht auch.
- **Ein Mac**, der das Riff rechnet, mit Maus und Tastatur für den Kescher, an einem Platz, den
  Gäste erreichen.
- **Eine USB-Schnittstelle** an diesem Platz (USB-A und USB-C, zur Not über einen Hub), damit Gäste
  ihren Stick anstecken, Fische mitnehmen und einen wieder mitbringen können.
- **Ton:** Das Mikrofon des Macs im Raum reicht; besser ein Signal vom Mischpult.
- Kein Internet, keine Konten, keine Daten über Gäste. Kosten für den Club: keine.

### Werbung

Im Bild und auf dem Stick steht ein kleiner Hinweis: „by Claude und @lohbrandt“, dazu in der
Anleitung auf dem Stick, wie das Riff entstanden ist und wo der Quelltext liegt. Mehr Werbung gibt
es nicht. Der Hinweis mit dem Namen Claude wird erst gezeigt, wenn Anthropic zugestimmt hat (siehe
Vorschlag unten); bis dahin steht dort nur @lohbrandt und „gebaut mit Claude Code“ als Angabe des
Werkzeugs.

### Vorschlag an Anthropic (Entwurf, noch nicht abgeschickt)

> Wir möchten ein Kunstprojekt in einem Berliner Club zeigen: ein Riff aus Lichtzeichen, das auf
> Musik hört und in dem Clownfische über Generationen leben, sich zufällig paaren und von Gästen
> auf einem USB-Stick mitgenommen werden können. Es ist kostenlos und gemeinfrei (Public Domain,
> CC0) und wurde von mi (@lohbrandt) zusammen mit Claude in Claude Code entworfen und gebaut.
> Das Ziel: das Nachtleben und den Gedanken hinter Social Media frei und divers gestalten und mit
> Liebe füllen.
>
> Wir bitten um Erlaubnis für den Hinweis „by Claude und @lohbrandt“ im Bild, auf dem Stick und in
> der Anleitung. Es fließt kein Geld, es werden keine Daten von Gästen erhoben, und es wird nicht
> der Eindruck erweckt, Anthropic veranstalte oder verantworte den Abend. Wenn eine andere
> Formulierung gewünscht ist (zum Beispiel „gebaut mit Claude“), übernehmen wir sie.
>
> Zweite Bitte: Im Riff leben schon Krebse. Wir möchten, dass einer davon der kleine Krebs von
> Claude Code ist, als Gruß an das Werkzeug, mit dem alles entstand. Dürfen wir ihn in Zeichen
> nachbilden und im Riff zeigen? Ohne Zusage bleibt es bei unseren eigenen Krebsen.
>
> Kontakt: mi (@lohbrandt), lohbrandt@gmail.com

Diesen Text schickt mi selbst an Anthropic. Claude hat keinen Weg, ihn dort vorzulegen, und kann
für Anthropic nichts zusagen.

## Absicht

Die erste Geburt im Riff ist gebaut (`brut.js`), aber sie ist ein einzelner Vorgang ohne Folgen.
Jetzt soll daraus ein Kreislauf werden, der einen Abend trägt und den Gäste anfassen können. Der
erste Entwurf soll die Idee der Single-Börse vermitteln; Ausbau kommt später.

## Heutiger Stand

- `szene3d.js` hält genau zwei Fische (`GROSS`, `KLEIN`) als `fische[0..1]`. `verhalten.js` und
  `begegnung.js` steuern dieses Paar: Tanz, Kuscheln, Laichen, Fächeln.
- `fisch3d.js` baut jeden Clownfisch aus festen Maßen und Farben; alle Puffer entstehen im Konstruktor.
- `brut.js`: ein Gelege, sechs Junge, die nach 100 bis 140 s ausziehen. Kein Erbgut, kein Tod.
- Panorama: Nur das leitende Fenster rechnet (`verbund.js`), die anderen zeigen das Bild. Tasten
  gehen über `sendeTaste`. `panorama_server.py` liefert am Mac nur Dateien aus (GET).
- Tasten werden kleingeschrieben verglichen: `H` öffnet die Hilfe, ein Klick auch. `R` ist frei.
- Gespeichert wird nur der Abgleich des Panoramas (`localStorage`).

## Ziele

**Stufe 1 – die Börse (vermittelt die Idee):**

1. **Einzelwesen.** Jeder Clownfisch hat Nummer, zufälligen Namen, Erbgut, Geburtszeit, Höchstalter
   (10 bis 90 min), Generation und zwei Eltern (Elter A, Elter B; bei Zugewanderten keine).
2. **Erbgut.** Sichtbar: Länge, Dicke, Zahl (0 bis 3) und Breite der Streifen, Grundfarbe (Gelb über
   Orange bis Rotbraun), Flossenlänge. Im Verhalten: Mut (wie weit hinaus), Tanzliebe (wie groß die
   Figuren und das Zucken), Rhythmus (wie genau der Schlag getroffen wird). Jedes Merkmal hat feste
   Grenzen.
3. **Vererbung.** Je Merkmal: Wert von Elter A, von Elter B oder dazwischen, plus kleine Abweichung;
   etwa bei 1 von 20 ein größerer Sprung. Immer in die Grenzen zurückgeholt.
4. **Singles.** Im Riff leben bis zu 8 erwachsene Clownfische. Zwei davon sind gerade das Paar, die
   anderen streifen als Singles um die Anemone.
5. **Speeddating.** Ein Date dauert 60 bis 90 s: Zwei zufällige Singles schwimmen zusammen und sind
   für `verhalten.js` das Paar (Tanz, Kuscheln wie heute). Ist kein Gelege und sind keine Jungen da,
   laicht das Paar in diesem Date. Dann trennt es sich, das nächste Date beginnt nach 5 bis 15 s.
   Wer zuletzt dran war, kommt nicht sofort wieder dran, solange andere da sind. Ein Gast sieht so
   innerhalb von etwa einer Minute ein Paar entstehen.
6. **Junge.** Die sechs Jungen tragen gemischtes Erbgut. Vier ziehen wie heute aus (Wanderschaft),
   zwei bleiben, wachsen in etwa 5 min heran und werden Singles, solange Platz ist (sonst ziehen
   auch sie aus).
7. **Enden.** Höchstalter erreicht → der Fisch schwimmt aus dem Bild (Wanderschaft). Mitgenommen
   mit dem Kescher. Sind weniger als 3 Erwachsene da, wandert ein Fremder mit frischem Erbgut zu.
8. **Register.** Taste `R` blendet es ein: Name, Nummer, Generation, Eltern, geboren, Paarungen,
   Ende mit Art (Wanderschaft, Raubfisch, Angler, mitgenommen) und Zähler oben (lebend, geboren,
   gestorben, höchste Generation). Die lebenden Fische und das Register werden zusammen gespeichert
   und überstehen Neuladen und Wechsel des leitenden Fensters.
9. **Kescher.** `Shift+H` schaltet die Maus zum Kescher um (Zeiger als Kescher, Hinweiszeile), noch
   einmal `Shift+H` oder `Esc` schaltet zurück. Im Keschermodus fängt ein Klick den nächsten
   erwachsenen Clownfisch nahe am Zeiger, statt die Hilfe zu öffnen. Der Fisch wird als Datei in den
   Börsenordner geschrieben und verlässt das Riff (Ende „mitgenommen“).
10. **Mitnehmen höchstens 2, mitbringen höchstens 1.** Die Grenze gilt je Börsenordner (später: je
    Stick), weil es keine Personen gibt. Im Ordner liegen höchstens zwei Fische. Mitbringen: Taste
    im Keschermodus (Vorschlag `B`) holt einen Fisch aus dem Ordner zurück ins Riff; er ist dort
    Single mit seinem alten Namen und Erbgut. Der Ordner merkt sich, dass er seinen einen Rückkehrer
    hatte, und die Datei wird als zurückgebracht abgelegt, damit kein Fisch zweimal kommt.

**Stufe 2 – gefressen werden (gleich danach, gleiches Vorhaben):**

11. **Raubfisch.** Alle 3 bis 6 min zieht ein zufälliger Raubfisch durchs Bild und schnappt einen
    Erwachsenen oder ein Junges. Wer weit draußen ist (Mut), den trifft es eher; wer in der Anemone
    liegt, ist sicher. Das Paar im Date ist nicht ausgenommen.
12. **Angler.** Seltener (alle 8 bis 15 min) senkt sich von oben eine Schnur mit Haken; ein Fisch
    in der Nähe beißt an und wird nach oben aus dem Bild gezogen.
13. Stirbt ein Fisch im Date, endet das Date; der andere ist wieder Single.

**Schalter:** Die Börse ist immer an; `?boerse=0` schaltet sie ab (Riff wie bisher). **Schnellmodus:** `?boerse` (wie `?laichen`) lässt Lebenszeiten, Dates und Raubzüge zehnmal so
schnell laufen, zum Anschauen und Vorführen.

## Nicht-Ziele (später möglich)

- Echter USB-Stick mit Anleitung und die Seite für zu Hause (pflegen, dort weiterlaichen).
- Namen oder Daten von Menschen. Kein Abgleich, wer wessen Fisch ist.
- Andere Tierarten in der Börse: Schwärme, Seepferdchen, Seesterne, Quallen bleiben Kulisse.
- Mehrere Paare gleichzeitig, Partnerwahl nach Merkmalen, Reviere.
- Kescher in der iPad-Fassung ohne Mac (dort gibt es keinen Ordner; `Shift+H` zeigt nur einen Hinweis).

## Was es zum Scheitern brächte

- Der Paartanz zur Musik leidet oder ruckelt. Er bleibt das Herzstück.
- Ein Fisch springt sichtbar, wenn ein Platz im Paar neu besetzt wird.
- Geschlecht oder feste Rollen schleichen sich ein: „Mutter/Vater“, „Männchen putzt“, Namen, die
  nur eine Gruppe abbilden. Wer den Laichplatz putzt, wird je Date gewürfelt.
- Das Riff stirbt aus oder läuft über: Es sind immer mindestens 2 und höchstens 8 Erwachsene da.
- Das Register füllt sich nach dem Neuladen mit Fischen, die es nicht mehr gibt.
- Eine Datei aus dem Ordner bringt das Riff durcheinander (kaputte oder veränderte Werte).
- Ein Fisch wird mehrfach zurückgebracht oder der Ordner als Kopierstation benutzt.

## Rahmenbedingungen

- Plain JS, jede Datei läuft im Browser (`window.Riff3D`) und unter Node (`require`). Tests mit
  `node --test ipad/riff-web/*.test.js` und `zsh ipad/test.sh`. Kommentare und Anleitung deutsch,
  Kopfkommentar je Datei mit Zahlen, wie bisher.
- Alle Puffer im Konstruktor: Jedes Einzelwesen bekommt ein eigenes `Fisch3D`, gebaut beim
  Erwachsenwerden oder Zuwandern, nie im laufenden Bild je Bild. Höchstens 8 Erwachsene und 6 Junge;
  die Bildrate wird am iPad und im Panorama gemessen (`M`), die Dichte der Singles notfalls gesenkt.
- Eigene Zufallsquellen aus dem Seed mit festem Versatz; aus den Quellen von `verhalten.js` wird
  kein zusätzlicher Wert gezogen.
- Nur der Leiter rechnet die Börse. Kescher-Klicks und Tasten aus anderen Fenstern gehen über
  `verbund.js` an den Leiter.
- Dateien im Börsenordner sind Eingabe von außen: Format mit Versionsnummer, beim Einlesen jedes
  Merkmal in seine Grenzen holen, Unlesbares ablehnen mit Hinweis im Bild. Der Server schreibt nur
  in den einen Ordner, mit selbst erzeugten Dateinamen (keine Pfade aus der Anfrage), und bleibt
  an `127.0.0.1` gebunden wie heute.
- `sw.js`: neue Dateien in `DATEIEN`, `STAND` erhöhen. `ANLEITUNG.md` bekommt einen Abschnitt.
- Lizenz: gemeinfrei (CC0 1.0, von mi am 2026-12-08 entschieden; zuerst war MIT geplant). Datei `LICENSE`. Die mitgelieferten Bibliotheken Yuka und broadcast-channel bleiben unter MIT.

## Wege

- **A – Zwei Plätze, wechselnde Bewohner (gewählt).** Ein neues Modul führt die Einzelwesen und das
  Register. `verhalten.js` behält seine zwei Plätze; die Börse bestimmt, wer sie gerade besetzt.
  `fisch3d.js` nimmt das Erbgut als Eingabe. Tanz und Musik bleiben unberührt, die Logik ist ohne
  Bild testbar. Auslese nur über Tod und Zufall; für einen Abend reicht das.
- **B – Freie Population.** Jeder Fisch entscheidet selbst, mehrere Paare. Echte Auslese, aber
  `verhalten.js` müsste neu geschrieben werden; der Paartanz steht auf dem Spiel, Aufwand etwa dreifach.
- **C – Nur Aussehen würfeln.** Schnell, aber ohne Vererbung. Von mi abgelehnt („doch Vererbung“).

Die Wahl von A ist Claudes Lesart dieser Antwort und passt zur Single-Börse: Die zwei Plätze werden
reihum neu besetzt.

## Aufbau (Weg A)

- **`leben.js` (neu, ohne Bild):** Erbgut mit Grenzen, `mische(a, b, zufall)`, Einzelwesen,
  Bestand, Uhr der Dates (wer mit wem, wie lange), Altern und Enden, Register, `sichern()` /
  `laden()` als JSON (Versionsnummer), `alsDatei(fisch)` / `ausDatei(json)` mit Prüfung.
- **`fisch3d.js`:** `opt.erbgut` steuert Länge, Dicke, Streifen, Grundfarbe, Flossenlänge. Ohne
  Erbgut bleibt der Fisch wie heute (bestehende Tests bleiben grün).
- **`szene3d.js`:** hält die Körper aller Erwachsenen; `fische[0..1]` zeigen auf die zwei im Date.
  Beim Wechsel schwimmt der neue Single erst an den Platz, dann übernimmt der Platz seine Lage
  (wie heute beim Wechsel der Dichte). Singles bewegen sich mit dem Kern der Jungfische aus
  `brut.js` (Heimzug, Wandern, Trennung), mit weiterem Radius je nach Mut. Tanzliebe und Rhythmus
  gehen als Faktoren in Tanzgröße und Schlagversatz der zwei Plätze ein.
- **`brut.js`:** bekommt das Erbgut des Paars, gibt den Jungen gemischtes Erbgut, meldet, wer
  bleibt und wer auszieht.
- **`jagd.js` (neu, Stufe 2):** Raubfisch und Angler als Auftritte, wählen ihr Opfer und melden es
  an `leben.js`.
- **Register und Kescher im Bild:** Einblendung wie die Hilfe (`index.html`, `panorama.js`).
  `Shift+H` wird vor dem Kleinschreiben geprüft. Der Leiter merkt sich je Bild, wo jeder Erwachsene
  auf dem Raster steht; ein Klick wird in Rasterzellen umgerechnet und über `verbund.js` gemeldet.
- **`panorama_server.py`:** drei kleine Wege unter `/boerse/`: Stand des Ordners lesen, Fisch
  ablegen (höchstens 2), Fisch zurückholen (höchstens 1 je Ordner). Ordner per `--boerse ORDNER`,
  Vorgabe `ipad/boerse-demo/` (nicht im Git). Später zeigt derselbe Schalter auf `/Volumes/<Stick>`.
- **Speichern:** Der Leiter schreibt Bestand und Register alle 5 s in `localStorage` (gleicher
  Ursprung für alle Fenster, also übersteht es den Wechsel des Leiters).

## Dem Bauenden überlassen

- Genaue Grenzen und Streuung je Merkmal, Namensvorrat (bunt gemischt, aus vielen Sprachen, ohne
  Zuordnung zu einem Geschlecht), Aussehen von Raubfisch, Angelschnur, Kescher und Register.
- Wie groß der Fangradius des Keschers ist und wie ein Fang aussieht (kurzer Wirbel, Blasen).
- Aufteilung der Arbeit in Schritte; Stufe 1 muss für sich lauffähig und vorführbar sein.
