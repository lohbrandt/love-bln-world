# RFC 0002 – Security and Privacy

**Sprachen / Languages:** [Deutsch](sicherheit.md) · [English](sicherheit.en.md) · [Français](sicherheit.fr.md) · [Español](sicherheit.es.md) · [中文](sicherheit.zh.md) · [Русский](sicherheit.ru.md)

*In case of doubt, the German version prevails.* Back to [RFC 0002](../0002-fisch-traeger.en.md).

## 1. What Is to Be Protected

| What                                  | Why                                                         |
|---------------------------------------|-------------------------------------------------------------|
| Anonymity of the guests               | RFC 0001, Section 7: no storage of personal data            |
| Limited total number of fish          | RFC 0001, 3.2: the CCC sets the limit                       |
| Every fish exists only once           | Fish exchange v2: in the aquarium or on a carrier, never both |

## 2. Attackers We Reckon With

- **Guest who wants to multiply fish** without going to the club: copies files or chips, invents fish.
- **Foreign reader** nearby (phone in the queue): wants to recognize guests.
- **Curious or compromised club**: wants to link visits of individual guests across evenings or clubs.
- **Compromised club with its own signing key**: issues any number of validly signed fish; it is limited only by the quota in the registry.

## 3. Forging and Copying

| Attack                          | Stick                         | simple chip (NTAG 215/216)    | secure chip (NTAG 424 DNA, DESFire)   |
|---------------------------------|-------------------------------|-------------------------------|---------------------------------------|
| Invent a fish                   | prevented by signature        | prevented by signature        | prevented by signature                |
| Copy a fish                     | trivial                       | easy (copy the bytes)         | easy (NDEF freely readable, see below)                |
| Insert a copy in the club       | club detects a duplicate only with a registry | ditto         | chip proves authenticity by AES challenge, if the club knows the key |

Conclusions:

- The fish lies on the chip as freely readable NDEF, because only then can any phone read it at home (Web NFC, Core NFC). Anyone can copy the bytes to a simple chip or stick. The AES key of the secure chip only proves that the chip is genuine, not that the fish is unique.
- Every club MUST check at check-in whether the identifier of the fish is already swimming. Within one club with a local list, across clubs only with a shared registry.
- The identifier is reassigned with every issue. A copy is therefore worthless after the original's next club visit, but across clubs only with the shared registry. Whoever checks in first wins: a copy can get ahead of the original and then displace it.
- Secure chips shift the problem to key management. A separate key per chip, derived from a master key, is customary; the Clubcommission holds the master key, not each club; the CCC administers the system and the registry (both subject to their approval). A single key in all clubs is to be rejected. Checking in offline would need the master key in every club reader, which is exactly the single point of attack this RFC rejects. Otherwise an online service that derives the chip key, or a secure module (SAM) in the reader, remains. Which option is open (question to the CCC and Henry Dankert).
- There is no complete copy protection as long as reading at home is offline and without an account. This is intended: at home fish do not reproduce, so a copy does no harm there.

## 4. Anonymity

- No carrier holds a name, date of birth, email address, ticket or ID document. The "name" is the name of the fish, freely chosen.
- The UID of a simple NFC chip is fixed and globally unique. Club software MUST NOT store or log it. In the pilot, the random identifier (Random ID) of the secure chips SHOULD be enabled.
- The identifier of the fish changes with every issue. This prevents a fish from being tracked over many evenings.
- Kescher computers do not store the times of individual handovers, only counter readings per evening.
- The chip has no battery and can be read only from a few centimeters. Reading "in passing" from a greater distance with specialized equipment is not ruled out; Henry Dankert is to assess the range.

## 5. Proposal for the Later Registry

Only as a basis for discussion for the Clubcommission and the CCC. The CCC administers the registry; the master key for the chips is held by the Clubcommission (subject to its approval); implementation is the responsibility of the CCC (RFC 0001, 7).

- Entry "born": hash of the fish (SHA-256 over short form and signature), hashes of the parents, club, day. No persons.
- Entry "ashore" / "in the reef": only hash and state, with no time more precise than the day.
- Quota: how many fish per country may live at most, publicly verifiable.
- Entry "trust withdrawn": only hash and day, valid for 1 year, no persons (RFC 0001, 4.1). The block can be circumvented; this is accepted in favour of anonymity.
- The CCC decides the form (RFC 0001, 3.2). Proposal: instead of a blockchain with one node per club, a signed, append-only registry with a few permanent operators, which clubs countersign as witnesses. A club then does not have to run anything.
- Risk: a public registry of hashes can still reveal movement patterns if identifiers remain stable. Hence the change of identifier with every issue.
