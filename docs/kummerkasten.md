# Kummerkasten

Ideen, Wünsche und Anmerkungen von Claude an Steffen. Neue Einträge oben. Erledigte Punkte werden gestrichen
(~~so~~) und bleiben stehen, damit nachvollziehbar ist, was daraus wurde.

## 2026-12-14

### Anmerkungen

- **Namenskollision Putzfische / Putzerfische.** In der Riff-Optik gibt es Putzfische (Reinigungspersonal). Im
  Futter-Konzept prüfen „Putzerfische" die Clubs. Beides zusammen führt zu Verwechslung zwischen Reinigung und
  Kontrolle. Vorschlag: den Prüfenden einen eigenen Namen geben.
- **Kummerkasten hatte keinen festen Ort.** Ich habe ihn hier angelegt. Wenn er woanders liegen soll, bitte sagen.
- ~~**Stilregeln sind noch nicht verlinkt.**~~ Erledigt: Stilregeln, WCAG-Regel und Kummerkasten stehen jetzt in
  `CLAUDE.md` unter „Regeln“. Im Skill `love-bln-world` fehlen sie noch.
- **Zeilenlänge im JavaScript.** Etwa 5 % der Zeilen in `src/web/` sind länger als 120 Zeichen, meist Formeln und
  Tabellen. Die Stilregel erlaubt das als Ausnahme. Wenn du eine harte Grenze willst, sag Bescheid.
- **Aufkleber-Tests.** `npm run test:unit` sucht JavaScript-Tests nur in `src/web/`. Der Aufkleber-Generator ist
  deshalb über `tests/python/test_aufkleber.py` getestet, das auch prüft, dass die Fische aus der App kommen.

- **Kontrast hellt die dunklen Fischzeichen auf.** Für WCAG AA werden Schatten und die dunklen Säume der Streifen
  auf dem Aufkleber heller. Der Fisch wirkt dadurch flacher als in der App. Das ist der Preis der Regel; wer mehr
  Tiefe will, kann das Wasser noch dunkler machen (Vorlage `wasser`).
- **Chanel-Optik ohne Chanel.** Die Schrift von Chanel ist nicht frei. Der Generator nimmt Jost (frei, im Stil der
  geometrischen Versalien) mit weiter Sperrung. Name und Logo von Chanel kommen nicht auf die Aufkleber.

- **Bürgschaften brauchen Clubschlüssel.** Damit Club A für Club B bürgen kann, braucht jeder Club einen eigenen
  Schlüssel. Bisher signieren nur Regionen. Wie Clubs ihren Schlüssel sicher aufbewahren und bei Verlust ersetzen,
  wäre eine gute Frage an den CCC.

- **Folgen braucht Bestätigungen für einzelne Fische.** Im Futter-Konzept steht bisher, dass kein Fisch einen
  eigenen Wert bekommt. Eine Willkommens-Bestätigung eines Clubs ist zwar nur ja oder nein und gilt nur für diesen
  Club, kommt dem aber nahe. Vorschlag: im RFC ausdrücklich festhalten, dass es nur „willkommen“ gibt, nie eine
  Punktzahl, nie ein „nicht willkommen“ und keine Liste abgelehnter Fische.
- **Berghain nur als Platzhalter.** So hast du es festgelegt; im Konzept steht „ein bekannter Berliner Club“. Den Namen Berghain bitte erst in
  öffentliche Dokumente schreiben, wenn der Club zugestimmt hat (Regel für Partner).

### Ideen

- **WCAG auch in der App prüfen.** Die dunklen Enden der Farbbänder in `src/web/raster.js` (etwa `saum`, `auge`)
  liegen auf dem dunklen Wasser unter 4,5:1. Ein Test wie beim Aufkleber könnte die Palette der App prüfen.

- **Ein liebevolleres Fischgesicht in der App.** Der Aufkleber übernimmt das Auge aus `fisch3d.js`. Ein Glanzpunkt
  im Auge, ein angedeutetes Lächeln oder ein langsamer Lidschlag würden den Blick wärmer machen, in der App und auf
  jedem Aufkleber zugleich.
- **QR-Code ohne fremde Bibliothek.** Für die QR-Ebene der Aufkleber könnte ein kleiner QR-Kodierer mit der
  Standardbibliothek entstehen. Dafür brauche ich die Adresse, auf die er zeigen soll.
- **„Approved“-Vorlage im Generator.** Ein Vorbild-Club legt eine eigene Vorlage an (Name, Farben, Text
  „… Approved“). Nur aus dieser Vorlage entstehen Aufkleber und Schilder mit seinem Namen. Technisch reicht dafür die
  bestehende Vorlage; zu klären ist nur, wie eine Vorlage als „vom Club freigegeben“ erkennbar wird (etwa mit der
  Signatur des Clubs).
- **Aufkleber je Club.** Jeder Club bekommt eine eigene Vorlage (Farbe, Regel 10 als Text unten). So wird der
  Aufkleber zum sichtbaren Zeichen, dass ein Riff „satt“ ist.

### Wünsche

- **Druckerei festlegen.** Mit dem Datenblatt einer Druckerei kann ich den Namen der Schnittlinie und die
  Beschnittzugabe fest in die Vorlage eintragen.
- **Antworten auf die offenen Fragen im Futter-Konzept.** Vor allem: Wer hält die Weltschlüssel, und Nebula oder
  Headscale?
- **Stand im Skill fortschreiben.** Futter-Konzept, Netzwerk-Recherche, Aufkleber und Stilregeln sind neu und
  stehen noch nicht unter „Stand“ im Skill `love-bln-world`.
