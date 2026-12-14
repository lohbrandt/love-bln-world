# Règles de style JavaScript

[Deutsch](STIL-JAVASCRIPT.de.md) · [English](STIL-JAVASCRIPT.en.md) · **Français** · [Español](STIL-JAVASCRIPT.es.md) · [中文](STIL-JAVASCRIPT.zh.md) · [Русский](STIL-JAVASCRIPT.ru.md)

En cas de doute, la version allemande fait foi.

Ces règles décrivent la façon dont le code de `src/web/` est déjà écrit. Le nouveau code les suit ; l'ancien code est adapté lorsqu'il est de toute façon modifié, et non dans des PR de refonte séparées.

## Langue

- Les noms, commentaires, noms de tests et messages d'erreur sont en **allemand** : `zeichne`, `halbhoehe`, `Schwarm`, `FARBEN`.
- Les tréma et le ß sont écrits en toutes lettres dans les noms : `ae`, `oe`, `ue`, `ss` (`Schildkroete3D`, `groesse`, `Boerse`).
  Dans les commentaires, les textes et les noms de tests, les tréma sont permis.
- L'anglais uniquement lorsqu'il est imposé de l'extérieur : interfaces du navigateur et de Node (`requestAnimationFrame`,
  `module.exports`), bibliothèques tierces, termes standard sans bon équivalent allemand (`seed`, `yaw`, `pitch`).

## Noms

| Élément | Écriture | Exemples |
|---|---|---|
| Fichiers | minuscules, allemand, tiret entre les mots | `raster.js`, `quallen-netz.js`, `fisch3d.js` |
| Tests | nom du fichier + `.test.js`, dans le même dossier | `raster.test.js` |
| Code tiers, réduit | nom d'origine + `.min.js` | `yuka.min.js` |
| Classes | PascalCase, nom commun | `Raster`, `Kamera`, `Fisch3D`, `FolgeVerhalten` |
| Version 3D d'une figure | nom + `3D` | `Qualle3D`, `Seestern3D` |
| Fonctions, méthodes | camelCase, verbe à l'impératif | `zeichne`, `setze`, `leeren`, `stelle` |
| Fonctions qui renvoient une valeur | camelCase, nom commun pour le résultat | `halbhoehe`, `abstand`, `strichzeichen` |
| Variables, champs | camelCase, nom commun | `spalten`, `tiefe`, `wiegPhase` |
| Constantes (fixes, à portée du module) | MAJUSCULES_AVEC_SOULIGNEMENTS | `RAMPE`, `PROFIL_S`, `SCHWIMM_RUHE` |
| Booléens | propriété ou question | `wiegen`, `istLeer`, `hatFutter` |

- Les noms courts (`i`, `x`, `n`, `t`) ne sont utilisés que dans de petites boucles et en mathématiques ; leur sens figure alors
  dans un commentaire (`t` = temps en secondes).
- Unités dans les noms lorsqu'elles ne sont pas évidentes : `dauerMs`, `breiteMm`, `winkelRad`.

## Structure d'un fichier

1. Première ligne : commentaire avec le nom du fichier et sa fonction, `// raster.js – Zeichenraster mit Tiefenpuffer …`.
2. Dessous, si nécessaire, un bloc de titres en MAJUSCULES pour les coordonnées, l'échelle et les performances.
3. Le code se trouve dans une enveloppe qui fonctionne dans le navigateur et sous Node :

```js
(function (wurzel) {
  "use strict";
  // …
  const API = { Raster, farbe };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
```

- Pas d'étape de compilation, pas de modules venant du réseau, rien n'est envoyé sur Internet (voir `CLAUDE.md`).
- Les outils qui ne fonctionnent que sous Node (par exemple `src/aufkleber/fischbild.js`) n'ont pas besoin de l'enveloppe.

## Mise en forme

- Indentation de deux espaces, pas de tabulations.
- Guillemets doubles pour les chaînes ; backticks uniquement avec des emplacements.
- Point-virgule à la fin de chaque instruction.
- `const` par défaut, `let` seulement si la valeur change, jamais `var`.
- Lignes d'environ 120 caractères au maximum ; plus longues seulement si un retour à la ligne rend la formule plus difficile à lire.
- Les valeurs numériques significatives deviennent des constantes avec commentaire : `const SAUM = 0.016; // Breite des dunklen Saums`.

## Commentaires

- Les commentaires expliquent le **pourquoi** et les unités, pas l'évident.
- Le code critique pour les performances indique ce qu'il ne fait pas : „`zeichne` legt nichts an".
- Les données venant de l'extérieur (manette, réseau) sont vérifiées et bornées ; le commentaire indique les limites.

## Tests

- `node:test` et `node:assert/strict`, aucune autre bibliothèque.
- Les noms de tests sont des phrases allemandes complètes qui décrivent le comportement :
  `test("Kamera: folgt gedämpft, Schwenk begrenzt, bleibt endlich", …)`.
- Le hasard uniquement via un `seed` fixe, afin que les tests soient reproductibles.
- D'abord le test, puis le code (développement piloté par les tests, voir `CLAUDE.md`).
