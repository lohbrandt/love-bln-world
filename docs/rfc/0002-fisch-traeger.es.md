# RFC love-bln-world-0002: Memoria USB y chip NFC como soportes de los peces

**Sprachen / Languages:** [Deutsch](0002-fisch-traeger.md) · [English](0002-fisch-traeger.en.md) · [Français](0002-fisch-traeger.fr.md) · [Español](0002-fisch-traeger.es.md) · [中文](0002-fisch-traeger.zh.md) · [Русский](0002-fisch-traeger.ru.md)

*En caso de duda, prevalece la versión alemana.*

| Campo     | Valor                                                                                                  |
|-----------|--------------------------------------------------------------------------------------------------------|
| Documento | RFC love-bln-world-0002                                                                                |
| Estado    | Borrador, abierto a comentarios. Nada de esto está construido.                                         |
| Referencia| [RFC 0001](0001-love-bln-world.es.md), secciones 3.1, 3.2 y 7                                          |
| Autores   | Steffen Lohbrandt; elaborado con Claude, un asistente de IA de Anthropic (sin afiliación con Anthropic) |
| Hardware  | Persona de contacto: Henry Dankert, Advanced Senior Hardware Developer (ingeniero eléctrico diplomado, TU Dresden) |
| Fecha     | 8 de diciembre de 2026                                                                                 |

## 1. De qué se trata

Un pez payaso lleva sus peces, como máximo 2, del club a casa y de vuelta. Hoy el soporte es una memoria USB: el club guarda cada pez en la memoria como un pequeño archivo `fisch-<8 Zeichen>.json` (unos 440 bytes), y la aplicación Zuhause (`src/riff.py zuhause --stick ORDNER`) lo lee desde allí.

Este documento describe cómo se incorpora un **chip NFC como segundo soporte, equivalente al primero**. La memoria USB se mantiene. Un pez PUEDE estar en uno de los dos soportes, nunca en ambos a la vez.

## 2. Objetivos y no objetivos

Objetivos:

- Memoria y chip son equivalentes: los mismos peces, las mismas reglas, la misma aplicación.
- Zuhause funciona sin internet y sin cuenta.
- Las personas invitadas siguen siendo anónimas. Ni el chip ni la memoria llevan datos personales.
- Falsificar y copiar se dificulta tanto como es honestamente posible con software abierto, y se nombran los límites.

No objetivos:

- Ni pago, ni entrada, ni control de acceso mediante el chip.
- Ni localización, ni rastreo, ni vinculación con entrada o documento de identidad.
- La forma del registro común y firmado (por ejemplo, una cadena de bloques) no se fija aquí. Según el RFC 0001, 3.2, la decide el Chaos Computer Club, siempre que este dé su consentimiento.

## 3. Propuesta en breve

1. **Un formato de datos para ambos soportes.** Cada pez recibe una forma abreviada de 48 bytes (identificador, nombre, genoma, edad) y la firma del club que lo emitió (64 bytes). Así caben dos peces en cada uno de los chips propuestos. En la memoria USB se guarda junto al archivo JSON actual; en el chip, en un registro NDEF. Detalles: [Soportes y formato de datos](0002/traeger.es.md).
2. **El pez mismo está en el soporte, no solo una referencia.** Así Zuhause funciona sin conexión y nadie tiene que preguntar a un servidor quién está mirando qué pez.
3. **Chip para el piloto: NTAG 424 DNA**, como alternativa MIFARE DESFire EV3. Ambos admiten claves AES y un identificador aleatorio (Random ID). Chips sencillos como NTAG 215/216 bastan para pruebas.
4. **Lectura en casa:** teléfono Android directamente en la página Zuhause (Web NFC en el navegador Chrome); ordenador con lector USB mediante un pequeño programa auxiliar que representa el chip como una carpeta, de modo que la aplicación no cambia. El iPhone necesita una aplicación propia (Core NFC) y llegará más tarde. El teléfono es solo un lector, no un portador: los peces nunca están en el teléfono ni en una cartera digital (wallet).
5. **Entrega en el club:** lector en el salabre. Al apoyar el chip, el pez pasa al acuario y se vacía su lugar en el chip; al marcharse, a la inversa. El club solo libera un pez cuando la escritura se ha comprobado con éxito.
6. **Protección contra falsificación mediante firma, protección contra copia a cargo del club.** Detalles y límites: [Seguridad y protección de datos](0002/sicherheit.es.md).

El siguiente modelo de capas resume la propuesta: del pez, pasando por el soporte y el lector, hasta el futuro registro.

```mermaid
flowchart TB
    subgraph L1["Pez (datos)"]
        F1["Forma abreviada, 48 bytes: identificador, nombre, genoma, edad"]
        F2["Firma del club que lo emitió, 64 bytes"]
    end
    subgraph L2["Soporte: como máximo 2 peces, un pez nunca en ambos soportes a la vez"]
        G1["Memoria USB: forma abreviada junto al archivo JSON actual"]
        G2["Chip NFC: forma abreviada en un registro NDEF. Para el piloto NTAG 424 DNA, como alternativa MIFARE DESFire EV3"]
    end
    subgraph L3["Lector"]
        H1["En casa: teléfono Android (Web NFC en el navegador Chrome) u ordenador con lector USB y programa auxiliar"]
        H2["El teléfono es solo un lector, no un portador: los peces nunca están en el teléfono ni en una cartera digital (wallet)"]
        H3["Más tarde: iPhone con una aplicación propia (Core NFC)"]
        H4["En el club: lector en el salabre, el pez pasa al acuario, al marcharse a la inversa"]
        H5["Abierto: si un club puede registrar la entrada sin conexión sin poner la clave maestra en cada lector"]
    end
    subgraph L4["Registro común y firmado: la forma la decide el CCC, no se fija aquí"]
        K1["La referencia no se almacena, sino que se calcula: SHA-256 sobre la forma abreviada y la firma (32 bytes)"]
        K2["Solo nacimientos, contingentes y el estado «nada / en tierra»"]
        K3["Ni personas ni horas de visita"]
        K4["Abierto: qué debe figurar exactamente, lo deciden la Clubcommission y el CCC, siempre que den su consentimiento"]
    end
    L1 --> L2 --> L3 --> L4
```

## 4. Qué consigue esto con honestidad y qué no

- Una firma impide que alguien invente peces nuevos. NO impide que alguien copie los bytes de un pez auténtico, ni en la memoria USB ni en un chip, tampoco en uno seguro, porque el pez es legible libremente.
- Las copias en casa son inofensivas: allí los peces no se reproducen (RFC 0001, 3.1).
- Lo decisivo es el momento en que un pez entra en un club. Allí SE DEBE comprobar si ese pez ya está nadando en otro lugar. Dentro de un club basta para ello una lista local. Entre clubes hace falta un registro común, y esa es precisamente la tarea de la futura cadena de bloques.
- Los chips con clave secreta (NTAG 424 DNA, DESFire) pueden demostrar que son el original. Pero eso solo ayuda si la gestión de claves está bien resuelta. Propuesta, sujeta a la aprobación de ambos: la Clubcommission guarda la clave maestra; el CCC administra el sistema y el registro. Una única clave en todos los clubes sería un único punto de ataque y queda excluida. La clave solo demuestra que el chip es auténtico, no que el pez sea único. Si un club puede registrar la entrada sin conexión sin poner la clave maestra en cada lector es algo abierto (derivación en línea o módulo de seguridad, véase Seguridad).

## 5. Conexión posterior con el registro

La referencia al futuro registro no se almacena, sino que se calcula: SHA-256 sobre la forma abreviada y la firma (32 bytes). Así el soporte no necesita red ni memoria adicional, y un club puede comprobar después el pez contra el registro. En el registro solo deben figurar nacimientos, contingentes y el estado "nada / en tierra", ni personas ni horas de visita. La forma la decide el CCC (RFC 0001, 3.2); qué debe figurar exactamente, la Clubcommission y el CCC. Propuestas: [Seguridad y protección de datos](0002/sicherheit.es.md), sección 5.

## 6. Hardware

La persona de contacto para cuestiones de hardware es Henry Dankert (supporter, véase RFC 0001). Las preguntas abiertas para él están reunidas en [Preguntas abiertas de hardware](0002/hardware-fragen.es.md).

## 7. Próximos pasos

1. Henry Dankert responde las preguntas de hardware; después, elección de chip, formato físico y lector.
2. Forma abreviada y firma como código (guiado por pruebas), primero la memoria USB, porque ya funciona.
3. Programa auxiliar "chip como carpeta" para ordenadores con lector; Web NFC en la página Zuhause para Android.
4. Piloto con pocos chips en un club.
5. Concepto de seguridad y registro con la Clubcommission y el CCC, siempre que den su consentimiento.
