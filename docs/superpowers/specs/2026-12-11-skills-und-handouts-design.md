# Skills schärfen und Handouts für fünf Zielgruppen

Stand: 2026-12-11. Entwurf zur Freigabe durch Steffen. Branch `docs/skills-und-handouts`.

## Warum

- Menschen haben kritisiert, dass das Kernprinzip **Vertrauen** nicht klar rüberkommt. Das Wort steht bisher in
  keinem Dokument (RFC 0001, RFC 0002, README).
- Partner antworten immer wieder „keine Kapazitäten“. Gebraucht werden **zielgruppenspezifische, menschenlesbare
  Handouts**, die zeigen, wie wenig Aufwand es kostet und was es bringt.
- Die Projekt-Skills sollen dafür geschärft werden, nach dem Vorbild von `inso-ablauf` (feste Schritte,
  Zuständigkeitstabelle, Trigger-Evals), damit Claude die Handouts und jede weitere Arbeit verlässlich gleich macht.
- Reihenfolge (Steffen): erst die Skills, dann die Docs in sechs Sprachen, für Mensch und Maschine.

## Kern: Vertrauen (Steffens Worte, Grundlage für alles)

> Aktuell setzen die Bouncer an den Türen der Clubs um, was sie für die Meinung der Veranstaltung, des Clubs, der
> Clubkommission und der Stadt Berlin halten. Hier gilt es, einen allgemeinen Vertrauensvorschuss zu erarbeiten –
> nicht um die Bouncer zu übergehen, lediglich um Objektivität für Menschen zu ermöglichen, die nicht ganz ins
> verstandene Bild passen. Vertrauen kann verspielt werden und muss dann umso härter durch die Clownfische wieder
> erarbeitet, erbeten, angefragt werden.

Daraus folgt für alle Texte:

1. Der Vertrauensvorschuss ist **allgemein**: er gilt Clownfischen als Gruppe, die sich auf das Regelwerk
   (Regeln 1–3) einlassen.
2. **Die Tür behält das letzte Wort.** Bouncer werden nicht übergangen; das Projekt gibt ihnen ein Stück
   Objektivität für Menschen, die nicht ins erwartete Bild passen.
3. Vertrauen **kann verspielt werden** und muss dann vom Clownfisch selbst wieder erarbeitet, erbeten, angefragt
   werden.

**Nicht festgelegt, darum nicht erfinden:** wie der Vorschuss an der Tür sichtbar wird, wer feststellt, dass er
verspielt ist, und wie das Wiedererarbeiten abläuft. Handouts sagen das ehrlich („wird gemeinsam mit Clubs und
Clubcommission festgelegt“). Was der Club an Aufwand hat, steht nur so konkret da, wie es belegt ist (Riff-App:
Rechner, Bildschirm, USB-Platz; Tür: nichts Neues zu bedienen, Stand heute).

## Ziele

- Zwei neue Projekt-Skills, zwei geschärfte, jeder mit Trigger-Evals und Test.
- Fünf Handouts, je eine Seite, sechssprachig, als Markdown (maschinenlesbar) und als druckbare Seite.
- Vertrauen als Abschnitt in `konzept.md` (Skill) und – nach Steffens Entscheidung, siehe unten – im RFC.

## Nicht-Ziele

- Kein Mechanismus für Vertrauen (Anzeige an der Tür, Entzug, Rückkehr) im Code oder als Regel.
- Keine Änderungen an der Riff-App außer dem Handout-Generator.
- Kein Versand: Steffen verteilt die Handouts selbst.

## Anti-Ziele (wäre ein Misserfolg, auch wenn es technisch läuft)

- Ein Handout liest sich so, als würden Bouncer ersetzt oder kontrolliert.
- Ein Handout verspricht Technik oder Aufwand, die es nicht gibt.
- Ein Handout ist länger als eine Seite oder beginnt mit Hintergrund statt mit Bitte, Aufwand und Nutzen.
- Übersetzungen weichen im Sinn ab (z. B. „Vertrauensvorschuss“ wird zu „Vertrauensbasis“; so geschehen beim
  Probelauf mit `translategemma:4b`, darum Glossar).

## Randbedingungen

- Öffentliches Repo: Regeln aus `references/dokumente.md` (keine Beträge, privaten Personen/Adressen, Anlass-
  Veranstaltung; Partner nur „unter Vorbehalt der Zustimmung“).
- Sechs Sprachen, Deutsch maßgeblich; Sprachleiste und Hinweis unter dem Titel.
- Python nur Standardbibliothek; im Browser nichts aus dem Netz. Daten werden escaped.
- Testgetrieben; vor dem PR `npm run test:unit` und `npm run test:e2e`. PR nach `develop`, Steffen merged.
- Suchanfragen an fremde Dienste nur generisch, ohne Namen und Partnerstatus.

## Ansatz (gewählt: A und A)

**Skills.** A (gewählt): zwei neue Skills plus Schärfen der bestehenden. B (verworfen): alles als
`references/`-Dateien in `love-bln-world` – schlanker, aber der Ablauf würde nicht zu Beginn eines Pakets
angeboten.

**Handouts.** A (gewählt): Markdown-Quelle plus druckbare A4-Seite aus einem kleinen stdlib-Generator.
B (verworfen): nur Markdown – kein Blatt, das man Bouncern in die Hand gibt.

## Teile

### 1. Skill `lbw-ablauf` (neu)

Feste Schritte je Paket in diesem Repo, nur mit dem, was es hier gibt:
0 Zusammenhänge (RFC, sechs Sprachen, Handouts, Installationsanleitung, iPad, Stand) · 1 Planen (brainstorming,
Spec unter `docs/superpowers/specs/`, Plan unter `docs/superpowers/plans/`) · 2 Branch von `develop` ·
3 TDD (`npm run test:unit`) · 4 Sechs Sprachen nachziehen, Rückübersetzungs-Prüfung · 5 Review (`/code-review`,
lokales Modell als Zweitprüfer) · 6 `npm run test:e2e` · 7 Push und PR nach `develop` (nach Ja) ·
8 `stand.md` fortschreiben, Steffen merged.
Dazu: Checkliste zum Kopieren, Zuständigkeitstabelle (welcher Skill für welches Thema), Modelle nach Fähigkeit
(großes Modell schreibt Fachtexte, lokale Modelle prüfen nur). Kein Jira, Alembic, Gate.

### 2. Skill `lbw-handout` (neu)

Wie ein Handout entsteht: Aufbau (BLUF: Bitte, Aufwand, Nutzen zuerst; dann Vertrauen in drei Sätzen; „was sich
nicht ändert“; ein Kontakt-/Mitmach-Weg; Link auf RFC), Sprache (Einfache Sprache: ein Gedanke pro Satz, etwa
15 Wörter, aktiv, Handelnde nennen), genau ein Zweck pro Blatt (Diátaxis: How-to; Hintergrund nur als Link),
Glossar mit festen Begriffen in sechs Sprachen, Prüfung (Rückübersetzung durch lokales Modell, Abweichungen vom
großen Modell beurteilt), Generator-Aufruf, was nie hinein darf.

### 3. Geschärfte Skills

- `love-bln-world`: Abschnitt „Vertrauen“ in `references/konzept.md` (Steffens Kern, wörtlich), neue Kategorie
  `references/zielgruppen.md` (fünf Zielgruppen, ihre Sorge, ihr Aufwand, Ton), Tabelle und `skill_test.py`
  nachgezogen. Description auf reine Auslöser.
- `riff-app`: Description auf Auslöser; Abschnitt für Club-Technik (Aufbau in Minuten, was gebraucht wird).
- Alle vier Skills: `evals/evals.json` (auslösen ja/nein, mit zuständigem Skill), geprüft von einem Test unter
  `tests/python/` oder `skill_test.py`.
- Vorgehen nach `superpowers:writing-skills`: je Skill erst Baseline ohne Skill (Subagent), dann Skill, dann
  erneut. Zeigt die Baseline keinen Fehler, wird das gemeldet statt geschrieben.

### 4. Handouts (danach)

`docs/handouts/<zielgruppe>.<sprache>.md` für `clubs-tuer` (zuerst), `clownfische`, `club-technik`,
`entwicklung`, `clubcommission-land`. Generator `src/handout.py` (stdlib, TDD in `tests/python/`) macht
`docs/handouts/druck/<zielgruppe>.<sprache>.html` mit Druck-CSS für eine A4-Seite; Text wird escaped.

Reihenfolge je Handout: deutsch schreiben → Steffen gibt frei → fünf Übersetzungen → Rückübersetzung mit
`translategemma` → Abweichungen beurteilt → Druckseite.

### Die Bitte je Zielgruppe (Vorschlag, von Steffen zu prüfen)

| Zielgruppe | Datei | Bitte | Aufwand (belegt) |
|---|---|---|---|
| Clubs und Tür | `clubs-tuer` | dem Regelwerk zustimmen, optional eine Regel 10 veröffentlichen | an der Tür nichts Neues zu bedienen; Regel 10 = ein paar Sätze |
| Clownfische | `clownfische` | sich auf Regeln 1–3 einlassen; Vertrauen halten | Fisch mitnehmen ist freiwillig; keine Daten zur Person |
| Club-Technik | `club-technik` | einen Pilotabend mit dem Riff (Panorama) aufbauen | Rechner mit Python 3, Bildschirm(e), USB-Platz; Start mit einem Befehl |
| Entwicklung und CCC | `entwicklung` | prüfen und mitbauen (Sicherheit, Anonymisierung, Signaturen) | Repo lesen, Issue oder PR; ehrliche Grenzen aus RFC 0002 |
| Clubcommission und Land | `clubcommission-land` | Regeln 4–9 mitgestalten und das Regelwerk mittragen | Regeln 4–6 bzw. 7–9 als Text; keine Technik, keine Kosten genannt |

Mitmach-Weg auf jedem Blatt: „die Person, die euch das Blatt gab“ und `github.com/lohbrandt/love-bln-world`
(Issues, `mitwirken/`). Keine Mail, keine Nummer.

### Aufteilung

- PR 1 (Branch `docs/skills-und-handouts`): Skills, Vertrauen in `konzept.md` und als Abschnitt in RFC 0001
  (sechssprachig), Handout-Generator, fünf deutsche Handouts.
- Danach, nach Steffens Freigabe der deutschen Fassungen: Übersetzungen (eigener Commit bzw. PR).
- Druck-HTML wird bei Bedarf erzeugt (`python3 src/handout.py`), nicht eingecheckt (`docs/handouts/druck/` in
  `.gitignore`); so kann sie nie von der Quelle abweichen.

## Quellen (Recherche 2026-12-11)

- Diátaxis: https://diataxis.fr/start-here/
- Plain Language: https://digital.gov/guides/plain-language/principles/short-simple ; Leichte Sprache:
  https://www.netzwerk-leichte-sprache.de/
- BLUF / umgekehrte Pyramide: https://www.nngroup.com/articles/inverted-pyramid/
- Tür und Awareness: Clubcommission Awareness-Material, BUG e.V. „Du nicht“, LADS Berlin (Links im Skill)
- Vertrauen zurückgewinnen: Restorative Justice (https://justice.gc.ca/eng/rp-pr/cj-jp/victim/rest.html),
  Trust-Repair-Forschung (Dirks, Kim, Ferrin)
- Rückübersetzung: https://ccsg.isr.umich.edu/chapters/translation/harmonization/

## Entscheidungen (Empfehlung umgesetzt, Steffen kann widersprechen)

1. **RFC:** RFC 0001 bekommt einen Abschnitt „Vertrauen“, sechssprachig, im selben PR (er ist maßgeblich).
2. **Freigabe vor Übersetzung:** Die deutschen Handouts kommen zuerst; übersetzt wird nach Steffens Freigabe.
3. **Bitte je Zielgruppe:** Vorschlag in der Tabelle oben.

## Meine Entscheidungen (zum Prüfen)

- Skill-Namen mit Präfix `lbw-`.
- Lokale Modelle: `translategemma:12b` für Rückübersetzung (4b getestet, verschob einen Begriff),
  `qwen3.8:27b` für Lesbarkeitsprüfung. Aufruf über die Ollama-API auf `127.0.0.1` (das `ollama run` über
  Desktop Commander hing ohne Ausgabe).
- Perplexity antwortete mit „401 Invalid API key“; Recherche lief über WebSearch.
- `/skill-doctor` ist ein Bericht von Claude Code (Kontextkosten und Nutzung je Skill der letzten 7 Tage), den du
  selbst tippst; er prüft keine Inhalte. Die Evals folgen dem Format von `inso-ablauf` (`evals/evals.json`, wie das
  Plugin skill-creator); `claude plugin eval` nutzt ein anderes Format und nur für Plugins, darum nicht.

## Dem Bauenden überlassen

Gestaltung der Druckseite, genaue Glossar-Begriffe pro Sprache (Vorschlag, von Steffen geprüft), Wortlaut der
Eval-Prompts.
