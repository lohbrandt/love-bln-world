# RFC love-bln-world-0002 : Clé USB et puce NFC comme supports des poissons

**Sprachen / Languages:** [Deutsch](0002-fisch-traeger.md) · [English](0002-fisch-traeger.en.md) · [Français](0002-fisch-traeger.fr.md) · [Español](0002-fisch-traeger.es.md) · [中文](0002-fisch-traeger.zh.md) · [Русский](0002-fisch-traeger.ru.md)

*En cas de doute, la version allemande fait foi.*

| Champ     | Valeur                                                                                                 |
|-----------|--------------------------------------------------------------------------------------------------------|
| Document  | RFC love-bln-world-0002                                                                                |
| Statut    | Projet, ouvert aux commentaires. Rien de tout cela n'est construit.                                    |
| Référence | [RFC 0001](0001-love-bln-world.fr.md), sections 3.1, 3.2 et 7                                          |
| Auteurs   | Steffen Lohbrandt ; élaboré avec Claude, un assistant d'IA d'Anthropic (aucune affiliation avec Anthropic) |
| Matériel  | Interlocuteur : Henry Dankert, Advanced Senior Hardware Developer (ingénieur électricien diplômé, TU Dresde) |
| Date      | 8 décembre 2026                                                                                        |

## 1. Objet

Un poisson-clown emporte ses poissons, au plus 2, du club jusque chez lui et les rapporte. Aujourd'hui, le support est une clé USB : le club dépose chaque poisson sur la clé sous la forme d'un petit fichier `fisch-<8 Zeichen>.json` (environ 440 octets), et l'application Zuhause (`src/riff.py zuhause --stick ORDNER`) le lit à cet endroit.

Ce document décrit comment une **puce NFC vient s'ajouter comme second support, équivalent**. La clé USB reste. Un poisson PEUT se trouver sur l'un des deux supports, jamais sur les deux à la fois.

## 2. Objectifs et non-objectifs

Objectifs :

- La clé et la puce sont équivalentes : les mêmes poissons, les mêmes règles, la même application.
- Zuhause fonctionne sans internet et sans compte.
- Les invités restent anonymes. Ni la puce ni la clé ne portent d'informations sur la personne.
- Falsifier et copier est rendu aussi difficile que le permet honnêtement un logiciel ouvert, et les limites sont nommées.

Non-objectifs :

- Pas de paiement, pas d'entrée, pas de contrôle d'accès par la puce.
- Pas de localisation, pas de suivi, pas de lien avec un billet ou une pièce d'identité.
- La forme du répertoire commun et signé (par exemple une blockchain) n'est pas fixée ici. Selon la RFC 0001, 3.2, c'est le Chaos Computer Club qui en décide, pour autant qu'il y consente.

## 3. Proposition en bref

1. **Un format de données pour les deux supports.** Chaque poisson reçoit une forme abrégée de 48 octets (identifiant, nom, patrimoine génétique, âge) et la signature du club qui l'a émis (64 octets). Deux poissons tiennent ainsi sur chacune des puces proposées. Sur la clé, elle se trouve à côté du fichier JSON actuel ; sur la puce, dans une entrée NDEF. Détails : [Support et format de données](0002/traeger.fr.md).
2. **Le poisson lui-même se trouve sur le support, pas seulement une référence.** Ainsi Zuhause fonctionne hors ligne, et personne n'a à interroger un serveur pour savoir qui regarde quel poisson.
3. **Puce pour le pilote : NTAG 424 DNA**, en alternative MIFARE DESFire EV3. Toutes deux gèrent les clés AES et un identifiant aléatoire (Random ID). Des puces simples comme les NTAG 215/216 suffisent pour les tests.
4. **Lecture à la maison :** téléphone Android directement dans la page Zuhause (Web NFC dans le navigateur Chrome) ; ordinateur avec lecteur USB, via un petit programme auxiliaire qui reproduit la puce dans un dossier, de sorte que l'application reste inchangée. L'iPhone requiert une application propre (Core NFC) et viendra plus tard. Le téléphone n'est ici qu'un lecteur, pas un support : les poissons ne se trouvent jamais dans le téléphone ni dans un portefeuille numérique (wallet).
5. **Remise au club :** lecteur à l'épuisette. On pose la puce, le poisson passe dans l'aquarium et l'emplacement sur la puce est vidé ; en partant, c'est l'inverse. Le club ne libère un poisson qu'une fois l'écriture avérée.
6. **Protection contre la falsification par signature, protection contre la copie par le club.** Détails et limites : [Sécurité et protection des données](0002/sicherheit.fr.md).

Le modèle en couches suivant résume la proposition : du poisson au futur répertoire, en passant par le support et le lecteur.

```mermaid
flowchart TB
    subgraph L1["Poisson (données)"]
        F1["Forme abrégée, 48 octets : identifiant, nom, patrimoine génétique, âge"]
        F2["Signature du club qui l'a émis, 64 octets"]
    end
    subgraph L2["Support : au plus 2 poissons, un poisson jamais sur les deux supports à la fois"]
        G1["Clé USB : forme abrégée à côté du fichier JSON actuel"]
        G2["Puce NFC : forme abrégée dans une entrée NDEF. Pour le pilote NTAG 424 DNA, en alternative MIFARE DESFire EV3"]
    end
    subgraph L3["Lecteur"]
        H1["À la maison : téléphone Android (Web NFC dans le navigateur Chrome) ou ordinateur avec lecteur USB et programme auxiliaire"]
        H2["Le téléphone n'est qu'un lecteur, pas un support : les poissons ne se trouvent jamais dans le téléphone ni dans un portefeuille numérique (wallet)"]
        H3["Plus tard : iPhone avec une application propre (Core NFC)"]
        H4["Au club : lecteur à l'épuisette, le poisson passe dans l'aquarium, en partant c'est l'inverse"]
        H5["Question ouverte : un club peut-il s'enregistrer hors ligne sans mettre la clé maîtresse dans chaque lecteur"]
    end
    subgraph L4["Répertoire commun et signé : le CCC décide de sa forme, non fixée ici"]
        K1["La référence n'est pas stockée, mais calculée : SHA-256 sur la forme abrégée et la signature (32 octets)"]
        K2["Uniquement les naissances, les contingents et le statut « nage / à terre »"]
        K3["Ni personnes ni heures de visite"]
        K4["Ouvert : la Clubcommission et le CCC décident de ce qui doit y figurer exactement, pour autant qu'ils y consentent"]
    end
    L1 --> L2 --> L3 --> L4
```

## 4. Ce que cela apporte honnêtement, et ce que cela n'apporte pas

- Une signature empêche d'inventer de nouveaux poissons. Elle N'empêche PAS de copier les octets d'un poisson authentique, ni sur la clé ni sur une puce, même sûre, car le poisson est librement lisible.
- Les copies à la maison sont inoffensives : les poissons n'y se reproduisent pas (RFC 0001, 3.1).
- Le moment décisif est celui où un poisson entre dans un club. À ce moment, il FAUT vérifier si ce poisson nage déjà ailleurs. À l'intérieur d'un club, une liste locale suffit. D'un club à l'autre, il faut un répertoire commun, et c'est précisément la tâche de la future blockchain.
- Les puces à clé secrète (NTAG 424 DNA, DESFire) peuvent prouver qu'elles sont l'original. Cela n'aide toutefois que si la gestion des clés est proprement résolue. Proposition, sous réserve de l'accord des deux parties : la Clubcommission détient la clé maîtresse, le CCC administre le système et le répertoire. Une clé unique dans tous les clubs constituerait un point d'attaque unique et est exclue. La clé prouve seulement l'authenticité de la puce, pas l'unicité du poisson. Qu'un club puisse s'enregistrer hors ligne sans mettre la clé maîtresse dans chaque lecteur est une question ouverte (dérivation en ligne ou module de sécurité, voir Sécurité).

## 5. Raccordement ultérieur au répertoire

La référence au futur répertoire n'est pas stockée, mais calculée : SHA-256 sur la forme abrégée et la signature (32 octets). Le support se passe ainsi de réseau et de mémoire supplémentaire, et un club peut ensuite vérifier le poisson par rapport au répertoire. Le répertoire ne doit contenir que les naissances, les contingents et le statut « nage / à terre », ni personnes ni heures de visite. Le CCC décide de sa forme (RFC 0001, 3.2) ; ce qui doit y figurer exactement, la Clubcommission et le CCC. Propositions : [Sécurité et protection des données](0002/sicherheit.fr.md), section 5.

## 6. Matériel

L'interlocuteur pour les questions de matériel est Henry Dankert (supporter, voir RFC 0001). Les questions ouvertes qui lui sont adressées sont rassemblées dans [Questions matérielles ouvertes](0002/hardware-fragen.fr.md).

## 7. Prochaines étapes

1. Henry Dankert répond aux questions matérielles ; ensuite, choix de la puce, de la forme et du lecteur.
2. Forme abrégée et signature sous forme de code (piloté par les tests), la clé en premier, puisqu'elle fonctionne déjà.
3. Programme auxiliaire « puce comme dossier » pour les ordinateurs dotés d'un lecteur ; Web NFC dans la page Zuhause pour Android.
4. Pilote avec quelques puces dans un club.
5. Concept de sécurité et répertoire avec la Clubcommission et le CCC, pour autant qu'ils y consentent.
