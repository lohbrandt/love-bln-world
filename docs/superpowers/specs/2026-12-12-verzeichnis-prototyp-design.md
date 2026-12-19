# Verzeichnis-Prototyp (Variante A: signiertes Log mit Zeugen) – Design

Stand: 12.12.2026. Entscheidung Steffen: Variante A planen, lokal mit Docker Compose in OrbStack.

## Absicht und Warum

RFC 0001, 3.2 verlangt ein gemeinsames, signiertes Verzeichnis für die Vermehrung; die Form entscheidet der CCC.
Damit der CCC nicht über Papier, sondern über etwas Lauffähiges urteilen kann, bauen wir einen kleinen, lokalen
Prototyp der Variante, die wir vorschlagen: ein nur fortschreibbares, signiertes Log mit wenigen Betreibern, das
Clubs als Zeugen gegenzeichnen. Ein Club ohne Kapazitäten muss nichts betreiben.

## Ziele

- Lokal mit einem Befehl startbar (`docker compose up`) auf einem Mac mit OrbStack, ohne Internet zur Laufzeit.
- Eine kleine Schnittstelle für die Vorgänge aus RFC 0001/0002: **Geburt**, **Check-in** („schwimmt“ in Club X),
  **Check-out** („an Land“), **Vertrauen entzogen** (1 Jahr), **Zähler/Kontingent** abfragen.
- Jeder Vorgang wird ein Eintrag im Log; das Log wird nur veröffentlicht, wenn genug Zeugen gegengezeichnet haben.
- Nachvollziehbare Prüfungen als Tests: Doppel-Check-in, Zeuge fällt aus, Betreiber versucht das Log umzuschreiben,
  Sperre läuft nach 1 Jahr ab.
- Die Schnittstelle ist so geschnitten, dass Variante B (Blockchain, CometBFT) später als zweites Compose-Profil
  dahinter passt, damit der CCC vergleichen kann.

## Nicht-Ziele

- Kein Betrieb, keine echten Clubs, keine echten Fische, nichts im Internet.
- Keine Wallet, kein Handy als Träger (entschieden: Handy nur Lesegerät).
- Keine Anbindung an Riff oder Fisch-Börse in diesem Schritt.
- Keine Festlegung der Form: der Prototyp ist ein Vorschlag an den CCC, sofern er zustimmt.

## Anti-Ziele (wäre ein Fehlschlag, auch wenn es läuft)

- Irgendein Eintrag, der eine Person kennt oder Besuche einer Person über Abende oder Clubs verknüpfbar macht.
- Uhrzeiten feiner als der Tag.
- Ein Aufbau, bei dem jeder Club dauerhaft einen Knoten betreiben muss.
- Wörter „Währung“, „Bank“, „Token“, „Coin“ in Code, Doku oder Oberfläche.
- Darstellen, als hätte der CCC oder die Clubcommission das beschlossen.

## Rahmen

- Projektregeln (CLAUDE.md): Python nur Standardbibliothek; einzige Ausnahme eine quelloffene Ed25519-Bibliothek zum
  Prüfen der Fisch-Signaturen. Testgetrieben. Docs in sechs Sprachen, Deutsch maßgeblich.
- Log und Zeugen sind fremde Go-Programme in eigenen Containern (Apache 2.0). Sie sind keine Python-Abhängigkeit
  unseres Codes; ihr Bau braucht Netz nur beim `docker compose build`, nicht zur Laufzeit.
- Compose-Grundsätze (Docker-Doku, Recherche 12.12.2026): Ports nur auf `127.0.0.1`; Schlüssel als Compose-Secrets
  unter `/run/secrets/`, nie als Umgebungsvariable; `healthcheck` und `depends_on: condition: service_healthy`;
  Images auf feste Version oder Commit gepinnt; `read_only`, Nutzer ohne root, eigenes internes Netz für Log und
  Zeugen (allgemeine Praxis, auf der gelesenen Doku-Seite nicht belegt).
- OrbStack: Dienste sind zusätzlich unter `<dienst>.<projekt>.orb.local` erreichbar; das ist Bequemlichkeit, nicht
  Voraussetzung.

## Ansätze

| | Ansatz | Abwägung |
|---|---|---|
| **A (gewählt)** | Transparenz-Log (Trillian Tessera, POSIX-Ablage) + 2–3 Zeugen (C2SP tlog-witness, z. B. OmniWitness) + unsere Schnittstelle | klein (4–5 Container), Clubs nur Zeugen, bewährt (Certificate Transparency); Doppel-Check-in wird von der Schnittstelle vor dem Anhängen und von einem Prüfer nachträglich erkannt, nicht im Konsens erzwungen |
| B | Blockchain mit Knoten je Club (CometBFT localnet + eigene ABCI-Anwendung) | Konsens verhindert Doppel direkt; jeder Club muss ständig einen Knoten betreiben, Netz steht bei zu vielen Ausfällen |
| C | A und B hinter derselben Schnittstelle | messbarer Vergleich für den CCC, etwa doppelter Aufwand; als spätere Erweiterung offengehalten |

Steffen hat A gewählt; B bleibt als späteres Profil möglich.

## Aufbau (Schichten)

```mermaid
flowchart TB
    subgraph S1["Club (Lesegerät, Kescher)"]
        C1["ruft die Schnittstelle: Geburt, Check-in, Check-out, Vertrauen entzogen"]
    end
    subgraph S2["Schnittstelle verzeichnis-api (Python, Standardbibliothek)"]
        A1["prüft Regeln: höchstens einmal schwimmend, Sperre, Kontingent"]
        A2["hängt Einträge ans Log an"]
    end
    subgraph S3["Log (Tessera), wenige Betreiber"]
        L1["nur fortschreibbar, signierte Prüfpunkte"]
    end
    subgraph S4["Zeugen (Clubs, freiwillig)"]
        W1["zeichnen Prüfpunkte gegen, wenn das Log nur gewachsen ist"]
    end
    subgraph S5["Prüfer (jeder kann ihn laufen lassen)"]
        P1["liest das öffentliche Log, prüft Gegenzeichnungen, meldet Doppel"]
    end
    S1 --> S2 --> S3 --> S4
    S3 --> S5
```

Dienste in `compose.yaml`:

| Dienst | Was | Netz | Nach außen |
|---|---|---|---|
| `log` | Tessera POSIX-Log, eigener Signaturschlüssel (Secret) | intern | nein |
| `zeuge-a`, `zeuge-b`, `zeuge-c` | Zeugen, je eigener Schlüssel (Secret); Regel: 2 von 3 | intern | nein |
| `verzeichnis-api` | unsere Schnittstelle | intern + vorn | `127.0.0.1:8470` |
| `pruefer` | prüft Log und Gegenzeichnungen, meldet Doppel | intern | nein (Ergebnis im Log/Volume) |

## Einträge (Datenmodell)

Jeder Eintrag ist eine Textzeile (JSON, sortierte Schlüssel), ohne Personen, Zeit nur als Tag (`JJJJ-MM-TT`):

- `geboren`: `fisch` (SHA-256 über Kurzform und Signatur, RFC 0002, 5), `eltern` (zwei Hashes), `club`, `land`, `tag`
  (Club und Land nur hier, weil sonst Kontingent und „nur teilnehmende Clubs vermehren“ nicht prüfbar sind)
- `schwimmt`: `fisch`, `tag` – nur zulässig, wenn der Fisch nicht schon schwimmt, nicht gesperrt und nicht älter als 1 Jahr ist
- `an_land`: `fisch`, `tag`
- `vertrauen_entzogen`: `fisch`, `tag` – gilt bis `tag` + 1 Jahr
- Kontingent: berechnet aus den `geboren`-Einträgen gegen eine feste Grenze aus der Konfiguration (Platzhalter;
  die echte Grenze legt der CCC fest)

**Entschieden (Steffen, 12.12.2026): ohne Club, Anonymität geht vor.** Check-in, Check-out und „Vertrauen entzogen“
speichern keinen Club. Die Schnittstelle prüft trotzdem, dass nur teilnehmende Clubs schreiben, schreibt die
Kennung aber nicht ins Log. Folge, offen benannt: ein Club, der missbräuchlich sperrt, fällt im Verzeichnis nicht
auf. `club` ist eine Club-Kennung, keine Person. Datenschutz-Risiko aus `sicherheit.md`, 5 bleibt: stabile Fisch-Hashes
zeigen Bewegungsmuster eines Fischs über Clubs. Im Prototyp sichtbar machen und im Bericht an den CCC benennen;
Gegenmittel (Kennungswechsel bei jeder Ausgabe, nicht-öffentliche Spur) sind eine offene Frage an den CCC.

## Regeln der Schnittstelle

- **Wer schreiben darf** (mein Vorschlag, Prototyp): jeder teilnehmende Club hat ein eigenes Geheimnis (Compose-Secret)
  und signiert jede Anfrage mit HMAC-SHA256 (Python-Standardbibliothek). Unbekannte Clubs werden abgewiesen
  (RFC 0001, 3.2: nur teilnehmende Clubs vermehren). Für den Betrieb entscheidet der CCC.
- **Geburt**: beide Eltern schwimmen gerade, sind nicht gesperrt und nicht älter als 1 Jahr. Dass sie im selben Club
  schwimmen, bezeugt der Club mit seiner signierten Anfrage; das Log kann es nicht prüfen, weil es beim Check-in
  keinen Club speichert (Entscheidung „ohne Club“). Die Fisch-Signatur prüft der Club am Kescher, nicht die
  Schnittstelle (die erlaubte Ed25519-Bibliothek bleibt dort, wo sie heute ist).
- **Lebensdauer**: 1 Jahr ab `geboren` (RFC 0001, 3.1); danach lehnt die Schnittstelle Check-in und Geburt ab.
- **Kontingent**: Gesamtgrenze aus der Konfiguration (die echte legt der CCC fest), gleichmäßig auf die Länder verteilt
  (RFC 0001, 3.2): `geboren` trägt das Land des Clubs (`land`, ISO-Code), Grenze je Land = Gesamtgrenze ÷ Zahl der
  Länder in der Konfiguration. `sicherheit.md` („pro Land“) und RFC passen so zusammen.
- **Nachgereichte Einträge** (Club war offline): die Schnittstelle nimmt sie an, auch wenn sie einen Doppel-Check-in
  ergeben, und markiert sie `nachgereicht: true`; der Prüfer meldet das Doppel. Online-Anfragen mit Doppel werden
  abgewiesen.
- **Kennungswechsel bei jeder Ausgabe** (`sicherheit.md`, 5): im Prototyp nicht umgesetzt; das Risiko stabiler
  Kennungen wird im Bericht an den CCC gezeigt.

## Verhalten bei Ausfällen

- Ein Zeuge fällt aus: mit 2 von 3 geht es weiter; fallen zwei aus, nimmt das Log weiter an, veröffentlicht aber
  keinen neuen Prüfpunkt, bis wieder 2 gegenzeichnen.
- Verzeichnis nicht erreichbar (Club offline): der Club darf einchecken; der Eintrag wird nachgereicht, Doppel
  fallen dann dem Prüfer auf (Vorschlag aus dem Brainstorming, nicht entschieden – im Prototyp als Test sichtbar).
- Betreiber schreibt das Log um: Zeugen verweigern die Gegenzeichnung (Prüfpunkt nicht konsistent); Test belegt es.

## Ablage im Repo

- `verzeichnis/compose.yaml`, `verzeichnis/api/` (Python), `verzeichnis/log/` und `verzeichnis/zeuge/` (Dockerfiles,
  gepinnte Commits), `verzeichnis/README.md` (sechs Sprachen).
- Tests: `tests/python/test_verzeichnis_*.py` (Regeln der Schnittstelle, ohne Docker) und ein Ablauftest mit Docker,
  der nur läuft, wenn Docker da ist (sonst übersprungen, Grund im Testlauf sichtbar).
- Branch `feat/verzeichnis-prototyp`, gestapelt auf `docs/skills-und-handouts` (braucht RFC 0001, 3.2 und 4.1 in der
  neuen Fassung); PR nach `develop` erst nach Steffens „ja“.

## Was dem Bauenden bleibt

- Wie Tessera konkret als Dienst läuft (Beispiel `cmd/conformance/posix` oder eigenes kleines Go-Programm), und wie
  die Zeugen-Regel (`WithWitnessPolicy`) angebunden wird. Zuerst in der Quelle nachlesen, nicht raten.
- Ob OmniWitness oder ein anderes C2SP-konformes Zeugenprogramm; Hauptsache gepinnt und Apache/MIT.
- Wie der Prüfer Gegenzeichnungen prüft (Go-Werkzeug aus dem transparency-dev-Umfeld), da Python ohne Ed25519 nur
  mit der erlaubten Bibliothek prüfen dürfte, und die ist für Fisch-Signaturen reserviert.
- Schlüsselerzeugung für die Secrets (Skript, Schlüssel nie ins Repo, `.gitignore`).
