# RFC 0002 – Preguntas abiertas de hardware

**Sprachen / Languages:** [Deutsch](hardware-fragen.md) · [English](hardware-fragen.en.md) · [Français](hardware-fragen.fr.md) · [Español](hardware-fragen.es.md) · [中文](hardware-fragen.zh.md) · [Русский](hardware-fragen.ru.md)

*En caso de duda, prevalece la versión alemana.* Volver al [RFC 0002](../0002-fisch-traeger.es.md).

Persona de contacto: **Henry Dankert**, Advanced Senior Hardware Developer (ingeniero eléctrico diplomado, TU Dresden), supporter de love-bln-world. Las respuestas, por favor, como comentario al pull request o directamente en este archivo.

## Chip

1. ¿Basta NTAG 424 DNA (archivo NDEF de 256 bytes) para dos peces de 112 bytes cada uno más la cabecera NDEF, o es DESFire EV3 la opción más segura?
2. ¿Puede ajustarse el identificador aleatorio (Random ID) en NTAG 424 DNA de modo que Android y iPhone sigan leyendo el chip como NDEF?
3. ¿Cómo se comporta el chip si se retira durante la escritura? ¿Existe una protección contra datos escritos a medias (tearing), o debe el software gestionarlo?
4. ¿Cuántas escrituras soporta el chip? Por visita al club son aproximadamente dos.
5. ¿Existen alternativas abiertas y verificables a NXP que tengan las mismas propiedades?

## Formato físico

6. ¿Qué formato encaja en un club: pulsera (silicona, tela), llavero, tarjeta, adhesivo? ¿Qué resiste sudor, cerveza, lavadora y una noche en la pista de baile?
7. ¿A qué distancia puede leerse el chip de forma realista, con lectores normales y con técnica construida a propósito? (Pregunta sobre la lectura furtiva en la cola.)
8. ¿Se pueden unir memoria USB y chip en un solo objeto, por ejemplo una memoria USB con chip NFC integrado, sin que ambas memorias se mezclen?

## Lectores

9. ¿Qué lector USB recomiendas para ordenadores en casa (macOS, Windows, Linux) con controladores abiertos (PC/SC, libnfc)?
10. ¿Qué lector para el salabre en el club: robusto, limpiable sin contacto, con respuesta por luz o sonido que se perciba con música alta y en la oscuridad?
11. ¿Interfieren con la lectura el metal (barra, rejillas) o las instalaciones de iluminación potentes y la radiofrecuencia en el club?

## Costes y adquisición

12. Costes unitarios aproximados de chip, formato físico y lector para 100, 1.000 y 10.000 unidades, para que los clubes puedan planificar (solo orden de magnitud, no ofertas).
13. ¿Hay fabricantes que suministren chips sin claves establecidas de antemano, para que las claves surjan solo en la comisión de clubes?
