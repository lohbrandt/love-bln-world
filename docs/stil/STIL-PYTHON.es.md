# Reglas de estilo de Python

[Deutsch](STIL-PYTHON.de.md) · [English](STIL-PYTHON.en.md) · [Français](STIL-PYTHON.fr.md) · **Español** · [中文](STIL-PYTHON.zh.md) · [Русский](STIL-PYTHON.ru.md)

*En caso de duda, rige la versión alemana.*

Estas reglas describen cómo ya están escritos `src/riff.py`, `src/riff_server.py` y las pruebas en `tests/python/`.
La base es PEP 8; donde este documento difiera, rige este documento.

## Idioma

- Los nombres, docstrings, comentarios y nombres de pruebas están en **alemán**: `lies_fisch`, `waehle_zuhause`, `baue_server`.
- Las umlaut y la ß se escriben por extenso en los nombres: `ae`, `oe`, `ue`, `ss` (`zurueck`, `MAX_ZURUECK`).
  En docstrings, comentarios y textos se permiten las umlaut.
- Inglés solo donde lo exige Python o la biblioteca estándar: `main`, `do_GET`, `log_message`, `setUp`.

## Nombres

| Qué | Escritura | Ejemplos |
|---|---|---|
| Archivos, módulos | minúsculas, alemán, guion bajo entre palabras | `riff.py`, `riff_server.py`, `aufkleber.py` |
| Pruebas | `test_` + nombre del módulo, en `tests/python/` | `test_riff.py`, `test_aufkleber.py` |
| Clases | PascalCase, sustantivo | `Frisch`, `AufkleberTest` |
| Funciones, métodos | snake_case, verbo en imperativo | `starte`, `baue_server`, `antworte`, `lies_fisch` |
| Funciones que devuelven algo | snake_case, sustantivo para el resultado | `fische`, `eigene_herkunft`, `kontur` |
| Variables, parámetros | snake_case, sustantivo | `ordner`, `datei`, `zelle_b` |
| Constantes (de todo el módulo) | MAYÚSCULAS_CON_GUION_BAJO | `HIER`, `MAX_BYTES`, `EBENEN`, `SPRACHEN` |
| Métodos de prueba | `test_` + frase en snake_case | `test_zuhause_zeigt_die_seite_und_den_fisch_vom_stick` |
| Solo interno | guion bajo inicial | `_falsche_vorlage.json` |

- Nombres cortos (`i`, `x`, `v`, `f`) solo en bucles pequeños o expresiones.
- Unidades en los nombres cuando no sean evidentes: `breite_mm`, `dauer_s`, `MAX_BYTES`.

## Estructura de un archivo

1. `#!/usr/bin/env python3` para scripts que se inician directamente.
2. Docstring del módulo: primera línea `datei.py – qué hace`; debajo, la llamada, las interfaces y los límites.
3. Importaciones: primero la biblioteca estándar, en orden alfabético; después, los módulos propios.
4. Constantes, luego funciones y clases, y al final `main()` y
   `if __name__ == "__main__": sys.exit(main())`.

## Dependencias

- **Solo la biblioteca estándar.** Única excepción: una biblioteca Ed25519 de código abierto para comprobar las
  firmas de los peces (RFC 0002, ver `CLAUDE.md`).
- Nada sale a internet; el servidor solo se enlaza a `127.0.0.1`.
- Las herramientas que no forman parte de la propia app Riff (por ejemplo, imágenes de vista previa) pueden usar
  más durante el desarrollo, pero no acaban en el repositorio.

## Forma

- Sangría de cuatro espacios.
- Comillas dobles; f-strings para los textos compuestos.
- Líneas de hasta 120 caracteres.
- Abrir los archivos siempre con `encoding="utf-8"`; escribir JSON con `ensure_ascii=False`.
- Rutas con `pathlib.Path`; la carpeta del módulo se llama `HIER`.
- Las anotaciones de tipo están permitidas, pero no son necesarias. Quien las use, las usa en todo el archivo.

## Errores y datos externos

- Los datos del stick, de las plantillas o de la red son entrada externa: comprobar, acotar y pasar solo como texto.
- Las entradas no válidas lanzan `ValueError` con un mensaje en alemán que dice qué está permitido:
  `raise ValueError("form muss 'rund' oder 'rechteck' sein")`.
- Las respuestas HTTP con error son JSON con un campo `"art"` en snake_case: `{"art": "ordner_fehlt"}`.

## Pruebas

- `unittest` de la biblioteca estándar; se ejecuta con `npm run test:unit`.
- Una clase de prueba por tema; nombres de prueba como frase que describe el comportamiento.
- Las pruebas limpian lo que crean (`try` / `finally` o `tempfile`).
- Las pruebas que necesitan un programa ajeno (como Node) se omiten con `unittest.skipUnless` si falta.
- Primero la prueba, luego el código (guiado por pruebas, ver `CLAUDE.md`).
