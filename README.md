# love-bln-world

Ein Clownfisch-Riff aus Zeichen, das zur Musik im Raum tanzt – und eine **Fisch-Börse** für den Club:
Gäste fangen mit dem Kescher einen Fisch, nehmen ihn auf einem USB-Stick mit nach Hause und bringen ihn
wieder mit. Kein Fisch gleicht dem anderen, Merkmale vererben sich, die Fische haben zufällige Namen ohne
Geschlecht und ohne Rolle. Keine Konten, kein Internet, keine Daten über Gäste.

Ziel: das Nachtleben und den Gedanken hinter Social Media frei und divers gestalten und mit Liebe füllen.

Von mi (@lohbrandt), gebaut mit Claude Code.

## Installieren und starten

Schritt für Schritt, auch ohne Programmiererfahrung (Terminal öffnen, Python und Git installieren, VS Code,
GitHub Desktop, `git clone`, `git pull`, Starten):
**[Deutsch](docs/installation/INSTALLATION.de.md)** · [English](docs/installation/INSTALLATION.en.md) ·
[Français](docs/installation/INSTALLATION.fr.md) · [Español](docs/installation/INSTALLATION.es.md) ·
[中文](docs/installation/INSTALLATION.zh.md) · [Русский](docs/installation/INSTALLATION.ru.md)

### Kurz: Terminal öffnen

| System | |
|---|---|
| macOS | `Cmd` + `Leertaste`, „Terminal“ tippen, Eingabetaste |
| Windows | `Windows-Taste`, „PowerShell“ tippen, Eingabetaste |
| Linux | `Strg` + `Alt` + `T` |

In VS Code: Menü **Terminal → New Terminal**. In GitHub Desktop: **Repository → Open in Terminal**.

### Kurz: holen, aktualisieren, starten

```sh
git clone https://github.com/lohbrandt/love-bln-world.git   # einmal: Projekt holen
cd love-bln-world
git pull                                                     # später: Neuerungen holen

python3 src/riff.py zuhause --stick /Volumes/STICK           # dein Fisch zu Hause (Windows: py src\riff.py zuhause --stick E:\)
python3 src/riff.py panorama                                 # das ganze Riff des Clubs
```

Ohne Terminal: [GitHub Desktop](https://desktop.github.com/) → **File → Clone Repository → URL** →
`https://github.com/lohbrandt/love-bln-world`; Updates mit **Fetch origin** / **Pull origin**.

Die zwei Ansichten:

- **Zuhause** (`zuhause.html`): Die Kamera folgt deinem Fisch vom Stick, er tanzt zur Musik. Beim ersten Start
  wird zufällig Fisch 1 oder 2 gewählt, danach immer der Fisch, der frisch aus dem Club kam. Zu Hause gibt es
  keinen Nachwuchs.
- **Panorama** (`panorama.html`): das ganze Riff, je Monitor ein Browserfenster, dann „Antippen zum Starten“.
  `?boerse` läuft zehnmal so schnell (zum Vorführen), `?boerse=0` schaltet die Börse aus.

| Taste | |
|---|---|
| `R` | Register: wer lebt, wer geboren wurde, wer fort ist (Panorama) |
| `Shift`+`H` | Kescher: Klick fängt einen Fisch (höchstens zwei je Stick, Panorama) |
| `B` | einen Fisch vom Stick zurückbringen (höchstens einer, Panorama) |
| `D` | Demo-Musik statt Mikrofon |
| `H` | Hilfe |

Am Mac geht das Panorama auch mit `src/panorama` (Ordner: `PANORAMA_BOERSE=/Volumes/STICK src/panorama`).
Für Claude Code gibt es den Skill [`.claude/skills/riff-app`](.claude/skills/riff-app/SKILL.md).

## Aufbau des Repositorys

| Ordner | Inhalt |
|---|---|
| [`src/`](src/) | für den Rechner (macOS, Windows, Linux): `riff.py` (Start), `riff_server.py` (Webserver), `web/` (die Riff-Seiten mit ihren Unit-Tests) |
| [`ipad/`](ipad/) | die iPad-Fassung mit eigener [README](ipad/README.md) (sechs Sprachen), [Version](ipad/VERSION) und [Anleitung](ipad/ANLEITUNG.md) |
| [`tests/`](tests/) | `python/` Unit-Tests des Servers, `e2e/` Browser-Tests (Playwright) |
| [`docs/`](docs/) | RFC, Installationsanleitung, Entwürfe |

Branches: gearbeitet wird auf `develop` (per Pull Request), `main` bekommt nur geprüfte Stände aus `develop`.

## Konzept

- [`docs/rfc/0001-love-bln-world.md`](docs/rfc/0001-love-bln-world.md) – **RFC love-bln-world-0001**:
  Regelwerk (Clownfische, Regeln 1–10, Lebenszyklus der Fische, Partner), Entwurf zur Kommentierung. Auch auf [English](docs/rfc/0001-love-bln-world.en.md), [Français](docs/rfc/0001-love-bln-world.fr.md), [Español](docs/rfc/0001-love-bln-world.es.md), [中文](docs/rfc/0001-love-bln-world.zh.md) und [Русский](docs/rfc/0001-love-bln-world.ru.md)
- [`docs/superpowers/specs/2026-12-08-fisch-boerse-design.md`](docs/superpowers/specs/2026-12-08-fisch-boerse-design.md) –
  Konzept für den Club (was der Club braucht), Vorschlag an Anthropic, Entwurf
- [`docs/superpowers/plans/2026-12-08-fisch-boerse.md`](docs/superpowers/plans/2026-12-08-fisch-boerse.md) – Bauplan
- [`docs/superpowers/specs/2026-12-08-fisch-boerse-v2-konzept.md`](docs/superpowers/specs/2026-12-08-fisch-boerse-v2-konzept.md) –
  Konzept für Version 2 (noch nicht gebaut): ein Aquarium für den ganzen Club
- [`docs/anfrage-anthropic.md`](docs/anfrage-anthropic.md) – Anfrage an Anthropic (Mail, Entwurf)
- [`docs/bilder/`](docs/bilder/) – vier Bilder: Register, Kescher, Raubfisch, Panorama
- [`.claude/skills/love-bln-world/`](.claude/skills/love-bln-world/) – Projekt-Skill für Claude Code: Regelwerk, Arbeitsweise, Partner, Stand (Kurzbeschreibung in sechs Sprachen)

Stand: erster Entwurf. Die Ansicht für zu Hause zeigt den Fisch vom Stick; pflegen und sterben (Tamagotchi) sind noch nicht gebaut.

## Mitwirken

Entwickler, Supporter und RFC-Mitschreibende nehmen über Issues, Vorschläge und Pull Requests Einfluss: [`mitwirken/README.md`](mitwirken/README.md) (sechs Sprachen).

Änderungen je Version: [`CHANGELOG.md`](CHANGELOG.md) (sechs Sprachen).

## Tests

```sh
npm ci                 # einmal: Playwright für die Browser-Tests
npm run test:unit      # JS (src/web) und Python (tests/python)
npm run test:e2e       # Browser-Tests (tests/e2e)
python3 .claude/skills/love-bln-world/skill_test.py
```

## Lizenz

Gemeinfrei (Public Domain, CC0 1.0), siehe [`LICENSE`](LICENSE). Ausnahme: die mitgelieferten Bibliotheken
`src/web/yuka.min.js` (Yuka) und `src/web/broadcast-channel.min.js` (broadcast-channel) stehen
unter der MIT-Lizenz ihrer Autoren.
