# RFC 0002 – Seguridad y protección de datos

**Sprachen / Languages:** [Deutsch](sicherheit.md) · [English](sicherheit.en.md) · [Français](sicherheit.fr.md) · [Español](sicherheit.es.md) · [中文](sicherheit.zh.md) · [Русский](sicherheit.ru.md)

*En caso de duda, prevalece la versión alemana.* Volver al [RFC 0002](../0002-fisch-traeger.es.md).

## 1. Qué se debe proteger

| Qué                                   | Por qué                                                     |
|---------------------------------------|-------------------------------------------------------------|
| Anonimato de las personas invitadas   | RFC 0001, sección 7: ningún almacenamiento de datos personales |
| Número total limitado de peces        | RFC 0001, 3.2: el límite lo fija el CCC                     |
| Cada pez existe una sola vez          | Bolsa de peces v2: en el acuario o en un soporte, nunca en ambos |

## 2. Atacantes con los que contamos

- **Persona invitada que quiere multiplicar peces** sin ir al club: copia archivos o chips, inventa peces.
- **Lector ajeno** en las inmediaciones (teléfono en la cola): quiere reconocer a las personas invitadas.
- **Club curioso o comprometido**: quiere vincular las visitas de personas concretas a lo largo de varias noches o clubes.
- **Club comprometido con su propia clave de firma**: emite cuantos peces válidamente firmados quiera; solo lo limita el cupo del registro.

## 3. Falsificar y copiar

| Ataque                          | Memoria USB                   | chip sencillo (NTAG 215/216)  | chip seguro (NTAG 424 DNA, DESFire)   |
|---------------------------------|-------------------------------|-------------------------------|---------------------------------------|
| Inventar un pez                 | La firma lo impide            | La firma lo impide            | La firma lo impide                    |
| Copiar un pez                   | trivial                       | fácil (copiar los bytes)      | fácil (NDEF legible libremente, véase abajo)            |
| Introducir la copia en el club  | El club detecta el duplicado solo con registro | ídem          | El chip demuestra su autenticidad mediante consulta AES, si el club conoce la clave |

Conclusiones:

- El pez está en el chip como NDEF legible libremente, porque solo así lo lee en casa cualquier teléfono (Web NFC, Core NFC). Cualquiera puede copiar los bytes a un chip sencillo o a una memoria USB. La clave AES del chip seguro solo demuestra que el chip es auténtico, no que el pez sea único.
- Cada club DEBE comprobar al registrar la entrada si el identificador del pez ya está nadando. Dentro de un club, con una lista local; entre clubes, solo con un registro común.
- El identificador se asigna de nuevo en cada emisión. Así, una copia pierde su valor tras la siguiente visita del original a un club, pero entre clubes solo con el registro común. Gana quien se registra primero: una copia puede adelantarse al original y desplazarlo.
- Los chips seguros trasladan el problema a la gestión de claves. Es habitual una clave propia por chip, derivada de una clave maestra; la clave maestra la guarda la Clubcommission, no cada club; el sistema y el registro los administra el CCC (ambos sujetos a su aprobación). Una única clave en todos los clubes DEBE rechazarse. Registrar la entrada sin conexión exigiría la clave maestra en cada lector de club, es decir, justo el único punto de ataque que este RFC rechaza. Si no, quedan un servicio en línea que derive la clave del chip o un módulo de seguridad (SAM) en el lector. Qué opción es algo abierto (pregunta al CCC y a Henry Dankert).
- No existe protección completa contra la copia mientras se lea en casa sin conexión y sin cuenta. Es intencionado: en casa los peces no se reproducen, de modo que una copia allí no perjudica.

## 4. Anonimato

- En ningún soporte figuran nombre, fecha de nacimiento, dirección de correo, entrada o documento de identidad. El "nombre" es el nombre del pez, de libre elección.
- El UID de un chip NFC sencillo es fijo y único en todo el mundo. El software del club NO DEBE almacenarlo ni registrarlo. En el piloto, el identificador aleatorio (Random ID) de los chips seguros DEBERÍA estar activado.
- El identificador del pez cambia en cada emisión. Así no es posible seguir a un pez a lo largo de muchas noches.
- Los ordenadores del salabre no almacenan las horas de entregas individuales, solo contadores por noche.
- El chip no tiene batería y solo se lee a pocos centímetros. Una lectura "al pasar" desde mayor distancia no se excluye con técnica especial; Henry Dankert debería evaluar el alcance.

## 5. Propuesta para el futuro registro

Solo como base de discusión para la Clubcommission y el CCC. El CCC administra el registro, la clave maestra de los chips la guarda la Clubcommission (sujeta a su aprobación); la implementación corresponde al CCC (RFC 0001, 7).

- Entrada "nacido": hash del pez (SHA-256 sobre la forma abreviada y la firma), hashes de los progenitores, club, día. Ninguna persona.
- Entrada "en tierra" / "en el arrecife": solo hash y estado, sin hora más precisa que el día.
- Contingente: cuántos peces como máximo pueden vivir por país, verificable públicamente.
- Entrada "confianza retirada": solo hash y día, válida durante 1 año, ninguna persona (RFC 0001, 4.1). El bloqueo se puede eludir; se acepta en favor del anonimato.
- La forma la decide el CCC (RFC 0001, 3.2). Propuesta: en lugar de una cadena de bloques con un nodo por club, un registro firmado en el que solo se puede añadir, con pocos operadores permanentes, que los clubes refrendan como testigos. Así un club no tiene que operar nada.
- Riesgo: un registro público de hashes puede, aun así, revelar patrones de movimiento si los identificadores permanecen estables. De ahí el cambio de identificador en cada emisión.
