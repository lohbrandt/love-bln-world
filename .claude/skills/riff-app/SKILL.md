---
name: riff-app
description: Verwenden, wenn jemand das Clownfisch-Riff starten, zeigen, testen, installieren oder im Club aufbauen will, nach Panorama, Zuhause, riff.py, riff_server.py, Fisch-Börse, Kescher, USB-Stick, mehreren Monitoren oder der iPad-Fassung fragt, oder wenn das Riff nicht startet (Port belegt, Python fehlt, Stick nicht gefunden).
---

# Riff-App: Panorama und Zuhause anbieten

Das Riff ist eine Webseite aus Zeichen (`src/web/`), ausgeliefert von einem kleinen Python-Server
(`src/riff_server.py`). Das Startprogramm `src/riff.py` läuft auf macOS, Windows und Linux und braucht nur
Python 3 (keine Pakete). Der Server lauscht nur auf `127.0.0.1`.

## Die zwei Ansichten

| Ansicht | Befehl | Seite | Was sie zeigt |
|---|---|---|---|
| Panorama | `python3 src/riff.py panorama [--stick ORDNER]` | `/panorama.html` | das ganze Riff eines Clubs, über mehrere Monitore, mit Fisch-Börse (Kescher: `Shift`+`H`, zurückbringen: `B`) |
| Zuhause | `python3 src/riff.py zuhause [--stick ORDNER]` | `/zuhause.html` | die Kamera folgt dem Fisch vom Stick; er tanzt zur Musik; kein Nachwuchs, keine Börse |

Ohne `--stick` gilt der Übungsordner `boerse-demo`. Weitere Schalter: `--port N` (Vorgabe 8010),
`--ohne-browser`. Windows: `py` statt `python3`, Pfade mit `\`.

## Welcher Fisch zu Hause schwimmt

`GET /zuhause/fisch` (Logik in `waehle_zuhause` in `src/riff_server.py`):

1. Erster Start (keine `zuhause.json` auf dem Stick): zufällig einer der höchstens zwei Fische (`grund: "zufall"`).
2. Danach: der jüngste Fisch, der seit dem letzten Start neu auf den Stick kam, also frisch aus dem Club (`"frisch"`).
3. Nichts Neues: derselbe Fisch wie zuletzt (`"bleibt"`). Ist er fort (zurück in den Club gebracht), wieder zufällig.

Der andere Fisch auf dem Stick schwimmt als Begleiter mit; gibt es keinen, ein namenloser Riff-Fisch.
Geschrieben wird allein `zuhause.json` auf dem Stick.

Pflege (Tamagotchi, `src/web/pflege.js`): Füttern und Wasser wechseln einmal am Tag; ab 3 Tagen ohne Pflege schwach,
nie tot davon; 365 Tage nach dem letzten Club tot (jung nur im Club: neue Datei = Tag 0). Ab 7 Tagen ohne Club Sehnsucht.
Zeitgefühl je Fisch (Erbgut `rhythmus`, Faktor 0,5–1,5) verschiebt Schwäche und Sehnsucht, nicht das Jahr
mit Link zum RA-Event-Guide Berlin. Zustand nur im Browser (`localStorage` `riff-pflege`), nur ganze Tage, nie auf dem Stick.

## So bietest du das Riff an

1. Prüfen, dass Python 3 da ist: `python3 --version` (Windows `py --version`).
2. Ansicht wählen. Fragt jemand nach „seinem Fisch“ oder „zu Hause“: `zuhause`. Fragt jemand nach dem Club, dem
   ganzen Riff oder mehreren Bildschirmen: `panorama`. Unklar: beide nennen.
3. Stick-Pfad erfragen oder finden: macOS `/Volumes/NAME`, Windows `E:\`, Linux `/media/BENUTZER/NAME`.
4. Starten. Das Terminal bleibt offen; Beenden mit `Strg`+`C`. Im Browser „Antippen zum Starten“, Mikrofon
   erlauben oder `D` für Demo-Musik.
5. Bei Problemen die Tabelle „Wenn etwas nicht geht“ in der Installationsanleitung nutzen.

Für Menschen ohne Programmiererfahrung immer auf die Schritt-für-Schritt-Anleitung verweisen, in ihrer Sprache:
[DE](../../../docs/installation/INSTALLATION.de.md) · [EN](../../../docs/installation/INSTALLATION.en.md) ·
[FR](../../../docs/installation/INSTALLATION.fr.md) · [ES](../../../docs/installation/INSTALLATION.es.md) ·
[ZH](../../../docs/installation/INSTALLATION.zh.md) · [RU](../../../docs/installation/INSTALLATION.ru.md)

## Für Club-Technik (Aufbau im Club)

Was gebraucht wird: ein Rechner mit Python 3 (macOS, Windows oder Linux), ein oder mehrere Bildschirme bzw. Beamer
nebeneinander, Maus und Tastatur für den Kescher, ein USB-Platz, den Gäste erreichen. Kein Internet, keine
Installation von Paketen, kein Konto; der Server lauscht nur auf `127.0.0.1`.

1. Repository holen (`git clone`, Schritt für Schritt in der Installationsanleitung), Terminal im Ordner öffnen.
2. `python3 src/riff.py panorama` starten; der Browser öffnet `/panorama.html`. Mehrere Monitore: je Monitor ein
   Browserfenster mit derselben Adresse, auf seinen Monitor ziehen, `F` für Vollbild; Pfeiltasten gleichen die
   Fenster an (am Mac erklärt `src/panorama` die Schritte).
3. In jedem Fenster „Antippen zum Starten“, Mikrofon erlauben (oder `D` für Demo-Musik).
4. Beenden mit `Strg`+`C`. Bei Problemen: Tabelle „Wenn etwas nicht geht“ in der Installationsanleitung.

Handout für diese Zielgruppe: `docs/handouts/club-technik.md` (Skill `lbw-handout`).

## Prüfen

```sh
npm run test:unit     # JS (src/web/*.test.js) und Python (tests/python)
npm run test:e2e      # Browser-Tests (tests/e2e, Playwright; vorher einmal npm ci)
```

Die iPad-Fassung steht in `ipad/` (eigene README und VERSION) und nutzt dieselben Seiten aus `src/web/`.

Änderungen an Server oder Szene immer testgetrieben (superpowers:test-driven-development).

## Grenzen (ehrlich)

- Eine Fischdatei auf einem Stick lässt sich kopieren; ohne Konten kann das kein Programm verhindern.
- Eine Blockchain der Clubcommission mit dem CCC ist geplant, aber nicht gebaut. Die Fischdatei
  (`art: "riff-fisch"`, `version: 1`) ist bewusst klein und ohne Daten über Menschen, damit eine spätere
  Anbindung und ein Anonymisierungskonzept nichts davon zurücknehmen müssen.

## Kurzfassung in sechs Sprachen

- **DE:** Zwei Ansichten: `riff.py panorama` (ganzes Riff des Clubs) und `riff.py zuhause` (dein Fisch vom Stick).
- **EN:** Two views: `riff.py panorama` (the club's whole reef) and `riff.py zuhause` (your fish from the stick).
- **FR :** Deux vues : `riff.py panorama` (tout le récif du club) et `riff.py zuhause` (ton poisson depuis la clé).
- **ES:** Dos vistas: `riff.py panorama` (todo el arrecife del club) y `riff.py zuhause` (tu pez desde la memoria USB).
- **ZH：** 两种视图：`riff.py panorama`（俱乐部的整片珊瑚礁）和 `riff.py zuhause`（U 盘里你的鱼）。
- **RU:** Два вида: `riff.py panorama` (весь риф клуба) и `riff.py zuhause` (твоя рыбка с флешки).
