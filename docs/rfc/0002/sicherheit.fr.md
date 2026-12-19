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
- **Club compromis avec sa propre clé de signature** : émet autant de poissons valablement signés qu'il veut ; il n'est limité que par le quota du répertoire.

## 3. Falsifier et copier

| Attaque                         | Clé                           | puce simple (NTAG 215/216)    | puce sûre (NTAG 424 DNA, DESFire)     |
|---------------------------------|-------------------------------|-------------------------------|---------------------------------------|
| Inventer un poisson             | la signature l'empêche        | la signature l'empêche        | la signature l'empêche                |
| Copier un poisson               | trivial                       | facile (copier les octets)    | facile (NDEF librement lisible, voir ci-dessous)      |
| Introduire la copie au club     | le club ne détecte le doublon qu'avec un répertoire | idem        | la puce prouve son authenticité par interrogation AES, si le club connaît la clé |

Conclusions :

- Le poisson se trouve sur la puce en NDEF librement lisible, car c'est la seule façon de le lire chez soi avec n'importe quel téléphone (Web NFC, Core NFC). N'importe qui peut copier les octets sur une puce simple ou une clé. La clé AES de la puce sûre prouve seulement que la puce est authentique, pas que le poisson est unique.
- Chaque club DOIT vérifier à l'enregistrement si l'identifiant du poisson nage déjà. À l'intérieur d'un club avec une liste locale, d'un club à l'autre seulement avec un répertoire commun.
- L'identifiant est réattribué à chaque émission. Une copie devient ainsi sans valeur après la prochaine visite de l'original au club, mais d'un club à l'autre seulement avec le répertoire commun. Le premier qui s'enregistre gagne : une copie peut devancer l'original et le supplanter.
- Les puces sûres déplacent le problème vers la gestion des clés. Une clé propre à chaque puce, dérivée d'une clé maîtresse, est usuelle ; la clé maîtresse est détenue par la Clubcommission, pas par chaque club ; le système et le répertoire sont administrés par le CCC (les deux sous réserve de leur accord). Une clé unique dans tous les clubs est à rejeter. S'enregistrer hors ligne exigerait la clé maîtresse dans chaque lecteur de club, donc précisément le point d'attaque unique que ce RFC rejette. Sinon il reste un service en ligne qui dérive la clé de la puce, ou un module de sécurité (SAM) dans le lecteur. Quelle option : c'est ouvert (question au CCC et à Henry Dankert).
- Il n'existe pas de protection complète contre la copie tant que la lecture à la maison se fait hors ligne et sans compte. C'est voulu : à la maison, les poissons ne se reproduisent pas, une copie n'y nuit donc pas.

## 4. Anonymat

- Aucun support ne porte de nom, de date de naissance, d'adresse e-mail, de billet ou de pièce d'identité. Le « nom » est celui du poisson, librement choisi.
- L'UID d'une puce NFC simple est fixe et unique au monde. Le logiciel du club NE DOIT PAS la stocker ni la consigner. Dans le pilote, l'identifiant aléatoire (Random ID) des puces sûres DEVRAIT être activé.
- L'identifiant du poisson change à chaque émission. Un poisson ne peut donc pas être suivi sur de nombreuses soirées.
- Les ordinateurs à l'épuisette ne stockent pas l'heure des remises individuelles, seulement des compteurs par soirée.
- La puce n'a pas de batterie et n'est lisible qu'à quelques centimètres. Une lecture « au passage » à plus grande distance n'est pas exclue avec une technique spécialisée ; la portée doit être évaluée par Henry Dankert.

## 5. Proposition pour le futur répertoire

Uniquement comme base de discussion pour la Clubcommission et le CCC. Le CCC administre le répertoire, la clé maîtresse des puces est détenue par la Clubcommission (sous réserve de son accord) ; la mise en œuvre relève du CCC (RFC 0001, 7).

- Entrée « né » : hash du poisson (SHA-256 sur la forme abrégée et la signature), hashes des parents, club, jour. Aucune personne.
- Entrée « à terre » / « dans le récif » : seulement le hash et l'état, sans heure plus fine que le jour.
- Contingent : combien de poissons au plus peuvent vivre par pays, vérifiable publiquement.
- Entrée « confiance retirée » : seulement le hash et le jour, valable 1 an, aucune personne (RFC 0001, 4.1). Le blocage peut être contourné ; on l'accepte au profit de l'anonymat.
- Le CCC décide de la forme (RFC 0001, 3.2). Proposition : au lieu d'une blockchain avec un nœud par club, un répertoire signé, en ajout seul, tenu par quelques exploitants permanents, que les clubs contresignent comme témoins. Un club n'a alors rien à exploiter.
- Risque : un répertoire public de hashes peut malgré tout trahir des schémas de déplacement si les identifiants restent stables. D'où le changement d'identifiant à chaque émission.
