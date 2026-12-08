# Instalar y arrancar el Arrecife de peces payaso

[Deutsch](INSTALLATION.de.md) · [English](INSTALLATION.en.md) · [Français](INSTALLATION.fr.md) · [Español](INSTALLATION.es.md) · [中文](INSTALLATION.zh.md) · [Русский](INSTALLATION.ru.md)

_Traducción. En caso de duda, prevalece la versión alemana._

Esta guía es para todo el mundo, incluso sin experiencia en programación. Necesitas unos 15 minutos.

El arrecife tiene dos vistas:

- **Casa:** tu pez payaso de la memoria USB. La cámara lo sigue y baila al ritmo de la música de la sala.
- **Panorama:** todo el arrecife de un club, incluso en varias pantallas, con la bolsa de peces.

Todo funciona solo en tu ordenador. No hay cuentas y no se envía nada a internet.

## 1. Qué necesitas

- Un ordenador con macOS, Windows o Linux
- Un navegador (Safari, Chrome, Firefox o Edge)
- **Python 3** (el programa que arranca el pequeño servidor)
- **Git** (descarga el proyecto y, más adelante, las actualizaciones) o la aplicación **GitHub Desktop**

## 2. Abrir la terminal

La terminal es una ventana en la que se escriben comandos. Escribes (o copias) cada comando y luego pulsas Enter.

| Sistema | Cómo abrir la terminal |
|---|---|
| macOS | Pulsa `Cmd` + `Espacio`, escribe «Terminal» y pulsa Enter |
| Windows | Pulsa la tecla `Windows`, escribe «PowerShell» y pulsa Enter |
| Linux | Normalmente `Ctrl` + `Alt` + `T`; si no, busca «Terminal» en el menú |

Consejo: un comando en un recuadro gris se escribe exactamente así. El texto después de `#` es solo una explicación.

## 3. Instalar Python y Git

Primero comprueba si ya tienes ambos:

```sh
python3 --version     # Windows: py --version
git --version
```

Si aparece un número de versión (p. ej. `Python 3.12.1`), ya lo tienes todo. Si no:

- **macOS:** escribe `xcode-select --install` en la terminal y sigue la ventana. Esto instala Git y Python 3.
- **Windows:** descarga Python de [python.org/downloads](https://www.python.org/downloads/). Al instalar, marca **«Add python.exe to PATH»**. Descarga Git de [git-scm.com](https://git-scm.com/download/win) e instálalo con las opciones por defecto. Después, cierra la terminal y vuelve a abrirla.
- **Linux (Debian, Ubuntu):** `sudo apt install python3 git`

## 4. Conseguir el proyecto

### Opción A: con la terminal (git)

```sh
cd ~                  # ir a tu carpeta de usuario
git clone https://github.com/lohbrandt/love-bln-world.git
cd love-bln-world
```

Más adelante, descargas las novedades así (dentro de la carpeta `love-bln-world`):

```sh
git pull
```

### Opción B: sin terminal, con GitHub Desktop

1. Descarga e instala [GitHub Desktop](https://desktop.github.com/) (macOS y Windows). No hace falta una cuenta de GitHub para clonar un proyecto público; la aplicación te la pedirá, pero puedes saltarte ese paso.
2. Menú **File → Clone Repository → URL**, escribe `https://github.com/lohbrandt/love-bln-world`, elige una carpeta de destino y pulsa **Clone**.
3. Más adelante: haz clic arriba en **Fetch origin** y luego en **Pull origin** para descargar las novedades.
4. Para arrancar el arrecife (paso 5) necesitas la terminal una vez de todas formas: en GitHub Desktop, **Repository → Open in Terminal** (Windows: **Open in Command Prompt**) la abre directamente en la carpeta correcta.

### Si prefieres un entorno de desarrollo (IDE)

Un IDE es un programa para leer y editar código. Recomendación: [Visual Studio Code](https://code.visualstudio.com/) (gratis, todos los sistemas).

1. Abre VS Code, elige **File → Open Folder** y selecciona la carpeta `love-bln-world`.
2. El menú **Terminal → New Terminal** abre una terminal abajo, ya en la carpeta correcta.
3. Allí funcionan todos los comandos de esta guía, también `git pull`.
4. A la izquierda, en **Source Control** (icono con una bifurcación), ves los cambios; **…→ Pull** descarga las novedades.

## 5. Arrancar

En la terminal, dentro de la carpeta `love-bln-world`:

**Casa – tu pez de la memoria USB:**

```sh
python3 ipad/riff.py zuhause --stick RUTA-A-LA-MEMORIA
```

Windows: `py ipad\riff.py zuhause --stick E:\`

Así se escribe la ruta de la memoria USB:

| Sistema | Ruta a la memoria USB |
|---|---|
| macOS | `/Volumes/NOMBRE-DE-LA-MEMORIA` |
| Windows | Letra de unidad, p. ej. `E:\` |
| Linux | `/media/TU-NOMBRE-DE-USUARIO/NOMBRE-DE-LA-MEMORIA` |

Consejo: puedes arrastrar la memoria USB desde el Finder o el Explorador a la ventana de la terminal, y la ruta aparece sola.

Sin `--stick`, el programa usa la carpeta de prueba `ipad/boerse-demo`.

**Panorama – todo el arrecife:**

```sh
python3 ipad/riff.py panorama
```

El navegador se abre solo. Haz clic en **Toca para empezar** y permite el micrófono; entonces los peces bailan al ritmo de la música. Sin micrófono: **iniciar demo** o la tecla `D`.

La ventana de la terminal debe seguir abierta mientras el arrecife esté funcionando. **Para salir:** `Ctrl` + `C` en la terminal.

## 6. ¿Qué pez nada en casa?

En la memoria USB hay como máximo dos peces (archivos `fisch-….json`).

- **En el primer arranque** se elige uno de los dos al azar.
- **Después,** siempre nada el pez que llegó más recientemente del club a la memoria USB.
- **Si no llegó nada nuevo,** se queda el pez anterior.

El programa lo recuerda en el archivo `zuhause.json` de la memoria USB. No escribe nada más allí. En casa los peces no se multiplican; eso solo ocurre en el club.

## 7. Teclas

| Tecla | |
|---|---|
| `D` | Música de demostración en lugar del micrófono |
| `F` | Pantalla completa |
| `G` | Brillo activado/desactivado (ahorra capacidad de proceso) |
| `H` | Ayuda |

## 8. Si algo no funciona

| Mensaje | Solución |
|---|---|
| `command not found: python3` | Paso 3. En Windows, prueba `py` en lugar de `python3`. |
| `Ordner nicht gefunden` (carpeta no encontrada) | ¿Está conectada la memoria USB? Revisa la ruta (paso 5). |
| `Port 8010 ist belegt` (el puerto 8010 está ocupado) | ¿Ya está funcionando el arrecife en otra ventana? Si no, añade `--port 8020` al final. |
| «Todavía no hay ningún pez en la memoria USB» | Atrapa un pez con la red en el club. |
| Los peces no bailan | Permite el micrófono en el navegador o pulsa la tecla `D`. |

Preguntas y errores: [Issues en GitHub](https://github.com/lohbrandt/love-bln-world/issues).
