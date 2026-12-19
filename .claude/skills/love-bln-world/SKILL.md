---
name: love-bln-world
description: Verwenden, wenn es in love-bln-world um Clownfische, Fische, das Regelwerk (Regeln 1–10), Vertrauen, Vertrauensvorschuss, Vertrauenskapital, Sperre, CF-Währung, Blockchain oder Verzeichnis, den Inhalt des RFC, Zielgruppen, Partner und Supporter, Anschreiben, was ins öffentliche Repo darf oder den aktuellen Stand geht. Use for project knowledge - rules, trust, audiences, partners, public-repo limits.
---

# love-bln-world

Awareness, Vielfalt und Liebe für Clownfische: eine weltweite Tanz- und Friedenskultur, die in den Berliner Clubs beginnt.
Initiatoren: Steffen Lohbrandt und Thomas Weisheit. Arbeitssprache mit den Initiatoren: Deutsch.

Weitere Skills: `riff-app` (Riff starten, installieren), `lbw-ablauf` (Schritte je Paket bis zum Pull Request),
`lbw-handout` (Handouts für Zielgruppen).
Dieser Skill beschreibt nur das Projekt selbst und wiederholt die App-Bedienung nicht.

## Arbeitsweise

- Zuerst `superpowers:using-superpowers`, bei allem Neuen `superpowers:brainstorming`, für Code `superpowers:test-driven-development`.
- Modelle nach Fähigkeit einsetzen: Fachtexte, Regeln, Handouts und Übersetzungen schreibt das große Modell; kleinere
  Modelle und lokale Ollama-Modelle nur für Mechanisches und zum Prüfen (Rückübersetzung, Lesbarkeit).
- Terminal-Aufgaben auf Steffens Mac über Desktop Commander erledigen.
- Websuche mit Perplexity gibt es nur lokal auf dem Mac, nicht in der Cloud.
- Steffen reviewt und merged Pull Requests selbst. Nicht selbst mergen.
- Jede Lösung zweimal gegenprüfen, bevor sie vorgelegt wird: **Wie würde der CCC das lösen?** (datensparsam,
  offen prüfbar, keine zentrale Macht, keine Buzzwords, Grenzen ehrlich.) **Wie würde Anthropic das lösen?**
  (hilfreich, ehrlich, sicher, Risiken für Menschen zuerst.) Die Antwort kurz mit vorlegen. Anthropic dabei nur
  sachlich nennen, nie als Partner.
- Nach jeder Entscheidung von Steffen die Skills nachziehen (Skill `lbw-ablauf`, Abschnitt „Entscheidungen“).

## Kategorien

Dieser Skill bleibt schlank: hier steht nur der Einstieg, die Details liegen je Kategorie in einer eigenen Datei. Lies nur die Datei, die die Aufgabe braucht.

| Kategorie | Datei | Wann lesen |
|---|---|---|
| Konzept und Regelwerk | `references/konzept.md` | Clownfische, Fische, Vertrauen (Kern), Regeln 1–10 |
| Zielgruppen | `references/zielgruppen.md` | wen wir worum bitten, Aufwand, Sorgen, Ton; vor Handout oder Anschreiben |
| Dokumente, Repo und Post | `references/dokumente.md` | RFC und Docs schreiben, was nie ins öffentliche Repo darf, Anschreiben |
| Partner und Supporter | `references/partner.md` | Rollen, Status und Ton gegenüber Partnern |
| Stand | `references/stand.md` | was zuletzt passiert ist; nach jeder Änderung fortschreiben |

## Grundsatz: schlank halten

RFC und Skills enthalten nur das Nötigste. Details kommen in Unterdateien und werden verlinkt: Statements unter `docs/supporters/`, Skill-Wissen unter `references/`. Neue Kategorie = neue Datei plus eine Zeile in der Tabelle oben.

`python3 .claude/skills/love-bln-world/skill_test.py` prüft Form, Kategorien und private Daten in allen Dateien dieses Skills.
