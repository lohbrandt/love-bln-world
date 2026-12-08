# RFC 0002 – Sécurité et protection des données

**Sprachen / Languages:** [Deutsch](sicherheit.md) · [English](sicherheit.en.md) · [Français](sicherheit.fr.md) · [Español](sicherheit.es.md) · [中文](sicherheit.zh.md) · [Русский](sicherheit.ru.md)

*En cas de doute, la version allemande fait foi.* Retour au [RFC 0002](../0002-fisch-traeger.fr.md).

## 1. Ce qui doit être protégé

| Quoi                                  | Pourquoi                                                    |
|---------------------------------------|-------------------------------------------------------------|
| Anonymat des invités                  | RFC 0001, section 7 : pas de stockage de données personnelles |
| Nombre total de poissons limité       | RFC 0001, 3.2 : la limite est fixée par le CCC              |
| Chaque poisson n'existe qu'une fois   | Bourse aux poissons v2 : dans l'aquarium ou sur un support, jamais les deux |

## 2. Attaquants que nous envisageons

- **Invité qui veut multiplier les poissons** sans aller au club : copie des fichiers ou des puces, invente des poissons.
- **Lecteur étranger** à proximité (téléphone dans la file) : veut reconnaître les invités.
- **Club curieux ou compromis** : veut relier les visites d'invités individuels d'une soirée ou d'un club à l'autre.

## 3. Falsifier et copier

| Attaque                         | Clé                           | puce simple (NTAG 215/216)    | puce sûre (NTAG 424 DNA, DESFire)     |
|---------------------------------|-------------------------------|-------------------------------|---------------------------------------|
| Inventer un poisson             | la signature l'empêche        | la signature l'empêche        | la signature l'empêche                |
| Copier un poisson               | trivial                       | facile (copier les octets)    | seulement avec la clé de la puce      |
| Introduire la copie au club     | le club ne détecte le doublon qu'avec un répertoire | idem        | la puce prouve son authenticité par interrogation AES, si le club connaît la clé |

Conclusions :

- Chaque club DOIT vérifier à l'enregistrement si l'identifiant du poisson nage déjà. À l'intérieur d'un club avec une liste locale, d'un club à l'autre seulement avec un répertoire commun.
- L'identifiant est réattribué à chaque émission. Une copie devient ainsi sans valeur au plus tard après la prochaine visite de l'original au club.
- Les puces sûres déplacent le problème vers la gestion des clés. Une clé propre à chaque puce, dérivée d'une clé maîtresse, est usuelle ; la clé maîtresse est détenue par la Clubcommission, pas par chaque club ; le système et le répertoire sont administrés par le CCC (les deux sous réserve de leur accord). Une clé unique dans tous les clubs est à rejeter.
- Il n'existe pas de protection complète contre la copie tant que la lecture à la maison se fait hors ligne et sans compte. C'est voulu : à la maison, les poissons ne se reproduisent pas, une copie n'y nuit donc pas.

## 4. Anonymat

- Aucun support ne porte de nom, de date de naissance, d'adresse e-mail, de billet ou de pièce d'identité. Le « nom » est celui du poisson, librement choisi.
- L'UID d'une puce NFC simple est fixe et unique au monde. Le logiciel du club NE DOIT PAS la stocker ni la consigner. Dans le pilote, l'identifiant aléatoire (Random ID) des puces sûres DEVRAIT être activé.
- L'identifiant du poisson change à chaque émission. Un poisson ne peut donc pas être suivi sur de nombreuses soirées.
- Les ordinateurs à l'épuisette ne stockent pas l'heure des remises individuelles, seulement des compteurs par soirée.
- La puce n'a pas de batterie et n'est lisible qu'à quelques centimètres. Une lecture « au passage » à plus grande distance n'est pas exclue avec une technique spécialisée ; la portée doit être évaluée par Henry Dankert.

## 5. Proposition pour le futur répertoire (blockchain)

Uniquement comme base de discussion pour la Clubcommission et le CCC. Le CCC administre le répertoire, la clé maîtresse des puces est détenue par la Clubcommission (sous réserve de son accord) ; la mise en œuvre relève du CCC (RFC 0001, 7).

- Entrée « né » : hash du poisson (SHA-256 sur la forme abrégée et la signature), hashes des parents, club, jour. Aucune personne.
- Entrée « à terre » / « dans le récif » : seulement le hash et l'état, sans heure plus fine que le jour.
- Contingent : combien de poissons au plus peuvent vivre par pays, vérifiable publiquement.
- La nécessité d'une blockchain pour cela, ou la suffisance d'un répertoire signé en commun par la commission des clubs, doit être expressément examinée.
- Risque : un répertoire public de hashes peut malgré tout trahir des schémas de déplacement si les identifiants restent stables. D'où le changement d'identifiant à chaque émission.
