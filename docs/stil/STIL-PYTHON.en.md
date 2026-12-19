# Python style rules

[Deutsch](STIL-PYTHON.de.md) · **English** · [Français](STIL-PYTHON.fr.md) · [Español](STIL-PYTHON.es.md) · [中文](STIL-PYTHON.zh.md) · [Русский](STIL-PYTHON.ru.md)

*In case of doubt, the German version applies.*

These rules describe how `src/riff.py`, `src/riff_server.py` and the tests in `tests/python/` are already written.
The basis is PEP 8; where this document differs, this document applies.

## Language

- Names, docstrings, comments and test names are **German**: `lies_fisch`, `waehle_zuhause`, `baue_server`.
- Umlauts and ß are spelled out in names: `ae`, `oe`, `ue`, `ss` (`zurueck`, `MAX_ZURUECK`).
  In docstrings, comments and texts, umlauts are allowed.
- English only where Python or the standard library prescribes it: `main`, `do_GET`, `log_message`, `setUp`.

## Names

| What | Spelling | Examples |
|---|---|---|
| Files, modules | lower case, German, underscore between words | `riff.py`, `riff_server.py`, `aufkleber.py` |
| Tests | `test_` + name of the module, in `tests/python/` | `test_riff.py`, `test_aufkleber.py` |
| Classes | PascalCase, noun | `Frisch`, `AufkleberTest` |
| Functions, methods | snake_case, verb in the imperative | `starte`, `baue_server`, `antworte`, `lies_fisch` |
| Functions that return something | snake_case, noun for the result | `fische`, `eigene_herkunft`, `kontur` |
| Variables, parameters | snake_case, noun | `ordner`, `datei`, `zelle_b` |
| Constants (module-wide) | UPPER_CASE_WITH_UNDERSCORES | `HIER`, `MAX_BYTES`, `EBENEN`, `SPRACHEN` |
| Test methods | `test_` + sentence in snake_case | `test_zuhause_zeigt_die_seite_und_den_fisch_vom_stick` |
| Internal only | leading underscore | `_falsche_vorlage.json` |

- Short names (`i`, `x`, `v`, `f`) only in small loops or expressions.
- Units in names where they are not obvious: `breite_mm`, `dauer_s`, `MAX_BYTES`.

## Structure of a file

1. `#!/usr/bin/env python3` for scripts that are started directly.
2. Module docstring: first line `datei.py – what it does`, below it the call, interfaces and limits.
3. Imports: standard library first, alphabetically, then own modules.
4. Constants, then functions and classes, and at the end `main()` and
   `if __name__ == "__main__": sys.exit(main())`.

## Dependencies

- **Standard library only.** The single exception: an open-source Ed25519 library for checking the
  fish signatures (RFC 0002, see `CLAUDE.md`).
- Nothing goes to the internet; the server binds only to `127.0.0.1`.
- Tools that do not belong to the Riff app itself (for example preview images) may use more during
  development, but they do not end up in the repo.

## Form

- Four-space indentation.
- Double quotation marks; f-strings for composed texts.
- Lines up to 120 characters.
- Always open files with `encoding="utf-8"`; write JSON with `ensure_ascii=False`.
- Paths with `pathlib.Path`; the folder of the module is called `HIER`.
- Type hints are allowed but not necessary. Whoever uses them uses them throughout the file.

## Errors and data from outside

- Data from the stick, from templates or from the network is input from outside: check, clamp, and pass it on only as text.
- Invalid inputs raise `ValueError` with a German message that says what is allowed:
  `raise ValueError("form muss 'rund' oder 'rechteck' sein")`.
- HTTP responses with errors are JSON with a field `"art"` in snake_case: `{"art": "ordner_fehlt"}`.

## Tests

- `unittest` from the standard library; run via `npm run test:unit`.
- One test class per topic, with test names as a sentence that describes the behavior.
- Tests clean up what they create (`try` / `finally` or `tempfile`).
- Tests that need a foreign program (such as Node) are skipped with `unittest.skipUnless` when it is missing.
- Test first, then code (test-driven, see `CLAUDE.md`).
