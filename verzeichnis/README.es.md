# Prototipo del registro: bitácora firmada con tres testigos

**Sprachen / Languages:** [Deutsch](README.md) · [English](README.en.md) · [Français](README.fr.md) · [Español](README.es.md) · [中文](README.zh.md) · [Русский](README.ru.md)

*En caso de duda, prevalece la versión alemana.*

Una propuesta al Chaos Computer Club (CCC), sujeta a su aprobación; no está decidida ni acordada con él. El
[RFC 0001, 3.2](../docs/rfc/0001-love-bln-world.es.md) exige un registro común y firmado de los peces; la forma la decide el CCC. Este prototipo funciona solo en el
propio ordenador, sin clubes ni peces reales. Es para todas las personas que quieran examinar y atacar la propuesta.

## Estructura

```mermaid
flowchart TB
    subgraph S1["Club"]
        C1["comunica con firma: nacimiento, check-in, check-out, confianza retirada"]
    end
    subgraph S2["Interfaz"]
        A1["comprueba las reglas y añade entradas"]
    end
    subgraph S3["Bitácora del operador"]
        L1["solo se puede ampliar, puntos de control firmados"]
    end
    subgraph S4["Tres testigos (propuesta: clubes, de forma voluntaria)"]
        W1["contrafirman si la bitácora solo ha crecido, bastan 2 de 3"]
    end
    subgraph S5["Verificador"]
        P1["lee la bitácora, comprueba contrafirmas, avisa de duplicados"]
    end
    S1 --> S2 --> S3 --> S4
    S3 --> S5
```

Las entradas no conocen a ninguna persona y solo el día. Solo el nacimiento nombra club y país.

## Empezar

Hacen falta Docker con Compose, `openssl` y `curl`; internet solo para la construcción.

```sh
cd verzeichnis
bash schluessel.sh
docker compose build
FISCHE=$(docker compose run --rm -T verzeichnis-api python3 -B - --anzahl 2 < startbestand.py)
: "${FISCHE:?}" && docker compose up -d --wait
```

`startbestand.py` escribe dos primeros peces sin padres en la bitácora vacía, porque un nacimiento necesita dos padres.
Después, `club-a` registra la entrada de ambos y comunica un nacimiento:

```sh
sende() {
  SIGNATUR=$(printf '%s\n0\n%s' "$1" "$2" | openssl dgst -sha256 -hmac "$(cat secrets/club-a)" | awk '{print $NF}')
  curl -s -H "X-Club: club-a" -H "X-Signatur: $SIGNATUR" --data-binary "$2" "http://127.0.0.1:8470/eintrag/$1"; echo
}
TAG=$(date -u +%F)
A=$(echo "$FISCHE" | sed -n 1p)
B=$(echo "$FISCHE" | sed -n 2p)
sende schwimmt "{\"fisch\":\"$A\",\"tag\":\"$TAG\"}"
sende schwimmt "{\"fisch\":\"$B\",\"tag\":\"$TAG\"}"
sende geboren "{\"fisch\":\"$(openssl rand -hex 32)\",\"eltern\":[\"$A\",\"$B\"],\"land\":\"DE\",\"tag\":\"$TAG\"}"
```

Cada respuesta indica el lugar en la bitácora, por ejemplo `{"index": 2}`. `openssl` muestra brevemente el secreto en
la lista de procesos: solo para probar. Comprobar y después borrarlo todo:

```sh
docker compose run --rm --build pruefer
docker compose down -v
```

Código de salida del verificador (`pruefer`): 0 en orden; 1 duplicado, contrafirma ausente **o** entradas modificadas
(la salida dice cuál); 2 bitácora ilegible o no del todo legible, también si una entrada tiene campos ajenos. No juzga
la antigüedad del punto de control; `nach_pruefpunkt` cuenta las entradas que el último punto de control todavía no
cubre.

## Qué muestran los tests

- Un pez que ya está nadando es rechazado en el segundo check-in. Si un club lo comunica más tarde, el verificador avisa del duplicado.
- Si falla un testigo, todo sigue. Si fallan dos, la bitácora acepta entradas, pero no hay un nuevo punto de control.
- Si el operador reescribe la bitácora, los testigos no contrafirman. Si modifica entradas contrafirmadas, el verificador lo comunica.
- «Confianza retirada» bloquea un pez durante 1 año.

## Límites

- **Bloqueo eludible:** afecta al pez, no a la persona. Con un pez nuevo queda eludido.
- **El abuso pasa desapercibido:** un bloqueo no nombra ningún club. Quien bloquea sin razón no se puede reconocer en el registro.
- **Identificadores fijos:** la bitácora muestra qué días nadó un pez. Quien lee su identificador en varios clubes ve su recorrido.
- **Nacimientos:** un nacimiento nombra el club, el día y a ambos padres. Revela, por tanto, dónde nadaron los padres ese día.
- **Horas:** los puntos de control aparecen cada segundo. Quien lee la bitácora de forma continua ve cuándo se inscribió qué pez, pero no por qué club, salvo en los nacimientos. Contramedida, no construida: publicar entradas y puntos de control solo una vez al día.
- **Operador de la interfaz:** ve el club y la hora exacta de cada solicitud. Que no guarda nada de ello no se puede comprobar.
- **Antedatar:** un club puede antedatar a voluntad las entradas comunicadas más tarde, hasta el nacimiento del pez. Así, un pez caducado puede volver a hacer check-in y reproducirse.
- **Confirmación perdida:** en casos raros, una entrada está en la bitácora aunque la respuesta fuera 503 o no llegara. Entonces hay que enviarla otra vez. La interfaz rechaza un check-in duplicado mientras el pez esté nadando y la entrada no esté marcada como comunicada a posteriori (`X-Nachgereicht`); uno comunicado a posteriori queda entonces dos veces en la bitácora, y el verificador avisa de ello. Rechaza los nacimientos duplicados, y un bloqueo duplicado no hace daño.
- **Solicitudes repetidas:** la firma no contiene ningún valor de un solo uso. Quien intercepta una solicitud firmada puede enviarla otra vez sin cambios, por ejemplo un check-in comunicado a posteriori o, el mismo día, un check-out en cuanto el pez vuelva a nadar.
- **El verificador no lo comprueba todo:** comprueba duplicados, forma de las entradas, contrafirmas y hash raíz, pero no bloqueos, vida útil, cupo ni padres. Si el operador escribe peces sin padres directamente en la bitácora, no lo comunica.
- **Verificador del lado del operador:** usa la copia de las claves de los testigos que tiene este. Solo es independiente con una copia propia.
- **OrbStack abre la bitácora:** en el Mac, cualquier programa llega directamente a la bitácora y a los testigos (`*.orb.local`). Puede leer la bitácora y escribir en ella entradas sin firma, al margen de todas las reglas.
- **Probado solo en Mac con OrbStack.** El límite total (1000) y los países (solo DE) son valores provisionales.

## Preguntas abiertas al CCC

1. ¿Qué forma debe tener el registro: esta bitácora, una cadena de bloques u otra cosa?
2. ¿Quién entrega los primeros peces?
3. ¿Debe recibir un pez un identificador nuevo en cada entrega?
4. ¿Qué clubes participan, quién opera la bitácora, quién da testimonio de ella?
