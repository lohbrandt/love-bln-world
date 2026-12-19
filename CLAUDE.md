# love-bln-world – Hinweise für Claude Code

Kommunikation mit Steffen auf Deutsch. Projektwissen (Regelwerk, Partner, Dokumente): Skill `love-bln-world`.
Riff starten und anbieten: Skill `riff-app`. Ablauf je Paket bis zum PR: Skill `lbw-ablauf`. Handouts für Zielgruppen:
Skill `lbw-handout`.

## Aufbau

- `src/` – für den Rechner (macOS, Windows, Linux): `riff.py` (Start, `zuhause` | `panorama`), `riff_server.py`
  (Webserver nur auf 127.0.0.1, Fisch-Börse, Zuhause-Fisch), `web/` (die Riff-Seiten, reines JavaScript ohne Build;
  JS-Unit-Tests `*.test.js` direkt daneben), `panorama` (zsh-Start für den Mac)
- `ipad/` – nur die iPad-Fassung: README (sechs Sprachen), `VERSION`, `ANLEITUNG.md`; nutzt `src/web/`
- `tests/python/` – Unit-Tests des Servers, `tests/e2e/` – Browser-Tests (Playwright, Test-Stick in `tests/e2e/stick/`)
- `docs/` – RFC (`docs/rfc/`), Installationsanleitung (`docs/installation/`), Handouts je Zielgruppe (`docs/handouts/`,
  Druck mit `python3 src/handout.py`), Entwürfe (`docs/superpowers/`)
- `verzeichnis/` – Prototyp des Verzeichnisses (signiertes Log, drei Zeugen, Schnittstelle, Prüfer; nur lokal mit
  Docker Compose), ein Vorschlag an den CCC; Anleitung `verzeichnis/README.md` (sechs Sprachen)

## Befehle

```sh
npm ci                  # einmal: Playwright für die Browser-Tests
npm run test:unit       # node --test "src/web/*.test.js" und python3 -m unittest discover -s tests/python -t .
npm run test:e2e        # npx playwright test
VERZEICHNIS_ABLAUF=1 python3 -m unittest tests.python.test_verzeichnis_ablauf   # Verzeichnis-Prototyp, braucht Docker, rund 3 Minuten
python3 src/riff.py zuhause --stick ORDNER
python3 src/riff.py panorama
```

## Regeln

- Testgetrieben arbeiten (superpowers:test-driven-development); vor jedem PR Unit- und Browser-Tests laufen lassen.
- Arbeit auf Branches, PR nach `develop`; `main` nur per PR von `develop`. Steffen reviewt und merged selbst.
- Docs und RFC in sechs Sprachen (DE maßgeblich, EN, FR, ES, ZH, RU).
- Python nur mit der Standardbibliothek (einzige Ausnahme: eine quelloffene Ed25519-Bibliothek zum Prüfen der Fisch-Signaturen, RFC 0002); im Browser keine Abhängigkeiten aus dem Netz, nichts geht ins Internet.
- Daten vom Stick sind Eingabe von außen: prüfen, klemmen, nur als Text anzeigen.
- Barrierefreiheit nach W3C: Kontraste mindestens WCAG 2.2 AA, in der App, in Dokumenten und auf Gedrucktem
  (Aufkleber): Text 4,5:1, große Schrift und Grafik 3:1. Der Aufkleber-Generator prüft das selbst.
- Stilregeln für Namen und Form: `docs/stil/STIL-JAVASCRIPT.de.md` und `docs/stil/STIL-PYTHON.de.md`.
- Immer die Skills des Projekts nutzen; dafür sind sie gebaut.
- Ideen, Wünsche und Anmerkungen von Claude kommen in den Kummerkasten (`docs/kummerkasten.md`) und gehen an Steffen.
