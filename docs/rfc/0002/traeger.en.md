# RFC 0002 – Carrier and Data Format

**Sprachen / Languages:** [Deutsch](traeger.md) · [English](traeger.en.md) · [Français](traeger.fr.md) · [Español](traeger.es.md) · [中文](traeger.zh.md) · [Русский](traeger.ru.md)

*In case of doubt, the German version prevails.* Back to [RFC 0002](../0002-fisch-traeger.en.md).

## 1. The Short Form of a Fish (48 bytes)

Today a fish is a JSON file of about 440 bytes (example: `tests/e2e/stick/fisch-aaaaaaaa.json`). That is too large for the chip, so there is a fixed binary short form. All numbers are big-endian.

| Byte  | Length | Field          | Content                                                                |
|-------|--------|----------------|------------------------------------------------------------------------|
| 0     | 1      | Version        | `1`                                                                    |
| 1     | 8      | Kennung (identifier) | Random number, new with every issue by a club (see Security, 4)  |
| 9     | 2      | Club           | Number of the issuing club in the registry of the club commission      |
| 11    | 2      | Ausgabetag (issue day) | Days since January 1, 2026                                     |
| 13    | 16     | Name           | UTF-8, padded with null bytes (5 to 8 characters for Chinese or Cyrillic names) |
| 29    | 1      | Generation     | 0–255                                                                  |
| 30    | 2      | Alter (age)    | in reef days, as `alter` today                                         |
| 32    | 1      | Paarungen (matings) | 0–255                                                             |
| 33    | 9      | Erbgut (genome) | `laenge`, `dicke`, `streifen`, `streifenBreite`, `farbe`, `flosse`, `mut`, `tanzliebe`, `rhythmus`, 1 byte each (256 steps in today's value range) |
| 42    | 2      | Höchstalter (maximum age) | as `erbgut.hoechstalter` today, integer                     |
| 44    | 4      | reserved       | Null bytes                                                             |

To this is added the **signature of the club** over these 48 bytes: Ed25519, 64 bytes. A fish on the carrier therefore needs 112 bytes, two fish 224 bytes.

Consequences to be aware of:

- The genome is rounded to 256 steps. A fish then looks minimally different from before. For appearance this is sufficient; whether it is sufficient for inheritance will be tested in code.
- Verifying the signature: in the browser with Web Crypto (Ed25519, available in current browsers), on the computer with an open-source Python library for Ed25519. The Python standard library cannot do Ed25519; for this one task an exception therefore applies to the rule "standard library only" (decision by Steffen Lohbrandt, 8 December 2026). Which library is determined during implementation.
- Club and issue day are in plain text in the short form and readable by any phone in range. This reveals club and day and contradicts "no visit times" ([RFC 0002](../0002-fisch-traeger.en.md), Section 5). Identifier and signature stay the same until the next issue; the chip's random UID therefore does not prevent recognition in between. Open question: take club and day out of the readable data?

## 2. On the USB Stick

As today, a folder with `fisch-<8 characters>.json`. New is a field `kurzform` in each file, which contains the 112 bytes as Base64. Old files without `kurzform` remain readable, but count as "unsigned" and MUST NOT reproduce in the club once verification is introduced.

## 3. On the NFC Chip

An NDEF record of type "external type" `love-bln-world.org:fisch` (name provisional) with the content:

```
1 Byte  Anzahl Fische (0, 1 oder 2)
je Fisch 112 Byte (Kurzform + Signatur)
```

At most 225 bytes of payload plus a few bytes of NDEF header.

| Chip              | free memory for NDEF     | AES keys      | random identifier | Suitability                 |
|-------------------|--------------------------|---------------|-------------------|-----------------------------|
| NTAG 213          | 144 bytes                | no            | no                | too small for 2 fish        |
| NTAG 215 / 216    | 504 / 888 bytes          | no            | no                | tests and development       |
| NTAG 424 DNA      | 256 bytes (NDEF file)    | yes, 5 of them | yes              | proposal for the pilot      |
| MIFARE DESFire EV3| 2, 4 or 8 KB             | yes           | yes               | alternative, more headroom  |

Figures are taken from the NXP data sheets; before ordering, Henry Dankert will check the exact values (see [Hardware Questions](hardware-fragen.en.md)).

Why NTAG 424 DNA for the pilot: the memory is only just sufficient (2 bytes NLEN + 3 bytes record header + 24 bytes type name + 225 bytes payload = 254 of 256 bytes; a longer type name would not fit), Android and iPhone can read it, and it can hide the fixed serial number (UID) behind a random number. Without this function the UID is a lifelong identifier with which any reader can recognize the guest again.

## 4. Reading at Home

| Device                        | Method                                                                               | Status                    |
|-------------------------------|--------------------------------------------------------------------------------------|---------------------------|
| Android phone                 | Web NFC in Chrome directly in `zuhause.html`, no app, no network                     | feasible                  |
| Computer with USB reader      | A helper program reads the chip and stores the fish as a stick folder; the app stays unchanged | feasible, needs PC/SC (not in the Python standard library) |
| iPhone                        | own app with Core NFC; Safari does not support Web NFC                               | later                     |

The Zuhause app thus always sees a folder. Whether it comes from a stick or a chip makes no difference to it.

## 5. Handover in the Club

A reader at the Kescher (bar, entrance or cloakroom; the club decides).

1. **Fish into the reef:** The guest places the chip on the reader. The club reads and verifies the fish, writes the chip without this fish and reads it back for verification. Only then does the fish swim in the aquarium.
2. **Fish home:** The club writes the fish with a new identifier and a fresh signature to the chip, reads it back and only then removes it from the aquarium.
3. **Interrupted write** (chip pulled away too early): The club acts only after a successful read-back; this is no guarantee: if the write succeeded but the read-back failed, the club considers it failed and the fish exists twice (on the chip and in the aquarium). A pending record per fish identifier, resolved at the next tap, is an open solution. Whether the chip itself reliably prevents a half-written NDEF is a hardware question.
4. **Stick in the club:** the same steps via the USB port on the Kescher computer, as today.
