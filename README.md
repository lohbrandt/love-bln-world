# love-bln-world

Ein Clownfisch-Riff aus Zeichen, das zur Musik im Raum tanzt – und eine **Fisch-Börse** für den Club:
Gäste fangen mit dem Kescher einen Fisch, nehmen ihn auf einem USB-Stick mit nach Hause und bringen ihn
wieder mit. Kein Fisch gleicht dem anderen, Merkmale vererben sich, die Fische haben zufällige Namen ohne
Geschlecht und ohne Rolle. Keine Konten, kein Internet, keine Daten über Gäste.

Ziel: das Nachtleben und den Gedanken hinter Social Media frei und divers gestalten und mit Liebe füllen.

Von mi (@lohbrandt), gebaut mit Claude Code.

## Starten (Mac)

```sh
ipad/panorama            # startet den kleinen Webserver und öffnet das Panorama
```

Je Monitor ein Browserfenster, dann „Antippen zum Starten“. Einzelbild: `http://localhost:8010/index.html`.
`?boerse` läuft zehnmal so schnell (zum Vorführen), `?boerse=0` schaltet die Börse aus.

| Taste | |
|---|---|
| `R` | Register: wer lebt, wer geboren wurde, wer fort ist |
| `Shift`+`H` | Kescher: Klick fängt einen Fisch (höchstens zwei je Stick) |
| `B` | einen Fisch vom Stick zurückbringen (höchstens einer) |
| `D` | Demo-Musik statt Mikrofon |
| `H` | Hilfe |

Gefangene Fische liegen als Dateien in `ipad/boerse-demo/`; ein anderer Ordner (USB-Stick):
`PANORAMA_BOERSE=/Volumes/STICK ipad/panorama`.

Alles Weitere steht in [`ipad/riff-web/ANLEITUNG.md`](ipad/riff-web/ANLEITUNG.md). Dort ist auch die
Fassung für das iPad beschrieben; das Skript dafür (`ipad/ipad`) liegt nicht in diesem Repository.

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

Stand: erster Entwurf. Das Programm für zu Hause (der Fisch auf dem Stick lebt weiter) ist noch nicht gebaut.

## Tests

```sh
node --test ipad/riff-web/*.test.js
python3 ipad/panorama_server_test.py
python3 .claude/skills/love-bln-world/skill_test.py
```

## Lizenz

Gemeinfrei (Public Domain, CC0 1.0), siehe [`LICENSE`](LICENSE). Ausnahme: die mitgelieferten Bibliotheken
`ipad/riff-web/yuka.min.js` (Yuka) und `ipad/riff-web/broadcast-channel.min.js` (broadcast-channel) stehen
unter der MIT-Lizenz ihrer Autoren.
