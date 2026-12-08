# Install and start the Clownfish Reef

[Deutsch](INSTALLATION.de.md) · [English](INSTALLATION.en.md) · [Français](INSTALLATION.fr.md) · [Español](INSTALLATION.es.md) · [中文](INSTALLATION.zh.md) · [Русский](INSTALLATION.ru.md)

_Translation. If in doubt, the German version applies._

This guide is for everyone, even without any programming experience. You need about 15 minutes.

The reef has two views:

- **Home:** your clownfish from the USB stick. The camera follows it, and it dances to the music in the room.
- **Panorama:** the whole reef of a club, even across several screens, with the fish exchange.

Everything runs only on your computer. There are no accounts, and nothing is sent to the internet.

## 1. What you need

- A computer with macOS, Windows or Linux
- A browser (Safari, Chrome, Firefox or Edge)
- **Python 3** (the program that starts the small server)
- **Git** (fetches the project and, later, the updates) or the **GitHub Desktop** app

## 2. Open the terminal

The terminal is a window where you type commands. You type (or copy) each command and then press Enter.

| System | How to open the terminal |
|---|---|
| macOS | Press `Cmd` + `Space`, type "Terminal", press Enter |
| Windows | Press the `Windows` key, type "PowerShell", press Enter |
| Linux | Usually `Ctrl` + `Alt` + `T`, otherwise look for "Terminal" in the menu |

Tip: A command in a grey box is typed exactly as shown. Text after `#` is just an explanation.

## 3. Install Python and Git

First check whether you already have both:

```sh
python3 --version     # Windows: py --version
git --version
```

If a version number appears (e.g. `Python 3.12.1`), you have everything. If not:

- **macOS:** type `xcode-select --install` in the terminal and follow the window. This brings Git and Python 3 with it.
- **Windows:** Download Python from [python.org/downloads](https://www.python.org/downloads/). While installing, tick **"Add python.exe to PATH"**. Download Git from [git-scm.com](https://git-scm.com/download/win) and install it with the default settings. Afterwards, close the terminal and open it again.
- **Linux (Debian, Ubuntu):** `sudo apt install python3 git`

## 4. Get the project

### Option A: with the terminal (git)

```sh
cd ~                  # go to your user folder
git clone https://github.com/lohbrandt/love-bln-world.git
cd love-bln-world
```

Later, you get updates like this (inside the `love-bln-world` folder):

```sh
git pull
```

### Option B: without the terminal, with GitHub Desktop

1. Download and install [GitHub Desktop](https://desktop.github.com/) (macOS and Windows). You don't need a GitHub account to clone a public project; the app asks for one, but you can skip that step.
2. Menu **File → Clone Repository → URL**, enter `https://github.com/lohbrandt/love-bln-world`, choose a target folder, **Clone**.
3. Later: click **Fetch origin** at the top, then **Pull origin** to get updates.
4. To start the reef (step 5) you still need the terminal once: in GitHub Desktop, **Repository → Open in Terminal** (Windows: **Open in Command Prompt**) opens it right in the correct folder.

### If you prefer a development environment (IDE)

An IDE is a program for reading and editing code. Recommendation: [Visual Studio Code](https://code.visualstudio.com/) (free, all systems).

1. Open VS Code, choose **File → Open Folder** and select the `love-bln-world` folder.
2. Menu **Terminal → New Terminal** opens a terminal at the bottom, already in the correct folder.
3. All commands in this guide work there, including `git pull`.
4. On the left under **Source Control** (icon with a branch) you see changes; **…→ Pull** gets updates.

## 5. Start

In the terminal, inside the `love-bln-world` folder:

**Home – your fish from the stick:**

```sh
python3 ipad/riff.py zuhause --stick PATH-TO-STICK
```

Windows: `py ipad\riff.py zuhause --stick E:\`

This is what the stick path looks like:

| System | Path to the stick |
|---|---|
| macOS | `/Volumes/NAME-OF-THE-STICK` |
| Windows | Drive letter, e.g. `E:\` |
| Linux | `/media/YOUR-USERNAME/NAME-OF-THE-STICK` |

Tip: You can drag the stick from Finder or Explorer into the terminal window, and the path appears.

Without `--stick`, the program uses the practice folder `ipad/boerse-demo`.

**Panorama – the whole reef:**

```sh
python3 ipad/riff.py panorama
```

The browser opens by itself. Click **Tap to start** and allow the microphone, then the fish dance to the music. Without a microphone: **start demo** or press the `D` key.

The terminal window must stay open as long as the reef is running. **To quit:** press `Ctrl` + `C` in the terminal.

## 6. Which fish swims at home?

There are at most two fish on the stick (files `fisch-….json`).

- **On the very first start,** one of the two is picked at random.
- **After that,** the fish that most recently came from the club onto the stick always swims.
- **If nothing new arrived,** the previous fish stays.

The program remembers this in the file `zuhause.json` on the stick. It writes nothing else there. At home the fish do not multiply; that only happens in the club.

## 7. Keys

| Key | |
|---|---|
| `D` | Demo music instead of microphone |
| `F` | Full screen |
| `G` | Glow on/off (saves processing power) |
| `H` | Help |

## 8. If something doesn't work

| Message | Solution |
|---|---|
| `command not found: python3` | Step 3. On Windows, try `py` instead of `python3`. |
| `Ordner nicht gefunden` (folder not found) | Is the stick plugged in? Check the path (step 5). |
| `Port 8010 ist belegt` (port 8010 is in use) | Is the reef already running in another window? If not, add `--port 8020`. |
| "There is no fish on the stick yet" | Catch a fish with the net in the club. |
| Fish don't dance | Allow the microphone in the browser or press the `D` key. |

Questions and bugs: [Issues on GitHub](https://github.com/lohbrandt/love-bln-world/issues).
