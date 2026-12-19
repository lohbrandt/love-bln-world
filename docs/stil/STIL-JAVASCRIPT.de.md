# Stilregeln JavaScript

**Deutsch** · [English](STIL-JAVASCRIPT.en.md) · [Français](STIL-JAVASCRIPT.fr.md) · [Español](STIL-JAVASCRIPT.es.md) · [中文](STIL-JAVASCRIPT.zh.md) · [Русский](STIL-JAVASCRIPT.ru.md)

*Im Zweifel gilt die deutsche Fassung.*

Diese Regeln beschreiben, wie der Code in `src/web/` schon geschrieben ist. Neuer Code folgt ihnen; alter Code wird
angepasst, wenn er ohnehin geändert wird, nicht in eigenen Umbau-PRs.

## Sprache

- Namen, Kommentare, Testnamen und Fehlermeldungen sind **deutsch**: `zeichne`, `halbhoehe`, `Schwarm`, `FARBEN`.
- Umlaute und ß werden in Namen ausgeschrieben: `ae`, `oe`, `ue`, `ss` (`Schildkroete3D`, `groesse`, `Boerse`).
  In Kommentaren, Texten und Testnamen sind Umlaute erlaubt.
- Englisch nur, wo es von außen vorgegeben ist: Browser- und Node-Schnittstellen (`requestAnimationFrame`,
  `module.exports`), Fremdbibliotheken, Standardbegriffe ohne gutes deutsches Wort (`seed`, `yaw`, `pitch`).

## Namen

| Was | Schreibweise | Beispiele |
|---|---|---|
| Dateien | klein, deutsch, Bindestrich zwischen Wörtern | `raster.js`, `quallen-netz.js`, `fisch3d.js` |
| Tests | Name der Datei + `.test.js`, im selben Ordner | `raster.test.js` |
| Fremdcode, verkleinert | Originalname + `.min.js` | `yuka.min.js` |
| Klassen | PascalCase, Hauptwort | `Raster`, `Kamera`, `Fisch3D`, `FolgeVerhalten` |
| 3D-Fassung einer Figur | Name + `3D` | `Qualle3D`, `Seestern3D` |
| Funktionen, Methoden | camelCase, Verb im Imperativ | `zeichne`, `setze`, `leeren`, `stelle` |
| Funktionen, die etwas liefern | camelCase, Hauptwort für das Ergebnis | `halbhoehe`, `abstand`, `strichzeichen` |
| Variablen, Felder | camelCase, Hauptwort | `spalten`, `tiefe`, `wiegPhase` |
| Konstanten (fest, modulweit) | GROSS_MIT_UNTERSTRICH | `RAMPE`, `PROFIL_S`, `SCHWIMM_RUHE` |
| Wahrheitswerte | Eigenschaft oder Frage | `wiegen`, `istLeer`, `hatFutter` |

- Kurze Namen (`i`, `x`, `n`, `t`) nur in kleinen Schleifen und in der Mathematik; die Bedeutung steht dann in einem
  Kommentar (`t` = Zeit in Sekunden).
- Einheiten in den Namen, wenn sie nicht offensichtlich sind: `dauerMs`, `breiteMm`, `winkelRad`.

## Aufbau einer Datei

1. Erste Zeile: Kommentar mit Dateiname und Zweck, `// raster.js – Zeichenraster mit Tiefenpuffer …`.
2. Darunter, wo nötig, ein Block in GROSSBUCHSTABEN-Überschriften für Koordinaten, Maßstab, Leistung.
3. Der Code steckt in einer Hülle, die im Browser und unter Node läuft:

```js
(function (wurzel) {
  "use strict";
  // …
  const API = { Raster, farbe };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
```

- Kein Build-Schritt, keine Module aus dem Netz, nichts geht ins Internet (siehe `CLAUDE.md`).
- Werkzeuge, die nur unter Node laufen (zum Beispiel `src/aufkleber/fischbild.js`), brauchen die Hülle nicht.

## Form

- Zwei Leerzeichen Einrückung, keine Tabs.
- Doppelte Anführungszeichen für Zeichenketten, Backticks nur mit Platzhaltern.
- Semikolon am Ende jeder Anweisung.
- `const` als Standard, `let` nur, wenn sich der Wert ändert, nie `var`.
- Zeilen bis etwa 120 Zeichen; längere nur, wenn ein Umbruch die Formel unlesbarer macht.
- Zahlenwerte mit Bedeutung werden Konstanten mit Kommentar: `const SAUM = 0.016; // Breite des dunklen Saums`.

## Kommentare

- Kommentare erklären das **Warum** und die Einheiten, nicht das Offensichtliche.
- Leistungskritischer Code sagt, was er nicht tut: „`zeichne` legt nichts an".
- Daten von außen (Stick, Netz) werden geprüft und geklemmt; der Kommentar nennt die Grenzen.

## Tests

- `node:test` und `node:assert/strict`, keine weiteren Bibliotheken.
- Testnamen sind ganze deutsche Sätze, die das Verhalten beschreiben:
  `test("Kamera: folgt gedämpft, Schwenk begrenzt, bleibt endlich", …)`.
- Zufall nur über einen festen `seed`, damit Tests wiederholbar sind.
- Erst der Test, dann der Code (testgetrieben, siehe `CLAUDE.md`).
