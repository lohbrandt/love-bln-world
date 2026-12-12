# Prototype de répertoire : journal signé avec trois témoins

**Sprachen / Languages:** [Deutsch](README.md) · [English](README.en.md) · [Français](README.fr.md) · [Español](README.es.md) · [中文](README.zh.md) · [Русский](README.ru.md)

*En cas de doute, la version allemande fait foi.*

Une proposition au Chaos Computer Club (CCC), sous réserve de son accord ; rien n'est décidé ni convenu avec lui. Le
[RFC 0001, 3.2](../docs/rfc/0001-love-bln-world.fr.md) exige un répertoire commun et signé des poissons ; le CCC décide de sa forme. Ce prototype tourne
uniquement sur votre propre ordinateur, sans vrais clubs ni vrais poissons. Il s'adresse à toutes les personnes qui
veulent examiner et attaquer la proposition.

## Structure

```mermaid
flowchart TB
    subgraph S1["Club"]
        C1["déclare avec signature : naissance, arrivée, départ, confiance retirée"]
    end
    subgraph S2["Interface"]
        A1["vérifie les règles et ajoute des entrées"]
    end
    subgraph S3["Journal chez l'exploitant"]
        L1["ajout uniquement, points de contrôle signés"]
    end
    subgraph S4["Trois témoins (proposition : des clubs, à titre volontaire)"]
        W1["contresignent si le journal n'a fait que grandir, 2 sur 3 suffisent"]
    end
    subgraph S5["Vérificateur"]
        P1["lit le journal, vérifie les contresignatures, signale les doublons"]
    end
    S1 --> S2 --> S3 --> S4
    S3 --> S5
```

Les entrées ne connaissent aucune personne et seulement le jour. Seule la naissance indique le club et le pays.

## Démarrer

Il faut Docker avec Compose, `openssl` et `curl` ; Internet seulement pour la construction.

```sh
cd verzeichnis
bash schluessel.sh
docker compose build
FISCHE=$(docker compose run --rm -T verzeichnis-api python3 -B - --anzahl 2 < startbestand.py)
: "${FISCHE:?}" && docker compose up -d --wait
```

`startbestand.py` écrit deux premiers poissons sans parents dans le journal vide, car une naissance exige deux parents.
Ensuite, `club-a` enregistre l'arrivée des deux et déclare une naissance :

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

Chaque réponse indique la place dans le journal, par exemple `{"index": 2}`. `openssl` montre brièvement le secret dans
la liste des processus : uniquement pour essayer. Vérifier, puis tout supprimer :

```sh
docker compose run --rm --build pruefer
docker compose down -v
```

Code de sortie du vérificateur (`pruefer`) : 0 en ordre ; 1 doublon, contresignature manquante **ou** entrées modifiées
(la sortie dit lequel) ; 2 journal illisible ou pas entièrement lisible, y compris si une entrée contient des champs
étrangers. Il ne juge pas l'âge du point de contrôle ; `nach_pruefpunkt` compte les entrées que le dernier point de
contrôle ne couvre pas encore.

## Ce que montrent les tests

- Un poisson qui nage déjà est refusé à la deuxième arrivée. Si un club la transmet après coup, le vérificateur signale le doublon.
- Si un témoin tombe en panne, tout continue. Si deux tombent en panne, le journal accepte des entrées, mais il n'y a pas de nouveau point de contrôle.
- Si l'exploitant réécrit le journal, les témoins ne contresignent pas. S'il modifie des entrées contresignées, le vérificateur le signale.
- « Confiance retirée » bloque un poisson pendant 1 an.

## Limites

- **Blocage contournable :** il vise le poisson, pas la personne. Un nouveau poisson suffit à le contourner.
- **Les abus passent inaperçus :** un blocage n'indique aucun club. Qui bloque à tort n'est pas reconnaissable dans le répertoire.
- **Identifiants fixes :** le journal montre quels jours un poisson a nagé. Qui lit son identifiant dans plusieurs clubs voit son parcours.
- **Naissances :** une naissance indique le club, le jour et les deux parents. Elle révèle donc où les parents ont nagé ce jour-là.
- **Heures :** des points de contrôle paraissent chaque seconde. Qui suit le journal voit quand quel poisson a été inscrit, mais pas par quel club, sauf pour les naissances. Contre-mesure, non construite : ne publier les entrées et les points de contrôle qu'une fois par jour.
- **Exploitant de l'interface :** il voit le club et l'heure exacte de chaque requête. Qu'il n'en enregistre rien n'est pas vérifiable.
- **Antidatage :** un club peut donner aux entrées transmises après coup n'importe quelle date passée, au plus tôt celle de la naissance du poisson. Un poisson expiré peut ainsi être enregistré de nouveau à l'arrivée et se reproduire.
- **Confirmation perdue :** dans de rares cas, une entrée est dans le journal alors que la réponse était 503 ou n'est pas arrivée. Il faut alors renvoyer. L'interface refuse une arrivée en double tant que le poisson nage et que l'entrée n'est pas marquée comme transmise après coup (`X-Nachgereicht`) ; une arrivée transmise après coup figure alors deux fois dans le journal, et le vérificateur la signale. Elle refuse les naissances en double, et un blocage en double ne nuit pas.
- **Requêtes répétées :** la signature ne contient pas de valeur à usage unique. Qui intercepte une requête signée peut la renvoyer telle quelle, par exemple une arrivée transmise après coup ou, le même jour, un départ dès que le poisson nage de nouveau.
- **Le vérificateur ne vérifie pas tout :** il vérifie les doublons, la forme des entrées, les contresignatures et le hachage racine, mais pas les blocages, la durée de vie, le contingent ni les parents. Si l'exploitant écrit des poissons sans parents directement dans le journal, il ne le signale pas.
- **Vérificateur chez l'exploitant :** il utilise la copie des clés des témoins de celui-ci. Il n'est indépendant qu'avec sa propre copie.
- **OrbStack ouvre le journal :** sur le Mac, tout programme atteint directement le journal et les témoins (`*.orb.local`). Il peut lire le journal et y écrire des entrées sans signature, en contournant toutes les règles.
- **Essayé uniquement sur Mac avec OrbStack.** La limite totale (1000) et les pays (seulement DE) sont des valeurs provisoires.

## Questions ouvertes au CCC

1. Quelle forme doit avoir le répertoire : ce journal, une blockchain ou autre chose ?
2. Qui remet les premiers poissons ?
3. Un poisson doit-il recevoir un nouvel identifiant à chaque remise ?
4. Quels clubs participent, qui exploite le journal, qui en est témoin ?
