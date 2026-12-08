# Dokumente, öffentliches Repository und Post

## Dokumente

- RFC und Docs immer in sechs Sprachen: Deutsch (maßgeblich), Englisch, Französisch, Spanisch, Chinesisch, Russisch.
- Ablage: `docs/rfc/<nr>-<name>.md` für Deutsch, daneben `.en.md`, `.fr.md`, `.es.md`, `.zh.md`, `.ru.md`. Unter dem Titel eine Sprachleiste und der Hinweis, dass im Zweifel die deutsche Fassung gilt.
- Ändert sich die deutsche Fassung, alle fünf Übersetzungen im selben Pull Request nachziehen.
- Schlank halten: Im RFC stehen nur Name, Rolle und Status. Längere Texte wie Statements von Supportern liegen in eigenen Dateien (`docs/supporters/<name>.<lang>.md`, sechssprachig) und werden aus dem RFC verlinkt. Abschnitte kurz und gut referenzierbar halten (RFC-Style-Guide).

## Öffentliches Repository: was nie hinein darf

Das Repository ist öffentlich. Deshalb gilt in jeder Datei, auch in Commits und Pull Requests:

- keine Beträge, keine Bankdaten, keine Telefonnummern;
- keine privaten Personen und keine privaten Mailadressen; nur öffentliche, institutionelle Adressen;
- die Veranstaltung, die den Anlass gab, sowie Veranstalter und Ticketanbieter nicht nennen. Das gehört nur in das persönliche Anschreiben an den Club;
- Partner nur "unter Vorbehalt der Zustimmung" und mit Status nennen; lehnt ein Partner ab, wird er gestrichen.

`python3 .claude/skills/love-bln-world/skill_test.py` prüft diesen Skill auf die häufigsten Fehler (Form, Beträge, Bankdaten, Telefonnummern, Mailadressen).

## Ausgehende Post

Anschreiben verschickt Steffen selbst von seiner eigenen Adresse. Jede Mail und jeder Brief wird ihm vorher zur Freigabe gezeigt.

## Mitwirken

- Entwickler, Supporter und RFC-Mitschreibende nehmen über `mitwirken/` Einfluss: Feedback- und Vorschlags-Issues, Vorschläge als Datei nach `mitwirken/vorschlaege/VORLAGE.md`, Pull Requests nach `develop`. Spielregeln in `mitwirken/README.md` (sechs Sprachen).
