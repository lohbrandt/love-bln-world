# RFC 0001 – Anonimato: modelo de amenazas y minimización de datos

**Sprachen / Languages:** [Deutsch](anonymitaet.md) · [English](anonymitaet.en.md) · [Français](anonymitaet.fr.md) · [Español](anonymitaet.es.md) · [中文](anonymitaet.zh.md) · [Русский](anonymitaet.ru.md)

*En caso de duda, prevalece la versión alemana.* Volver al [RFC 0001](../0001-love-bln-world.es.md), sección 7.

Estado: borrador para comentarios, sobre todo del Chaos Computer Club. Nada de esto ha sido verificado de forma independiente. Donde el código actual hace algo distinto de lo que aquí se exige, se indica expresamente (sección 5).

Las palabras clave DEBE, NO DEBE, DEBERÍA, NO DEBERÍA y PUEDE deben interpretarse como en el RFC 0001, sección 2.

## 1. De qué se trata

El RFC 0001 promete: las visitas a clubes no se almacenan ni se rastrean de forma personalizada. Este documento convierte esa promesa en afirmaciones comprobables. Dice contra quién se protege, qué datos hay en qué lugar, qué identificadores existen y dónde están los límites.

Referencia: [RFC 0002, Seguridad y protección de datos](../0002/sicherheit.es.md) trata la falsificación y la copia en la memoria USB y en el chip. Aquí se trata el anonimato en todas las partes: soporte, club, registro y casa.

## 2. Objetivos de protección

1. **Ninguna persona en el sistema.** Ninguna parte del software conoce el nombre, el documento de identidad, la entrada, la dirección de correo, el número de teléfono, la cuenta o el rostro de un pez payaso.
2. **No vinculabilidad de las visitas.** Quien disponga de los datos de dos noches de club NO DEBERÍA poder determinar que el mismo pez payaso estuvo dos veces. Esto vale para un solo club a lo largo de varias noches y para varios clubes entre sí.
3. **Minimización de datos.** Solo se almacena lo que una regla del RFC 0001 requiere forzosamente (como máximo 2 peces, reproducción solo en el club, vida útil de 1 año, número total limitado, "confianza retirada"). La hora, como máximo con precisión de día.
4. **Casa sin conexión.** En casa no se envían datos y no hace falta ninguna cuenta.
5. **Verificabilidad.** Cada afirmación de la sección 7 puede comprobarse en el código fuente abierto, a ser posible mediante una prueba automática.

## 3. No objetivos: lo que este concepto no logra

Con sinceridad desde el principio, para que nadie espere más:

- **La puerta te ve.** Quien entra en un club está físicamente presente allí. El personal de puerta, el personal del local, otras personas invitadas y, en su caso, las cámaras del club te ven. El software no puede anonimizar eso y no lo intenta.
- **La entrada y el pago** quedan fuera de este sistema. Una entrada personalizada revela tu visita, hagan lo que hagan los peces.
- **Tu teléfono** revela tu ubicación a la red móvil, al sistema operativo y a las aplicaciones. Eso queda fuera de este sistema.
- **Ninguna protección frente a un atacante que lo observe todo a la vez** (red, club, registro, cámaras).
- **Ningún asesoramiento jurídico.** No está aclarado si los datos de los peces son datos personales según el RGPD (sección 8).

El objetivo es más modesto: los peces no deben generar ningún rastro adicional que no existiría sin ellos.

## 4. Modelo de amenazas

| Atacante | Qué ve o tiene | Qué quiere lograr | Qué hacemos al respecto |
|---|---|---|---|
| A1 Lector ajeno (teléfono en la cola) | el soporte a pocos centímetros | reconocer a la persona invitada, leer club y día de la última visita | identificador aleatorio del chip (RFC 0002); retirar club y día de los datos legibles (abierto, 8.3); el pez mismo sigue siendo legible (límite, 6) |
| A2 Club curioso | todo lo que lee y escribe su salabre | seguir a sus clientes habituales a lo largo de varias noches | el identificador cambia en cada emisión; sin horas; no almacenar el UID del chip; pero: nombre y genoma permanecen iguales (6.2) |
| A3 Varios clubes que juntan sus datos | los datos de sus salabres | recorridos de una persona invitada por la ciudad | como A2; el registro NO DEBE formar un puente (6.3) |
| A4 Operador del registro | todas las entradas, el orden, el momento de recepción | patrones de movimiento de peces | sin identificador de club en "nada" y "en tierra" (decisión en el prototipo del registro); precisión de día; la hora de recepción es el problema abierto (6.4) |
| A5 Lector público del registro | lo que se publica | como A4 | como A4; publicación agrupada (7, P9) |
| A6 Incautación de un ordenador de salabre o del registro | la memoria en un momento dado | quién estuvo allí y cuándo | lo que no está almacenado no puede entregarse; plazos de eliminación (5) |
| A7 Quien encuentra o roba un soporte | memoria USB o chip | deducir la persona | en el soporte no figura ninguna persona; nombre del pez de libre elección (riesgo: nombre real, 6.2) |
| A8 Software comprometido (actualización, dependencia) | lo que ve el programa | registrar o enviar datos a escondidas | código abierto, sin dependencias de la red en el navegador, Python solo con biblioteca estándar (una excepción, RFC 0002); verificación por terceros, preferiblemente el CCC |

Suposición: los clubes, en circunstancias normales, respetan las reglas, pero son curiosos (A2). Donde un club engaña a propósito, solo ayuda que ni siquiera reciba los datos.

## 5. Catálogo de datos: qué hay dónde

"Hoy" designa el estado del código en `develop` (diciembre de 2026). "Propuesto" es la propuesta de este documento.

| Lugar | Almacenado hoy | Almacenado según lo propuesto | Durante cuánto tiempo |
|---|---|---|---|
| Soporte (memoria USB) | pez como archivo JSON; fecha del archivo del sistema de archivos con precisión de segundo | pez (RFC 0002, forma abreviada); fecha del archivo redondeada al día o fija | hasta la siguiente emisión |
| Soporte (chip) | aún no construido | forma abreviada y firma, sin club ni día en texto claro (abierto, 8.3) | hasta la siguiente emisión |
| Memoria USB en casa | `zuhause.json`: qué pez nada, qué archivos ya se han visto | lo mismo; no contiene hora | mientras la persona invitada lo quiera |
| Dispositivo en casa (navegador) | Cuidado del pez (`localStorage` «riff-pflege»): por cada pez, el día en que llegó del club, el de la última comida y el del último cambio de agua, solo como días del calendario, dos peces como máximo | lo mismo; no va a la memoria USB ni al servidor | hasta que llega un pez nuevo o la persona invitada borra los datos del navegador |
| Salabre en el club (bolsa) | cada archivo de pez sin modificar con todos los campos enviados (hasta 4096 bytes); peces devueltos en la subcarpeta `zurueck/` | solo los campos conocidos del pez; contadores por noche | peces en el acuario: hasta que abandonan el arrecife; contadores: la noche |
| Pantalla del arrecife en el club | estado del acuario en el navegador (`localStorage`) | lo mismo, sin horas de entregas individuales | hasta la noche siguiente |
| Registro | aún no construido (prototipo en el PR #20, aún no fusionado) | "nacido" (hash, hashes de los progenitores, club, país, día); "nada", "en tierra", "confianza retirada" (hash, día) | abierto (8.5) |
| Registros del servidor | el servidor del arrecife no escribe registros de acceso | ningún registro con UID de chip, direcciones IP de personas invitadas u horas de entregas individuales | – |

NO DEBEN almacenarse nunca: nombre, documento de identidad, número de entrada, dirección de correo, número de teléfono o identificador de dispositivo de una persona; el UID fijo de un chip; horas de entregas individuales.

## 6. Identificadores y cómo vinculan

Cualquier dato que permanezca igual a lo largo de dos encuentros es un identificador, se llame así o no.

| Dato | Permanece igual | Quién puede leerlo | Valoración |
|---|---|---|---|
| UID de un chip sencillo | de por vida | cualquier lector | NO DEBE almacenarse; en el piloto, UID aleatorio (RFC 0002) |
| Identificador del pez (8 bytes) | hasta la siguiente emisión | cualquier lector | cambia en cada emisión |
| Hash del pez (SHA-256 sobre forma abreviada y firma) | hasta la siguiente emisión | registro, cualquier lector | cambia con el identificador, véase 6.3 |
| Nombre del pez | de forma permanente | cualquier lector, pantalla del salabre | estable; puede ser un nombre real |
| Genoma (9 valores) | de forma permanente | cualquier lector | estable y casi siempre único |
| Generación, apareamientos, edad | crece lentamente | cualquier lector | identificador débil, fuerte junto con el genoma |
| Firma del club | hasta la siguiente emisión | cualquiera que conozca las claves de los clubes | revela el club emisor |
| Club y día de emisión en la forma abreviada | hasta la siguiente emisión | cualquier lector | revela club y día de la última visita (abierto, 8.3) |

### 6.1 Consecuencia para el soporte

El pez está en el soporte, libremente legible, para que funcione en casa sin red y sin cuenta (RFC 0002). Quien lee el soporte lee el pez. Es una decisión consciente y un límite: el UID aleatorio del chip solo protege mientras el contenido no sea por sí mismo reconocible.

### 6.2 El pez es en sí mismo un seudónimo

El identificador cambia en cada emisión, pero el nombre y el genoma no. Un club que almacene el nombre y el genoma de los peces reconoce a los clientes habituales, incluso sin identificador. Posibles contramedidas, ninguna decidida:

- El salabre NO DEBE almacenar nombre y genoma más allá de la salida del pez del acuario (lista de comprobación P3). Esto solo protege frente a clubes honestos.
- Ligera modificación del genoma en cada emisión ("el pez crece"). Dificulta el reconocimiento, pero cambia el aspecto y quizá contradiga la sensación de tener el mismo pez.
- No elegir los nombres libremente, sino sortearlos de una lista, para que nadie lleve por descuido su propio nombre.

### 6.3 El registro necesita un identificador fijo, el anonimato uno cambiante

Tres reglas exigen que el registro reconozca a un pez a lo largo de las visitas: edad máxima de 1 año, "confianza retirada" durante 1 año (RFC 0001, 4.1, propuesta en el PR #19) y "un pez nunca nada dos veces a la vez". Si el hash permanece igual, el registro vincula todas las visitas de un pez. Si cambia, el registro pierde al pez, o tiene que conservar "hash antiguo → hash nuevo", y entonces la cadena vuelve a estar completa.

Este es el núcleo del problema, y este documento no lo resuelve. Componentes conocidos que el CCC debe evaluar:

- **Firmas ciegas** ([RFC 9474](https://www.rfc-editor.org/rfc/rfc9474)): al registrar la salida, el club firma un valor de un solo uso que él mismo no llega a ver. En la siguiente entrada, el soporte presenta ese valor y el registro solo comprueba si ya se ha consumido. El doble registro de entrada sigue siendo detectable; las visitas dejan de ser vinculables. Precio: la edad máxima y el bloqueo ya no pueden aplicarse por pez, sino solo mediante la validez de las claves (por ejemplo, una clave por mes, lo que revela el mes).
- **Privacy Pass** ([RFC 9576](https://www.rfc-editor.org/rfc/rfc9576)): una arquitectura estandarizada para estas pruebas de un solo uso, construida para la web. Si encaja con un salabre sin red permanente, es algo abierto.
- **"Confianza retirada" sin registro**: el club que retira la confianza no entrega el pez al registrar la salida. Así el bloqueo no necesita un identificador fijo, pero solo actúa sobre peces que están en ese momento en el acuario, no sobre los que lleva la persona.

Mientras nada de esto esté decidido, rige: los hashes estables en el registro vinculan las visitas de un pez. Esto DEBE hacerse visible en el piloto y NO DEBE describirse como anónimo.

### 6.4 La hora revela más que el día

Aunque cada entrada solo lleve el día, el orden en el registro y el momento de la publicación revelan la hora. Contramedida: reunir las entradas de un día, mezclarlas y publicarlas una vez al día (P9). Precio: un doble registro de entrada en otro club solo se detecta al día siguiente, a menos que el club pueda hacer antes una consulta no pública, que a su vez es un rastro.

## 7. Lista de comprobación

Cada punto está formulado de modo que pueda comprobarse como prueba o leyendo el código. "Cumplido hoy" se refiere a `develop`, diciembre de 2026.

| N.º | Afirmación | Cumplido hoy |
|---|---|---|
| P1 | Ningún programa del proyecto establece en casa una conexión de red hacia el exterior. | sí (servidor solo en 127.0.0.1, navegador sin descargas de la red); aún no existe como prueba |
| P2 | El salabre almacena de un pez solo los campos conocidos; todo lo demás se descarta. | no: la bolsa almacena el archivo sin modificar |
| P3 | Nombre y genoma de un pez no se almacenan en el club más allá de la salida del acuario. | no: los peces devueltos permanecen en `zurueck/` |
| P4 | Los archivos del soporte no llevan una hora más precisa que el día. | no: la fecha del archivo tiene precisión de segundo, y la aplicación de casa la utiliza |
| P5 | Ningún archivo ni registro contiene un UID de chip. | sí (aún no hay código de chip) |
| P6 | Ninguna entrada del registro contiene una hora ni una persona. | previsto en el prototipo (PR #20) |
| P7 | Las entradas "nada", "en tierra" y "confianza retirada" no contienen ningún club. | previsto en el prototipo (PR #20) |
| P8 | El identificador de un pez es nuevo tras cada emisión y no puede derivarse del anterior. | aún no construido (RFC 0002) |
| P9 | El registro publica como máximo una vez al día, de forma mezclada. | aún no construido |
| P10 | La documentación no describe como anónimos los identificadores estables. | este documento |
| P11 | Quien da nombre a un pez ve, junto al campo del nombre, un aviso tranquilo: el nombre lo puede leer cualquier lector cercano y aparece en el salabre, así que no uses tu nombre real. Ningún diálogo que interrumpa la escritura. | aún no hay campo de nombre; se aplica en cuanto lo haya |
| P12 | A petición, la página Casa muestra como texto todo lo que hay en el soporte y dice quién puede leerlo. | no |

P2 a P4 son pequeños cambios en el código y seguirán, guiados por pruebas, en un Pull Request propio.

P11 y P12 siguen las reglas de UI/UX del proyecto (avisos junto al objeto, sin robar el foco, con una salida). Como el sistema no recoge datos personales, a propósito no hay diálogo de consentimiento: un consentimiento que no protege nada solo simularía seguridad.

## 8. Preguntas abiertas

1. **Vinculabilidad en el registro** (6.3): ¿identificador fijo, firmas ciegas, Privacy Pass o bloqueo solo en el club? Pregunta al CCC.
2. **Nombre y genoma** (6.2): ¿modificar, sortear o solo prohibición de almacenar?
3. **Club y día en el soporte**: ¿retirarlos de la forma abreviada legible? La firma revela el club de todos modos, mientras cada club tenga su propia clave. Una clave común por región lo ocultaría, pero sería precisamente el único punto de ataque que rechaza el RFC 0002.
4. **Cifras pequeñas**: en un club pequeño con pocos nacimientos al día, una entrada "nacido" con club y día puede apuntar a unas pocas personas. ¿A partir de qué tamaño es aceptable, o los nacimientos se publican solo de forma agrupada?
5. **Eliminación y conservación**: un registro en el que solo se puede añadir y una cadena de bloques no pueden borrar nada. ¿Cómo se concilia eso con los errores, con un año de vida útil y con el derecho de supresión? Este es el motivo principal por el que una cadena de bloques es aquí solo una pregunta abierta y no una propuesta.
6. **Encuadre jurídico**: ¿son los datos de los peces personales (seudónimos) o anónimos en el sentido del RGPD? Esto deben aclararlo especialistas, no este documento.
7. **Verificación independiente**: ¿quién verifica el código y el funcionamiento, y con qué frecuencia? Propuesta: el CCC, siempre que dé su consentimiento.

## 9. Idea a largo plazo: cadena de bloques

En el proyecto existe la idea a largo plazo de seguir desarrollando una cadena de bloques con un concepto de anonimización propio. Este documento no lo promete. Según 6.3 y 8.5, un registro público e inmutable es más bien un peligro para el anonimato que una ayuda, mientras los identificadores sean vinculables. Si una cadena de bloques es necesaria lo decide el CCC (RFC 0001, 3.2 y 7).
