# RFC love-bln-world : Cadre de référence pour la sensibilisation, la diversité et l'amour dans la culture club

**Sprachen / Languages:** [Deutsch](0001-love-bln-world.md) · [English](0001-love-bln-world.en.md) · [Français](0001-love-bln-world.fr.md) · [Español](0001-love-bln-world.es.md) · [中文](0001-love-bln-world.zh.md) · [Русский](0001-love-bln-world.ru.md)

_Traduction de l'original allemand. En cas de doute, la version allemande fait foi._

| Champ     | Valeur                                                                                                                                       |
|-----------|----------------------------------------------------------------------------------------------------------------------------------------------|
| Document  | RFC love-bln-world-0001                                                                                                                      |
| Statut    | Projet, ouvert aux commentaires (Request for Comments)                                                                                       |
| Catégorie | Informational, standard communautaire ouvert                                                                                                 |
| Auteurs   | Steffen Lohbrandt, Thomas Weisheit ; élaboré avec Claude, un assistant d'IA d'Anthropic (aucune affiliation avec Anthropic)                  |
| Date      | 8 décembre 2026                                                                                                                              |

## Abstract

Ce document décrit love-bln-world, un cadre de référence ouvert, à plusieurs niveaux, pour la sensibilisation, la diversité et l'amour dans les clubs. Il établit trois règles fondamentales valables dans le monde entier et décrit la manière dont les régions géographiques et culturelles, les commissions des clubs et les clubs y ajoutent leurs propres règles. Le cadre démarre à Berlin et s'adresse aux ravers du monde entier.

## 1. Introduction

L'image qui sous-tend le projet est celle du poisson-clown : il vit en symbiose avec son anémone, la protège et est protégé par elle. C'est ainsi que les personnes doivent aussi se rencontrer au club. Un socle identique dans le monde entier est complété par des règles qui naissent sur place, afin que chaque invité sache sur quoi il peut compter.

**Origine :** L'impulsion est venue d'une expérience concrète dans la scène club berlinoise. Moi, Steffen Lohbrandt, en tant que poisson-clown, raver et cas particulier, je n'aurais pas eu le droit d'assister à un événement, parce que, extérieurement, je ne suis pas perçu comme faisant partie de la communauté queer. De là est née la règle 10 : les clubs indiquent à l'avance, de manière transparente, à qui un événement est destiné, afin que personne ne vienne pour rien, ne dépense de l'argent ou ne soit refoulé, tout en préservant les espaces protégés.

## 2. Terminologie

Les mots-clés DOIT, NE DOIT PAS, DEVRAIT, NE DEVRAIT PAS et PEUT sont à interpréter au sens de la [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) (MUST, MUST NOT, SHOULD, SHOULD NOT, MAY).

## 3. Définitions

- **Poisson-clown :** Toute personne peut être un poisson-clown.
- **Poisson :** Une créature numérique qui appartient à un poisson-clown. Chaque poisson-clown PEUT posséder au plus 2 poissons. Ces deux poissons ne sont pas féconds entre eux.
- **Club participant :** Un club, où que ce soit dans le monde, qui a adhéré à ce cadre de référence et qui y est intégré par l'intermédiaire d'une commission des clubs et d'une région géographique et culturelle.
- **Récif :** L'intérieur d'un club, où les poissons se rencontrent.
- **Figures d'accompagnement :** Des créatures non reproductrices du récif, par exemple des poissons-videurs, des poissons nettoyeurs, des poissons-vestiaire et des étoiles de mer.

### 3.1 Cycle de vie d'un poisson

1.  Un poisson-clown emmène chez lui jusqu'à 2 poissons. Leur durée de vie est actuellement de 1 an.
2.  Chez lui, il peut les observer et les utiliser avec le logiciel libre du dépôt du projet. Ils NE s'y reproduisent PAS.
3.  Il PEUT emmener un poisson dans un club participant. C'est là seulement que le poisson PEUT se reproduire avec les poissons d'autres poissons-clowns.
4.  Ensuite, il PEUT ramener un poisson chez lui, où il peut continuer à danser et à faire la fête.

### 3.2 Reproduction, blockchain et répartition

- La reproduction DOIT être consignée dans un répertoire commun et signé, par exemple une blockchain ; la forme est décidée par le Chaos Computer Club. Pour Berlin, ce répertoire est géré par la Clubcommission Berlin avec le soutien du Chaos Computer Club.
- Seuls les clubs participants PEUVENT faire se reproduire des poissons, et uniquement des poissons de ce cadre de référence.
- Le nombre total de poissons DOIT être limité. La limite est fixée par le Chaos Computer Club.
- Les poissons DOIVENT être répartis de manière égale entre tous les pays du monde, avec les mêmes droits pour tous.

Le schéma suivant montre le répertoire, entre ceux qui en décident et le gèrent et les clubs participants (voir aussi la section 4.1).

```mermaid
flowchart TB
    subgraph V1["Décision et gestion"]
        A1["Chaos Computer Club : décide de la forme du répertoire et fixe la limite du nombre total de poissons"]
        A2["Clubcommission Berlin : gère le répertoire pour Berlin, avec le soutien du Chaos Computer Club"]
        A3["Ouvert tant que le Chaos Computer Club n'a pas donné son accord (section 7)"]
    end
    subgraph V2["Répertoire : commun et signé, par exemple une blockchain"]
        B1["Consigne la reproduction"]
        B2["« confiance retirée » pour 1 an : vise le poisson, pas la personne"]
        B3["Ne connaît pas les personnes"]
    end
    subgraph V3["Club participant"]
        D1["Seuls les clubs participants peuvent faire se reproduire des poissons, et uniquement des poissons de ce cadre de référence"]
        D2["Si la confiance est perdue, le club marque les poissons que la personne porte à ce moment-là comme « confiance retirée » (section 4.1)"]
    end
    V1 --- V2 --- V3
```

### 3.3 Conception du récif

| Niveau                                                                | Conçoit                                  |
|-----------------------------------------------------------------------|------------------------------------------|
| Pays et administration subordonnée (en Allemagne, les Länder)         | Étiquette                                |
| Commission des clubs                                                  | Culture club et règles de conduite       |
| Club                                                                  | Apparence des figures d'accompagnement   |
| Club, commission des clubs et pays ensemble                           | Aspect du récif                          |

Les figures d'accompagnement et les étoiles de mer NE se reproduisent PAS. À titre purement hypothétique, Anthropic pourrait apporter une figure d'accompagnement qui lui soit propre, par exemple un crabe. Cela suppose l'accord écrit préalable d'Anthropic et n'est actuellement pas convenu.

## 4. Règles

Chaque club participant DOIT avoir au moins 9 règles et PEUT fixer une 10e règle. Chaque niveau fixe lui-même ses règles. Une règle NE DOIT PAS contredire une règle d'un niveau supérieur.

| Règles        | Fixées par                       | À Berlin              | Contenu                                                                                                                      |
|---------------|----------------------------------|-----------------------|------------------------------------------------------------------------------------------------------------------------------|
| 1–3           | Mondialement, identiques pour tous | –                   | 1\. Il y a de l'eau. 2. Tous les poissons-clowns s'entraident. 3. Tous les poissons-clowns se respectent mutuellement.       |
| 4–6           | Région (géographique et culturelle) | Ville de Berlin       | Ouvert, à fixer par la Ville de Berlin                                                                                       |
| 7–9           | Commission des clubs             | Clubcommission Berlin | Ouvert, à fixer par la Clubcommission Berlin                                                                                 |
| 10 (optionnelle) | Club                          | Chaque club lui-même  | Protège les invités d'un événement qui ne leur convient pas                                                                  |

La règle 10 DEVRAIT rendre visible à l'avance ce qui caractérise un événement, par exemple une orientation de genre particulière ou certaines pratiques proposées que tous les poissons-clowns n'approuvent pas pour eux-mêmes. Elle DOIT être publiée avant l'achat des billets. Elle sert une décision éclairée, non l'exclusion.

Le modèle en couches suivant montre les niveaux des règles de haut en bas, puis la porte et le poisson-clown (section 4.1).

```mermaid
flowchart TB
    subgraph S1["Mondialement, identiques pour tous"]
        R1["Règles 1 à 3 : Il y a de l'eau. Tous les poissons-clowns s'entraident. Tous les poissons-clowns se respectent mutuellement."]
    end
    subgraph S2["Région (géographique et culturelle), à Berlin : Ville de Berlin"]
        R2["Règles 4 à 6 : ouvert, à fixer par la Ville de Berlin"]
    end
    subgraph S3["Commission des clubs, à Berlin : Clubcommission Berlin"]
        R3["Règles 7 à 9 : ouvert, à fixer par la Clubcommission Berlin"]
    end
    subgraph S4["Club"]
        R4["Règle 10 (optionnelle) : protège les invités d'un événement qui ne leur convient pas"]
    end
    subgraph S5["Porte"]
        T1["La porte ne doit pas être contournée. Elle garde le dernier mot."]
        T2["La confiance est accordée par le club, les videurs et le personnel du club."]
        T3["Reste ouvert : comment la confiance accordée d'avance devient visible à la porte"]
    end
    subgraph S6["Poisson-clown"]
        C1["Confiance accordée d'avance, générale, pour les poissons-clowns qui adhèrent aux règles 1 à 3"]
        C2["Au plus 2 poissons. Les poissons sont un capital de confiance, pas de l'argent."]
    end
    S1 --> S2 --> S3 --> S4 --> S5 --> S6
```

### 4.1 Confiance

Aujourd'hui, les videurs à la porte d'un club appliquent ce qu'elles pensent être la position de l'événement, du club, de la commission des clubs et de la ville. love-bln-world veut construire une confiance accordée d'avance, générale : pour les poissons-clowns qui adhèrent aux règles 1 à 3. Elle doit apporter une part d'objectivité aux personnes qui ne correspondent pas à l'image attendue.

- La porte NE DOIT PAS être contournée. Elle garde le dernier mot.
- La confiance est accordée par le club, les videurs et le personnel du club.
- Les poissons sont un capital de confiance, pas de l'argent. Ils NE DOIVENT PAS être achetés, vendus ni encaissés.
- La confiance PEUT être perdue. Le club marque alors les poissons que la personne porte à ce moment-là comme « confiance retirée » dans le répertoire, pour 1 an. Ensuite, elle PEUT de nouveau participer et DOIT regagner, solliciter et redemander elle-même la confiance.
- Le blocage vise le poisson, pas la personne. Le répertoire NE DOIT PAS connaître les personnes. Le blocage peut donc être contourné ; cela est accepté au profit de l'anonymat.
- Reste ouvert : comment la confiance accordée d'avance devient visible à la porte.

## 5. Partenaires et rôles

| Partenaire            | Rôle dans le projet               | Contribution concrète                                                                                                                              |
|-----------------------|-----------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------|
| Chaos Computer Club   | Logiciel et sécurité              | Mise en œuvre technique exclusive de la blockchain et de la sécurité, limitation du nombre de poissons, protection des poissons-clowns contre le traçage |
| Anthropic             | Mise en œuvre de l'IA             | Partenariat demandé, aucun accord. Aucun parrainage, aucune approbation, aucune affiliation.                                                       |
| Ville de Berlin       | Région (géographique et culturelle), règles 4–6 | Soutien aux clubs berlinois, fixation des règles régionales                                                                                        |
| Clubcommission Berlin | Commission des clubs, règles 7–9  | Ancrage dans la culture club berlinoise et dans ses usages, fixation des règles 7–9                                                                |
| Clubs berlinois       | Lieux du projet, règle 10         | Participation, règle 10 propre et optionnelle                                                                                                      |
| Ravers du monde entier | Poissons-clowns                  | Participer, faire connaître, donner son avis                                                                                                       |

## 6. Initiateurs

Seuls figurent comme initiateurs les participants qui ont donné leur accord. Quiconque refuse n'est plus nommé.

| Initiateur            | Statut                              |
|-----------------------|-------------------------------------|
| Steffen Lohbrandt     | Initiateur                          |
| Thomas Weisheit       | Initiateur                          |
| Clubcommission Berlin | Sollicité, accord en attente        |
| Ville de Berlin       | Sollicitée, accord en attente       |
| Chaos Computer Club   | Sollicité, accord en attente        |
| Anthropic             | Sollicité, aucun accord             |
| FitzRoy, Berlin       | Soutien                             |
| Herold Vomeer | Soutien, conseil en communication « Nightlife Berlin » ([Déclaration](../supporters/herold-vomeer.fr.md)) |
| Henry Dankert | Soutien, matériel (Advanced Senior Hardware Developer, ingénieur diplômé en électrotechnique, TU Dresden) |

Les logos ou marques des participants ne sont utilisés qu'avec leur accord écrit.

## 7. Sécurité et protection des données

- Le logiciel de love-bln-world DOIT respecter la minimisation des données. Il NE DOIT PAS enregistrer ni suivre, de manière nominative, les visites en club.
- Le code source DEVRAIT être ouvert et DEVRAIT être audité par un tiers indépendant avant son déploiement, de préférence avec le Chaos Computer Club.
- Les fonctions d'IA NE DEVRAIENT PAS établir de profils des invités et PEUVENT traiter des données personnelles uniquement avec un consentement explicite.

Modèle de menace, inventaire des données, identifiants, liste de contrôle et questions ouvertes sur l'anonymat : [Anonymat](0001/anonymitaet.fr.md).

La mise en œuvre technique de la blockchain et de la sécurité incombe exclusivement au Chaos Computer Club, sous réserve de son accord. D'ici là, cette partie reste ouverte.

## 8. Prochaines étapes

1.  Envoyer un courrier de présentation aux partenaires.
2.  Premier échange commun, volontiers sous la forme d'un rendez-vous ouvert dans un club berlinois.
3.  La Ville de Berlin et la Clubcommission Berlin fixent les règles 4–9.
4.  Élaborer avec le CCC un concept de sécurité et de protection des données.
5.  Projet pilote avec quelques clubs berlinois, puis ouverture à d'autres régions géographiques et culturelles dans le monde entier.
