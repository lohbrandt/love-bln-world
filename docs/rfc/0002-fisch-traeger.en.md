# RFC love-bln-world-0002: USB Stick and NFC Chip as Carriers of the Fish

**Sprachen / Languages:** [Deutsch](0002-fisch-traeger.md) · [English](0002-fisch-traeger.en.md) · [Français](0002-fisch-traeger.fr.md) · [Español](0002-fisch-traeger.es.md) · [中文](0002-fisch-traeger.zh.md) · [Русский](0002-fisch-traeger.ru.md)

*In case of doubt, the German version prevails.*

| Field     | Value                                                                                                  |
|-----------|--------------------------------------------------------------------------------------------------------|
| Document  | RFC love-bln-world-0002                                                                                |
| Status    | Draft, open for comments. None of this is built.                                                       |
| Reference | [RFC 0001](0001-love-bln-world.en.md), Sections 3.1, 3.2 and 7                                         |
| Authors   | Steffen Lohbrandt; developed with Claude, an AI assistant from Anthropic (no affiliation with Anthropic) |
| Hardware  | Contact: Henry Dankert, Advanced Senior Hardware Developer (Diplom-Elektroingenieur, TU Dresden)       |
| Date      | December 8, 2026                                                                                       |

## 1. Scope

A clownfish carries its fish, at most 2, from the club to home and back again. Today the carrier is a USB stick: the club puts each fish on the stick as a small file `fisch-<8 characters>.json` (about 440 bytes), and the Zuhause app (`src/riff.py zuhause --stick ORDNER`) reads it from there.

This document describes how an **NFC chip is added as a second, equivalent carrier**. The USB stick stays. A fish MAY be on one of the two carriers, never on both at the same time.

## 2. Goals and Non-Goals

Goals:

- Stick and chip are equivalent: the same fish, the same rules, the same app.
- Zuhause works without internet and without an account.
- Guests stay anonymous. Neither chip nor stick carries any personal data.
- Forging and copying are made as hard as is honestly possible with open software, and the limits are stated.

Non-goals:

- No payment, no admission, no access control via the chip.
- No location tracking, no tracking of any kind, no link to a ticket or an ID document.
- The form of the shared, signed registry (for example a blockchain) is not specified here. Under RFC 0001, 3.2, the Chaos Computer Club decides it, provided it agrees.

## 3. Proposal in Brief

1. **One data format for both carriers.** Each fish gets a short form of 48 bytes (identifier, name, genome, age) and the signature of the club that issued it (64 bytes). Two fish thus fit on each of the proposed chips. On the stick it lies next to today's JSON file, on the chip in an NDEF record. Details: [Carrier and Data Format](0002/traeger.en.md).
2. **The fish itself is on the carrier, not just a reference.** This way Zuhause works offline, and nobody has to ask a server who is looking at which fish.
3. **Chip for the pilot: NTAG 424 DNA**, with MIFARE DESFire EV3 as an alternative. Both support AES keys and a random identifier (Random ID). Simple chips such as NTAG 215/216 are sufficient for tests.
4. **Reading at home:** an Android phone directly in the Zuhause page (Web NFC in the Chrome browser); a computer with a USB reader via a small helper program that maps the chip to a folder, so that the app stays unchanged. iPhone needs its own app (Core NFC) and comes later. The phone is only a reader, not a carrier: fish are never stored on the phone and never in a wallet.
5. **Handover in the club:** a reader at the Kescher. Place the chip on it, the fish moves into the aquarium and the slot on the chip is cleared; on leaving, the reverse. The club releases a fish only once the write is verified to have succeeded.
6. **Forgery protection by signature, copy protection by the club.** Details and limits: [Security and Privacy](0002/sicherheit.en.md).

The following layer model summarises the proposal: from the fish via carrier and reader to the later registry.

```mermaid
flowchart TB
    subgraph L1["Fish (data)"]
        F1["Short form, 48 bytes: identifier, name, genome, age"]
        F2["Signature of the club that issued it, 64 bytes"]
    end
    subgraph L2["Carrier: at most 2 fish, a fish never on both carriers at the same time"]
        G1["USB stick: short form next to today's JSON file"]
        G2["NFC chip: short form in an NDEF record. For the pilot NTAG 424 DNA, with MIFARE DESFire EV3 as an alternative"]
    end
    subgraph L3["Reader"]
        H1["At home: Android phone (Web NFC in the Chrome browser) or computer with a USB reader and a helper program"]
        H2["The phone is only a reader, not a carrier: fish are never stored on the phone and never in a wallet"]
        H3["Later: iPhone with its own app (Core NFC)"]
        H4["In the club: a reader at the Kescher, the fish moves into the aquarium, on leaving the reverse"]
        H5["Open: whether a club can check in offline without putting the master key into every reader"]
    end
    subgraph L4["Shared, signed registry: the CCC decides its form, not specified here"]
        K1["The reference is not stored but computed: SHA-256 over the short form and signature (32 bytes)"]
        K2["Only births, quotas and the status “swimming / ashore”"]
        K3["No persons and no visit times"]
        K4["Open: what exactly goes in is for the Clubcommission and the CCC to decide, provided they agree"]
    end
    L1 --> L2 --> L3 --> L4
```

## 4. What This Honestly Achieves and What It Does Not

- A signature prevents anyone from inventing new fish. It does NOT prevent anyone from copying the bytes of a genuine fish, neither on the stick nor on a chip, not even a secure one, because the fish is freely readable.
- Copies at home are harmless: fish do not reproduce there (RFC 0001, 3.1).
- The decisive moment is when a fish enters a club. There it MUST be checked whether this fish is already swimming somewhere else. Within one club a local list is sufficient for this. Across clubs a shared registry is needed, and that is exactly the task of the later blockchain.
- Chips with a secret key (NTAG 424 DNA, DESFire) can prove that they are the original. This helps only if key management is solved properly. Proposal, subject to the approval of both: the Clubcommission holds the master key; the CCC administers the system and the registry. A single key in all clubs would be a single point of attack and is ruled out. The key only proves that the chip is genuine, not that the fish is unique. Whether a club can check in offline without putting the master key into every reader is open (online derivation or secure module, see Security).

## 5. Later Connection to the Registry

The reference to the later registry is not stored but computed: SHA-256 over the short form and signature (32 bytes). The carrier thus needs neither a network nor additional storage, and a club can later check the fish against the registry. The registry should contain only births, quotas and the status "swimming / ashore", no persons and no visit times. The CCC decides the form (RFC 0001, 3.2); what exactly goes in is for the Clubcommission and the CCC to decide. Proposals: [Security and Privacy](0002/sicherheit.en.md), Section 5.

## 6. Hardware

The contact for hardware questions is Henry Dankert (Supporter, see RFC 0001). The open questions to him are collected in [Open Hardware Questions](0002/hardware-fragen.en.md).

## 7. Next Steps

1. Henry Dankert answers the hardware questions; then the choice of chip, form factor and reader.
2. Short form and signature as code (test-driven), stick first, because it already works.
3. Helper program "chip as folder" for computers with a reader; Web NFC in the Zuhause page for Android.
4. Pilot with a few chips in one club.
5. Security concept and registry with the Clubcommission and the CCC, provided they agree.
