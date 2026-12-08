# RFC 0002 – Questions matérielles ouvertes

**Sprachen / Languages:** [Deutsch](hardware-fragen.md) · [English](hardware-fragen.en.md) · [Français](hardware-fragen.fr.md) · [Español](hardware-fragen.es.md) · [中文](hardware-fragen.zh.md) · [Русский](hardware-fragen.ru.md)

*En cas de doute, la version allemande fait foi.* Retour au [RFC 0002](../0002-fisch-traeger.fr.md).

Interlocuteur : **Henry Dankert**, Advanced Senior Hardware Developer (ingénieur électricien diplômé, TU Dresde), supporter de love-bln-world. Merci de répondre en commentaire de la pull request ou directement dans ce fichier.

## Puce

1. Le NTAG 424 DNA (fichier NDEF de 256 octets) suffit-il pour deux poissons de 112 octets chacun plus l'en-tête NDEF, ou le DESFire EV3 est-il le choix le plus sûr ?
2. L'identifiant aléatoire (Random ID) du NTAG 424 DNA peut-il être réglé de façon qu'Android et iPhone lisent tout de même la puce en NDEF ?
3. Comment la puce se comporte-t-elle si on la retire pendant l'écriture ? Existe-t-il une protection contre les données à moitié écrites (tearing), ou le logiciel doit-il s'en charger ?
4. Combien d'écritures la puce supporte-t-elle ? Il y en a environ deux par visite au club.
5. Existe-t-il des alternatives ouvertes et vérifiables à NXP, avec les mêmes propriétés ?

## Forme

6. Quelle forme convient dans un club : bracelet (silicone, tissu), porte-clés, carte, autocollant ? Qu'est-ce qui résiste à la sueur, à la bière, à la machine à laver et à une nuit sur la piste de danse ?
7. À quelle distance la puce peut-elle être lue de façon réaliste, avec des lecteurs ordinaires et avec une technique construite à dessein ? (Question sur la lecture clandestine dans la file.)
8. Peut-on réunir clé et puce dans un seul objet, par exemple une clé USB avec puce NFC intégrée, sans que les deux mémoires se mélangent ?

## Lecteurs

9. Quel lecteur USB recommandes-tu pour les ordinateurs à la maison (macOS, Windows, Linux), avec des pilotes ouverts (PC/SC, libnfc) ?
10. Quel lecteur pour l'épuisette au club : robuste, nettoyable sans contact, avec un retour par lumière ou par son perceptible malgré la musique forte et l'obscurité ?
11. Le métal (comptoir, grilles) ou les installations lumineuses puissantes et les ondes radio du club perturbent-ils la lecture ?

## Coûts et approvisionnement

12. Coûts unitaires approximatifs pour la puce, la forme et le lecteur à 100, 1 000 et 10 000 pièces, afin que les clubs puissent planifier (ordre de grandeur seulement, pas d'offres).
13. Existe-t-il des fabricants qui livrent des puces sans clés posées au préalable, afin que les clés ne soient créées qu'auprès de la commission des clubs ?
