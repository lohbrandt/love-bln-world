# Fisch-Börse Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Clownfische im Riff werden Einzelwesen mit Erbgut, die sich zufällig paaren (Speeddating), über Generationen leben und sterben, in einem Register stehen und mit dem Kescher in einen Börsenordner mitgenommen und wieder mitgebracht werden können.

**Architecture:** Ein neues Modul `leben.js` (ohne Bild) führt Erbgut, Bestand, Dates, Enden und Register. `verhalten.js` behält seine zwei Plätze; `szene3d.js` setzt je Date zwei Einzelwesen auf diese Plätze und bewegt die übrigen als Singles. `fisch3d.js` baut den Körper aus dem Erbgut. `panorama_server.py` schreibt und liest Fischdateien im Börsenordner. Stufe 2 (`jagd.js`) bringt Raubfisch und Angler.

**Tech Stack:** Plain JS (Browser `window.Riff3D` und Node `require`), `node:test`, Python 3 `http.server` + `unittest`. Keine neuen Abhängigkeiten.

**Spec:** `docs/superpowers/specs/2026-12-08-fisch-boerse-design.md`

## Vor dem Start

Im Arbeitsbaum liegen uncommittete Änderungen an `brut.js`, `verhalten.js`, `verbund.js`, `panorama.js`, `sw.js` und ihren Tests (Clownfisch-Laichen). Der Plan baut auf diesem Stand auf. Erst diese Änderungen committen (mi entscheidet), dann einen Zweig `feature/fisch-boerse` von `develop` anlegen. Kein Push, kein Merge ohne Auftrag.

Alle Pfade unten relativ zu `ipad/riff-web/`, außer anders genannt. Tests: `node --test ipad/riff-web/<datei>.test.js` aus `/Volumes/develop/lowhome`; am Ende jeder Aufgabe die ganze Reihe `node --test ipad/riff-web/*.test.js`.

## Global Constraints

- Jede JS-Datei läuft im Browser (`window.Riff3D`) und unter Node (`require`), im Rahmen `(function (wurzel) { "use strict"; … })(typeof window !== "undefined" ? window : this);` wie `brut.js`. Kopfkommentar deutsch, beschreibt das Verhalten mit Zahlen.
- Alle Puffer im Konstruktor. Ein `Fisch3D` wird nur beim Erwachsenwerden, Zuwandern, Zurückbringen oder Laden gebaut, nie je Bild.
- Eigene Zufallsquellen `R3.zufallsquelle(seed + Versatz)`: `leben.js` Seed + 5003, `jagd.js` Seed + 6007. Aus den Quellen von `verhalten.js` und `begegnung.js` wird kein zusätzlicher Wert gezogen.
- Höchstens 8 Erwachsene, mindestens 2; höchstens 6 Junge. Höchstalter 600 bis 5400 s.
- Keine Wörter für Geschlecht oder feste Rollen in Code, Register, Anleitung: `elterA`, `elterB`. Wer Platz 1 (der Putzende in `begegnung.js`) bekommt, wird je Date gewürfelt.
- Nur der Leiter rechnet die Börse und speichert.
- Dateien aus dem Börsenordner und `localStorage` sind Eingabe von außen: Version prüfen, jedes Merkmal klemmen, Namen auf 24 Zeichen kürzen, im Bild nur über `textContent` ausgeben.
- Der Server bleibt an `127.0.0.1`, schreibt nur in den Börsenordner, mit selbst erzeugten Dateinamen.
- Die Börse ist in `index.html` und `panorama.html` immer an; `?boerse=0` schaltet sie ab (dann ist das Riff wie heute). Schnellmodus `?boerse`: alle Zeiten von `leben.js` und `jagd.js` durch 10 (und `laichenSchnell` an). `Szene3D` und `Brut` selbst bleiben ohne ihre Option `boerse` unverändert.
- Lizenz MIT. Hinweis im Bild: „@lohbrandt · gebaut mit Claude Code“ (der Wortlaut „by Claude“ erst nach Zustimmung von Anthropic; eine Konstante `HINWEIS` in `leben.js`).

## Review Focus

1. **Kaputter oder alter Speicherstand** (`localStorage` abgeschnitten, Version fremd, 0 Erwachsene): Das Riff startet mit frischem Bestand, statt leer oder mit Fehler stehen zu bleiben. → Aufgabe 4.
2. **Zeitsprung** (Fenster schlief zwei Stunden, `dt` riesig): Es sterben nicht alle auf einmal; `schritt` nimmt höchstens 0.1 s je Aufruf, das Alter zählt nur laufende Riffzeit. → Aufgabe 2.
3. **Fang zur Unzeit** (Klick auf einen Fisch im Date, beim Laichen, oder zweiter Klick, während die erste Ablage noch läuft): Das Date endet sauber, der andere wird Single, kein Fisch landet doppelt im Ordner, es bleiben mindestens 2 Erwachsene (Zuwandern). → Aufgaben 3 und 10.
4. **Ordner weg oder voll** (Stick gezogen, schreibgeschützt, schon 2 Fische): Der Fisch bleibt im Riff, im Bild steht ein Hinweis; nichts geht verloren. → Aufgaben 9 und 10.
5. **Fremde Fischdatei** (von Hand geändert: Länge 99, Name mit `<script>`, 2 MB groß, kein JSON): abgelehnt oder geklemmt, nie ungeprüft im Bestand oder als HTML im Register. → Aufgaben 4 und 9.

---

### Task 1: Erbgut und Vererbung (`leben.js`)

**Files:** Create `leben.js`, `leben.test.js`

**Interfaces – Produces:**
- `GRENZEN`: `{ laenge: [0.9, 1.6], dicke: [0.8, 1.25], streifen: [0, 3] (ganzzahlig), streifenBreite: [0.6, 1.6], farbe: [0, 1], flosse: [0.8, 1.4], mut: [0, 1], tanzliebe: [0, 1], rhythmus: [0, 1], hoechstalter: [600, 5400] }` (eingefroren)
- `klemme(erbgut) → erbgut` neues Objekt, jedes Merkmal in den Grenzen, fehlende oder nicht-endliche Werte = Mitte der Grenze, `streifen` gerundet
- `zufallsErbgut(zufall) → erbgut` gleichverteilt in den Grenzen
- `mische(a, b, zufall) → erbgut`: je Merkmal mit je 1/3 Wert von a, von b, oder Mittel; plus Abweichung ±4 % der Spanne; mit Wahrscheinlichkeit 1/20 stattdessen ±25 %; dann `klemme`
- `zufallsName(zufall, vergeben: Set) → string` aus `NAMEN` (mindestens 120 Namen, viele Sprachen, keine Zuordnung zu einem Geschlecht; ist der Name vergeben, wird „ II“, „ III“ … angehängt)
- `HINWEIS = "@lohbrandt · gebaut mit Claude Code"`

- [ ] **Step 1: Tests schreiben** (`leben.test.js`): `klemme` holt `{ laenge: 99, streifen: 1.6, farbe: NaN }` auf `laenge 1.6, streifen 2, farbe 0.5`; 2000× `mische` zweier Erbgüter mit festem Seed: jedes Ergebnis in den Grenzen, `streifen` ganzzahlig, bei gleichen Eltern weichen 1 bis 8 % der Kinder in `farbe` um mehr als 0.1 ab (Sprünge) und keines um mehr als 0.25 und der Mittelwert liegt ±0.03 am Elternwert; Kind zweier Eltern mit `farbe` 0.2 und 0.8 liegt in 2000 Würfen in allen drei Gegenden (nahe 0.2, 0.5, 0.8) je mindestens 20 %; `zufallsName` mit vergebenem Set liefert nie denselben String zweimal über 500 Aufrufe.
- [ ] **Step 2:** `node --test ipad/riff-web/leben.test.js` → FAIL (Modul fehlt)
- [ ] **Step 3:** Implementieren.
- [ ] **Step 4:** Test → PASS
- [ ] **Step 5:** Commit `riff-web: leben.js – Erbgut, Vererbung, Namen`

### Task 2: Bestand, Altern, Enden, Register (`leben.js`)

**Files:** Modify `leben.js`, `leben.test.js`

**Interfaces – Produces:**
- `new Leben(seed, opt = { schnell })`: legt 5 Erwachsene mit `zufallsErbgut` an (Generation 0, Alter 0…300 s gewürfelt). `opt.schnell` teilt alle Zeiten durch 10.
- Einzelwesen `{ nr, name, erbgut, generation, elterA, elterB (nr oder null), geboren (Riffzeit s), alter (s), stufe: "jung" | "erwachsen", ende: null | "wanderschaft" | "raubfisch" | "angler" | "mitgenommen", endeZeit, paarungen }`
- `leben.zeit` (Riffzeit, s), `leben.erwachsene` (Array, lebend), `leben.junge` (Array, lebend)
- `leben.geburt(elterA, elterB) → wesen` (Stufe jung, Erbgut `mische`, Generation max(Eltern)+1; liefert `null`, wenn schon 6 Junge leben)
- `leben.wirdErwachsen(wesen) → boolean` (false, wenn schon 8 Erwachsene; dann bleibt es jung und der Aufrufer lässt es ausziehen)
- `leben.beende(wesen, art)` setzt `ende`, `endeZeit`; mehrfacher Aufruf ändert nichts
- `leben.wandertZu(erbgut?) → wesen` neuer Erwachsener, Generation 0 (oder mit Erbgut und Daten aus einer Datei, siehe Task 4)
- `leben.schritt(dt) → { faellig: [wesen…], zugewandert: [wesen…] }`: `dt` auf 0.1 geklemmt; zählt `zeit` und `alter`; `faellig` = Lebende mit `alter ≥ erbgut.hoechstalter` (der Aufrufer lässt sie hinausschwimmen und ruft dann `beende(w, "wanderschaft")`); sind weniger als 3 Erwachsene da, wandert je Aufruf höchstens einer zu, frühestens 8 s nach dem letzten
- `leben.register → { lebend, geboren, gestorben, hoechsteGeneration, eintraege: [wesen…] }` (neueste zuerst, höchstens 400 Einträge; ältere Beendete fallen heraus, die Zähler bleiben)

- [ ] **Step 1: Tests:** Start hat 5 Erwachsene mit verschiedenen Namen; `schritt(7200)` altert nur um 0.1 s (Review Focus 2); nach 5400 s in Schritten von 0.1 s war jeder Start-Erwachsene einmal `faellig`; nach `beende` aller bis auf 2 wandert innerhalb von 10 s einer zu und es sind nie mehr als 8; `geburt` liefert beim 7. Jungen `null`; `wirdErwachsen` liefert bei 8 Erwachsenen `false`; `register.gestorben` zählt jede Art von Ende genau einmal, auch bei doppeltem `beende`; mit `schnell` ist `faellig` nach 540 s erreicht.
- [ ] **Step 2:** Test → FAIL
- [ ] **Step 3:** Implementieren.
- [ ] **Step 4:** Test → PASS
- [ ] **Step 5:** Commit `riff-web: leben.js – Bestand, Altern, Enden, Register`

### Task 3: Speeddating (`leben.js`)

**Files:** Modify `leben.js`, `leben.test.js`

**Interfaces – Produces:**
- `leben.date → null | { paar: [wesen, wesen], rest (s), laichtHier: boolean }`; `paar[1]` ist der Putzende (gewürfelt)
- `leben.schritt(dt, lage = { brutFrei, gesperrt })` erweitert das Ergebnis um `dateNeu: boolean`, `dateEnde: boolean`. Ablauf: kein Date → Pause 5…15 s → zwei zufällige lebende Erwachsene; die zwei vom letzten Date werden nur gewählt, wenn sonst nicht genug da sind. Dauer 60…90 s. `laichtHier = lage.brutFrei` beim Beginn. `lage.gesperrt` (das Paar laicht gerade) verlängert das Date, bis es frei ist, höchstens um 40 s. Beim Ende `paarungen += 1` für beide. Ein frisch Erwachsener (`erwachsenSeit` < 60 s, schnell 6 s) wird nur gewählt, wenn sonst keine zwei da sind (er wächst noch).
- `leben.beende` eines Wesens im Date beendet das Date sofort (`dateEnde`), der andere bleibt Single.

- [ ] **Step 1: Tests:** innerhalb von 16 s nach Start gibt es ein Date; es dauert 60…90 s; über 40 Dates mit 5 Erwachsenen kommt jedes Wesen dran und kein Paar ist zweimal hintereinander dasselbe; mit genau 2 Erwachsenen paaren sich immer dieselben; `beende(paar[0], "mitgenommen")` mitten im Date → nächster `schritt` meldet `dateEnde`, `date === null`, `paar[1].paarungen` unverändert (Review Focus 3); `gesperrt` hält das Date über 90 s hinaus, aber nie über 130 s; Platz 1 ist über 200 Dates zu 40…60 % das Wesen mit der kleineren `nr`.
- [ ] **Step 2–4:** FAIL → implementieren → PASS
- [ ] **Step 5:** Commit `riff-web: leben.js – zufällige Dates`

### Task 4: Speichern, Laden, Fischdatei (`leben.js`)

**Files:** Modify `leben.js`, `leben.test.js`

**Interfaces – Produces:**
- `leben.sichern() → string` JSON `{ art: "riff-boerse", version: 1, zeit, naechsteNr, wesen: [...lebende], register: {...} }`
- `Leben.laden(text, seed, opt) → Leben`: bei jedem Fehler (kein JSON, fremde `art`/`version`, weniger als 1 lebender Erwachsener nach dem Prüfen) ein frischer `new Leben(seed, opt)`. Jedes Wesen: `klemme(erbgut)`, Name als String auf 24 Zeichen, `alter` in [0, hoechstalter], höchstens 8 Erwachsene und 6 Junge (Überzählige verworfen). Ein laufendes Date wird nicht gespeichert. Junge werden nicht gespeichert: `sichern()` schreibt nur Erwachsene, und im gespeicherten Register stehen die beim Sichern lebenden Jungen als beendet („wanderschaft“), damit nach dem Laden keine Jungen ohne Körper den Vorrat belegen.
- `alsDatei(wesen) → objekt` `{ art: "riff-fisch", version: 1, name, generation, erbgut, alter, paarungen }`
- `ausDatei(objekt) → { name, generation, erbgut, alter, paarungen } | null` (null bei falscher `art`/`version` oder wenn `erbgut` kein Objekt ist; sonst wie oben geprüft und geklemmt)
- `leben.wandertZu(daten)` nimmt das Ergebnis von `ausDatei` und liefert `null`, wenn schon 8 Erwachsene leben.

- [ ] **Step 1: Tests:** `Leben.laden(l.sichern())` hat dieselben Namen, Alter, Zähler; `laden("")`, `laden("{")`, `laden('{"art":"x"}')`, ein Stand mit 6 lebenden Jungen → nach `laden` 0 Junge, `geburt` liefert sofort wieder ein Wesen, die 6 stehen als „wanderschaft“ im Register; `laden` mit Version 2 und `laden` mit `wesen: []` liefern je einen frischen Bestand mit 5 Erwachsenen (Review Focus 1); ein Wesen mit `erbgut.laenge = 99` und Name aus 500 Zeichen `<script>` kommt mit `laenge 1.6` und 24 Zeichen an (Review Focus 5); `ausDatei(alsDatei(w))` gleicht `w` in Name und Erbgut; `ausDatei(null)`, `ausDatei({ art: "riff-fisch", version: 9 })` → `null`; `wandertZu(daten)` bei 8 Erwachsenen → `null`.
- [ ] **Step 2–4:** FAIL → implementieren → PASS
- [ ] **Step 5:** Commit `riff-web: leben.js – sichern, laden, Fischdatei`

### Task 5: Körper aus dem Erbgut (`fisch3d.js`)

**Files:** Modify `fisch3d.js` (Konstruktor ab Zeile 92, `streifen` Zeile 68, Profil), `fisch3d.test.js`; ggf. `raster.js` (Farbbänder)

**Interfaces – Produces:** `new Fisch3D(groesse, seed, dichte, { erbgut })`: `dicke` skaliert Halbhöhe und Halbbreite des Profils; `streifen` 0…3 weiße Bänder (3 = heutige Lage, 2/1 lassen von hinten her weg), `streifenBreite` skaliert ihre Breite; `flosse` skaliert die Strahlenlänge aller Flossen; `farbe` wählt eines von 5 Farbbändern (neu in `raster.js`, wie Zeile 38: `clown_gelb`, `clown_hell`, `orange` (heutiges Band), `clown_rot`, `clown_braun`), Index `min(4, floor(farbe·5))`. `groesse` übergibt der Aufrufer als `erbgut.laenge`. Ohne `opt.erbgut` entsteht Punkt für Punkt derselbe Fisch wie heute (drei Streifen, Band `orange`). Dazu `fisch.skala` (Vorgabe 1): `zeichne` multipliziert die lokalen Punktkoordinaten damit; so wächst ein frisch Erwachsener ohne neue Puffer.

- [ ] **Step 1: Tests:** **zuerst, vor jeder Änderung an `fisch3d.js`:** eine Prüfsumme (z. B. Summe und Länge) der Punkt-, Normalen- und Farbband-Puffer von `new Fisch3D(1.5, 8, 1)` ausgeben lassen und als feste Zahl in den Test schreiben; ohne Erbgut muss sie danach gleich bleiben (bestehende Tests unverändert grün); `skala 0.5` halbiert die Ausdehnung des gezeichneten Fisches im Raster (±1 Zelle); `dicke 1.25` gibt größere maximale |y| der Körperpunkte als `dicke 0.8` (Verhältnis 1.5…1.6); `streifen 0` hat keinen weißen Körperpunkt, `streifen 3` mehr als `streifen 1`; `flosse 1.4` reicht weiter nach hinten als `0.8`; `farbe 0.05` und `0.95` nutzen verschiedene Farbbänder; `zeichne` legt mit Erbgut nichts neu an (gleiche Prüfung wie der bestehende Leistungstest, falls vorhanden, sonst: Pufferlängen nach 100 Bildern unverändert).
- [ ] **Step 2–4:** FAIL → implementieren → PASS, dazu `node --test ipad/riff-web/*.test.js`
- [ ] **Step 5:** Commit `riff-web: Fisch3D aus Erbgut (Dicke, Streifen, Flossen, Farbe)`

### Task 6: Junge mit Erbgut, zwei bleiben (`brut.js`)

**Files:** Modify `brut.js`, `brut.test.js`

**Interfaces:**
- Consumes: `Fisch3D(…, { erbgut })`
- Alles Neue gilt nur mit `new Brut(seed, welt, dichte, { schnell, boerse: true })`; ohne `opt.boerse` bleibt die Brut wie heute (alle sechs ziehen aus) und die bestehenden Tests bleiben unverändert.
- Produces: `brut.setzeErbgut(i, erbgut)` baut die zwei Körper des Jungfisch-Platzes `i` mit diesem Erbgut neu (nur aufgerufen, solange der Platz nicht aktiv ist: beim Übergang `gelege`, vor dem Schlüpfen); `brut.bleibt[i]` (0|1): Plätze 0 und 1 eines Geleges bleiben, 2…5 ziehen wie heute nach 100…140 s aus; ein Bleibender wird nach 300 s (im Schnellmodus 30 s) im Ergebnis `brut.reif[i] = 1` für ein Bild gemeldet und dann aus dem Vorrat genommen (ohne Auszug, an Ort und Stelle); `brut.entferne(i)` nimmt ein Junges sofort aus dem Vorrat (gefressen, Task 11); `brut.zustand` wird wieder `"leer"`, wenn kein Junges mehr aktiv ist.

- [ ] **Step 1: Tests:** nach dem Schlüpfen ziehen genau 4 Junge binnen 140 s aus, 2 sind nach 200 s noch aktiv; `reif` wird für Platz 0 und 1 zwischen 295 und 305 s je genau ein Bild lang 1, danach `zustand "leer"` und die Uhr bis zum nächsten Laichen läuft; `setzeErbgut(0, { …, streifen: 0 })` → Körper des Platzes hat keine weißen Punkte; `entferne(3)` im Zustand `jung` → `aktiv[3] === 0`, `junge` um 1 kleiner; die bestehenden Tests ohne `boerse` bleiben unverändert grün (alle sechs ziehen aus, kein `reif`).
- [ ] **Step 2–4:** FAIL → implementieren → PASS
- [ ] **Step 5:** Commit `riff-web: Brut – Junge erben, zwei bleiben und werden reif`

### Task 7: Die Börse in der Szene (`szene3d.js`)

**Files:** Modify `szene3d.js` (Konstruktor Zeilen 95–131, `set dichte` 150–165, Schritt, Zeichnen Zeile 481), `szene3d.test.js`, `verhalten.js` (neu: `uebernimm(i, lage, v)`, Eingabe `ein.boerse`), `verhalten.test.js`; Modify `brut.js` nur, falls der Bewegungskern der Jungfische als Funktion herausgezogen werden muss

**Interfaces:**
- Consumes: alles aus Tasks 1–6
- Produces:
  - `new Szene3D(spalten, zeilen, seed, { …, boerse: true, boerseSchnell, stand })`: `stand` = Text aus `leben.sichern()` oder `null`. Ohne `opt.boerse` verhält sich die Szene wie heute (bestehende Tests grün).
  - `szene.leben` (Instanz `Leben`); `szene.koerper: Map<nr, Fisch3D>` je lebendem Erwachsenen (Dichte der Singles 0.6·Szenendichte); `szene.fische[0..1]` sind die Körper von `leben.date.paar`, ohne Date die zwei zuletzt Gepaarten (am Anfang die zwei ersten Erwachsenen).
  - `szene.orte: Map<nr, { spalte, zeile, tiefe }>` je Bild: wo jeder Erwachsene auf dem Raster steht (für den Kescher).
  - `szene.nimm(nr) → wesen | null`: Erwachsener verlässt das Riff sofort (Ende „mitgenommen“), mit Blasenwirbel; `null`, wenn `nr` nicht lebt oder nicht erwachsen ist.
  - `szene.setzeEin(daten) → wesen | null`: Rückkehrer (`ausDatei`-Ergebnis) schwimmt vom Rand herein.
- Regeln:
  - **Platzwechsel ohne Sprung:** Beim `dateNeu` schwimmen die zwei Gewählten als Singles zum jeweiligen Platz (Ziel = Lage des bisherigen Platzinhabers, Tempo 1.4, höchstens 6 s); dann werden `fische[i]` auf ihre Körper umgestellt und `verhalten`s Fahrzeug `i` übernimmt Lage und Tempo des Ankömmlings (eine neue Methode `verhalten.uebernimm(i, lage, v)`, die nur Position, Geschwindigkeit und yaw des Tiers `i` setzt und keinen Zufallswert zieht). Die bisherigen Inhaber werden an Ort und Stelle Singles. `brutEin.eltern` und `elternGroesse` zeigen auf die neuen Körper.
  - **Größen:** `verhalten.js` und `begegnung.js` lesen die Länge je Platz aus `fische[i].groesse`; weil der Körper mit `groesse = erbgut.laenge` gebaut ist, kommen die Längen ohne weitere Änderung an. Die Konstante `KLEIN_R` (Platz 1 bleibt näher am Heim) bleibt, sie hängt am Platz, nicht am Wesen.
  - **Singles:** Bewegungskern der Jungfische aus `brut.js` (Heimzug, Wandern 0.7, Trennung 0.3) mit Heimradius `0.9 + 1.8·mut`, Tempo `0.9 + 0.5·mut`; weichen dem Paar aus; beim Knall Stoß zur Anemone. Schwanzschlag im Takt wie die anderen.
  - **Tanzliebe und Rhythmus:** Tanzstärke des Paars × `(0.7 + 0.6·Mittel der tanzliebe beider)`; Shimmy je Platz × `(0.5 + tanzliebe)`; Schlagversatz je Platz `(1 − rhythmus)·0.12` Schläge (heutiger Versatz als Untergrenze). Über Eingabefelder `ein.boerse = { tanz: [f0, f1], versatz: [v0, v1] }` an `verhalten.js`; fehlen sie, gilt 1 und der heutige Versatz.
  - **Laichen:** `brutMeldung.laichen` nur, wenn `leben.date && leben.date.laichtHier`. Beim Übergang zum Gelege: 6× `leben.geburt(paar[0], paar[1])` und `brut.setzeErbgut`. `brut.reif[i]` → `leben.wirdErwachsen`; bei `true` Körper mit `groesse = erbgut.laenge` bauen, an der Lage des Jungen als Single einsetzen, mit `skala = 0.35 / laenge`, die in 60 s (schnell 6 s) weich auf 1 wächst, bei `false` zieht es aus („wanderschaft“). Auszug eines Jungen → `beende(w, "wanderschaft")`.
  - **Fällige** (`schritt().faellig`): Erwachsener schwimmt zum Rand (Ziel `±(X_MAX + 4)`, Tempo 1.4), danach `beende(w, "wanderschaft")`, Körper aus der Map. Ist er im Date, endet das Date zuerst.
  - `set dichte` baut alle Körper der Map neu (Lage und Schwimmen übernehmen, wie heute für zwei).

- [ ] **Step 1: Tests** (`verhalten.test.js`: `uebernimm(0, lage, v)` setzt Lage und Tempo von Tier 0, und ein Lauf mit und ohne vorheriges `uebernimm` auf die ohnehin aktuelle Lage liefert dieselbe Folge – es wird kein Zufallswert gezogen; ohne `ein.boerse` bleiben alle bestehenden Tests grün. `szene3d.test.js`, Szene mit `boerse: true, boerseSchnell: true`, fester Seed, `festerZufall`): nach 3 s Riffzeit sind 5 Körper in `koerper`, alle innerhalb der Welt; über 120 s wechselt `fische[0]` mindestens zweimal das Objekt, und im Bild des Wechsels ist der Abstand zwischen alter und neuer Lage von `fische[0]` und `fische[1]` je < 0.15 (kein Sprung); die Lage jedes Körpers ändert sich zwischen zwei Bildern nie um mehr als 0.5 (auch nicht bei Wechsel, Zuwandern, `setzeEin`); innerhalb von 300 s gibt es ein Gelege, 6 Geburten im Register mit `elterA`/`elterB` = Paar des Dates und später mindestens einen Erwachsenen der Generation 1; `orte` hat je Bild einen Eintrag je Erwachsenem mit Spalte/Zeile im Raster oder außerhalb markiert; `nimm(nr)` eines Fisches im Date → Date endet, Körper weg, Register „mitgenommen“, und die Szene läuft 60 s ohne Fehler weiter; `nimm` bis 2 übrig → es wandert einer zu; Szene ohne `opt.boerse`: `szene3d.test.js` unverändert grün; mit Erbgut `tanzliebe 1` ist der mittlere Abstand des Paars im Tanz über 30 s größer als mit `tanzliebe 0`.
- [ ] **Step 2:** Test → FAIL
- [ ] **Step 3:** Implementieren (erst Bestand und Körper, dann Singles, dann Platzwechsel, dann Brut-Anbindung).
- [ ] **Step 4:** `node --test ipad/riff-web/*.test.js` → PASS
- [ ] **Step 5:** Bildrate messen: `ipad/riff-web/index.html?boerse&messen` im Browser am Mac und Panorama mit 8 Erwachsenen und 6 Jungen; Ergebnis in die Commit-Nachricht. Unter 30 Bildern/s: Dichte der Singles auf 0.45 senken.
- [ ] **Step 6:** Commit `riff-web: Börse in der Szene – Singles, Dates, Platzwechsel, Nachwuchs`

### Task 8: Register im Bild, Speichern, Schalter (`index.html`, `panorama.js`, `panorama.html`)

**Files:** Create `register.js`, `register.test.js`; Modify `index.html` (Tasten Zeile 184 ff., Start der Szene), `panorama.js` (Tasten Zeile 244 ff., Leiter), `panorama.html`

**Interfaces:**
- Produces: `registerZeilen(register, zeit) → { kopf: string, zeilen: string[] }` (rein, testbar): Kopf `„lebend 6 · geboren 31 · gestorben 25 · Generation 4“`; je Eintrag `„#17 Ayo · Gen 2 · von #9 Mika und #12 Noor · geboren vor 12 min · 2 Paarungen · lebt“` bzw. `„… · Raubfisch nach 23 min“`; höchstens 40 Zeilen, Lebende zuerst. `zeigeRegister(element, register, zeit)` schreibt sie mit `textContent` in ein `<div id="register">` (Stil wie `#hilfe`) und darunter `HINWEIS`.
- Schalter wie in den Global Constraints (`?boerse=0` aus, `?boerse` schnell); die Seiten geben `boerse: true` an `Szene3D`. Taste `r` blendet das Register ein/aus (nur mit Börse), im Panorama in jedem Fenster aus dem zuletzt empfangenen Stand: der Leiter schickt `leben.register` alle 2 s über `verbund.sendeStand(register)` (neuer Nachrichtentyp `"stand"`, Rückruf `aufStand(fn)`; `empfange` nimmt nur Objekte mit Array `eintraege`).
- Speichern: Der Leiter (bzw. das Einzelbild) schreibt `szene.leben.sichern()` alle 5 s nach `localStorage["riff.boerse"]` und liest es beim Bau der Szene als `opt.stand`. Wird ein Fenster Leiter (`aufLeiter`), baut es seine Szene aus dem gespeicherten Stand. Nach jedem `szene.nimm` und `szene.setzeEin` wird sofort gespeichert (sonst käme ein mitgenommener Fisch nach dem Neuladen doppelt vor).

- [ ] **Step 1: Tests:** `registerZeilen` mit einem Register aus Task 2 liefert den Kopf mit den richtigen Zahlen, Lebende vor Beendeten, die Art des Endes in Worten (Wanderschaft, Raubfisch, Angler, mitgenommen), bei `elterA === null` „zugewandert“ und nie mehr als 40 Zeilen; ein Name `<b>x</b>` erscheint wörtlich in der Zeile (kein HTML, Review Focus 5); `verbund.test.js`: `sendeStand` kommt bei `aufStand` an, eine Nachricht `{ typ: "stand", stand: 5 }` wird verworfen.
- [ ] **Step 2–4:** FAIL → implementieren → PASS
- [ ] **Step 5:** Von Hand: `index.html?boerse&demo` öffnen, `R` drücken, neu laden → dieselben Namen sind noch da. Zwei Panorama-Fenster: Leiter schließen → das andere übernimmt mit demselben Bestand.
- [ ] **Step 6:** Commit `riff-web: Register im Bild, Bestand übersteht Neuladen und Leiterwechsel`

### Task 9: Börsenordner am Server (`ipad/panorama_server.py`)

**Files:** Modify `ipad/panorama_server.py`; Create `ipad/panorama_server_test.py`; Modify `ipad/panorama` (Zeile 26, Aufruf des Servers: zusätzlich `--boerse "$DIR/boerse-demo"`, Ordner vorher mit `mkdir -p` anlegen), `.gitignore` (`ipad/boerse-demo/`)

**Interfaces – Produces** (nur mit `--boerse ORDNER`, sonst 404 für alle `/boerse/`-Wege; Antworten JSON, `Cache-Control: no-store`):
- `GET /boerse/stand` → 200 `{ "fische": [{ "datei": "fisch-1a2b3c4d.json", "name": "Ayo" }], "zurueck": 0 }`; Ordner nicht da/nicht lesbar → 503 `{ "art": "ordner_fehlt" }`
- `POST /boerse/fang` Körper = Fischdatei (JSON-Objekt mit `"art": "riff-fisch"`, höchstens 4096 Bytes) → 201 `{ "datei": … }`; schon 2 Fische → 409 `{ "art": "voll" }`; zu groß/kein JSON/falsche Art → 400 `{ "art": "ungueltig" }`; Schreiben scheitert → 503 `{ "art": "ordner_fehlt" }`. Dateiname `fisch-<8 Hexzeichen aus secrets>.json`, geschrieben über eine Zwischendatei und `os.replace`.
- `POST /boerse/rueck` → 200 Inhalt des ältesten Fisches; die Datei wandert nach `ORDNER/zurueck/`; war schon einer zurück (`zurueck/` enthält eine Datei) → 409 `{ "art": "schon_zurueck" }`; kein Fisch → 404 `{ "art": "leer" }`.
- POST nur mit `Content-Type: application/json` und ohne fremden `Origin` (Origin fehlt oder Host gleich dem `Host`-Kopf), sonst 403.

- [ ] **Step 1: Tests** (`unittest`, Server auf Port 0 in einem Thread, `tempfile.TemporaryDirectory`): drei Fänge → 201, 201, 409 und genau 2 Dateien; `stand` nennt beide Namen; `rueck` → 200 mit dem ersten Fisch, Datei liegt in `zurueck/`; zweites `rueck` → 409; Fang mit 5000 Bytes, mit `[]`, mit `{"art":"x"}` → 400 und keine Datei (Review Focus 5); Fang mit `Origin: http://evil.example` → 403; Ordner nach dem Start gelöscht → Fang 503, `stand` 503 (Review Focus 4); ohne `--boerse` → 404; ein Weg wie `/boerse/../x` schreibt nichts außerhalb; GET auf normale Dateien liefert weiter `Cache-Control: no-store`.
- [ ] **Step 2:** `python3 ipad/panorama_server_test.py` → FAIL
- [ ] **Step 3:** Implementieren (`do_POST`, `do_GET`-Zweig in `Frisch`).
- [ ] **Step 4:** Test → PASS; `zsh ipad/test.sh` → weiter grün
- [ ] **Step 5:** Commit `ipad: panorama_server – Börsenordner (2 hinaus, 1 zurück)`

### Task 10: Kescher (`kescher.js`, `index.html`, `panorama.js`, `verbund.js`)

**Files:** Create `kescher.js`, `kescher.test.js`; Modify `index.html`, `panorama.js`, `panorama.html`, `verbund.js`, `verbund.test.js`

**Interfaces:**
- Consumes: `szene.orte`, `szene.nimm`, `szene.setzeEin`, `alsDatei`, `ausDatei`, Wege aus Task 9
- Produces:
  - `naechster(orte, spalte, zeile, radius = 6) → nr | null` (rein): nächster Erwachsener innerhalb von `radius` Zellen (Zeilen zählen doppelt, weil Zellen hoch sind), bei Gleichstand der vordere (`tiefe` kleiner).
  - `new Kescher(netz, szene)` mit `netz = { fang(objekt) → Promise<{ ok, art }>, rueck() → Promise<{ ok, daten, art }> }` (im Browser `fetch` auf `/boerse/…`, im Test ein Nachbau). `kescher.fange(spalte, zeile) → Promise<string>` Meldung fürs Bild; `kescher.bringe() → Promise<string>`. Reihenfolge beim Fang: Fisch wählen und als „unterwegs“ sperren → `netz.fang(alsDatei(w))` → nur bei `ok` `szene.nimm(nr)`; sonst bleibt der Fisch und die Meldung nennt den Grund (`voll`: „Dein Stick ist voll: höchstens zwei Fische“, `ordner_fehlt`: „Kein Börsenordner gefunden“, Netzfehler ebenso). Während ein Fang läuft, tut ein weiterer Klick nichts. Beim Bringen: `rueck` → `ausDatei` → `szene.setzeEin`; ist das Riff voll (8), meldet es „Das Riff ist voll, komm gleich wieder“ — dafür wird **vor** `rueck` geprüft, damit kein Fisch verloren geht.
  - Tasten: `e.key === "H" && e.shiftKey` wird **vor** dem Kleinschreiben geprüft und schaltet den Keschermodus (Klasse `kescher` am `<body>`: Zeiger als Kescher per CSS `cursor: url(...)` aus einem kleinen eingebetteten SVG, Hinweiszeile „Kescher: klicken fängt einen Fisch · B bringt einen zurück · Esc beendet“). `Esc` oder noch einmal `Shift+H` beendet ihn. Im Keschermodus öffnet ein Klick nicht die Hilfe. `b` wirkt nur im Keschermodus.
  - Panorama: Ein Klick in einem Fenster wird in Zellen des gesamten Rasters umgerechnet (Fensterversatz aus dem Abgleich, wie beim Zuschneiden des Bildes) und mit `verbund.sendeFang({ spalte, zeile })` bzw. `sendeBring()` an den Leiter geschickt (Typen `"fang"`, `"bring"`, Rückrufe `aufFang`, `aufBring`; `empfange` prüft endliche Zahlen). Der Leiter führt aus und schickt die Meldung als `sendeMeldung(text)` (Typ `"meldung"`, `aufMeldung`) an alle; jedes Fenster zeigt sie 4 s in der Hinweiszeile (`textContent`).
  - Ohne Server (iPad-Fassung, `fetch` auf `/boerse/stand` liefert kein 200): `Shift+H` zeigt nur „Der Kescher braucht den Mac mit Börsenordner“.

- [ ] **Step 1: Tests:** `naechster` wählt den nahen, bei zwei gleich nahen den vorderen, außerhalb des Radius `null`, bei leerer Map `null`; `fange` mit Netz-Nachbau `ok` → `szene.nimm` einmal mit der richtigen `nr` aufgerufen, Meldung enthält den Namen; Netz `voll` → `nimm` nie aufgerufen, Fisch lebt (Review Focus 4); zwei `fange` ohne `await` dazwischen → nur ein `netz.fang` (Review Focus 3); Netz wirft → Fisch lebt, Meldung „Kein Börsenordner gefunden“; `bringe` bei 8 Erwachsenen → `netz.rueck` nie aufgerufen; `bringe` mit Daten, die `ausDatei` ablehnt → Meldung „Diese Fischdatei ist nicht lesbar“, kein neuer Fisch; `verbund.test.js`: `sendeFang` kommt an, `{ typ: "fang", spalte: "x" }` wird verworfen.
- [ ] **Step 2–4:** FAIL → implementieren → PASS
- [ ] **Step 5:** Von Hand am Mac: `ipad/panorama` mit `?boerse`; `Shift+H`, zwei Fische fangen → zwei Dateien in `ipad/boerse-demo/`, dritter Fang wird abgelehnt; `B` → ein Fisch kommt mit seinem Namen zurück, zweites `B` wird abgelehnt; Register zeigt „mitgenommen“. Dasselbe aus einem Nicht-Leiter-Fenster.
- [ ] **Step 6:** Commit `riff-web: Kescher – zwei mitnehmen, einen mitbringen`

### Task 11: Raubfisch und Angler (`jagd.js`) – Stufe 2

**Files:** Create `jagd.js`, `jagd.test.js`; Modify `szene3d.js`, `szene3d.test.js`

**Interfaces:**
- Consumes: `szene.koerper`, `leben.erwachsene`, `brut.fische/aktiv`, `brut.entferne(i)`, `leben.beende`
- Produces: `new Jagd(seed, welt, dichte, { schnell })` mit `schritt(dt, ein) → { gefressen: { art: "erwachsen" | "jung", nr | platz } | null, geangelt: nr | null }`, `zeichne(raster, kamera, t)`, `neueDichte(d)`; `ein = { erwachsene: [{ nr, lage, mut }], junge: [{ platz, lage }], anemone: { x, y, z }, knall }`.
  - **Raubfisch:** alle 180…360 s; ein `Fisch3D` der Größe 2.6 mit dunklem Farbband (neu `raub`, graublau) zieht in 9…12 s von einem Rand zum anderen auf Höhe 1.2…2.2. Opferwahl beim Eintritt: Gewicht je Tier `Abstand zur Anemone − 0.6` (unter 0 = sicher, nicht wählbar); Junge zählen mit Gewicht × 0.7. Ist keines wählbar, zieht er nur durch. Er schwenkt auf das Opfer, bei Abstand < 0.35 ist es gefressen (ein Bild lang gemeldet, drei Blasen). Ein Knall verscheucht ihn (dreht ab, kein Opfer).
  - **Angler:** alle 480…900 s; Schnur (Zeichen `|`) senkt sich in 4 s von oben auf Höhe 1.6…2.4 an zufälligem x im Bild, Haken `J`; wartet bis 12 s. Kommt ein Erwachsener auf < 0.5 heran, beißt er an (`geangelt` gemeldet) und Schnur samt Fisch fahren in 3 s nach oben aus dem Bild. Beißt keiner, fährt sie leer hoch. Singles mit `mut > 0.5` steuern den Haken an, sobald er hängt (in `szene3d.js`: Ziel für diesen Single).
- In `szene3d.js`: `gefressen` → `leben.beende(w, "raubfisch")`, Körper sofort weg (bzw. `brut.entferne`); `geangelt` → Körper hängt bis zum Verlassen am Haken (Lage = Haken), dann `beende(w, "angler")`. Im Date: Date endet. Nur mit `opt.boerse`.

- [ ] **Step 1: Tests:** mit `schnell` kommt binnen 40 s ein Raubfisch; liegen alle Tiere näher als 0.6 an der Anemone, frisst er über 10 Durchzüge keines; steht ein Tier bei Abstand 3, wird es binnen eines Durchzugs gefressen und genau ein Bild lang gemeldet; über 200 Durchzüge mit zwei Tieren (Abstand 1.2 und 3.0) trifft es das fernere mindestens doppelt so oft; Knall während des Anflugs → kein Opfer; Angler: steht ein Erwachsener auf 0.3 am Haken → `geangelt` mit seiner `nr`, sonst nach 12 s leer hoch; Szene über 600 s im Schnellmodus: mindestens ein Ende „raubfisch“ im Register, Bestand nie unter 2 und nie über 8, kein Fehler; `zeichne` legt nichts an.
- [ ] **Step 2–4:** FAIL → implementieren → PASS (ganze Reihe)
- [ ] **Step 5:** Commit `riff-web: Raubfisch und Angler`

### Task 12: Ausliefern und Anleitung

**Files:** Modify `sw.js` (`STAND` auf die nächste Nummer, `DATEIEN` um `leben.js`, `register.js`, `kescher.js`, `jagd.js`), `sw.test.js`, `index.html` und `panorama.html` (Skript-Einträge, in der Reihenfolge vor `szene3d.js`), `ANLEITUNG.md`; Create `/Volumes/develop/lowhome/LICENSE` (MIT, „Copyright (c) 2026 lohbrandt“)

- [ ] **Step 1:** `sw.test.js`: jede in `index.html` per `<script src>` geladene Datei steht in `DATEIEN` (falls dieser Test schon so besteht, nur die Liste ergänzen).
- [ ] **Step 2:** `ANLEITUNG.md`: neuer Abschnitt „Fisch-Börse“ (Schalter `?boerse` für schnell, `?boerse=0` für aus; was man sieht: Singles, Dates, Nachwuchs, Enden; Tasten `R`, `Shift+H`, `B`, `Esc`; Börsenordner `ipad/boerse-demo/`, höchstens zwei hinaus, einer zurück; was der Club braucht, aus dem Konzept) und Tastentabelle ergänzen. Abschnitt „Nachwuchs“ anpassen: mit Börse bleiben zwei Junge.
- [ ] **Step 3:** `node --test ipad/riff-web/*.test.js && python3 ipad/panorama_server_test.py && zsh ipad/test.sh` → alles grün
- [ ] **Step 4:** Von Hand, 10 Minuten `panorama.html?boerse` mit Demo-Musik: Dates wechseln, Junge wachsen heran, Raubfisch und Angler treten auf, Register füllt sich, Bildrate hält; danach mit `?boerse=0`: Riff wie vorher.
- [ ] **Step 5:** Commit `riff-web: Fisch-Börse ausliefern (Stand, Anleitung, MIT-Lizenz)`
