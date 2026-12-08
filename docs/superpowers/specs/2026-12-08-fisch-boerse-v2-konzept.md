# Fisch-Börse Version 2 – Konzept

Stand: 2026-12-08. Nur Konzept, nichts davon ist gebaut. Gebaut wird erst, wenn die Berliner
Clubcommission und Anthropic geantwortet haben. Von mi (@lohbrandt), aufgeschrieben mit Claude Code.
Gemeinfrei (CC0 1.0). Version 1 steht in `2026-12-08-fisch-boerse-design.md`.

## Absicht

Das Nachtleben und den Gedanken hinter Social Media frei und divers gestalten und mit Liebe füllen.
Im Club schwimmt ein gemeinsames Aquarium. Wer kommt, bringt einen Fisch mit oder nimmt welche mit.
Die Fische verbinden die Menschen, ohne dass irgendwer etwas über die Menschen weiß.

## Ein Abend (von mi beschrieben)

1. **Start.** Der Club hat zum Beispiel 1000 Plätze, die Startzahl ist 50. Das Aquarium beginnt mit einer
   zufälligen Auswahl der Fische, die vom letzten Abend übrig sind, höchstens 50.
2. **Newbie** (zum ersten Mal da): nimmt bis zu **zwei** Fische mit nach Hause.
3. **Member** (hat schon einen Fisch): bringt **einen** mit. Der schwimmt im Aquarium mit, paart sich,
   bekommt Nachwuchs.
4. Im Aquarium wird gelaicht, gestorben, geangelt, gejagt – wie in Version 1.
5. **Member geht:** nimmt **einen** Fisch wieder mit.
6. Die Zahl der Fische schwankt den Abend über. Je mehr Menschen im Club sind, desto mehr Fische sind im
   Aquarium.
7. **Ende.** Der Club hat Nachwuchs, dessen Eltern von außen kamen.

## Regeln

- **Jeder Fisch existiert nur einmal.** Er ist im Aquarium oder auf einem Stick, nie beides.
- **Mitgebrachte Fische sterben im Club nicht.** Kein Höchstalter, kein Raubfisch, kein Angler für sie.
- **Im Club sterben nur die dort Geborenen** (Alter, Raubfisch, Angler).
- **Zu Hause kann jeder Fisch sterben** (das Programm für zu Hause gehört zu Version 2, siehe unten).
- **Untergrenze:** Die Startzahl bleibt immer im Aquarium. Alle herauskeschern geht nicht. Ist die
  Untergrenze erreicht, heißt es warten, bis Nachwuchs da ist.
- **Obergrenze:** der größere Wert aus Startzahl und Clubgröße, plus x; am Anfang x = 5.
  Clubgröße = Gäste, die gerade da sind. Die Zahl regelt der Bouncer. (Von mi bestätigt: Am Anfang sind
  0 Gäste da, aber schon bis zu 50 Fische; „Gäste + 5“ allein läge darunter.)
- **Nächster Abend:** Jeder Clubabend startet mit einer zufälligen Auswahl der übrig gebliebenen Fische,
  höchstens so viele wie die Startzahl (im Beispiel 50).
- **Anonym.** Fische haben Namen und einen Stammbaum. Über Menschen wird nichts gespeichert: keine
  Konten, keine Namen, keine Geräte-Kennungen, kein Internet nötig.
- **Von draußen sichtbar,** wie voll der Club ist.

## Wege (wie das Aquarium die Gäste kennt)

| Weg | Wie | Dafür | Dagegen |
|---|---|---|---|
| A. Der Fisch ist der Gast | Gäste-Fische im Aquarium zählen als Gäste | zählt keine Menschen | ungenau, nicht jeder macht mit |
| **B. Der Bouncer regelt die Zahl** | Tür stellt die Gästezahl ein (plus/minus) | genau, einfach, der Club behält die Hand darauf | braucht einen Handgriff an der Tür |
| C. Sensor am Eingang | Lichtschranke oder Kamera | zählt von selbst | Hardware; Kamera widerspricht „anonym“ |

**Gewählt von mi: B.** Der Bouncer regelt die Clubgröße.

## Vorschläge von Claude (bestätigt ist, was unter „Von mi entschieden“ steht)

- **Startzahl:** eine Einstellung des Clubs; Vorgabe 5 % der Plätze (1000 Plätze → 50 Fische).
- **An der Obergrenze** wird nicht mehr gelaicht; mitgebrachte Fische dürfen trotzdem immer hinein.
- **Übrig gebliebene Fische, die nicht ausgelost werden:** Club-Geborene ziehen auf Wanderschaft.
  Mitgebrachte Fische, die niemand abgeholt hat, sterben nicht (Regel oben): Sie ruhen im Buch des
  Aquariums und sind bei der nächsten Auslosung wieder dabei.
- **Sind weniger Fische übrig als die Startzahl,** startet der Abend mit denen, die da sind; unter drei
  wandern Fremde zu wie in Version 1. Die Untergrenze des Abends ist dann die Zahl beim Start.
- **Bedienung an der Tür:** eine eigene kleine Seite (Handy oder Tablet im selben Netz) mit zwei großen
  Knöpfen, plus und minus, und der aktuellen Zahl.
- **Von draußen:** ein Bildschirm zur Straße zeigt dasselbe Aquarium und eine Zeile „so voll ist es“
  (Gäste von Plätzen, als Balken, ohne genaue Zahl). Eine Seite im Internet wäre ein späterer Schritt und
  bräuchte einen Server; das widerspricht „kein Internet nötig“ und ist darum zunächst nicht vorgesehen.
- **Nur einmal existieren:** Jeder Fisch bekommt bei der Geburt eine zufällige Kennung. Das Aquarium merkt
  sich, welche Kennungen draußen sind, und nimmt jede nur einmal zurück. Ehrliche Grenze: Eine Datei auf
  einem Stick lässt sich kopieren; ohne Konten kann das kein Programm verhindern. Im Club gibt es jeden
  Fisch nur einmal, zu Hause ist es Vertrauenssache.
- **Newbie oder Member:** Das entscheidet der Stick, nicht ein Mensch: leerer Stick = Newbie (bis zu zwei
  hinaus), Stick mit Fisch = Member (einer hinein, einer hinaus). Mit zwei Fischen auf dem Stick kommt
  einer mit in den Club, der andere bleibt zu Hause.
- **Welchen Fisch ein Member mitnimmt:** frei wählbar mit dem Kescher – den eigenen oder einen anderen.
  So wandern Fische zwischen Menschen (Speeddating der Fische).
- **Stammbaum:** Jeder Fisch trägt die Kennungen und Namen seiner Eltern und Großeltern mit; das
  Register im Club zeigt den Baum. Kein Ort, kein Datum mit Uhrzeit, nichts über den Menschen.
- **Programm für zu Hause:** eine Seite, die vom Stick startet, ohne Installation. Der Fisch lebt dort,
  will Musik und Zuwendung und kann sterben. Ein gestorbener Fisch bleibt im Stammbaum.

## Was sich gegenüber Version 1 ändern müsste

- **Viele Fische.** Version 1 zeigt höchstens 8 Erwachsene als große Punktwolken. 50 bis über 1000 Fische
  brauchen eine zweite, kleine Darstellung (Schwarm aus wenigen Zeichen je Fisch) und nur wenige große
  im Vordergrund. Das ist der größte Brocken und muss zuerst auf dem Club-Rechner gemessen werden.
- **Zwei Sorten Fische:** Gast (im Club unsterblich) und Club-Geborener (sterblich). Raubfisch, Angler
  und Höchstalter fragen danach.
- **Kennungen und Buch „wer ist draußen“** im Aquarium; Rückgabe prüft dagegen.
- **Grenzen** statt fest 2 und 8: Untergrenze = Startzahl, Obergrenze nach Bouncer.
- **Stick statt Demo-Ordner:** Der Server erkennt einen angesteckten Stick; die Regel „zwei hinaus, einer
  zurück“ gilt je Stick und Abend.
- **Tür-Seite und Außen-Anzeige** als zwei neue Seiten.

## Der Krebs von Claude

Von mi gewünscht (2026-12-08): Der Krebs von Anthropic darf nicht fehlen. Gemeint ist der kleine Krebs
von Claude Code. Er soll im Aquarium wohnen, als einer der Krebse am Boden, die es seit Version 1 gibt.
Er ist ein Zeichen von Anthropic; gezeigt wird er erst, wenn Anthropic zugestimmt hat. Die Bitte steht
im Vorschlag an Anthropic (`2026-12-08-fisch-boerse-design.md`). Bis dahin leben dort nur die eigenen
Krebse.

Vorschlag von Claude: Er wird nicht gefangen, nicht gefressen und stirbt nicht; er winkt, wenn ein Fisch
zurückgebracht wird.

## Nicht-Ziele

- Keine Konten, keine Profile, keine Likes, keine Ranglisten von Menschen.
- Kein Handel, kein Geld, keine seltenen Fische zum Sammeln gegen Bezahlung.
- Keine Kamera, kein Erkennen von Personen.

## Was es zum Scheitern brächte

- Wenn Gäste am Stick-Platz Schlange stehen und nicht tanzen.
- Wenn ein mitgebrachter Fisch im Club verloren geht (Absturz, Stick zu früh gezogen).
- Wenn aus den Fischen doch auf Menschen geschlossen werden kann.
- Wenn das Aquarium bei 1000 Fischen ruckelt.

## Von mi entschieden (2026-12-08)

- Ein Member darf auch einen **fremden** Fisch mitnehmen, nicht nur den eigenen.
- „Wie voll“ ist **nur am Club** zu sehen (Bildschirm zur Straße), nicht im Internet.
- Die Vorschläge zum nächsten Abend gelten: nicht ausgeloste Club-Geborene ziehen auf Wanderschaft,
  nicht abgeholte mitgebrachte Fische ruhen bis zur nächsten Auslosung; sind zu wenige übrig, startet der
  Abend mit denen, die da sind; die Untergrenze des Abends ist die Zahl beim Start.

Offene Fragen: keine. Die übrigen Punkte unter „Vorschläge von Claude“ sind weiter Vorschläge.
