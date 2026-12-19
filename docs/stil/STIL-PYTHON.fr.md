# Règles de style Python

[Deutsch](STIL-PYTHON.de.md) · [English](STIL-PYTHON.en.md) · **Français** · [Español](STIL-PYTHON.es.md) · [中文](STIL-PYTHON.zh.md) · [Русский](STIL-PYTHON.ru.md)

*En cas de doute, la version allemande fait foi.*

Ces règles décrivent la manière dont `src/riff.py`, `src/riff_server.py` et les tests dans `tests/python/` sont déjà écrits.
La base est PEP 8 ; là où ce document s'en écarte, ce document s'applique.

## Langue

- Les noms, docstrings, commentaires et noms de tests sont en **allemand** : `lies_fisch`, `waehle_zuhause`, `baue_server`.
- Les umlauts et le ß sont épelés dans les noms : `ae`, `oe`, `ue`, `ss` (`zurueck`, `MAX_ZURUECK`).
  Dans les docstrings, commentaires et textes, les umlauts sont autorisés.
- L'anglais uniquement là où Python ou la bibliothèque standard l'impose : `main`, `do_GET`, `log_message`, `setUp`.

## Noms

| Élément | Graphie | Exemples |
|---|---|---|
| Fichiers, modules | minuscules, allemand, tiret bas entre les mots | `riff.py`, `riff_server.py`, `aufkleber.py` |
| Tests | `test_` + nom du module, dans `tests/python/` | `test_riff.py`, `test_aufkleber.py` |
| Classes | PascalCase, nom | `Frisch`, `AufkleberTest` |
| Fonctions, méthodes | snake_case, verbe à l'impératif | `starte`, `baue_server`, `antworte`, `lies_fisch` |
| Fonctions qui renvoient un résultat | snake_case, nom pour le résultat | `fische`, `eigene_herkunft`, `kontur` |
| Variables, paramètres | snake_case, nom | `ordner`, `datei`, `zelle_b` |
| Constantes (au niveau du module) | MAJUSCULES_AVEC_TIRETS_BAS | `HIER`, `MAX_BYTES`, `EBENEN`, `SPRACHEN` |
| Méthodes de test | `test_` + phrase en snake_case | `test_zuhause_zeigt_die_seite_und_den_fisch_vom_stick` |
| Usage interne uniquement | tiret bas initial | `_falsche_vorlage.json` |

- Noms courts (`i`, `x`, `v`, `f`) uniquement dans les petites boucles ou expressions.
- Unités dans les noms lorsqu'elles ne sont pas évidentes : `breite_mm`, `dauer_s`, `MAX_BYTES`.

## Structure d'un fichier

1. `#!/usr/bin/env python3` pour les scripts lancés directement.
2. Docstring de module : première ligne `datei.py – ce qu'il fait`, en dessous l'appel, les interfaces et les limites.
3. Imports : d'abord la bibliothèque standard, par ordre alphabétique, puis les modules propres.
4. Constantes, puis fonctions et classes, et enfin `main()` et
   `if __name__ == "__main__": sys.exit(main())`.

## Dépendances

- **Uniquement la bibliothèque standard.** Seule exception : une bibliothèque Ed25519 open source pour vérifier
  les signatures des poissons (RFC 0002, voir `CLAUDE.md`).
- Rien ne part sur internet ; le serveur ne se lie qu'à `127.0.0.1`.
- Les outils qui n'appartiennent pas à l'application Riff elle-même (par exemple les images d'aperçu) peuvent en
  utiliser davantage pendant le développement, mais ils n'aboutissent pas dans le dépôt.

## Forme

- Indentation de quatre espaces.
- Guillemets doubles ; f-strings pour les textes composés.
- Lignes jusqu'à 120 caractères.
- Ouvrir les fichiers toujours avec `encoding="utf-8"` ; écrire le JSON avec `ensure_ascii=False`.
- Chemins avec `pathlib.Path` ; le dossier du module s'appelle `HIER`.
- Les annotations de type sont permises mais pas nécessaires. Qui les utilise, les utilise dans tout le fichier.

## Erreurs et données venues de l'extérieur

- Les données de la clé USB, des modèles ou du réseau sont des entrées venues de l'extérieur : vérifier, borner,
  ne transmettre que comme texte.
- Les entrées invalides lèvent `ValueError` avec un message en allemand qui indique ce qui est permis :
  `raise ValueError("form muss 'rund' oder 'rechteck' sein")`.
- Les réponses HTTP en erreur sont du JSON avec un champ `"art"` en snake_case : `{"art": "ordner_fehlt"}`.

## Tests

- `unittest` de la bibliothèque standard ; lancement via `npm run test:unit`.
- Une classe de test par thème, avec des noms de tests sous forme de phrase qui décrit le comportement.
- Les tests nettoient ce qu'ils créent (`try` / `finally` ou `tempfile`).
- Les tests qui ont besoin d'un programme externe (comme Node) sont ignorés avec `unittest.skipUnless` s'il manque.
- D'abord le test, puis le code (piloté par les tests, voir `CLAUDE.md`).
