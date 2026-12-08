# Installer et lancer le Récif des poissons-clowns

[Deutsch](INSTALLATION.de.md) · [English](INSTALLATION.en.md) · [Français](INSTALLATION.fr.md) · [Español](INSTALLATION.es.md) · [中文](INSTALLATION.zh.md) · [Русский](INSTALLATION.ru.md)

_Traduction. En cas de doute, la version allemande fait foi._

Ce guide s’adresse à tout le monde, même sans expérience en programmation. Il te faut environ 15 minutes.

Le récif a deux vues :

- **Maison :** ton poisson-clown de la clé USB. La caméra le suit, et il danse sur la musique de la pièce.
- **Panorama :** tout le récif d’un club, même sur plusieurs écrans, avec la bourse aux poissons.

Tout fonctionne uniquement sur ton ordinateur. Il n’y a pas de comptes, et rien n’est envoyé sur Internet.

## 1. Ce dont tu as besoin

- Un ordinateur sous macOS, Windows ou Linux
- Un navigateur (Safari, Chrome, Firefox ou Edge)
- **Python 3** (le programme qui lance le petit serveur)
- **Git** (récupère le projet, puis les mises à jour) ou l’application **GitHub Desktop**

## 2. Ouvrir le terminal

Le terminal est une fenêtre dans laquelle on tape des commandes. Tu tapes (ou copies) chaque commande, puis tu appuies sur Entrée.

| Système | Comment ouvrir le terminal |
|---|---|
| macOS | Appuie sur `Cmd` + `Espace`, tape « Terminal », puis Entrée |
| Windows | Appuie sur la touche `Windows`, tape « PowerShell », puis Entrée |
| Linux | Le plus souvent `Ctrl` + `Alt` + `T`, sinon cherche « Terminal » dans le menu |

Astuce : une commande dans un encadré gris se tape exactement telle quelle. Le texte après `#` n’est qu’une explication.

## 3. Installer Python et Git

Vérifie d’abord si les deux sont déjà présents :

```sh
python3 --version     # Windows : py --version
git --version
```

Si un numéro de version s’affiche (par ex. `Python 3.12.1`), tout est là. Sinon :

- **macOS :** tape `xcode-select --install` dans le terminal et suis la fenêtre. Cela installe Git et Python 3.
- **Windows :** télécharge Python sur [python.org/downloads](https://www.python.org/downloads/). Pendant l’installation, coche **« Add python.exe to PATH »**. Télécharge Git sur [git-scm.com](https://git-scm.com/download/win) et installe-le avec les réglages par défaut. Ensuite, ferme le terminal et rouvre-le.
- **Linux (Debian, Ubuntu) :** `sudo apt install python3 git`

## 4. Récupérer le projet

### Voie A : avec le terminal (git)

```sh
cd ~                  # aller dans ton dossier utilisateur
git clone https://github.com/lohbrandt/love-bln-world.git
cd love-bln-world
```

Plus tard, tu récupères les nouveautés ainsi (dans le dossier `love-bln-world`) :

```sh
git pull
```

### Voie B : sans terminal, avec GitHub Desktop

1. Télécharge et installe [GitHub Desktop](https://desktop.github.com/) (macOS et Windows). Un compte GitHub n’est pas nécessaire pour cloner un projet public ; l’application en demande un, mais tu peux passer cette étape.
2. Menu **File → Clone Repository → URL**, saisis `https://github.com/lohbrandt/love-bln-world`, choisis un dossier de destination, **Clone**.
3. Plus tard : clique en haut sur **Fetch origin**, puis sur **Pull origin** pour récupérer les nouveautés.
4. Pour lancer le récif (étape 5), tu as quand même besoin du terminal une fois : dans GitHub Desktop, **Repository → Open in Terminal** (Windows : **Open in Command Prompt**) l’ouvre directement dans le bon dossier.

### Si tu préfères un environnement de développement (IDE)

Un IDE est un programme pour lire et modifier du code. Recommandation : [Visual Studio Code](https://code.visualstudio.com/) (gratuit, tous systèmes).

1. Ouvre VS Code, choisis **File → Open Folder** et sélectionne le dossier `love-bln-world`.
2. Le menu **Terminal → New Terminal** ouvre un terminal en bas, déjà dans le bon dossier.
3. Toutes les commandes de ce guide y fonctionnent, y compris `git pull`.
4. À gauche, sous **Source Control** (icône avec une branche), tu vois les modifications ; **…→ Pull** récupère les nouveautés.

## 5. Lancer

Dans le terminal, dans le dossier `love-bln-world` :

**Maison – ton poisson de la clé :**

```sh
python3 ipad/riff.py zuhause --stick CHEMIN-VERS-LA-CLE
```

Windows : `py ipad\riff.py zuhause --stick E:\`

Voici à quoi ressemble le chemin de la clé :

| Système | Chemin vers la clé |
|---|---|
| macOS | `/Volumes/NOM-DE-LA-CLE` |
| Windows | Lettre du lecteur, par ex. `E:\` |
| Linux | `/media/TON-NOM-D-UTILISATEUR/NOM-DE-LA-CLE` |

Astuce : tu peux faire glisser la clé depuis le Finder ou l’Explorateur dans la fenêtre du terminal, et le chemin s’écrit tout seul.

Sans `--stick`, le programme utilise le dossier d’entraînement `ipad/boerse-demo`.

**Panorama – tout le récif :**

```sh
python3 ipad/riff.py panorama
```

Le navigateur s’ouvre tout seul. Clique sur **Touchez pour démarrer** et autorise le micro, puis les poissons dansent sur la musique. Sans micro : **lancer la démo** ou la touche `D`.

La fenêtre du terminal doit rester ouverte tant que le récif tourne. **Pour quitter :** `Ctrl` + `C` dans le terminal.

## 6. Quel poisson nage à la maison ?

Il y a au maximum deux poissons sur la clé (fichiers `fisch-….json`).

- **Au tout premier lancement,** l’un des deux est choisi au hasard.
- **Ensuite,** c’est toujours le poisson arrivé le plus récemment du club sur la clé qui nage.
- **S’il n’y a rien de nouveau,** le poisson précédent reste.

Le programme s’en souvient grâce au fichier `zuhause.json` sur la clé. Il n’y écrit rien d’autre. À la maison, les poissons ne se multiplient pas ; cela n’arrive qu’au club.

## 7. Touches

| Touche | |
|---|---|
| `D` | Musique de démo au lieu du micro |
| `F` | Plein écran |
| `G` | Lueur activée/désactivée (économise de la puissance de calcul) |
| `H` | Aide |

## 8. Si quelque chose ne marche pas

| Message | Solution |
|---|---|
| `command not found: python3` | Étape 3. Sous Windows, essaie `py` au lieu de `python3`. |
| `Ordner nicht gefunden` (dossier introuvable) | La clé est-elle branchée ? Vérifie le chemin (étape 5). |
| `Port 8010 ist belegt` (le port 8010 est occupé) | Le récif tourne-t-il déjà dans une autre fenêtre ? Sinon, ajoute `--port 8020` à la fin. |
| « Il n’y a pas encore de poisson sur la clé » | Attrape un poisson avec l’épuisette au club. |
| Les poissons ne dansent pas | Autorise le micro dans le navigateur ou appuie sur la touche `D`. |

Questions et bugs : [Issues sur GitHub](https://github.com/lohbrandt/love-bln-world/issues).
