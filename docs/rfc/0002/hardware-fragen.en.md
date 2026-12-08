# RFC 0002 – Open Hardware Questions

**Sprachen / Languages:** [Deutsch](hardware-fragen.md) · [English](hardware-fragen.en.md) · [Français](hardware-fragen.fr.md) · [Español](hardware-fragen.es.md) · [中文](hardware-fragen.zh.md) · [Русский](hardware-fragen.ru.md)

*In case of doubt, the German version prevails.* Back to [RFC 0002](../0002-fisch-traeger.en.md).

Contact: **Henry Dankert**, Advanced Senior Hardware Developer (Diplom-Elektroingenieur, TU Dresden), Supporter of love-bln-world. Please answer as a comment on the pull request or directly in this file.

## Chip

1. Is NTAG 424 DNA (256-byte NDEF file) sufficient for two fish of 112 bytes each plus NDEF header, or is DESFire EV3 the safer choice?
2. Can the random identifier (Random ID) of the NTAG 424 DNA be configured so that Android and iPhone can still read the chip as NDEF?
3. How does the chip behave if it is pulled away during a write? Is there protection against half-written data (tearing), or does the software have to handle it?
4. How many write cycles does the chip endure? Per club visit there are about two.
5. Are there open, verifiable alternatives to NXP with the same properties?

## Form Factor

6. Which form factor suits a club: wristband (silicone, fabric), key fob, card, sticker? What withstands sweat, beer, a washing machine and a night on the dance floor?
7. How far can the chip realistically be read, with ordinary readers and with purpose-built equipment? (Question about covert reading in the queue.)
8. Can stick and chip be combined in one object, for example a USB stick with a built-in NFC chip, without the two memories getting mixed up?

## Readers

9. Which USB reader do you recommend for computers at home (macOS, Windows, Linux) with open drivers (PC/SC, libnfc)?
10. Which reader for the Kescher in the club: robust, cleanable without contact, with feedback by light or sound that is noticeable in loud music and darkness?
11. Do metal (bar, grilles) or strong lighting rigs and radio in the club interfere with reading?

## Costs and Procurement

12. Rough unit costs for chip, form factor and reader at 100, 1,000 and 10,000 pieces, so that clubs can plan (order of magnitude only, no quotes).
13. Are there manufacturers that deliver chips without pre-set keys, so that keys originate only at the club commission?
