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

## Konzept

- Jede Person darf ein Clownfisch sein. Ein Clownfisch besitzt höchstens 2 Fische; diese beiden sind untereinander nicht fruchtbar. Lebensdauer eines Fischs: derzeit 1 Jahr.
- Fische vermehren sich nur in teilnehmenden Clubs (Club, Clubkommission, Region). Später soll das auf einer Blockchain von Clubcommission und CCC laufen.
- Die Gesamtzahl der Fische begrenzt der CCC, gleich verteilt auf alle Länder.
- Die Optik des Riffs legen Club, Clubkommission und Land fest. Begleitfiguren und Seesterne vermehren sich nicht.

## Regelwerk

| Regeln | Wer legt fest | Inhalt |
|---|---|---|
| 1–3 | weltweit | 1 Es gibt Wasser. 2 Alle Clownfische helfen sich untereinander. 3 Alle Clownfische respektieren sich untereinander. |
| 4–6 | Region (hier: Stadt Berlin) | offen |
| 7–9 | Clubkommission (hier: Clubcommission Berlin) | offen |
| 10 (optional) | der Club | schützt Clownfische davor, zur für sie falschen Veranstaltung zu gehen, etwa durch Angabe der geschlechtlichen Ausrichtung oder angebotener Praktiken |

Maßgeblich ist der RFC: `docs/rfc/0001-love-bln-world.md`.

## Dokumente

- RFC und Docs immer in sechs Sprachen: Deutsch (maßgeblich), Englisch, Französisch, Spanisch, Chinesisch, Russisch.
- Ablage: `docs/rfc/<nr>-<name>.md` für Deutsch, daneben `.en.md`, `.fr.md`, `.es.md`, `.zh.md`, `.ru.md`. Unter dem Titel eine Sprachleiste und der Hinweis, dass im Zweifel die deutsche Fassung gilt.
- Ändert sich die deutsche Fassung, alle fünf Übersetzungen im selben Pull Request nachziehen.

## Öffentliches Repository: was nie hinein darf

Das Repository ist öffentlich. Deshalb gilt in jeder Datei, auch in Commits und Pull Requests:

- keine Beträge, keine Bankdaten, keine Telefonnummern;
- keine privaten Personen und keine privaten Mailadressen; nur öffentliche, institutionelle Adressen;
- die Veranstaltung, die den Anlass gab, sowie Veranstalter und Ticketanbieter nicht nennen. Das gehört nur in das persönliche Anschreiben an den Club;
- Partner nur "unter Vorbehalt der Zustimmung" und mit Status nennen; lehnt ein Partner ab, wird er gestrichen.

`python3 .claude/skills/love-bln-world/skill_test.py` prüft diesen Skill auf die häufigsten Fehler (Form, Beträge, Bankdaten, Telefonnummern, Mailadressen).

## Partner und Rollen

| Partner | Rolle | Status |
|---|---|---|
| Land Berlin | unterstützt die Berliner Clubs | angeschrieben (post@kultur.berlin.de) |
| Clubcommission Berlin | sorgt für Vergleichbarkeit und Transparenz der Regeln zwischen den Clubs | angeschrieben (info@clubcommission.de) |
| Chaos Computer Club | das "Brain": Software, Security, Blockchain, Anonymisierung | per Brief angeschrieben |
| Anthropic | Bitte, Angst vor KI abzubauen | angefragt, keine Zustimmung |
| FitzRoy, Berlin | Club | Supporter |
| Rave The Planet | Tanz- und Friedenskultur | angefragt |

Hinweise zum Ton:

- CCC: sehr kritisch und technisch versiert. Bescheiden und ehrlich schreiben, alles Technische prüfbar, keine Buzzwords.
- Anthropic: nur sachlich nennen. Keine Logos, keine angedeutete Partnerschaft, kein Sponsoring.

## Ausgehende Post

Anschreiben verschickt Steffen selbst von seiner eigenen Adresse. Jede Mail und jeder Brief wird ihm vorher zur Freigabe gezeigt.

## Stand (fortschreiben)

Neue Einträge oben, mit Datum.

- 2026-12-08: Alle Anschreiben sind raus (Land Berlin, Clubcommission, FitzRoy, Anthropic, Rave The Planet; CCC per Brief). RFC 0001 ist sechssprachig gemergt. Jetzt Antworten abwarten und den Status im RFC nachtragen.
