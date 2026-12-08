---
name: love-bln-world
description: Projektwissen für love-bln-world (Clownfisch-Regelwerk, RFC, Partner, Dokumente). Use for any work on this repository - rules, six-language docs, partner wording, workflow.
---

# love-bln-world

Awareness, Vielfalt und Liebe für Clownfische: eine weltweite Tanz- und Friedenskultur, die in den Berliner Clubs beginnt.
Initiatoren: Steffen Lohbrandt und Thomas Weisheit. Arbeitssprache mit den Initiatoren: Deutsch.

Für Start, Panorama, Zuhause-Sicht und Installation der Riff-App gilt der App-Skill unter `.claude/skills/`.
Dieser Skill beschreibt nur das Projekt selbst und wiederholt die App-Bedienung nicht.

## Arbeitsweise

- Zuerst `superpowers:using-superpowers`, bei allem Neuen `superpowers:brainstorming`, für Code `superpowers:test-driven-development`.
- Modelle nach Fähigkeit einsetzen: leichte Teilaufgaben an kleinere Modelle, anspruchsvolle an stärkere.
- Terminal-Aufgaben auf Steffens Mac über Desktop Commander erledigen.
- Websuche mit Perplexity gibt es nur lokal auf dem Mac, nicht in der Cloud.
- Steffen reviewt und merged Pull Requests selbst. Nicht selbst mergen.

## Kategorien

Dieser Skill bleibt schlank: hier steht nur der Einstieg, die Details liegen je Kategorie in einer eigenen Datei. Lies nur die Datei, die die Aufgabe braucht.

| Kategorie | Datei | Wann lesen |
|---|---|---|
| Konzept und Regelwerk | `references/konzept.md` | Clownfische, Fische, Regeln 1–10 |
| Dokumente, Repo und Post | `references/dokumente.md` | RFC und Docs schreiben, was nie ins öffentliche Repo darf, Anschreiben |
| Partner und Supporter | `references/partner.md` | Rollen, Status und Ton gegenüber Partnern |
| Stand | `references/stand.md` | was zuletzt passiert ist; nach jeder Änderung fortschreiben |

## Grundsatz: schlank halten

RFC und Skills enthalten nur das Nötigste. Details kommen in Unterdateien und werden verlinkt: Statements unter `docs/supporters/`, Skill-Wissen unter `references/`. Neue Kategorie = neue Datei plus eine Zeile in der Tabelle oben.

`python3 .claude/skills/love-bln-world/skill_test.py` prüft Form, Kategorien und private Daten in allen Dateien dieses Skills.
