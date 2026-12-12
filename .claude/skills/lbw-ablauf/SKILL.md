---
name: lbw-ablauf
description: Verwenden, wenn in love-bln-world ein Paket beginnt oder endet - vor dem ersten Commit, vor Review, Push oder Pull Request nach develop, wenn etwas „schnell fertig bis zum Merge“ soll, wenn der RFC, eine Übersetzung, ein Handout oder die Riff-App geändert wurde und gefragt wird „was kommt jetzt?“ oder „welcher Skill gilt?“.
---

# Ablauf je Paket

Die Reihenfolge ist fest. Zeitdruck („bis morgen drin“) ändert keinen Schritt: der Pull Request liegt dann fertig
bereit, drin ist er erst nach Steffens Merge.

Checkliste zum Kopieren (in den Pull Request):

```
- [ ] 0 Zusammenhänge geprüft (Liste unten), je Punkt „passt“ oder „nachgezogen“ mit Datei
- [ ] 1 Geplant: superpowers:brainstorming, Spec docs/superpowers/specs/, bei mehr als einem Commit Plan docs/superpowers/plans/
- [ ] 2 Branch von develop (fix/…, feat/…, docs/…); develop und main nie direkt
- [ ] 3 Testgetrieben: Test rot, dann grün (npm run test:unit)
- [ ] 4 Sechs Sprachen nachgezogen, Rückübersetzung geprüft, Abweichungen beurteilt
- [ ] 5 Review: /code-review über den Branch, Funde behoben oder im PR begründet
- [ ] 6 npm run test:unit und npm run test:e2e grün auf dem letzten HEAD
- [ ] 7 Steffen gefragt, dann Push und gh pr create --base develop
- [ ] 8 references/stand.md fortgeschrieben; Merge macht nur Steffen
```

## 0. Zusammenhänge

Vor dem ersten Commit aufschreiben, was die Änderung berührt:

- **RFC** 0001/0002 und ihre fünf Übersetzungen
- **Diagramme** im RFC (Mermaid, Schichtenmodell `flowchart TB` mit `subgraph` je Schicht): ändert sich der Text, zieht das Diagramm in allen sechs Sprachen nach; nur was im Text steht, Offenes als „offen“ (Test `tests/python/test_diagramme.py`)
- **Handouts** `docs/handouts/` (Zielgruppen: `love-bln-world/references/zielgruppen.md`), **README**, **CHANGELOG**
- **Installationsanleitung** `docs/installation/` (sechs Sprachen), **iPad** `ipad/` (README, `VERSION`, `ANLEITUNG.md`)
- **Verzeichnis-Prototyp** `verzeichnis/` (`README.md` in sechs Sprachen, gleiche Befehle in allen; Ablauftests mit `VERZEICHNIS_ABLAUF=1`)
- **Skills**: Regel oder Begriff neu? Dann Skill und `evals/evals.json` nachziehen
- **Öffentliches Repo**: nichts aus `love-bln-world/references/dokumente.md`, Abschnitt „was nie hinein darf“

## 4. Sechs Sprachen

Deutsch ist maßgeblich. Ändert sich ein deutscher Text, ziehen alle fünf Übersetzungen im selben Pull Request
nach. Die Übersetzung schreibt das große Modell. Danach übersetzt ein lokales Modell jede Fassung zurück ins
Deutsche, und das große Modell beurteilt jede Abweichung im Sinn. Die Begriffe kommen aus dem Glossar in
`lbw-handout`, damit z. B. „Vertrauensvorschuss“ nicht zu „Vertrauensbasis“ wird.

```sh
python3 - <<'EOF'   # Rückübersetzung über die Ollama-API, nur 127.0.0.1
import json, urllib.request
text = open("docs/rfc/0001-love-bln-world.en.md", encoding="utf-8").read()
req = urllib.request.Request("http://127.0.0.1:11434/api/generate", headers={"Content-Type": "application/json"},
    data=json.dumps({"model": "translategemma:12b", "stream": False,
                     "prompt": "Translate to German. Output only the translation:\n" + text}).encode())
print(json.load(urllib.request.urlopen(req, timeout=600))["response"])
EOF
```

Lokale Modelle prüfen nur, sie schreiben keine Texte. Ist Ollama nicht erreichbar, steht das im Pull Request.

## 5.–7. Review, Läufe, Pull Request

- `/code-review` über den Branch; Funde in einem Commit „Review-Funde“ beheben oder im PR begründen.
- Beide Läufe grün auf genau dem HEAD, der gepusht wird. Browser-Tests vorher einmal `npm ci`.
- Push und Pull Request erst nach Steffens „ja“. Der PR nennt: Zusammenhänge, Testergebnis, Review, Übersetzungen
  mit Rückübersetzung, offene Punkte.

## Entscheidungen sofort nachziehen

Entscheidet Steffen etwas, auch mitten im Gespräch oder Brainstorming, wird es sofort in den Skills festgehalten,
nicht erst im RFC: nach `superpowers:writing-skills` (Baseline, Änderung, `tests/python/test_skills.py`, Evals).
Was noch nicht im RFC steht, heißt im Skill „entschieden (Steffen, Datum), noch nicht im RFC“. Danach sagen, welche
Dokumente (RFC, Übersetzungen, Handouts) dadurch veraltet sind, und fragen, ob sie jetzt nachgezogen werden.

## Gegenprüfen

Vor dem Vorlegen jeder Lösung: Wie würde der CCC das lösen? Wie würde Anthropic das lösen? (Skill `love-bln-world`,
Arbeitsweise.)

## Welcher Skill gilt

| Thema | Skill |
|---|---|
| Projektwissen, Regelwerk, Vertrauen, Partner, Stand | `love-bln-world` |
| Riff starten, installieren, im Club aufbauen | `riff-app` |
| Handout oder Erklärung für eine Zielgruppe | `lbw-handout` |
| Neues planen | `superpowers:brainstorming`, dann `superpowers:writing-plans` |
| Code | `superpowers:test-driven-development` |
| Skill ändern | `superpowers:writing-skills`; Test `tests/python/test_skills.py` |
