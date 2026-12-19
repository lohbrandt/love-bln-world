# RFC 0001 – Anonymat : modèle de menace et minimisation des données

**Sprachen / Languages:** [Deutsch](anonymitaet.md) · [English](anonymitaet.en.md) · [Français](anonymitaet.fr.md) · [Español](anonymitaet.es.md) · [中文](anonymitaet.zh.md) · [Русский](anonymitaet.ru.md)

*En cas de doute, la version allemande fait foi.* Retour au [RFC 0001](../0001-love-bln-world.fr.md), section 7.

Statut : projet soumis à commentaires, surtout du Chaos Computer Club. Rien de tout cela n'a fait l'objet d'une vérification indépendante. Là où le code actuel fait autre chose que ce qui est exigé ici, cela est indiqué expressément (section 5).

Les mots-clés DOIT, NE DOIT PAS, DEVRAIT, NE DEVRAIT PAS et PEUT sont à interpréter comme dans le RFC 0001, section 2.

## 1. De quoi il s'agit

Le RFC 0001 promet : les visites en club ne sont ni stockées ni suivies de manière nominative. Ce document en fait des énoncés vérifiables. Il dit contre qui l'on protège, quelles données se trouvent à quel endroit, quels identifiants existent et où sont les limites.

Référence : le [RFC 0002, Sécurité et protection des données](../0002/sicherheit.fr.md) traite de la falsification et de la copie sur support clé et puce. Ici, il s'agit de l'anonymat à travers toutes les parties : support, club, répertoire et domicile.

## 2. Objectifs de protection

1. **Aucune personne dans le système.** Aucune partie du logiciel ne connaît le nom, la pièce d'identité, le billet, l'adresse e-mail, le numéro de téléphone, le compte ou le visage d'un poisson-clown.
2. **Non-chaînabilité des visites.** Qui dispose des données de deux soirées de club NE DEVRAIT PAS pouvoir établir que le même poisson-clown est venu deux fois. Cela vaut pour un seul club sur plusieurs soirées et pour plusieurs clubs entre eux.
3. **Minimisation des données.** On ne stocke que ce qu'une règle du RFC 0001 exige impérativement (au plus 2 poissons, reproduction uniquement au club, durée de vie de 1 an, nombre total limité, « confiance retirée »). Le temps, au plus à la journée près.
4. **Domicile hors ligne.** À la maison, aucune donnée n'est envoyée, et aucun compte n'est nécessaire.
5. **Vérifiabilité.** Chaque énoncé de la section 7 peut être vérifié sur le code source ouvert, si possible par un test automatique.

## 3. Non-objectifs : ce que ce concept n'accomplit pas

Dit honnêtement d'emblée, pour que personne n'en attende davantage :

- **La porte te voit.** Qui entre dans un club y est physiquement présent. Les videurs, le personnel, les autres invités et, le cas échéant, les caméras du club te voient. Un logiciel ne peut pas l'anonymiser et ne l'essaie pas.
- **Le billet et le paiement** se trouvent en dehors de ce système. Un billet nominatif révèle ta visite, quoi que fassent les poissons.
- **Ton téléphone** révèle ta position à l'opérateur mobile, au système d'exploitation et aux applications. Cela se trouve en dehors de ce système.
- **Aucune protection contre un attaquant qui observe tout à la fois** (réseau, club, répertoire, caméras).
- **Aucun conseil juridique.** La question de savoir si les données des poissons sont des données personnelles au sens du RGPD n'est pas tranchée (section 8).

L'objectif est plus modeste : les poissons ne doivent pas créer de trace supplémentaire qui n'existerait pas sans eux.

## 4. Modèle de menace

| Attaquant | Ce qu'il voit ou possède | Ce qu'il veut obtenir | Ce que nous faisons contre cela |
|---|---|---|---|
| A1 Lecteur étranger (téléphone dans la file) | le support à quelques centimètres | reconnaître l'invité, lire le club et le jour de la dernière visite | identifiant aléatoire de la puce (RFC 0002) ; retirer le club et le jour des données lisibles (ouvert, 8.3) ; le poisson lui-même reste lisible (limite, 6) |
| A2 Club curieux | tout ce que son épuisette lit et écrit | suivre ses propres habitués d'une soirée à l'autre | l'identifiant change à chaque émission ; pas d'heures ; ne pas stocker l'UID de la puce ; mais : le nom et le patrimoine génétique restent identiques (6.2) |
| A3 Plusieurs clubs qui mettent leurs données en commun | leurs données d'épuisette | les trajets d'un invité à travers la ville | comme A2 ; le répertoire NE DOIT PAS former un pont (6.3) |
| A4 Exploitant du répertoire | toutes les entrées, l'ordre, le moment de réception | schémas de déplacement des poissons | pas d'identifiant de club pour « dans le récif » et « à terre » (décision dans le prototype du répertoire) ; précision au jour ; le moment de réception est le problème ouvert (6.4) |
| A5 Lecteur public du répertoire | ce qui est publié | comme A4 | comme A4 ; publication groupée (7, P9) |
| A6 Saisie d'un ordinateur à l'épuisette ou du répertoire | la mémoire à un instant donné | qui était là, et quand | ce qui n'est pas stocké ne peut pas être remis ; délais de suppression (5) |
| A7 Personne qui trouve ou vole un support | clé ou puce | remonter à la personne | le support ne porte aucune personne ; nom du poisson librement choisi (risque : vrai nom, 6.2) |
| A8 Logiciel compromis (mise à jour, dépendance) | ce que voit le programme | écrire ou envoyer en secret | code ouvert, aucune dépendance prise sur le réseau dans le navigateur, Python uniquement avec la bibliothèque standard (une exception, RFC 0002) ; vérification par des tiers, de préférence le CCC |

Hypothèse : les clubs respectent normalement les règles, mais sont curieux (A2). Là où un club triche délibérément, seul le fait qu'il ne reçoive pas les données du tout peut aider.

## 5. Inventaire des données : ce qui se trouve où

« Aujourd'hui » désigne l'état du code sur `develop` (décembre 2026). « Cible » est la proposition de ce document.

| Lieu | Stocké aujourd'hui | Stocké selon la cible | Combien de temps |
|---|---|---|---|
| Support (clé) | poisson sous forme de fichier JSON ; date du fichier du système de fichiers à la seconde près | poisson (RFC 0002, forme abrégée) ; date du fichier arrondie au jour ou fixe | jusqu'à la prochaine émission |
| Support (puce) | pas encore construit | forme abrégée et signature, sans club ni jour en clair (ouvert, 8.3) | jusqu'à la prochaine émission |
| Clé à la maison | `zuhause.json` : quel poisson nage, quels fichiers ont déjà été vus | identique ; ne contient aucune heure | aussi longtemps que l'invité le veut |
| Appareil à la maison (navigateur) | Soins du poisson (`localStorage` « riff-pflege ») : pour chaque poisson, le jour de son arrivée du club, du dernier repas et du dernier changement d'eau, uniquement en jours calendaires, deux poissons au plus | identique ; ne va ni sur la clé ni au serveur | jusqu'à l'arrivée d'un nouveau poisson ou jusqu'à ce que l'invité efface les données du navigateur |
| Épuisette au club (bourse) | chaque fichier de poisson inchangé avec tous les champs envoyés (jusqu'à 4096 octets) ; poissons rendus dans le sous-dossier `zurueck/` | uniquement les champs connus du poisson ; compteurs par soirée | poissons dans l'aquarium : jusqu'à ce qu'ils quittent le récif ; compteurs : la soirée |
| Écran du récif au club | état de l'aquarium dans le navigateur (`localStorage`) | identique, sans heures de remises individuelles | jusqu'à la soirée suivante |
| Répertoire | pas encore construit (prototype dans la PR #20, pas encore fusionnée) | « né » (hash, hashes des parents, club, pays, jour) ; « dans le récif », « à terre », « confiance retirée » (hash, jour) | ouvert (8.5) |
| Journaux du serveur | le serveur du récif n'écrit aucun journal d'accès | aucun journal contenant l'UID d'une puce, des adresses IP d'invités ou des heures de remises individuelles | – |

Ne DOIVENT jamais être stockés : nom, pièce d'identité, numéro de billet, adresse e-mail, numéro de téléphone ou identifiant d'appareil d'une personne ; l'UID fixe d'une puce ; heures de remises individuelles.

## 6. Identifiants et comment ils relient

Toute information qui reste identique d'une rencontre à l'autre est un identifiant, qu'elle porte ce nom ou non.

| Information | Reste identique | Qui peut la lire | Évaluation |
|---|---|---|---|
| UID d'une puce simple | à vie | tout lecteur | NE DOIT PAS être stockée ; dans le pilote, UID aléatoire (RFC 0002) |
| Identifiant du poisson (8 octets) | jusqu'à la prochaine émission | tout lecteur | change à chaque émission |
| Hash du poisson (SHA-256 sur la forme abrégée et la signature) | jusqu'à la prochaine émission | répertoire, tout lecteur | change avec l'identifiant, voir 6.3 |
| Nom du poisson | durablement | tout lecteur, affichage de l'épuisette | stable ; peut être un vrai nom |
| Patrimoine génétique (9 valeurs) | durablement | tout lecteur | stable et presque toujours unique |
| Génération, accouplements, âge | croît lentement | tout lecteur | identifiant faible, fort avec le patrimoine génétique |
| Signature du club | jusqu'à la prochaine émission | quiconque connaît les clés des clubs | révèle le club émetteur |
| Club et jour d'émission dans la forme abrégée | jusqu'à la prochaine émission | tout lecteur | révèle le club et le jour de la dernière visite (ouvert, 8.3) |

### 6.1 Conséquence pour le support

Le poisson se trouve en clair sur le support, pour qu'il fonctionne à la maison sans réseau et sans compte (RFC 0002). Qui lit le support lit le poisson. C'est une décision délibérée et une limite : l'UID aléatoire de la puce ne protège que tant que le contenu n'est pas lui-même reconnaissable.

### 6.2 Le poisson est lui-même un pseudonyme

L'identifiant change à chaque émission, mais pas le nom ni le patrimoine génétique. Un club qui stocke le nom et le patrimoine génétique des poissons reconnaît ses habitués, même sans identifiant. Contre-mesures possibles, aucune n'est décidée :

- L'épuisette NE DOIT PAS stocker le nom et le patrimoine génétique au-delà de la sortie du poisson de l'aquarium (liste de contrôle P3). Cela ne protège que contre les clubs honnêtes.
- Légère modification du patrimoine génétique à chaque émission (« le poisson grandit »). Cela rend la reconnaissance plus difficile, mais change l'apparence et contredit peut-être le sentiment d'avoir le même poisson.
- Ne pas laisser choisir le nom librement, mais le tirer au sort dans une liste, pour que personne ne porte par inadvertance son propre nom.

### 6.3 Le répertoire a besoin d'un identifiant fixe, l'anonymat d'un identifiant changeant

Trois règles exigent que le répertoire reconnaisse un poisson d'une visite à l'autre : âge maximal de 1 an, « confiance retirée » pour 1 an (RFC 0001, 4.1, proposé dans la PR #19) et « un poisson ne nage jamais deux fois en même temps ». Si le hash reste identique, le répertoire relie toutes les visites d'un poisson. S'il change, le répertoire perd le poisson, ou bien il doit consigner « ancien hash → nouveau hash », et alors la chaîne est de nouveau complète.

C'est le cœur du problème, et ce document ne le résout pas. Éléments connus que le CCC est invité à évaluer :

- **Signatures aveugles** ([RFC 9474](https://www.rfc-editor.org/rfc/rfc9474)) : à la sortie, le club signe une valeur à usage unique qu'il ne voit pas lui-même. À l'enregistrement suivant, le support présente cette valeur, et le répertoire vérifie seulement si elle est déjà consommée. Le double enregistrement reste détectable, les visites ne sont plus chaînables. Prix : l'âge maximal et le blocage ne peuvent plus être imposés poisson par poisson, seulement par la validité des clés (par exemple une clé par mois, ce qui révèle le mois).
- **Privacy Pass** ([RFC 9576](https://www.rfc-editor.org/rfc/rfc9576)) : une architecture normalisée pour de tels justificatifs à usage unique, conçue pour le web. Savoir si elle convient à une épuisette sans réseau permanent est ouvert.
- **« Confiance retirée » sans répertoire** : le club qui retire la confiance ne rend pas le poisson à la sortie. Le blocage n'a ainsi pas besoin d'identifiant fixe, mais n'agit que sur les poissons qui se trouvent actuellement dans l'aquarium, pas sur ceux que la personne porte.

Tant que rien de tout cela n'est décidé, ceci s'applique : des hashes stables dans le répertoire relient les visites d'un poisson. Cela DOIT être rendu visible dans le pilote et NE DOIT PAS être décrit comme anonyme.

### 6.4 Le temps révèle plus que le jour

Même si chaque entrée ne porte que le jour, l'ordre dans le journal et le moment de la publication révèlent l'heure. Contre-mesure : collecter les entrées d'une journée, les mélanger et les publier une fois par jour (P9). Prix : un double enregistrement dans un autre club n'est remarqué que le lendemain, sauf si le club peut auparavant effectuer une interrogation non publique, qui est elle-même une trace.

## 7. Liste de contrôle

Chaque point est formulé de manière à pouvoir être vérifié par un test ou par la lecture du code. « Satisfait aujourd'hui » se rapporte à `develop`, décembre 2026.

| N° | Énoncé | Satisfait aujourd'hui |
|---|---|---|
| P1 | Aucun programme du projet n'établit, à la maison, de connexion réseau vers l'extérieur. | oui (serveur uniquement sur 127.0.0.1, navigateur sans requêtes vers le réseau) ; pas encore de test |
| P2 | L'épuisette ne stocke d'un poisson que les champs connus ; tout le reste est rejeté. | non : la bourse stocke le fichier inchangé |
| P3 | Le nom et le patrimoine génétique d'un poisson ne restent pas stockés au club au-delà de sa sortie de l'aquarium. | non : les poissons rendus restent dans `zurueck/` |
| P4 | Les fichiers sur le support ne portent aucune heure plus précise que le jour. | non : la date du fichier est précise à la seconde, et l'application pour la maison l'exploite |
| P5 | Aucun fichier ni journal ne contient d'UID de puce. | oui (il n'y a pas encore de code pour la puce) |
| P6 | Aucune entrée du répertoire ne contient d'heure ni de personne. | prévu dans le prototype (PR #20) |
| P7 | Les entrées « dans le récif », « à terre » et « confiance retirée » ne contiennent aucun club. | prévu dans le prototype (PR #20) |
| P8 | L'identifiant d'un poisson est nouveau après chaque émission et ne peut pas être déduit de l'ancien. | pas encore construit (RFC 0002) |
| P9 | Le répertoire publie au plus une fois par jour, en mélangeant. | pas encore construit |
| P10 | La documentation ne décrit pas d'identifiants stables comme anonymes. | ce document |
| P11 | Quiconque donne un nom à un poisson voit, directement à côté du champ du nom, une indication calme : le nom est lisible par tout lecteur à proximité et s'affiche à l'épuisette, donc ne pas utiliser de vrai nom. Aucune boîte de dialogue qui interrompt la saisie. | pas encore de champ de nom ; s'applique dès qu'il y en a un |
| P12 | Sur demande, la page Maison affiche sous forme de texte tout ce qui se trouve sur le support et indique qui peut le lire. | non |

P2 à P4 sont de petites modifications du code et suivront, guidées par les tests, dans une pull request distincte.

P11 et P12 suivent les règles UI/UX du projet (indications près de l'objet, sans voler le focus, avec une issue). Comme le système ne collecte aucune donnée personnelle, il n'y a volontairement pas de boîte de dialogue de consentement : un consentement qui ne protège rien ne ferait que simuler la sécurité.

## 8. Questions ouvertes

1. **Chaînabilité dans le répertoire** (6.3) : identifiant fixe, signatures aveugles, Privacy Pass ou blocage uniquement au club ? Question au CCC.
2. **Nom et patrimoine génétique** (6.2) : les modifier, les tirer au sort ou seulement interdire le stockage ?
3. **Club et jour sur le support** : les retirer de la forme abrégée lisible ? La signature révèle malgré tout le club, tant que chaque club a sa propre clé. Une clé commune par région le masquerait, mais constituerait précisément le point d'attaque unique que le RFC 0002 rejette.
4. **Petits nombres** : dans un petit club avec peu de naissances par jour, une entrée « né » avec club et jour peut désigner quelques personnes. À partir de quelle taille est-ce acceptable, ou les naissances ne sont-elles publiées que groupées ?
5. **Suppression et conservation** : un journal en ajout seul et une blockchain ne peuvent rien supprimer. Comment cela s'accorde-t-il avec les erreurs, avec une durée de vie d'un an et avec le droit à l'effacement ? C'est la raison principale pour laquelle une blockchain n'est ici qu'une question ouverte et non une proposition.
6. **Qualification juridique** : les données des poissons sont-elles personnelles (pseudonymes) ou anonymes au sens du RGPD ? Cela doit être tranché par des spécialistes, non par ce document.
7. **Vérification indépendante** : qui vérifie le code et l'exploitation, et à quelle fréquence ? Proposition : le CCC, s'il y consent.

## 9. Idée à long terme : blockchain

Le projet comporte l'idée à long terme de développer une blockchain avec un concept d'anonymisation propre. Ce document ne le promet pas. Selon 6.3 et 8.5, un répertoire public et immuable est plutôt un danger pour l'anonymat qu'une aide, tant que les identifiants sont chaînables. La nécessité d'une blockchain est décidée par le CCC (RFC 0001, 3.2 et 7).
