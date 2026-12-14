# Stilregeln Python

**Deutsch** · [English](STIL-PYTHON.en.md) · [Français](STIL-PYTHON.fr.md) · [Español](STIL-PYTHON.es.md) · [中文](STIL-PYTHON.zh.md) · [Русский](STIL-PYTHON.ru.md)

*Im Zweifel gilt die deutsche Fassung.*

Diese Regeln beschreiben, wie `src/riff.py`, `src/riff_server.py` und die Tests in `tests/python/` schon geschrieben
sind. Grundlage ist PEP 8; wo dieses Dokument abweicht, gilt dieses Dokument.

## Sprache

- Namen, Docstrings, Kommentare und Testnamen sind **deutsch**: `lies_fisch`, `waehle_zuhause`, `baue_server`.
- Umlaute und ß werden in Namen ausgeschrieben: `ae`, `oe`, `ue`, `ss` (`zurueck`, `MAX_ZURUECK`).
  In Docstrings, Kommentaren und Texten sind Umlaute erlaubt.
- Englisch nur, wo Python oder die Standardbibliothek es vorgibt: `main`, `do_GET`, `log_message`, `setUp`.

## Namen

| Was | Schreibweise | Beispiele |
|---|---|---|
| Dateien, Module | klein, deutsch, Unterstrich zwischen Wörtern | `riff.py`, `riff_server.py`, `aufkleber.py` |
| Tests | `test_` + Name des Moduls, in `tests/python/` | `test_riff.py`, `test_aufkleber.py` |
| Klassen | PascalCase, Hauptwort | `Frisch`, `AufkleberTest` |
| Funktionen, Methoden | snake_case, Verb im Imperativ | `starte`, `baue_server`, `antworte`, `lies_fisch` |
| Funktionen, die etwas liefern | snake_case, Hauptwort für das Ergebnis | `fische`, `eigene_herkunft`, `kontur` |
| Variablen, Parameter | snake_case, Hauptwort | `ordner`, `datei`, `zelle_b` |
| Konstanten (modulweit) | GROSS_MIT_UNTERSTRICH | `HIER`, `MAX_BYTES`, `EBENEN`, `SPRACHEN` |
| Testmethoden | `test_` + Satz in snake_case | `test_zuhause_zeigt_die_seite_und_den_fisch_vom_stick` |
| Nur intern | führender Unterstrich | `_falsche_vorlage.json` |

- Kurze Namen (`i`, `x`, `v`, `f`) nur in kleinen Schleifen oder Ausdrücken.
- Einheiten in den Namen, wenn sie nicht offensichtlich sind: `breite_mm`, `dauer_s`, `MAX_BYTES`.

## Aufbau einer Datei

1. `#!/usr/bin/env python3` für Skripte, die man direkt startet.
2. Modul-Docstring: erste Zeile `datei.py – was sie tut`, darunter Aufruf, Schnittstellen und Grenzen.
3. Importe: erst Standardbibliothek, alphabetisch, dann eigene Module.
4. Konstanten, dann Funktionen und Klassen, zum Schluss `main()` und
   `if __name__ == "__main__": sys.exit(main())`.

## Abhängigkeiten

- **Nur die Standardbibliothek.** Einzige Ausnahme: eine quelloffene Ed25519-Bibliothek zum Prüfen der
  Fisch-Signaturen (RFC 0002, siehe `CLAUDE.md`).
- Nichts geht ins Internet; der Server bindet nur an `127.0.0.1`.
- Werkzeuge, die nicht zur Riff-App selbst gehören (zum Beispiel Vorschau-Bilder), dürfen in der Entwicklung mehr
  nutzen, landen aber nicht im Repo.

## Form

- Vier Leerzeichen Einrückung.
- Doppelte Anführungszeichen; f-Strings für zusammengesetzte Texte.
- Zeilen bis 120 Zeichen.
- Dateien immer mit `encoding="utf-8"` öffnen; JSON mit `ensure_ascii=False` schreiben.
- Pfade mit `pathlib.Path`; der Ordner des Moduls heißt `HIER`.
- Typangaben sind erlaubt, aber nicht nötig. Wer sie nutzt, nutzt sie in der ganzen Datei.

## Fehler und Daten von außen

- Daten vom Stick, aus Vorlagen oder vom Netz sind Eingabe von außen: prüfen, klemmen, nur als Text weitergeben.
- Ungültige Eingaben lösen `ValueError` mit einer deutschen Meldung aus, die sagt, was erlaubt ist:
  `raise ValueError("form muss 'rund' oder 'rechteck' sein")`.
- HTTP-Antworten mit Fehlern sind JSON mit einem Feld `"art"` in snake_case: `{"art": "ordner_fehlt"}`.

## Tests

- `unittest` aus der Standardbibliothek; Aufruf über `npm run test:unit`.
- Eine Testklasse je Thema, Testnamen als Satz, der das Verhalten beschreibt.
- Tests räumen auf, was sie anlegen (`try` / `finally` oder `tempfile`).
- Tests, die ein fremdes Programm brauchen (etwa Node), werden mit `unittest.skipUnless` übersprungen, wenn es fehlt.
- Erst der Test, dann der Code (testgetrieben, siehe `CLAUDE.md`).
