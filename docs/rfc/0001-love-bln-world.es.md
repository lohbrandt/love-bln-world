# RFC love-bln-world: Conjunto de reglas para la concienciación, la diversidad y el amor en la cultura de los clubes

**Sprachen / Languages:** [Deutsch](0001-love-bln-world.md) · [English](0001-love-bln-world.en.md) · [Français](0001-love-bln-world.fr.md) · [Español](0001-love-bln-world.es.md) · [中文](0001-love-bln-world.zh.md) · [Русский](0001-love-bln-world.ru.md)

*Traducción del original alemán. En caso de duda, prevalece la versión alemana.*

| Campo     | Valor                                                                                                                                                   |
|-----------|---------------------------------------------------------------------------------------------------------------------------------------------------------|
| Documento | RFC love-bln-world-0001                                                                                                                                 |
| Estado    | Borrador, abierto a comentarios (Request for Comments)                                                                                                  |
| Categoría | Informational, estándar comunitario abierto                                                                                                             |
| Autores   | Steffen Lohbrandt, Thomas Weisheit; elaborado con Claude, un asistente de IA de Anthropic (sin afiliación con Anthropic)                                |
| Fecha     | 8 de diciembre de 2026                                                                                                                                  |

## Abstract

Este documento describe love-bln-world, un conjunto de reglas abierto y de varios niveles para la concienciación, la diversidad y el amor en los clubes. Establece tres reglas básicas de validez mundial y describe cómo las regiones geográfico-culturales, las comisiones de clubes y los clubes complementan con reglas propias. El conjunto de reglas parte de Berlín y está pensado para ravers de todo el mundo.

## 1. Introducción

La imagen que está detrás del proyecto es el pez payaso: vive en simbiosis con su anémona, la protege y es protegido por ella. Así deberían encontrarse también las personas en el club. Una base idéntica en todo el mundo se complementa con reglas que surgen en cada lugar, para que cada persona invitada sepa con qué puede contar.

**Motivo:** El impulso lo dio una experiencia concreta en la escena de clubes de Berlín. Yo, Steffen Lohbrandt, como pez payaso, raver y caso especial, no habría podido asistir a un evento porque, por mi aspecto exterior, no se me percibe como parte de la comunidad queer. De ahí surgió la regla 10: los clubes aclaran de antemano para quién está pensado un evento, de modo que nadie venga en vano, gaste dinero o sea rechazado, y que los espacios protegidos sigan estando protegidos.

## 2. Terminología

Las palabras clave DEBE, NO DEBE, DEBERÍA, NO DEBERÍA y PUEDE (en plural, DEBEN, NO DEBEN, DEBERÍAN y PUEDEN) deben interpretarse en el sentido de [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) (MUST, MUST NOT, SHOULD, SHOULD NOT, MAY).

## 3. Conceptos

- **Pez payaso:** Cualquier persona puede ser un pez payaso.
- **Pez:** Un ser digital que pertenece a un pez payaso. Cada pez payaso PUEDE poseer como máximo 2 peces. Estos dos no son fértiles entre sí.
- **Club participante:** Un club de cualquier lugar del mundo que ha aceptado este conjunto de reglas y está integrado a través de la comisión de clubes y la región geográfico-cultural.
- **Arrecife:** El interior de un club, en el que los peces se encuentran.
- **Figuras acompañantes:** Seres no reproductores del arrecife, como peces porteros, peces limpiadores, peces guardarropa y estrellas de mar.

### 3.1 Ciclo de vida de un pez

1.  Un pez payaso se lleva a casa hasta 2 peces. Su vida útil es actualmente de 1 año.
2.  En casa puede verlos y usarlos con el software libre del repositorio del proyecto. Allí NO se reproducen.
3.  Puede llevar un pez a un club participante. Solo allí el pez PUEDE reproducirse con peces de otros peces payaso.
4.  Después PUEDE volver a llevarse un pez a casa, donde puede seguir bailando y celebrando.

### 3.2 Reproducción, cadena de bloques y distribución

- La reproducción DEBE quedar anotada en un registro común y firmado, por ejemplo una cadena de bloques (blockchain); la forma la decide el Chaos Computer Club. Para Berlín lo administra la Clubcommission Berlin con el apoyo del Chaos Computer Club.
- Solo los clubes participantes PUEDEN reproducir peces, y solo peces de este conjunto de reglas.
- El número total de peces DEBE estar limitado. El límite lo fija el Chaos Computer Club.
- Los peces DEBEN distribuirse equitativamente entre todos los países de la Tierra, con los mismos derechos para todos.

El siguiente diagrama muestra el registro, entre quienes lo deciden y administran y los clubes participantes (véase también la sección 4.1).

```mermaid
flowchart TB
    subgraph V1["Decisión y administración"]
        A1["Chaos Computer Club: decide la forma del registro y fija el límite del número total de peces"]
        A2["Clubcommission Berlin: lo administra para Berlín, con el apoyo del Chaos Computer Club"]
        A3["Abierto hasta que el Chaos Computer Club dé su consentimiento (sección 7)"]
    end
    subgraph V2["Registro: común y firmado, por ejemplo una cadena de bloques (blockchain)"]
        B1["Anota la reproducción"]
        B2["«confianza retirada» durante 1 año: afecta al pez, no a la persona"]
        B3["No conoce a las personas"]
    end
    subgraph V3["Club participante"]
        D1["Solo los clubes participantes pueden reproducir peces, y solo peces de este conjunto de reglas"]
        D2["Si la confianza se pierde, el club marca los peces que la persona lleva en ese momento como «confianza retirada» (sección 4.1)"]
    end
    V1 --- V2 --- V3
```

### 3.3 Configuración del arrecife

| Nivel                                                          | Define                                    |
|----------------------------------------------------------------|-------------------------------------------|
| País y administración subordinada (en Alemania, los Länder)    | Etiqueta                                  |
| Comisión de clubes                                             | Cultura de club y normas de conducta      |
| Club                                                           | Aspecto de las figuras acompañantes       |
| Club, comisión de clubes y país conjuntamente                  | Aspecto visual del arrecife               |

Las figuras acompañantes y las estrellas de mar NO se reproducen. Hipotéticamente, Anthropic podría aportar una figura acompañante propia, por ejemplo un cangrejo. Ello presupone el consentimiento previo por escrito de Anthropic y actualmente no se ha acordado.

## 4. Conjunto de reglas

Cada club participante DEBE tener al menos 9 reglas y PUEDE establecer una décima. Cada nivel fija sus propias reglas. Una regla NO DEBE contradecir una regla de un nivel superior.

| Reglas        | Fijadas por                  | En Berlín             | Contenido                                                                                                                  |
|---------------|------------------------------|-----------------------|----------------------------------------------------------------------------------------------------------------------------|
| 1–3           | Mundial, igual para todos    | –                     | 1\. Hay agua. 2. Todos los peces payaso se ayudan entre sí. 3. Todos los peces payaso se respetan entre sí.                |
| 4–6           | Región (geográfico-cultural) | Ciudad de Berlín      | Abierto, a fijar por la Ciudad de Berlín                                                                                   |
| 7–9           | Comisión de clubes           | Clubcommission Berlin | Abierto, a fijar por la Clubcommission Berlin                                                                              |
| 10 (opcional) | Club                         | Cada club por sí mismo| Protege a las personas invitadas de un evento que no es adecuado para ellas                                               |

La regla 10 DEBERÍA hacer visible de antemano lo que caracteriza a un evento, por ejemplo una orientación de género determinada o ciertas prácticas ofrecidas que no todo pez payaso aprueba para sí. DEBE estar publicada antes de la compra de la entrada. Sirve para una decisión informada, no para la exclusión.

El siguiente modelo de capas muestra los niveles del conjunto de reglas de arriba abajo y, debajo, la puerta y el pez payaso (sección 4.1).

```mermaid
flowchart TB
    subgraph S1["Mundial, igual para todos"]
        R1["Reglas 1–3: Hay agua. Todos los peces payaso se ayudan entre sí. Todos los peces payaso se respetan entre sí."]
    end
    subgraph S2["Región (geográfico-cultural), en Berlín: Ciudad de Berlín"]
        R2["Reglas 4–6: abierto, a fijar por la Ciudad de Berlín"]
    end
    subgraph S3["Comisión de clubes, en Berlín: Clubcommission Berlin"]
        R3["Reglas 7–9: abierto, a fijar por la Clubcommission Berlin"]
    end
    subgraph S4["Club"]
        R4["Regla 10 (opcional): protege a las personas invitadas de un evento que no es adecuado para ellas"]
    end
    subgraph S5["Puerta"]
        T1["La puerta no debe ser ignorada. Conserva la última palabra."]
        T2["La confianza la otorgan el club, los porteros y el personal del club."]
        T3["Queda abierto cómo se hace visible la confianza anticipada en la puerta"]
    end
    subgraph S6["Pez payaso"]
        C1["Confianza anticipada general para los peces payaso que se comprometen con las reglas 1–3"]
        C2["Como máximo 2 peces. Los peces son capital de confianza, no dinero."]
    end
    S1 --> S2 --> S3 --> S4 --> S5 --> S6
```

### 4.1 Confianza

Hoy, los porteros de un club aplican lo que creen que piensan el evento, el club, la comisión de clubes y la ciudad. love-bln-world quiere construir una confianza anticipada general: para los peces payaso que se comprometen con las reglas 1–3. Debe dar un poco de objetividad a las personas que no encajan en la imagen esperada.

- La puerta NO DEBE ser ignorada. Conserva la última palabra.
- La confianza la otorgan el club, los porteros y el personal del club.
- Los peces son capital de confianza, no dinero. NO DEBEN comprarse, venderse ni canjearse.
- La confianza PUEDE perderse. Entonces el club marca en el registro los peces que la persona lleva en ese momento como «confianza retirada» durante 1 año. Después PUEDE volver a participar y DEBE volver a ganarse la confianza, pedirla y solicitarla por sí misma.
- El bloqueo afecta al pez, no a la persona. El registro NO DEBE conocer a las personas. Por eso el bloqueo puede eludirse; se acepta en favor del anonimato.
- Queda abierto cómo se hace visible la confianza anticipada en la puerta.

## 5. Socios y funciones

| Socio                 | Función en el proyecto             | Contribución concreta                                                                                                                      |
|-----------------------|------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------|
| Chaos Computer Club   | Software y seguridad               | Implementación técnica exclusiva de la cadena de bloques y la seguridad, limitación del número de peces, protección de los peces payaso frente al rastreo |
| Anthropic             | Implementación de IA               | Colaboración solicitada, sin consentimiento. Sin patrocinio, sin aprobación, sin afiliación.                                               |
| Ciudad de Berlín      | Región (geográfico-cultural), reglas 4–6 | Apoyo a los clubes berlineses, fijación de las reglas regionales                                                                           |
| Clubcommission Berlin | Comisión de clubes, reglas 7–9     | Arraigo en la cultura de clubes berlinesa y en su conducta, fijación de las reglas 7–9                                                     |
| Clubes berlineses     | Lugares del proyecto, regla 10     | Participación, regla 10 propia opcional                                                                                                    |
| Ravers de todo el mundo | Peces payaso                     | Participar, difundir, dar comentarios                                                                                                      |

## 6. Iniciadores

Figuran como iniciadores solo las partes que han dado su consentimiento. Quien lo rechaza ya no es mencionado.

| Iniciador             | Estado                                      |
|-----------------------|---------------------------------------------|
| Steffen Lohbrandt     | Iniciador                                   |
| Thomas Weisheit       | Iniciador                                   |
| Clubcommission Berlin | Solicitado, consentimiento pendiente        |
| Ciudad de Berlín      | Solicitado, consentimiento pendiente        |
| Chaos Computer Club   | Solicitado, consentimiento pendiente        |
| Anthropic             | Solicitado, sin consentimiento              |
| FitzRoy, Berlín       | Supporter (apoyo)                           |
| Herold Vomeer | Supporter (apoyo), asesoría de comunicación «Nightlife Berlin» ([Declaración](../supporters/herold-vomeer.es.md)) |
| Henry Dankert | Supporter (apoyo), hardware (Advanced Senior Hardware Developer, ingeniero eléctrico diplomado, TU Dresden) |

Los logotipos o marcas de las partes implicadas solo se utilizan con su consentimiento por escrito.

## 7. Seguridad y protección de datos

- El software de love-bln-world DEBE ser respetuoso con los datos y minimizar su recogida. NO DEBE almacenar ni rastrear las visitas a clubes de forma personalizada.
- El código fuente DEBERÍA ser abierto y ser auditado por un tercero independiente antes de su uso, preferiblemente con el Chaos Computer Club.
- Las funciones de IA NO DEBERÍAN crear perfiles de las personas invitadas y SOLO PUEDEN tratar datos personales con consentimiento expreso.

Modelo de amenazas, catálogo de datos, identificadores, lista de comprobación y preguntas abiertas sobre el anonimato: [Anonimato](0001/anonymitaet.es.md).

La implementación técnica de la cadena de bloques y la seguridad corresponde exclusivamente al Chaos Computer Club, siempre que este dé su consentimiento. Hasta entonces, esta parte queda abierta.

## 8. Próximos pasos

1.  Enviar la carta de presentación a los socios.
2.  Primera conversación conjunta, de buen grado como cita abierta en un club berlinés.
3.  La Ciudad de Berlín y la Clubcommission Berlin fijan las reglas 4–9.
4.  Elaborar con el CCC un concepto de seguridad y protección de datos.
5.  Piloto con algunos clubes berlineses y, después, apertura a otras regiones geográfico-culturales de todo el mundo.
