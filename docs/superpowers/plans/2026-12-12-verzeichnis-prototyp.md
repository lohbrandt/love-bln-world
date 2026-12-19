# Verzeichnis-Prototyp (Variante A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lokaler Prototyp eines signierten, nur fortschreibbaren Verzeichnisses (Log + Zeugen) mit unserer Schnittstelle für Geburt, Check-in, Check-out, Vertrauen entzogen und Kontingent, startbar mit `docker compose up` in OrbStack.

**Architecture:** Reine Regel-Logik in Python (Standardbibliothek) ohne Netz und ohne Docker testbar; darüber ein kleiner HTTP-Server mit HMAC-Prüfung je Club; als Ablage ein Trillian-Tessera-POSIX-Log, dessen Prüfpunkte 2 von 3 Zeugen (C2SP tlog-witness) gegenzeichnen; ein Prüfer liest das Log und meldet Doppel.

**Tech Stack:** Python 3 (nur Standardbibliothek), Docker Compose v5 / OrbStack, Trillian Tessera (Go, Apache 2.0), C2SP-Zeuge (z. B. OmniWitness, Go, Apache 2.0).

**Spec:** `docs/superpowers/specs/2026-12-12-verzeichnis-prototyp-design.md`

## Global Constraints

- Python nur Standardbibliothek; Ed25519-Bibliothek NICHT in `verzeichnis/` verwenden.
- Einträge ohne Personen, Zeit nur als Tag `JJJJ-MM-TT`; `schwimmt`, `an_land`, `vertrauen_entzogen` OHNE `club` (Entscheidung Steffen 12.12.2026); nur `geboren` trägt `club` und `land`.
- Sperre gilt 1 Jahr ab `tag`; Lebensdauer eines Fischs 1 Jahr ab `geboren`.
- Kontingent: Grenze je Land = Gesamtgrenze ÷ Zahl der Länder aus der Konfiguration (ganzzahlig abgerundet).
- Zeugen-Regel: 2 von 3.
- Nach außen nur `127.0.0.1:8470`; Schlüssel und Club-Geheimnisse nur als Compose-Secrets, nie im Repo, nie als Umgebungsvariable.
- Images/Quellen auf feste Version oder Commit gepinnt; `read_only: true`, Nutzer ohne root, Log und Zeugen nur im internen Netz.
- Wörter „Währung“, „Bank“, „Token“, „Coin“ kommen in Code, Doku und Ausgaben nicht vor.
- Docs in sechs Sprachen, Deutsch maßgeblich. Branch `feat/verzeichnis-prototyp`, PR nach `develop` erst nach Steffens „ja“.

## Review Focus

1. Anfrage-Körper mit fremden Feldern (z. B. `club` bei `schwimmt`, `name`, `uhrzeit`): muss abgewiesen werden, nicht still ins Log gehen – Test in Task 1.
2. Tag-Format falsch, in der Zukunft oder Uhrzeit angehängt (`2026-12-12T23:00`): abweisen – Test in Task 1.
3. Hash nicht 64 Hex-Zeichen oder Großbuchstaben: abweisen bzw. normalisieren auf klein – Test in Task 1.
4. Signatur mit vertauschtem Körper oder Wiederholung derselben Anfrage: Körper-Änderung abweisen; Wiederholung ist im Prototyp erlaubt, aber idempotent abgelehnt, weil der Fisch schon schwimmt – Test in Task 2/3.
5. Riesiger Anfrage-Körper: über 4 KiB abweisen (413) – Test in Task 3.

---

### Task 1: Regeln des Verzeichnisses

**Files:**
- Create: `verzeichnis/api/regeln.py`
- Test: `tests/python/test_verzeichnis_regeln.py`

**Interfaces:**
- Produces:
  - `class Abgelehnt(Exception)` mit Attribut `grund: str`
  - `@dataclass Konfig: gesamtgrenze: int; laender: tuple[str, ...]`
  - `class Zustand` mit `Zustand.aus_eintraegen(eintraege: list[dict], konfig: Konfig) -> Zustand`, `anwenden(eintrag: dict) -> None`, `kontingent(land: str) -> dict` (`{"land", "grenze", "geboren"}`), `fisch(hash: str, heute: date) -> dict` (`{"schwimmt": bool, "gesperrt_bis": str|None, "lebt_bis": str|None}`)
  - `pruefe(zustand: Zustand, art: str, daten: dict, club: str, heute: date, nachgereicht: bool = False) -> dict` – gibt den fertigen Eintrag zurück (Schlüssel sortiert beim Serialisieren) oder wirft `Abgelehnt`
  - `serialisiere(eintrag: dict) -> bytes` – `json.dumps(..., sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()`
  - Arten: `geboren` (daten: `fisch`, `eltern` [2], `land`, `tag`), `schwimmt` (`fisch`, `tag`), `an_land` (`fisch`, `tag`), `vertrauen_entzogen` (`fisch`, `tag`)

- [ ] **Step 1: Write the failing tests** (Auszug; je Regel ein Test)

```python
K = Konfig(gesamtgrenze=10, laender=("DE", "FR"))
H = lambda n: f"{n:064x}"
T = date(2026, 12, 12)

def test_schwimmt_ohne_club_im_eintrag(self):
    z = Zustand.aus_eintraegen([geboren(H(1))], K)
    e = pruefe(z, "schwimmt", {"fisch": H(1), "tag": "2026-12-12"}, club="club-a", heute=T)
    self.assertEqual(e, {"art": "schwimmt", "fisch": H(1), "tag": "2026-12-12"})

def test_doppel_checkin_abgewiesen(self): ...          # zweites schwimmt ohne an_land -> Abgelehnt("schwimmt schon")
def test_nachgereicht_doppel_angenommen_und_markiert(self):  # -> Eintrag hat "nachgereicht": True
def test_gesperrt_kein_checkin_bis_ein_jahr(self):     # vertrauen_entzogen 2026-12-12 -> schwimmt 2027-12-11 abgelehnt, 2027-12-12 erlaubt
def test_lebensdauer_ein_jahr(self):                   # geboren 2026-01-01 -> schwimmt 2027-01-01 abgelehnt
def test_geburt_nur_wenn_beide_eltern_schwimmen(self):
def test_geburt_traegt_club_und_land(self):            # Eintrag enthält club="club-a", land="DE"
def test_kontingent_je_land(self):                     # Grenze 10/2 = 5; 6. Geburt in DE -> Abgelehnt("kontingent")
def test_fremde_felder_abgewiesen(self):               # {"fisch":…, "tag":…, "club":"x"} bei schwimmt -> Abgelehnt
def test_tag_mit_uhrzeit_oder_zukunft_abgewiesen(self):
def test_hash_pruefung(self):                          # 63 Zeichen -> Abgelehnt; Großbuchstaben -> klein im Eintrag
def test_serialisierung_stabil(self):                  # serialisiere({"b":1,"a":2}) == b'{"a":2,"b":1}'
```

- [ ] **Step 2: Run to verify fail** – `python3 -m unittest tests.python.test_verzeichnis_regeln -v` → ImportError
- [ ] **Step 3: Implement `verzeichnis/api/regeln.py`** – Zustand hält je Fisch-Hash: `geboren_am`, `schwimmt`, `gesperrt_bis`; je Land die Zahl der Geburten. Ein Jahr = gleicher Tag im Folgejahr (29.02. → 28.02.).
- [ ] **Step 4: Run to verify pass**, dann `npm run test:unit` → grün
- [ ] **Step 5: Commit** `git add verzeichnis/api/regeln.py tests/python/test_verzeichnis_regeln.py && git commit -m "Verzeichnis: Regeln (Geburt, Check-in, Sperre, Lebensdauer, Kontingent), ohne Club im Check-in"`

### Task 2: Club-Prüfung per HMAC

**Files:**
- Create: `verzeichnis/api/clubs.py`
- Test: `tests/python/test_verzeichnis_clubs.py`

**Interfaces:**
- Produces: `lade_geheimnisse(ordner: Path) -> dict[str, bytes]` (eine Datei je Club, Dateiname = Club-Kennung, Inhalt = Geheimnis; leere oder unlesbare Dateien überspringen), `signiere(geheimnis: bytes, koerper: bytes) -> str` (hex HMAC-SHA256), `ist_echt(geheimnisse: dict[str, bytes], club: str, koerper: bytes, signatur: str) -> bool` (unbekannter Club → False; Vergleich mit `hmac.compare_digest`)

- [ ] **Step 1: Tests** – `test_echte_signatur`, `test_falscher_koerper` (ein Byte geändert → False), `test_unbekannter_club`, `test_lade_geheimnisse_ueberspringt_leere`
- [ ] **Step 2: Fail** – `python3 -m unittest tests.python.test_verzeichnis_clubs -v`
- [ ] **Step 3: Implement**
- [ ] **Step 4: Pass**
- [ ] **Step 5: Commit** „Verzeichnis: Club-Prüfung per HMAC“

### Task 3: HTTP-Schnittstelle mit austauschbarer Ablage

**Files:**
- Create: `verzeichnis/api/server.py`, `verzeichnis/api/ablage.py`
- Test: `tests/python/test_verzeichnis_server.py`

**Interfaces:**
- Consumes: Task 1 (`Zustand`, `pruefe`, `serialisiere`, `Abgelehnt`, `Konfig`), Task 2 (`ist_echt`)
- Produces:
  - `class Ablage(Protocol)`: `anhaengen(zeile: bytes) -> int`, `alle() -> list[bytes]`
  - `class SpeicherAblage` (Liste im Speicher, für Tests)
  - `baue_server(ablage: Ablage, geheimnisse: dict[str, bytes], konfig: Konfig, heute: Callable[[], date], adresse: tuple[str, int]) -> ThreadingHTTPServer`
  - Endpunkte: `POST /eintrag/<art>` (Kopfzeilen `X-Club`, `X-Signatur`, optional `X-Nachgereicht: 1`; Körper JSON) → 201 `{"index": n}` | 400 `{"grund"}` | 401 | 409 `{"grund"}` | 413; `GET /kontingent/<land>`, `GET /fisch/<hash>` → 200 JSON; `GET /gesund` → 200
  - Beim Start: `Zustand.aus_eintraegen` aus `ablage.alle()`
- [ ] **Step 1: Tests** gegen echten Server auf `127.0.0.1:0` mit `SpeicherAblage`: `test_geburt_und_checkin`, `test_ohne_signatur_401`, `test_doppel_409`, `test_koerper_zu_gross_413`, `test_ablage_enthaelt_keinen_club_bei_schwimmt`, `test_neustart_liest_zustand_aus_ablage`
- [ ] **Step 2: Fail** – `python3 -m unittest tests.python.test_verzeichnis_server -v`
- [ ] **Step 3: Implement** (`http.server`, ein Lock um pruefe+anhaengen+anwenden, Antworten nur JSON)
- [ ] **Step 4: Pass**, `npm run test:unit` grün
- [ ] **Step 5: Commit** „Verzeichnis: HTTP-Schnittstelle“

### Task 4: Log und Zeugen in Docker Compose

**Files:**
- Create: `verzeichnis/compose.yaml`, `verzeichnis/log/Dockerfile`, `verzeichnis/zeuge/Dockerfile`, `verzeichnis/api/Dockerfile`, `verzeichnis/schluessel.sh`, `verzeichnis/.gitignore` (`secrets/`)
- Test: `tests/python/test_verzeichnis_compose.py`

**Interfaces:**
- Produces: Dienste `log`, `zeuge-a`, `zeuge-b`, `zeuge-c`, `verzeichnis-api`, `pruefer` (Task 6); `log` intern unter `http://log:2024` (Port nach Quelle festlegen); `bash verzeichnis/schluessel.sh` erzeugt `verzeichnis/secrets/` (Log-Schlüssel, 3 Zeugen-Schlüssel, Geheimnisse `club-a`, `club-b`)

- [ ] **Step 1: Quelle lesen und pinnen** – in `github.com/transparency-dev/tessera` (`cmd/conformance/posix`, `WithWitnessPolicy`) und `github.com/transparency-dev/witness` (`cmd/omniwitness`, `deployment/`) nachlesen: Start-Flags, HTTP-Pfade fürs Anhängen und Lesen, Schlüsselformat (Note-Signer), Witness-Policy-Format. Commit-Hashes notieren; Befund als Kommentar oben in die Dockerfiles.
- [ ] **Step 2: Statischer Test** (ohne Docker, PyYAML gibt es nicht → Textprüfung): `test_ports_nur_localhost` (jede `ports:`-Zeile beginnt mit `"127.0.0.1:`), `test_keine_secrets_als_env` (kein `KEY`/`SECRET`/`PASSWORD` unter `environment:`), `test_images_gepinnt` (jede `FROM`-Zeile hat `@sha256:` oder Tag mit Version, Git-Klone mit Commit-Hash), `test_read_only_und_user` (jeder Dienst hat `read_only: true` und `user:`), `test_secrets_ignoriert`
- [ ] **Step 3: Fail**, dann Dateien schreiben: Mehrstufige Go-Builds aus gepinnten Commits, Laufzeit-Image distroless/nonroot; Netz `intern` (`internal: true`) für log/zeugen/pruefer, `verzeichnis-api` zusätzlich in `vorn`; `healthcheck` je Dienst, `depends_on: condition: service_healthy`; Volumes für Log-Ablage und Zeugen-SQLite
- [ ] **Step 4: Pass** + Handprüfung: `cd verzeichnis && bash schluessel.sh && docker compose up -d --build && docker compose ps` → alle `healthy`; `curl -s 127.0.0.1:8470/gesund` → 200
- [ ] **Step 5: Commit** „Verzeichnis: Log und drei Zeugen in Compose“

### Task 5: Ablage im Tessera-Log und Ablauftests

**Files:**
- Create: `verzeichnis/api/tessera_ablage.py`, `tests/python/test_verzeichnis_ablauf.py`
- Modify: `verzeichnis/api/server.py` (Ablage per Umgebung `ABLAGE=tessera|speicher`, Adresse des Logs)

**Interfaces:**
- Consumes: `Ablage` (Task 3), Pfade aus Task 4 Step 1
- Produces: `class TesseraAblage(basis_url: str)` mit `anhaengen`, `alle` (liest Einträge aus den tlog-tiles-Eintragsbündeln: je Eintrag 2 Byte Länge big-endian + Daten), `pruefpunkt() -> str`

- [ ] **Step 1: Tests** – Einheitstest `test_buendel_lesen` mit einem gebauten Bündel (ohne Docker). Ablauftests mit `@unittest.skipUnless(docker_laeuft(), "Docker/OrbStack nicht gestartet")`: `test_doppel_checkin_409`, `test_ein_zeuge_aus_es_geht_weiter` (`docker compose stop zeuge-c`, neuer Prüfpunkt erscheint), `test_zwei_zeugen_aus_kein_neuer_pruefpunkt` (Eintrag angenommen, Prüfpunkt bleibt gleich), `test_umgeschriebenes_log_wird_nicht_gegengezeichnet` (Datei im Log-Volume ändern, Zeugen verweigern; Log-Container danach neu aufsetzen)
- [ ] **Step 2: Fail**
- [ ] **Step 3: Implement**
- [ ] **Step 4: Pass** mit laufendem OrbStack; ohne Docker: Ablauftests „skipped“ mit Grund
- [ ] **Step 5: Commit** „Verzeichnis: Ablage im Tessera-Log, Ablauftests“

### Task 6: Prüfer

**Files:**
- Create: `verzeichnis/pruefer/pruefer.py`, `verzeichnis/pruefer/Dockerfile`
- Test: `tests/python/test_verzeichnis_pruefer.py`

**Interfaces:**
- Consumes: `regeln.Zustand`, `TesseraAblage.alle`
- Produces: `finde_doppel(eintraege: list[dict]) -> list[dict]` (`{"fisch", "tag", "index"}` für jedes `schwimmt`, das auf ein noch schwimmendes folgt), Ausgabe als JSON-Zeilen auf stdout; Gegenzeichnungen prüft ein gepinntes Go-Werkzeug aus dem transparency-dev-Umfeld im selben Container (in Task 4 Step 1 ermittelt), nicht Python

- [ ] **Step 1: Tests** – `test_nachgereichtes_doppel_gemeldet`, `test_kein_doppel_nach_an_land`, `test_ausgabe_ohne_club`
- [ ] **Step 2: Fail** · **Step 3: Implement** · **Step 4: Pass**
- [ ] **Step 5: Commit** „Verzeichnis: Prüfer meldet Doppel“

### Task 7: Anleitung, Zusammenhänge, Abschluss

**Files:**
- Create: `verzeichnis/README.md` und `.en/.fr/.es/.zh/.ru.md` (Zweck, Start in 4 Befehlen, was der Prototyp zeigt und was nicht, Grenzen: Sperre umgehbar, Missbrauch durch Clubs fällt nicht auf, stabile Kennungen)
- Modify: `CLAUDE.md` (Aufbau: `verzeichnis/`), `CHANGELOG.md`, `.claude/skills/love-bln-world/references/stand.md`, `.claude/skills/lbw-ablauf/SKILL.md` (Zusammenhänge: `verzeichnis/`)
- Test: `tests/python/test_verzeichnis_readme.py` (sechs Sprachen vorhanden, Sprachleiste, keine verbotenen Wörter aus den Global Constraints in `verzeichnis/`)

- [ ] **Step 1: Test schreiben, Fail**
- [ ] **Step 2: Deutsch schreiben, Übersetzungen durch das große Modell, Rückübersetzung mit `translategemma:12b` (lbw-ablauf, Abschnitt 4)**
- [ ] **Step 3: Pass**; `npm run test:unit` und `npx playwright test --workers=1` grün
- [ ] **Step 4: `/code-review` über den Branch, Funde beheben**
- [ ] **Step 5: Commit**; Push und PR nach `develop` erst nach Steffens „ja“
