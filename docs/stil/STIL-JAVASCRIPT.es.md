# Reglas de estilo JavaScript

[Deutsch](STIL-JAVASCRIPT.de.md) · [English](STIL-JAVASCRIPT.en.md) · [Français](STIL-JAVASCRIPT.fr.md) · **Español** · [中文](STIL-JAVASCRIPT.zh.md) · [Русский](STIL-JAVASCRIPT.ru.md)

En caso de duda, rige la versión alemana.

Estas reglas describen cómo está ya escrito el código de `src/web/`. El código nuevo las sigue; el código antiguo se ajusta cuando se modifica de todos modos, no en PR de reestructuración propios.

## Idioma

- Los nombres, comentarios, nombres de pruebas y mensajes de error están en **alemán**: `zeichne`, `halbhoehe`, `Schwarm`, `FARBEN`.
- Las umlaut y la ß se escriben deletreadas en los nombres: `ae`, `oe`, `ue`, `ss` (`Schildkroete3D`, `groesse`, `Boerse`).
  En comentarios, textos y nombres de pruebas se permiten las umlaut.
- El inglés solo donde viene impuesto desde fuera: interfaces del navegador y de Node (`requestAnimationFrame`,
  `module.exports`), bibliotecas de terceros, términos estándar sin una buena palabra alemana (`seed`, `yaw`, `pitch`).

## Nombres

| Qué | Escritura | Ejemplos |
|---|---|---|
| Archivos | minúsculas, alemán, guion entre palabras | `raster.js`, `quallen-netz.js`, `fisch3d.js` |
| Pruebas | nombre del archivo + `.test.js`, en la misma carpeta | `raster.test.js` |
| Código de terceros, reducido | nombre original + `.min.js` | `yuka.min.js` |
| Clases | PascalCase, sustantivo | `Raster`, `Kamera`, `Fisch3D`, `FolgeVerhalten` |
| Versión 3D de una figura | nombre + `3D` | `Qualle3D`, `Seestern3D` |
| Funciones, métodos | camelCase, verbo en imperativo | `zeichne`, `setze`, `leeren`, `stelle` |
| Funciones que devuelven algo | camelCase, sustantivo para el resultado | `halbhoehe`, `abstand`, `strichzeichen` |
| Variables, campos | camelCase, sustantivo | `spalten`, `tiefe`, `wiegPhase` |
| Constantes (fijas, de todo el módulo) | MAYÚSCULAS_CON_GUIONES_BAJOS | `RAMPE`, `PROFIL_S`, `SCHWIMM_RUHE` |
| Booleanos | propiedad o pregunta | `wiegen`, `istLeer`, `hatFutter` |

- Los nombres cortos (`i`, `x`, `n`, `t`) solo en bucles pequeños y en matemáticas; su significado se indica entonces en un
  comentario (`t` = tiempo en segundos).
- Unidades en los nombres cuando no sean evidentes: `dauerMs`, `breiteMm`, `winkelRad`.

## Estructura de un archivo

1. Primera línea: comentario con el nombre del archivo y su propósito, `// raster.js – Zeichenraster mit Tiefenpuffer …`.
2. Debajo, si hace falta, un bloque de encabezados en MAYÚSCULAS para coordenadas, escala y rendimiento.
3. El código va dentro de un envoltorio que funciona en el navegador y en Node:

```js
(function (wurzel) {
  "use strict";
  // …
  const API = { Raster, farbe };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else wurzel.Riff3D = Object.assign(wurzel.Riff3D || {}, API);
})(typeof window !== "undefined" ? window : this);
```

- Sin paso de compilación, sin módulos desde la red, nada sale a internet (ver `CLAUDE.md`).
- Las herramientas que solo se ejecutan en Node (por ejemplo `src/aufkleber/fischbild.js`) no necesitan el envoltorio.

## Formato

- Sangría de dos espacios, sin tabuladores.
- Comillas dobles para las cadenas; las comillas invertidas solo con marcadores de posición.
- Punto y coma al final de cada sentencia.
- `const` por defecto, `let` solo cuando el valor cambia, nunca `var`.
- Líneas de hasta unos 120 caracteres; las más largas solo si un salto de línea hace la fórmula más legible.
- Los valores numéricos con significado se convierten en constantes con comentario: `const SAUM = 0.016; // Breite des dunklen Saums`.

## Comentarios

- Los comentarios explican el **porqué** y las unidades, no lo obvio.
- El código crítico para el rendimiento indica lo que no hace: „`zeichne` legt nichts an".
- Los datos desde fuera (joystick, red) se comprueban y se limitan; el comentario indica los límites.

## Pruebas

- `node:test` y `node:assert/strict`, sin otras bibliotecas.
- Los nombres de las pruebas son frases alemanas completas que describen el comportamiento:
  `test("Kamera: folgt gedämpft, Schwenk begrenzt, bleibt endlich", …)`.
- El azar solo a través de un `seed` fijo, para que las pruebas sean repetibles.
- Primero la prueba, luego el código (guiado por pruebas, ver `CLAUDE.md`).
