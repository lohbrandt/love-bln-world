# Clownfisch-Riff installieren und starten

[Deutsch](INSTALLATION.de.md) · [English](INSTALLATION.en.md) · [Français](INSTALLATION.fr.md) · [Español](INSTALLATION.es.md) · [中文](INSTALLATION.zh.md) · [Русский](INSTALLATION.ru.md)

_Maßgeblich ist die deutsche Fassung._

Diese Anleitung ist für alle, auch ohne Programmiererfahrung. Du brauchst etwa 15 Minuten.

Das Riff hat zwei Ansichten:

- **Zuhause:** dein Clownfisch vom USB-Stick. Die Kamera folgt ihm, er tanzt zur Musik im Raum.
- **Panorama:** das ganze Riff eines Clubs, auch über mehrere Bildschirme, mit Fisch-Börse.

Alles läuft nur auf deinem Rechner. Es gibt keine Konten, nichts wird ins Internet geschickt.

## 1. Was du brauchst

- Einen Rechner mit macOS, Windows oder Linux
- Einen Browser (Safari, Chrome, Firefox oder Edge)
- **Python 3** (das Programm, das den kleinen Server startet)
- **Git** (holt das Projekt und später die Updates) oder die App **GitHub Desktop**

## 2. Das Terminal öffnen

Das Terminal ist ein Fenster, in das man Befehle tippt. Jeden Befehl tippst (oder kopierst) du und drückst dann die Eingabetaste.

| System | So öffnest du das Terminal |
|---|---|
| macOS | `Cmd` + `Leertaste` drücken, „Terminal“ tippen, Eingabetaste |
| Windows | `Windows-Taste` drücken, „PowerShell“ tippen, Eingabetaste |
| Linux | meist `Strg` + `Alt` + `T`, sonst im Menü „Terminal“ suchen |

Tipp: Ein Befehl in einem grauen Kasten wird genau so abgetippt. Text nach `#` ist nur eine Erklärung.

## 3. Python und Git installieren

Prüfe zuerst, ob beides schon da ist:

```sh
python3 --version     # Windows: py --version
git --version
```

Erscheint eine Versionsnummer (z. B. `Python 3.12.1`), ist alles da. Sonst:

- **macOS:** `xcode-select --install` im Terminal eingeben und dem Fenster folgen. Das bringt Git und Python 3 mit.
- **Windows:** Python von [python.org/downloads](https://www.python.org/downloads/) laden. Beim Installieren **„Add python.exe to PATH“** anhaken. Git von [git-scm.com](https://git-scm.com/download/win) laden und mit den Vorgaben installieren. Danach das Terminal schließen und neu öffnen.
- **Linux (Debian, Ubuntu):** `sudo apt install python3 git`

## 4. Das Projekt holen

### Weg A: mit dem Terminal (git)

```sh
cd ~                  # in deinen Benutzerordner wechseln
git clone https://github.com/lohbrandt/love-bln-world.git
cd love-bln-world
```

Später holst du Neuerungen so (im Ordner `love-bln-world`):

```sh
git pull
```

### Weg B: ohne Terminal, mit GitHub Desktop

1. [GitHub Desktop](https://desktop.github.com/) laden und installieren (macOS und Windows). Ein GitHub-Konto ist zum Klonen eines öffentlichen Projekts nicht nötig; die App fragt danach, du kannst den Schritt überspringen.
2. Menü **File → Clone Repository → URL**, dort `https://github.com/lohbrandt/love-bln-world` eintragen, Zielordner wählen, **Clone**.
3. Später: oben auf **Fetch origin** und dann **Pull origin** klicken, um Neuerungen zu holen.
4. Zum Starten (Schritt 5) brauchst du trotzdem einmal das Terminal: In GitHub Desktop **Repository → Open in Terminal** (Windows: **Open in Command Prompt**) öffnet es gleich im richtigen Ordner.

### Wer lieber mit einer Entwicklungsumgebung arbeitet (IDE)

Eine IDE ist ein Programm zum Lesen und Bearbeiten von Code. Empfehlung: [Visual Studio Code](https://code.visualstudio.com/) (kostenlos, alle Systeme).

1. VS Code öffnen, **File → Open Folder** und den Ordner `love-bln-world` wählen.
2. Menü **Terminal → New Terminal** öffnet unten ein Terminal, schon im richtigen Ordner.
3. Dort laufen alle Befehle dieser Anleitung, auch `git pull`.
4. Links unter **Source Control** (Symbol mit Verzweigung) siehst du Änderungen; **…→ Pull** holt Neuerungen.

## 5. Starten

Im Ordner `love-bln-world` im Terminal:

**Zuhause – dein Fisch vom Stick:**

```sh
python3 ipad/riff.py zuhause --stick PFAD-ZUM-STICK
```

Windows: `py ipad\riff.py zuhause --stick E:\`

So heißt der Stick-Pfad:

| System | Pfad zum Stick |
|---|---|
| macOS | `/Volumes/NAME-DES-STICKS` |
| Windows | Laufwerksbuchstabe, z. B. `E:\` |
| Linux | `/media/DEIN-BENUTZERNAME/NAME-DES-STICKS` |

Tipp: Du kannst den Stick aus dem Finder oder Explorer ins Terminalfenster ziehen, dann steht der Pfad da.

Ohne `--stick` nimmt das Programm den Übungsordner `ipad/boerse-demo`.

**Panorama – das ganze Riff:**

```sh
python3 ipad/riff.py panorama
```

Der Browser öffnet sich von selbst. Auf **Antippen zum Starten** klicken und das Mikrofon erlauben, dann tanzen die Fische zur Musik. Ohne Mikrofon: **Demo starten** oder Taste `D`.

Das Terminalfenster muss offen bleiben, solange das Riff läuft. **Beenden:** im Terminal `Strg` + `C`.

## 6. Welcher Fisch schwimmt zu Hause?

Auf dem Stick liegen höchstens zwei Fische (Dateien `fisch-….json`).

- **Beim allerersten Start** wird zufällig einer der beiden gewählt.
- **Danach** schwimmt immer der Fisch, der neu aus dem Club auf den Stick kam.
- **Kam nichts Neues,** bleibt der bisherige Fisch.

Das Programm merkt sich das in der Datei `zuhause.json` auf dem Stick. Sonst schreibt es nichts dorthin. Zu Hause vermehren sich die Fische nicht; das geht nur im Club.

## 7. Tasten

| Taste | |
|---|---|
| `D` | Demo-Musik statt Mikrofon |
| `F` | Vollbild |
| `G` | Leuchten an/aus (spart Rechenzeit) |
| `H` | Hilfe |

## 8. Wenn etwas nicht geht

| Meldung | Lösung |
|---|---|
| `command not found: python3` | Schritt 3. Unter Windows `py` statt `python3` versuchen. |
| `Ordner nicht gefunden` | Stick eingesteckt? Pfad prüfen (Schritt 5). |
| `Port 8010 ist belegt` | Läuft das Riff schon in einem anderen Fenster? Sonst `--port 8020` anhängen. |
| „Auf dem Stick ist noch kein Fisch“ | Im Club einen Fisch mit dem Kescher fangen. |
| Fische tanzen nicht | Mikrofon im Browser erlauben oder Taste `D` drücken. |

Fragen und Fehler: [Issues auf GitHub](https://github.com/lohbrandt/love-bln-world/issues).
