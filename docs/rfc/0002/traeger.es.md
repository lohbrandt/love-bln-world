# RFC 0002 – Soportes y formato de datos

**Sprachen / Languages:** [Deutsch](traeger.md) · [English](traeger.en.md) · [Français](traeger.fr.md) · [Español](traeger.es.md) · [中文](traeger.zh.md) · [Русский](traeger.ru.md)

*En caso de duda, prevalece la versión alemana.* Volver al [RFC 0002](../0002-fisch-traeger.es.md).

## 1. La forma abreviada de un pez (48 bytes)

Hoy un pez es un archivo JSON de unos 440 bytes (ejemplo: `tests/e2e/stick/fisch-aaaaaaaa.json`). Para el chip es demasiado grande, por lo que existe una forma abreviada binaria fija. Todos los números en big-endian.

| Byte  | Longitud | Campo          | Contenido                                                              |
|-------|----------|----------------|------------------------------------------------------------------------|
| 0     | 1        | Versión        | `1`                                                                    |
| 1     | 8        | Identificador  | Número aleatorio, nuevo en cada emisión por un club (véase Seguridad, 4) |
| 9     | 2        | Club           | Número del club emisor en el registro de la comisión de clubes        |
| 11    | 2        | Día de emisión | Días desde el 1 de enero de 2026                                       |
| 13    | 16       | Nombre         | UTF-8, relleno con bytes nulos (en nombres chinos o cirílicos, de 5 a 8 caracteres) |
| 29    | 1        | Generación     | 0–255                                                                  |
| 30    | 2        | Edad           | en días de arrecife, como hoy `alter`                                  |
| 32    | 1        | Apareamientos  | 0–255                                                                  |
| 33    | 9        | Genoma         | `laenge`, `dicke`, `streifen`, `streifenBreite`, `farbe`, `flosse`, `mut`, `tanzliebe`, `rhythmus`, 1 byte cada uno (256 niveles en el rango de valores actual) |
| 42    | 2        | Edad máxima    | como hoy `erbgut.hoechstalter`, entero                                 |
| 44    | 4        | reservado      | Bytes nulos                                                            |

A esto se añade la **firma del club** sobre estos 48 bytes: Ed25519, 64 bytes. Un pez en el soporte necesita, por tanto, 112 bytes; dos peces, 224 bytes.

Consecuencias que conviene conocer:

- El genoma se redondea a 256 niveles. Después, un pez se ve mínimamente distinto de antes. Para el aspecto basta; si basta para la herencia, se comprobará en el código mediante pruebas.
- Verificación de la firma: en el navegador con Web Crypto (Ed25519, disponible en los navegadores actuales), en el ordenador con una biblioteca de Python de código abierto para Ed25519. La biblioteca estándar de Python no admite Ed25519; por ello, para esta única tarea rige una excepción a la regla "solo biblioteca estándar" (decisión de Steffen Lohbrandt, 8 de diciembre de 2026). Qué biblioteca se usará se fijará durante la implementación.
- El club y el día de emisión figuran en claro en la forma corta y los puede leer cualquier teléfono al alcance. Eso revela club y día y contradice "sin horas de visita" ([RFC 0002](../0002-fisch-traeger.es.md), sección 5). El identificador y la firma se mantienen hasta la siguiente emisión; el UID aleatorio del chip no impide, pues, el reconocimiento entretanto. Pregunta abierta: ¿sacar club y día de los datos legibles?

## 2. En la memoria USB

Como hoy, una carpeta con `fisch-<8 Zeichen>.json`. Lo nuevo es un campo `kurzform` en cada archivo, que contiene los 112 bytes en Base64. Los archivos antiguos sin `kurzform` siguen siendo legibles, pero cuentan como "no firmados" y NO PUEDEN reproducirse en el club una vez introducida la verificación.

## 3. En el chip NFC

Un registro NDEF de tipo "tipo externo" `love-bln-world.org:fisch` (nombre provisional) con el contenido:

```
1 Byte  Anzahl Fische (0, 1 oder 2)
je Fisch 112 Byte (Kurzform + Signatur)
```

Como máximo 225 bytes de datos útiles más unos pocos bytes de cabecera NDEF.

| Chip              | memoria libre para NDEF  | claves AES    | identificador aleatorio | Idoneidad                   |
|-------------------|--------------------------|---------------|-------------------|-----------------------------|
| NTAG 213          | 144 bytes                | no            | no                | demasiado pequeño para 2 peces |
| NTAG 215 / 216    | 504 / 888 bytes          | no            | no                | pruebas y desarrollo        |
| NTAG 424 DNA      | 256 bytes (archivo NDEF) | sí, 5 unidades| sí                | propuesta para el piloto    |
| MIFARE DESFire EV3| 2, 4 u 8 KB              | sí            | sí                | alternativa, más margen     |

Datos según las hojas de características de NXP; antes de un pedido, Henry Dankert comprueba los valores exactos (véase [Preguntas de hardware](hardware-fragen.es.md)).

Por qué NTAG 424 DNA para el piloto: la memoria alcanza justo (2 bytes NLEN + 3 bytes de cabecera de registro + 24 bytes de nombre de tipo + 225 bytes de datos = 254 de 256 bytes; un nombre de tipo más largo no cabría), Android y iPhone lo leen, y puede ocultar el número de serie fijo (UID) tras un número aleatorio. Sin esta función, el UID es un identificador de por vida con el que cualquier lector puede reconocer a la persona invitada.

## 4. Lectura en casa

| Dispositivo                   | Vía                                                                                  | Estado                    |
|-------------------------------|--------------------------------------------------------------------------------------|---------------------------|
| Teléfono Android              | Web NFC en Chrome directamente en `zuhause.html`, sin aplicación, sin red            | factible                  |
| Ordenador con lector USB      | Un programa auxiliar lee el chip y deja los peces como carpeta de memoria; la aplicación no cambia | factible, necesita PC/SC (no está en la biblioteca estándar de Python) |
| iPhone                        | aplicación propia con Core NFC; Safari no admite Web NFC                             | más adelante              |

Así, la aplicación Zuhause siempre ve una carpeta. Le es indiferente si procede de una memoria USB o de un chip.

## 5. Entrega en el club

Lector en el salabre (barra, entrada o guardarropa, lo decide el club).

1. **Pez al arrecife:** La persona invitada apoya el chip. El club lee y comprueba el pez, escribe el chip sin ese pez y lo relee como control. Solo entonces el pez nada en el acuario.
2. **Pez a casa:** El club escribe en el chip el pez con un identificador nuevo y una firma reciente, relee y solo entonces lo retira del acuario.
3. **Escritura interrumpida** (chip retirado demasiado pronto): El club actúa solo tras una relectura exitosa; no es una garantía: si la escritura tuvo éxito pero la relectura no, el club la da por fallida y el pez existe por duplicado (en el chip y en el acuario). Un registro pendiente por identificador de pez, resuelto en el siguiente contacto, es una solución abierta. Si el propio chip impide con seguridad un NDEF escrito a medias es una cuestión de hardware.
4. **Memoria USB en el club:** los mismos pasos a través del puerto USB del ordenador del salabre, como hoy.
