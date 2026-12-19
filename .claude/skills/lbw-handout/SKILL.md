---
name: lbw-handout
description: Verwenden, wenn für love-bln-world ein Handout, ein Ein-Seiten-Blatt, ein Flyer, eine Kurzerklärung oder ein Infoblatt für eine Zielgruppe entstehen oder überarbeitet werden soll (Clubs und Tür, Bouncer, Clownfische, Club-Technik, Entwicklung und CCC, Clubcommission und Land), wenn jemand „keine Kapazitäten“ sagt oder das Prinzip Vertrauen nicht verstanden wurde, oder wenn ein Handout übersetzt oder gedruckt werden soll.
---

# Handouts für Zielgruppen

Ein Handout ist **ein Blatt für eine Zielgruppe mit einem Zweck**: Die Leserin weiß nach zwei Minuten, worum wir
sie bitten, was es sie kostet, was es bringt und wie Vertrauen gemeint ist. Hintergrund steht im RFC und wird
nur verlinkt.

Zielgruppen mit Bitte, Aufwand, Sorge und Ton: `love-bln-world/references/zielgruppen.md`.
Kern Vertrauen (wörtlich nach Steffen): `love-bln-world/references/konzept.md`, Abschnitt „Vertrauen“.

## Aufbau (in dieser Reihenfolge)

Datei `docs/handouts/<zielgruppe>.md` (Deutsch), Übersetzungen `<zielgruppe>.<en|fr|es|zh|ru>.md`.

1. `# love-bln-world – für <Zielgruppe>` und eine kursive Zeile: Stand (Monat Jahr), „Entwurf zur Kommentierung“,
   bei Übersetzungen die Sprachleiste und „Im Zweifel gilt die deutsche Fassung“.
2. `## Unsere Bitte` – ein bis zwei Sätze: was genau wir erbitten.
3. `## Euer Aufwand` – Liste, nur Belegtes (Quelle: RFC, Skill `riff-app`, `zielgruppen.md`). Was es *nicht*
   braucht, ausdrücklich sagen.
4. `## Euer Nutzen` – drei Punkte aus Sicht dieser Zielgruppe.
5. `## Vertrauen` – die drei Sätze aus `konzept.md` (allgemeiner Vorschuss; die Tür hat das letzte Wort; verspielt
   heißt selbst wieder erarbeiten), dazu ein Satz, was noch offen ist.
6. `## Was sich nicht ändert` – die Sorge der Zielgruppe direkt beantworten.
7. `## Mitmachen` – „Sprecht die Person an, die euch dieses Blatt gab“ und `github.com/lohbrandt/love-bln-world`.

Anrede nach `zielgruppen.md` („ihr“, „du“ oder „Sie“), im ganzen Blatt gleich.

## Sprache

- Höchstens **300 Wörter** auf Deutsch, Übersetzungen höchstens 380 (Test `tests/python/test_handouts.py`); entscheidend ist eine A4-Seite.
- Ein Gedanke pro Satz, meist unter 15 Wörtern, aktiv, die Handelnden nennen („Der Club legt fest …“).
- Keine Fachwörter ohne Erklärung im selben Satz; „Clownfisch“ beim ersten Vorkommen erklären.
- Jede Zusage braucht eine Quelle im Repo. „Keine Daten zur Person, kein Tracking“: RFC 0002. Nicht Belegtes
  heißt „noch offen“. Nichts versprechen, was erst erarbeitet wird (der Vorschuss ist ein Ziel, kein Zustand).
- Vertrauen ist **Vertrauenskapital**, kein Geld: nie „Währung“, „Bank“, „Token“, „Coin“, kein Preis, kein Kauf.
- Nie erfinden: Vertrauens-Mechanismus, Termine, Geld, Zusagen von Partnern. Partner nur mit Status
  („angefragt“), nie als Unterstützer, solange sie nicht zugesagt haben.

## Glossar (feste Begriffe)

| DE | EN | FR | ES | ZH | RU |
|---|---|---|---|---|---|
| Vertrauensvorschuss | advance of trust | confiance accordée d'avance | confianza anticipada | 预先信任 | доверие авансом |
| Clownfisch | clownfish | poisson-clown | pez payaso | 小丑鱼 | рыба-клоун |
| Riff | reef | récif | arrecife | 珊瑚礁 | риф |
| Tür / Bouncer | door / door staff | porte / videurs | puerta / porteros | 门口 / 门卫 | вход / фейсконтроль |
| Regelwerk | rulebook | règlement | reglamento | 规则 | свод правил |
| letzte Wort | final say | dernier mot | última palabra | 最终决定权 | последнее слово |

## Prüfen und drucken

1. `python3 -m unittest tests.python.test_handouts` (Länge, Aufbau, keine privaten Daten).
2. Lesbarkeit: ein lokales Modell (Ollama-API, z. B. `qwen3.8:27b`) bekommt das Blatt mit der Frage „Was wird von
   dir erbeten, was kostet es, was ändert sich an der Tür nicht? Antworte in drei Zeilen.“ Antwortet es falsch,
   ist das Blatt unklar. Das Modell prüft nur, es schreibt nicht um.
3. Übersetzungen erst nach Steffens Freigabe der deutschen Fassung; dann Rückübersetzung wie in `lbw-ablauf`.
4. Druck: `python3 src/handout.py docs/handouts/clubs-tuer.md` schreibt `docs/handouts/druck/clubs-tuer.html`
   (A4, ohne Netz, nicht eingecheckt). Im Browser drucken oder als PDF sichern.
