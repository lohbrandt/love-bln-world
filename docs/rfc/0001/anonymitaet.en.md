# RFC 0001 – Anonymity: Threat Model and Data Minimization

**Sprachen / Languages:** [Deutsch](anonymitaet.md) · [English](anonymitaet.en.md) · [Français](anonymitaet.fr.md) · [Español](anonymitaet.es.md) · [中文](anonymitaet.zh.md) · [Русский](anonymitaet.ru.md)

*In case of doubt, the German version prevails.* Back to [RFC 0001](../0001-love-bln-world.en.md), Section 7.

Status: Draft for comment, above all by the Chaos Computer Club. None of it has been independently reviewed. Where today's code does something other than what is required here, this is stated explicitly (Section 5).

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY are to be interpreted as in RFC 0001, Section 2.

## 1. Scope

RFC 0001 promises: club visits are not stored or tracked in a way that identifies individuals. This document turns that into verifiable statements. It says whom the system protects against, which data is held where, which identifiers exist and where the limits are.

Reference: [RFC 0002, Security and Privacy](../0002/sicherheit.en.md) deals with forging and copying on stick and chip. This document deals with anonymity across all parts: carrier, club, registry and home.

## 2. Protection Goals

1. **No person in the system.** No part of the software knows the name, ID document, ticket, email address, phone number, account or face of a clownfish.
2. **Unlinkability of visits.** Whoever has the data of two club evenings SHOULD NOT be able to determine that the same clownfish was there twice. This applies to a single club across several evenings and to several clubs among themselves.
3. **Data minimization.** Only what a rule from RFC 0001 strictly requires is stored (at most 2 fish, reproduction only in the club, lifetime of 1 year, limited total number, "trust withdrawn"). Time at most to the day.
4. **Home offline.** At home no data is sent, and no account is needed.
5. **Verifiability.** Every statement in Section 7 can be checked against the open source code, ideally as an automated test.

## 3. Non-Goals: What This Concept Does Not Achieve

Stated honestly up front, so that nobody expects more:

- **The door sees you.** Whoever enters a club is physically present there. Door staff, personnel, other guests and, where applicable, the club's cameras see you. Software cannot anonymize that and does not try to.
- **Ticket and payment** lie outside this system. A personalized ticket reveals your visit, whatever the fish do.
- **Your phone** reveals your location to the mobile network, the operating system and apps. This lies outside this system.
- **No protection against an attacker who observes everything at once** (network, club, registry, cameras).
- **No legal advice.** Whether fish data is personal data under the GDPR has not been clarified (Section 8).

The goal is more modest: the fish are not to create an additional trace that would not exist without them.

## 4. Threat Model

| Attacker | What they see or have | What they want to achieve | What we do about it |
|---|---|---|---|
| A1 Foreign reader (phone in the queue) | the carrier at a distance of a few centimeters | recognize a guest, read club and day of the last visit | random chip identifier (RFC 0002); take club and day out of the readable data (open, 8.3); the fish itself remains readable (limit, 6) |
| A2 Curious club | everything its Kescher reads and writes | follow its own regulars across evenings | identifier changes with every issue; no times of day; do not store the chip UID; but: name and genome remain the same (6.2) |
| A3 Several clubs pooling their data | their Kescher data | paths of a guest through the city | as A2; the registry MUST NOT form a bridge (6.3) |
| A4 Operator of the registry | all entries, their order, time of receipt | movement patterns of fish | no club identifier for "swimming" and "ashore" (decision in the registry prototype); day-level precision; time of receipt is the open problem (6.4) |
| A5 Public reader of the registry | what is published | as A4 | as A4; publication in batches (7, P9) |
| A6 Seizure of a Kescher computer or of the registry | the storage at one point in time | who was there when | what is not stored cannot be handed over; deletion periods (5) |
| A7 Finder or thief of a carrier | stick or chip | infer the person | no person is on the carrier; fish name freely chosen (risk: real name, 6.2) |
| A8 Compromised software (update, dependency) | what the program sees | secretly record or send | open code, no dependencies from the network in the browser, Python standard library only (one exception, RFC 0002); review by third parties, preferably the CCC |

Assumption: clubs normally follow the rules but are curious (A2). Where a club cheats deliberately, the only help is that it does not receive the data in the first place.

## 5. Data Inventory: What Is Held Where

"Today" refers to the state of the code on `develop` (December 2026). "Target" is the proposal of this document.

| Location | Stored today | Target | How long |
|---|---|---|---|
| Carrier (stick) | fish as JSON file; file time of the file system to the second | fish (RFC 0002, short form); file time rounded to the day or fixed | until the next issue |
| Carrier (chip) | not yet built | short form and signature, without club and day in plain text (open, 8.3) | until the next issue |
| Stick at home | `zuhause.json`: which fish is swimming, which files have already been seen | the same; contains no time | as long as the guest wants |
| Device at home (browser) | Care of the fish (`localStorage` "riff-pflege"): per fish the day it arrived from the club, the day it was last fed and the day its water was last changed, as calendar days only, at most two fish | the same; goes neither onto the stick nor to the server | until a new fish arrives or the guest clears the browser data |
| Kescher in the club (exchange) | every fish file unchanged with all fields sent along (up to 4096 bytes); returned fish in the subfolder `zurueck/` | only the known fields of the fish; counter readings per evening | fish in the aquarium: until they leave the reef; counter readings: evening |
| Reef screen in the club | state of the aquarium in the browser (`localStorage`) | the same, without times of day of individual handovers | until the next evening |
| Registry | not yet built (prototype in PR #20, not yet merged) | "born" (hash, parent hashes, club, country, day); "swimming", "ashore", "trust withdrawn" (hash, day) | open (8.5) |
| Server logs | the reef server writes no access logs | no logs with chip UID, IP addresses of guests or times of day of individual handovers | – |

The following MUST NOT ever be stored: name, ID document, ticket number, email address, phone number or device identifier of a person; the fixed UID of a chip; times of day of individual handovers.

## 6. Identifiers and How They Link

Any datum that stays the same across two encounters is an identifier, whether or not it is called one.

| Datum | Stays the same | Who can read it | Assessment |
|---|---|---|---|
| UID of a simple chip | lifelong | any reader | MUST NOT be stored; in the pilot random UID (RFC 0002) |
| Identifier of the fish (8 bytes) | until the next issue | any reader | changes with every issue |
| Hash of the fish (SHA-256 over short form and signature) | until the next issue | registry, any reader | changes with the identifier, see 6.3 |
| Name of the fish | permanent | any reader, Kescher display | stable; may be a real name |
| Genome (9 values) | permanent | any reader | stable and almost always unique |
| Generation, matings, age | grows slowly | any reader | weak identifier, strong together with genome |
| Signature of the club | until the next issue | anyone who knows the club keys | reveals the issuing club |
| Club and issue day in the short form | until the next issue | any reader | reveals club and day of the last visit (open, 8.3) |

### 6.1 Consequence for the Carrier

The fish lies freely readable on the carrier so that it works at home without network and without account (RFC 0002). Whoever reads the carrier reads the fish. This is a deliberate decision and a limit: the random chip UID protects only as long as the content is not itself recognizable.

### 6.2 The Fish Is Itself a Pseudonym

The identifier changes with every issue, but name and genome do not. A club that stores name and genome of the fish recognizes regulars even without the identifier. Possible countermeasures, none of them decided:

- The Kescher MUST NOT store name and genome beyond the fish leaving the aquarium (checklist P3). This protects only against honest clubs.
- Slight change of the genome with every issue ("the fish grows"). Makes recognition harder, but changes the appearance and may conflict with the feeling of having the same fish.
- Rolling names from a list rather than choosing them freely, so that nobody carries their own name by accident.

### 6.3 The Registry Needs a Fixed Identifier, Anonymity Needs a Changing One

Three rules require the registry to recognize a fish across visits: maximum age of 1 year, "trust withdrawn" for 1 year (RFC 0001, 4.1, proposed in PR #19) and "a fish never swims twice at the same time". If the hash stays the same, the registry links all visits of a fish. If it changes, the registry loses the fish, or it must record "old hash → new hash", and then the chain is complete again.

This is the core of the problem, and this document does not solve it. Known building blocks that the CCC is asked to evaluate:

- **Blind signatures** ([RFC 9474](https://www.rfc-editor.org/rfc/rfc9474)): At check-out the club signs a one-time value that it does not get to see itself. At the next check-in the carrier presents this value, and the registry only checks whether it has already been used. Double check-in remains detectable, visits are no longer linkable. Price: maximum age and withdrawal can no longer be enforced per fish, only via the validity of keys (for example one key per month, which reveals the month).
- **Privacy Pass** ([RFC 9576](https://www.rfc-editor.org/rfc/rfc9576)): a standardized architecture for such one-time proofs, built for the web. Whether it suits a Kescher without a permanent network connection is open.
- **"Trust withdrawn" without a registry**: The club that withdraws trust does not hand the fish back at check-out. The withdrawal then needs no fixed identifier, but works only for fish that are currently in the aquarium, not for those the person carries.

As long as none of this is decided: stable hashes in the registry link the visits of a fish. This MUST be made visible in the pilot and MUST NOT be described as anonymous.

### 6.4 Time Reveals More Than the Day

Even if each entry carries only the day, the order in the log and the time of publication reveal the time of day. Countermeasure: collect the entries of a day, shuffle them and publish once a day. Price: a double check-in at another club is noticed only the next day, unless the club may first make a non-public query, which in turn is a trace.

## 7. Checklist

Each item is worded so that it can be verified as a test or by reading the code. "Met today" refers to `develop`, December 2026.

| No. | Statement | Met today |
|---|---|---|
| P1 | No program of the project opens a network connection to the outside at home. | yes (server only on 127.0.0.1, browser without fetches from the network); no test yet |
| P2 | The Kescher stores only the known fields of a fish; everything else is discarded. | no: the exchange stores the file unchanged |
| P3 | Name and genome of a fish are not stored in the club beyond the fish leaving the aquarium. | no: returned fish remain in `zurueck/` |
| P4 | Files on the carrier carry no time more precise than the day. | no: the file time is accurate to the second, and the home app evaluates it |
| P5 | No file and no log contains a chip UID. | yes (there is no chip code yet) |
| P6 | No entry in the registry contains a time of day or a person. | provided for in the prototype (PR #20) |
| P7 | Entries "swimming", "ashore" and "trust withdrawn" contain no club. | provided for in the prototype (PR #20) |
| P8 | The identifier of a fish is new after every issue and cannot be derived from the old one. | not yet built (RFC 0002) |
| P9 | The registry publishes at most once a day, shuffled. | not yet built |
| P10 | The documentation does not describe stable identifiers as anonymous. | this document |
| P11 | Whoever names a fish sees a calm hint right at the name field: the name can be read by any reader nearby and appears at the Kescher, so do not use a real name. No dialog that interrupts the input. | no name field yet; applies once there is one |
| P12 | On request, the home page shows as text everything stored on the carrier and says who can read it. | no |

P2 to P4 are small changes to the code and follow, test-driven, in a separate pull request.

P11 and P12 follow the project's UI/UX rules (hints at the object, without stealing focus, with a way out). Because the system collects no personal data, there is deliberately no consent dialog: a consent that protects nothing would only pretend security.

## 8. Open Questions

1. **Linkability in the registry** (6.3): fixed identifier, blind signatures, Privacy Pass, or withdrawal only in the club? Question to the CCC.
2. **Name and genome** (6.2): change, roll, or only a ban on storing?
3. **Club and day on the carrier**: take them out of the readable short form? The signature reveals the club anyway as long as each club has its own key. A common key per region would hide this, but would be exactly the single point of attack that RFC 0002 rejects.
4. **Small numbers**: In a small club with few births per day, a "born" entry with club and day can point to a few people. From what size is this acceptable, or are births published only in batches?
5. **Deletion and retention**: An append-only log and a blockchain cannot delete anything. How does this fit with errors, with a lifetime of one year and with the right to erasure? This is the main reason why a blockchain is only an open question here and not a proposal.
6. **Legal classification**: Is fish data personal (pseudonymous) or anonymous within the meaning of the GDPR? Experts are to clarify this, not this document.
7. **Independent review**: Who reviews code and operation, and how often? Proposal: the CCC, if it agrees.

## 9. Long-Term Idea: Blockchain

The project has the long-term idea of developing a blockchain with its own anonymization concept. This document does not promise it. According to 6.3 and 8.5, a public, immutable registry is more a danger to anonymity than a help as long as the identifiers are linkable. Whether a blockchain is needed is for the CCC to decide (RFC 0001, 3.2 and 7).
