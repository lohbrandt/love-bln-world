# RFC 0002 – Support et format de données

**Sprachen / Languages:** [Deutsch](traeger.md) · [English](traeger.en.md) · [Français](traeger.fr.md) · [Español](traeger.es.md) · [中文](traeger.zh.md) · [Русский](traeger.ru.md)

*En cas de doute, la version allemande fait foi.* Retour au [RFC 0002](../0002-fisch-traeger.fr.md).

## 1. La forme abrégée d'un poisson (48 octets)

Aujourd'hui, un poisson est un fichier JSON d'environ 440 octets (exemple : `tests/e2e/stick/fisch-aaaaaaaa.json`). C'est trop gros pour la puce ; il existe donc une forme abrégée binaire fixe. Tous les nombres sont en big-endian.

| Octet | Longueur | Champ          | Contenu                                                                |
|-------|----------|----------------|------------------------------------------------------------------------|
| 0     | 1        | Version        | `1`                                                                    |
| 1     | 8        | Kennung        | Nombre aléatoire, renouvelé à chaque émission par un club (voir Sécurité, 4) |
| 9     | 2        | Club           | Numéro du club émetteur dans le répertoire de la commission des clubs  |
| 11    | 2        | Ausgabetag     | Jours depuis le 1er janvier 2026                                       |
| 13    | 16       | Name           | UTF-8, complété par des octets nuls (pour les noms chinois ou cyrilliques, 5 à 8 caractères) |
| 29    | 1        | Generation     | 0–255                                                                  |
| 30    | 2        | Alter          | en jours de récif, comme `alter` aujourd'hui                           |
| 32    | 1        | Paarungen      | 0–255                                                                  |
| 33    | 9        | Erbgut         | `laenge`, `dicke`, `streifen`, `streifenBreite`, `farbe`, `flosse`, `mut`, `tanzliebe`, `rhythmus`, 1 octet chacun (256 niveaux dans la plage de valeurs actuelle) |
| 42    | 2        | Höchstalter    | comme `erbgut.hoechstalter` aujourd'hui, en entier                     |
| 44    | 4        | réservé        | Octets nuls                                                            |

S'y ajoute la **signature du club** sur ces 48 octets : Ed25519, 64 octets. Un poisson sur le support occupe donc 112 octets, deux poissons 224 octets.

Conséquences qu'il faut connaître :

- Le patrimoine génétique est arrondi à 256 niveaux. Un poisson paraît ensuite très légèrement différent de ce qu'il était. Pour l'apparence, cela suffit ; si cela suffit pour l'hérédité, c'est testé dans le code.
- Vérification de la signature : dans le navigateur avec Web Crypto (Ed25519, présent dans les navigateurs actuels), sur l'ordinateur avec une bibliothèque Python open source pour Ed25519. La bibliothèque standard de Python ne sait pas faire Ed25519 ; pour cette seule tâche, une exception à la règle « bibliothèque standard uniquement » s'applique donc (décision de Steffen Lohbrandt, 8 décembre 2026). Le choix de la bibliothèque sera fait lors de la mise en œuvre.
- Le club et le jour d'émission figurent en clair dans la forme courte et sont lisibles par tout téléphone à portée. Cela révèle le club et le jour et contredit « pas d'heures de visite » ([RFC 0002](../0002-fisch-traeger.fr.md), section 5). L'identifiant et la signature restent identiques jusqu'à la prochaine émission ; l'UID aléatoire de la puce n'empêche donc pas la reconnaissance entre-temps. Question ouverte : retirer le club et le jour des données lisibles ?

## 2. Sur la clé USB

Comme aujourd'hui, un dossier contenant des `fisch-<8 Zeichen>.json`. Nouveauté : un champ `kurzform` dans chaque fichier, qui contient les 112 octets en Base64. Les anciens fichiers sans `kurzform` restent lisibles, mais sont considérés comme « non signés » et NE PEUVENT PAS se reproduire au club dès que la vérification sera introduite.

## 3. Sur la puce NFC

Une entrée NDEF de type « type externe » `love-bln-world.org:fisch` (nom provisoire) avec le contenu :

```
1 Byte  Anzahl Fische (0, 1 oder 2)
je Fisch 112 Byte (Kurzform + Signatur)
```

Au plus 225 octets de données utiles plus quelques octets d'en-tête NDEF.

| Puce              | Mémoire libre pour NDEF  | Clé AES       | Identifiant aléatoire | Adéquation                  |
|-------------------|--------------------------|---------------|-----------------------|-----------------------------|
| NTAG 213          | 144 octets               | non           | non                   | trop petite pour 2 poissons |
| NTAG 215 / 216    | 504 / 888 octets         | non           | non                   | tests et développement      |
| NTAG 424 DNA      | 256 octets (fichier NDEF)| oui, 5        | oui                   | proposition pour le pilote  |
| MIFARE DESFire EV3| 2, 4 ou 8 Ko             | oui           | oui                   | alternative, plus de marge  |

Indications d'après les fiches techniques de NXP ; avant toute commande, Henry Dankert vérifie les valeurs exactes (voir [Questions matérielles](hardware-fragen.fr.md)).

Pourquoi NTAG 424 DNA pour le pilote : la mémoire suffit tout juste (2 octets NLEN + 3 octets d'en-tête d'enregistrement + 24 octets de nom de type + 225 octets de données = 254 sur 256 octets ; un nom de type plus long n'y tiendrait pas), Android et iPhone la lisent, et elle peut masquer le numéro de série fixe (UID) derrière un nombre aléatoire. Sans cette fonction, l'UID est un identifiant à vie, avec lequel n'importe quel lecteur peut reconnaître l'invité.

## 4. Lecture à la maison

| Appareil                      | Voie                                                                                 | État                      |
|-------------------------------|--------------------------------------------------------------------------------------|---------------------------|
| Téléphone Android             | Web NFC dans Chrome directement dans `zuhause.html`, sans application, sans réseau   | faisable                  |
| Ordinateur avec lecteur USB   | Un programme auxiliaire lit la puce et dépose les poissons comme dossier de clé ; l'application reste inchangée | faisable, requiert PC/SC (absent de la bibliothèque standard de Python) |
| iPhone                        | application propre avec Core NFC ; Safari ne gère pas Web NFC                        | plus tard                 |

L'application Zuhause voit donc toujours un dossier. Que celui-ci provienne d'une clé ou d'une puce lui est indifférent.

## 5. Remise au club

Lecteur à l'épuisette (bar, entrée ou vestiaire, au choix du club).

1. **Poisson vers le récif :** l'invité pose la puce. Le club lit et vérifie le poisson, écrit la puce sans ce poisson et la relit pour contrôle. Ce n'est qu'alors que le poisson nage dans l'aquarium.
2. **Poisson vers la maison :** le club écrit le poisson sur la puce avec un nouvel identifiant et une signature fraîche, relit, et ne le retire de l'aquarium qu'ensuite.
3. **Écriture interrompue** (puce retirée trop tôt) : le club n'agit qu'après une relecture réussie ; ce n'est pas une garantie : si l'écriture a réussi mais pas la relecture, le club la croit échouée et le poisson existe en double (sur la puce et dans l'aquarium). Un enregistrement en attente par identifiant de poisson, réglé au prochain passage, est une solution ouverte. Que la puce elle-même empêche de façon sûre un NDEF à moitié écrit est une question matérielle.
4. **Clé au club :** mêmes étapes via le port USB de l'ordinateur à l'épuisette, comme aujourd'hui.
