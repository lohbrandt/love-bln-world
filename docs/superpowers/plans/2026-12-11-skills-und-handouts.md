# Skills und Handouts – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Projekt-Skills schärfen (zwei neu, zwei geschärft, alle mit Evals) und fünf deutsche Ein-Seiten-Handouts mit Druckgenerator bauen; Vertrauen als Kern in Skill und RFC 0001.

**Architecture:** Skills unter `.claude/skills/<name>/` (SKILL.md, `evals/evals.json`), ein gemeinsamer Test `tests/python/test_skills.py` für alle Skills. Handouts als Markdown in `docs/handouts/`, `src/handout.py` (stdlib) macht daraus druckbare HTML-Seiten.

**Tech Stack:** Markdown, Python 3 stdlib (`unittest`, `html`, `re`, `pathlib`), Ollama-API auf 127.0.0.1 nur zum Prüfen.

**Spec:** `docs/superpowers/specs/2026-12-11-skills-und-handouts-design.md`

## Global Constraints

- Python nur Standardbibliothek; im Browser nichts aus dem Netz (kein externes CSS, keine Fonts, kein JS).
- Öffentliches Repo: keine Beträge, Bankdaten, Telefonnummern, privaten Personen/Mails, keine Anlass-Veranstaltung.
- Deutsch maßgeblich; RFC-Änderung in allen sechs Sprachen im selben PR.
- Skill-`description` nur Auslöser („Verwenden, wenn …“/„Use when …“), max. 1024 Zeichen, keine `<>`.
- Kernsatz Vertrauen nur nach Steffens Worten (Spec, Abschnitt „Kern“); kein Mechanismus erfinden.
- Handout: eine A4-Seite, höchstens 300 Wörter, erste Überschrift nach dem Titel ist „Unsere Bitte“.
- Kein Push, kein PR ohne Steffens Ja. Steffen merged.

## Review Focus

1. Handout-Markdown mit `<script>` oder `&` im Text → Druckseite zeigt es als Text (Test `test_text_wird_escaped`, Task 4).
2. Handout ohne Sprachleiste/ohne Titel → Generator bricht mit klarer Meldung ab statt leerer Seite (Test `test_ohne_titel_fehler`, Task 4).
3. Handout länger als 300 Wörter → Test rot (`test_handouts_kurz`, Task 5).
4. Neuer Skill ohne `evals/evals.json` oder mit Eval ohne `zustaendig` bei `should_trigger: false` → Test rot (Task 1).
5. Private Daten in neuen Skills/Handouts → Test rot (bestehende Muster aus `skill_test.py`, auf alle Skills und `docs/handouts/` ausgeweitet, Task 1 und 5).

---

### Task 1: Gemeinsamer Skill-Test

**Files:** Create `tests/python/test_skills.py`

**Interfaces:** Produces: `SKILLS = sorted(p.parent for p in Path(".claude/skills").glob("*/SKILL.md"))`; Muster `PRIVAT_MUSTER` (IBAN, Beträge, Telefon, Mail-Whitelist wie `skill_test.py`).

- [ ] Test `test_jeder_skill_hat_frontmatter`: `name` == Ordnername, `description` 1–1024 Zeichen, ohne `<>`.
- [ ] Test `test_jeder_skill_hat_evals`: `evals/evals.json` mit `skill` == Ordnername, `trigger_evals` ≥ 6, mind. 3 `should_trigger: true` und 3 `false`, jeder `false`-Eintrag hat `zustaendig`.
- [ ] Test `test_skill_rumpf_knapp`: Rumpf von SKILL.md < 120 Zeilen.
- [ ] Test `test_keine_privaten_daten`: alle `*.md` unter `.claude/skills/`.
- [ ] Lauf: `python3 -m unittest tests.python.test_skills` → FAIL (Evals fehlen).
- [ ] Commit mit den Evals aus Task 2–3 zusammen (erst dann grün).

### Task 2: `love-bln-world` und `riff-app` schärfen

**Files:** Modify `.claude/skills/love-bln-world/SKILL.md`, `references/konzept.md`, `skill_test.py` (`REFERENZEN` + `zielgruppen.md`); Create `references/zielgruppen.md`, `.claude/skills/love-bln-world/evals/evals.json`; Modify `.claude/skills/riff-app/SKILL.md`; Create `.claude/skills/riff-app/evals/evals.json`.

- [ ] `konzept.md`: Abschnitt `## Vertrauen` mit Kern (Spec) und „offen, nicht erfinden“-Liste.
- [ ] `zielgruppen.md`: Tabelle der fünf Zielgruppen aus der Spec (Bitte, Aufwand, Sorge, Ton).
- [ ] Descriptions nur Auslöser; `riff-app` bekommt Abschnitt „Für Club-Technik“ (Aufbau in Minuten, Hardware).
- [ ] Lauf: `python3 .claude/skills/love-bln-world/skill_test.py` und `python3 -m unittest tests.python.test_skills` → PASS für diese beiden.

### Task 3: Neue Skills `lbw-ablauf` und `lbw-handout`

**Files:** Create `.claude/skills/lbw-ablauf/SKILL.md`, `evals/evals.json`; `.claude/skills/lbw-handout/SKILL.md`, `evals/evals.json`.

- [ ] `lbw-ablauf`: Schritte 0–8 aus der Spec, Checkliste, Zuständigkeitstabelle; betont die Baseline-Lücken: `/code-review`, Rückübersetzung, Zusammenhänge (Handouts, INSTALLATION, README, `ipad/`), Push/PR erst nach Ja.
- [ ] `lbw-handout`: Aufbau (Bitte → Aufwand → Nutzen → Vertrauen → Was sich nicht ändert → Mitmachen), Einfache Sprache, ≤ 300 Wörter, nur belegte Zusagen mit Quelle (RFC 0002), Glossar, Prüfung über Ollama-API, Generator-Aufruf.
- [ ] Prüfen: frischer Subagent mit Skill bekommt die Baseline-Szenarien (siehe `$CLAUDE_JOB_DIR/tmp/baseline/notizen.md`) und schließt die Lücken.
- [ ] Lauf `python3 -m unittest tests.python.test_skills` → PASS.

### Task 4: Handout-Generator

**Files:** Create `src/handout.py`, `tests/python/test_handout.py`; Modify `.gitignore` (`docs/handouts/druck/`).

**Interfaces:** `zu_html(markdown: str, sprache: str) -> str`; `main(argv: list[str]) -> int` (`python3 src/handout.py [DATEI.md ...]`, ohne Argumente alle `docs/handouts/*.md` → `docs/handouts/druck/<name>.html`).

- [ ] Tests: `test_titel_und_ueberschriften` (`#`→`<h1>`, `##`→`<h2>`), `test_listen_und_fett`, `test_tabelle`, `test_text_wird_escaped` (`<script>` erscheint als `&lt;script&gt;`), `test_ohne_titel_fehler` (`ValueError`), `test_kein_netz` (kein `http` in `<link`/`<script`), `test_a4_druck` (`@page { size: A4`), `test_lang_attribut`.
- [ ] Lauf → FAIL, dann Implementierung (Teilmenge Markdown: Überschriften, Absätze, Listen, `**fett**`, `*kursiv*`, `` `code` ``, Links, Tabellen), Lauf → PASS.

### Task 5: Vertrauen im RFC und fünf deutsche Handouts

**Files:** Modify `docs/rfc/0001-love-bln-world*.md` (6); Create `docs/handouts/{clubs-tuer,clownfische,club-technik,entwicklung,clubcommission-land}.md`, `docs/handouts/README.md`; Test `tests/python/test_handouts.py`.

- [ ] Test `test_handouts_kurz` (≤ 300 Wörter), `test_aufbau` (erste `##` = „Unsere Bitte“, enthält „Vertrauen“ und „letzte Wort“), `test_keine_privaten_daten`.
- [ ] RFC 0001 Abschnitt „Vertrauen“ (DE, dann fünf Übersetzungen; Rückübersetzung mit `translategemma:12b`).
- [ ] Handouts nach `lbw-handout`; Lesbarkeitsprüfung mit lokalem Modell.
- [ ] `npm run test:unit` und `npm run test:e2e` grün; `stand.md` fortschreiben.
