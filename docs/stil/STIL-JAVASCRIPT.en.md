# Style rules JavaScript

[Deutsch](STIL-JAVASCRIPT.de.md) · **English** · [Français](STIL-JAVASCRIPT.fr.md) · [Español](STIL-JAVASCRIPT.es.md) · [中文](STIL-JAVASCRIPT.zh.md) · [Русский](STIL-JAVASCRIPT.ru.md)

In case of doubt, the German version applies.

These rules describe how the code in `src/web/` is already written. New code follows them; old code is adjusted when it is changed anyway, not in separate refactoring PRs.

## Language

- Names, comments, test names and error messages are **German**: `zeichne`, `halbhoehe`, `Schwarm`, `FARBEN`.
- Umlauts and ß are spelled out in names: `ae`, `oe`, `ue`, `ss` (`Schildkroete3D`, `groesse`, `Boerse`).
  In comments, texts and test names, umlauts are allowed.
- English only where it is set from outside: browser and Node interfaces (`requestAnimationFrame`,
  `module.exports`), third-party libraries, standard terms with no good German word (`seed`, `yaw`, `pitch`).

## Names

| What | Spelling | Examples |
|---|---|---|
| Files | lowercase, German, hyphen between words | `raster.js`, `quallen-netz.js`, `fisch3d.js` |
| Tests | name of the file + `.test.js`, in the same folder | `raster.test.js` |
| Third-party code, minified | original name + `.min.js` | `yuka.min.js` |
| Classes | PascalCase, noun | `Raster`, `Kamera`, `Fisch3D`, `FolgeVerhalten` |
| 3D version of a figure | name + `3D` | `Qualle3D`, `Seestern3D` |
| Functions, methods | camelCase, verb in the imperative | `zeichne`, `setze`, `leeren`, `stelle` |
| Functions that return something | camelCase, noun for the result | `halbhoehe`, `abstand`, `strichzeichen` |
| Variables, fields | camelCase, noun | `spalten`, `tiefe`, `wiegPhase` |
| Constants (fixed, module-wide) | UPPER_CASE_WITH_UNDERSCORES | `RAMPE`, `PROFIL_S`, `SCHWIMM_RUHE` |
| Booleans | property or question | `wiegen`, `istLeer`, `hatFutter` |

- Short names (`i`, `x`, `n`, `t`) only in small loops and in mathematics; their meaning is then given in a
  comment (`t` = time in seconds).
- Units in names where they are not obvious: `dauerMs`, `breiteMm`, `winkelRad`.

## Layout of a file

1. First line: comment with the file name and purpose, `// raster.js – Zeichenraster mit Tiefenpuffer …`.
2. Below it, where needed, a block of ALL-CAPS headings for coordinates, scale and performance.
3. The code sits in a wrapper that runs in the browser and under Node:

```js
(function (wurzel) {
  "use strict";
  // …
  const API = { Raster, farbe };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
```

- No build step, no modules from the network, nothing goes to the internet (see `CLAUDE.md`).
- Tools that run only under Node (for example `src/aufkleber/fischbild.js`) do not need the wrapper.

## Form

- Two spaces of indentation, no tabs.
- Double quotation marks for strings; backticks only with placeholders.
- Semicolon at the end of every statement.
- `const` by default, `let` only when the value changes, never `var`.
- Lines up to about 120 characters; longer ones only when a line break makes the formula harder to read.
- Numeric values with meaning become constants with a comment: `const SAUM = 0.016; // Breite des dunklen Saums`.

## Comments

- Comments explain the **why** and the units, not the obvious.
- Performance-critical code says what it does not do: „`zeichne` legt nichts an".
- Data from outside (stick, network) is checked and clamped; the comment names the limits.

## Tests

- `node:test` and `node:assert/strict`, no other libraries.
- Test names are complete German sentences that describe the behavior:
  `test("Kamera: folgt gedämpft, Schwenk begrenzt, bleibt endlich", …)`.
- Randomness only via a fixed `seed`, so that tests are repeatable.
- Test first, then code (test-driven, see `CLAUDE.md`).
