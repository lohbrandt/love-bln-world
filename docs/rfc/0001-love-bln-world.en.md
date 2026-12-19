# RFC love-bln-world: A Framework for Awareness, Diversity and Love in Club Culture

**Sprachen / Languages:** [Deutsch](0001-love-bln-world.md) · [English](0001-love-bln-world.en.md) · [Français](0001-love-bln-world.fr.md) · [Español](0001-love-bln-world.es.md) · [中文](0001-love-bln-world.zh.md) · [Русский](0001-love-bln-world.ru.md)

_Translation of the German original. In case of doubt, the German version applies._

| Field    | Value                                                                                                                                      |
|----------|--------------------------------------------------------------------------------------------------------------------------------------------|
| Document | RFC love-bln-world-0001                                                                                                                    |
| Status   | Draft, open for comments (Request for Comments)                                                                                            |
| Category | Informational, open community standard                                                                                                     |
| Authors  | Steffen Lohbrandt, Thomas Weisheit; developed with Claude, an AI assistant from Anthropic (no affiliation with Anthropic)                  |
| Date     | December 8, 2026                                                                                                                           |

## Abstract

This document describes love-bln-world, an open, multi-level framework for awareness, diversity and love in clubs. It establishes three basic rules that apply worldwide and describes how geographic-cultural regions, club commissions and clubs add rules of their own. The framework starts in Berlin and is intended for ravers worldwide.

## 1. Introduction

The image behind the project is the clownfish: it lives in symbiosis with its anemone, protecting it and being protected by it. This is how people should meet one another in the club as well. A foundation that is the same everywhere is complemented by rules that emerge locally, so that every guest knows what they can rely on.

**Motivation:** The impetus was a concrete experience in the Berlin club scene. I, Steffen Lohbrandt, as a clownfish, raver and special case, would not have been allowed to attend an event because I am not outwardly perceived as part of the queer community. This gave rise to Rule 10: clubs state transparently in advance whom an event is intended for, so that nobody comes in vain, spends money or is turned away, while protected spaces nevertheless remain protected.

## 2. Terminology

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY are to be interpreted as described in [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) (MUST, MUST NOT, SHOULD, SHOULD NOT, MAY).

## 3. Definitions

- **Clownfish:** Any person may be a clownfish.
- **Fish:** A digital creature that belongs to a clownfish. Each clownfish MAY own at most 2 fish. These two are not fertile with each other.
- **Participating club:** A club anywhere in the world that has agreed to this framework and is integrated through a club commission and a geographic-cultural region.
- **Reef:** The interior of a club, in which fish meet.
- **Companion figures:** Non-reproducing creatures in the reef, such as bouncer fish, cleaner fish, coat-check fish and starfish.

### 3.1 Life cycle of a fish

1.  A clownfish takes up to 2 fish home with them. Their lifespan is currently 1 year.
2.  At home, they can view and use the fish with the free software from the project repository. The fish do NOT reproduce there.
3.  The clownfish MAY take a fish to a participating club. Only there MAY the fish reproduce with the fish of other clownfish.
4.  Afterwards, the clownfish MAY bring a fish home again, where it can keep dancing and celebrating.

### 3.2 Reproduction, blockchain and distribution

- Reproduction MUST be recorded in a shared, signed directory, such as a blockchain; the Chaos Computer Club decides its form. For Berlin, it is managed by the Clubcommission Berlin with the support of the Chaos Computer Club.
- Only participating clubs MAY reproduce fish, and only fish of this framework.
- The total number of fish MUST be limited. The limit is set by the Chaos Computer Club.
- Fish MUST be distributed evenly across all countries of the world, with equal rights for all.

The following diagram shows the directory between those who decide on and manage it and the participating clubs (see also Section 4.1).

```mermaid
flowchart TB
    subgraph V1["Decision and management"]
        A1["Chaos Computer Club: decides the form of the directory and sets the limit on the total number of fish"]
        A2["Clubcommission Berlin: manages it for Berlin, with the support of the Chaos Computer Club"]
        A3["Open until the Chaos Computer Club agrees (Section 7)"]
    end
    subgraph V2["Directory: shared, signed, such as a blockchain"]
        B1["Records reproduction"]
        B2["“trust withdrawn” for 1 year: applies to the fish, not to the person"]
        B3["Knows no persons"]
    end
    subgraph V3["Participating club"]
        D1["Only participating clubs may reproduce fish, and only fish of this framework"]
        D2["If trust is lost, the club marks the fish the person is currently carrying as “trust withdrawn” (Section 4.1)"]
    end
    V1 --- V2 --- V3
```

### 3.3 Design of the reef

| Level                                                           | Designs                           |
|-----------------------------------------------------------------|-----------------------------------|
| Country and sub-administration (in Germany, the federal states) | Etiquette                         |
| Club commission                                                 | Club culture and rules of conduct |
| Club                                                            | Appearance of the companion figures |
| Club, club commission and country together                      | Look of the reef                  |

Companion figures and starfish do NOT reproduce. Hypothetically, Anthropic could contribute a companion figure of its own, such as a crab. This would require the prior written consent of Anthropic and is currently not agreed.

## 4. Rules

Every participating club MUST have at least 9 rules and MAY set a 10th rule. Each level sets its own rules. A rule MUST NOT contradict a rule of a higher level.

| Rules         | Set by                      | In Berlin             | Content                                                                                                                  |
|---------------|-----------------------------|-----------------------|--------------------------------------------------------------------------------------------------------------------------|
| 1–3           | Worldwide, the same for all | –                     | 1\. There is water. 2. All clownfish help one another. 3. All clownfish respect one another.                             |
| 4–6           | Region (geographic-cultural) | City of Berlin        | Open, to be set by the City of Berlin                                                                                    |
| 7–9           | Club commission             | Clubcommission Berlin | Open, to be set by the Clubcommission Berlin                                                                             |
| 10 (optional) | Club                        | Each club itself      | Protects guests from an event that is wrong for them                                                                     |

Rule 10 SHOULD make visible in advance what defines an event, for example a particular gender orientation or particular practices on offer that not every clownfish endorses for themselves. It MUST be published before tickets are purchased. It serves informed decision-making, not exclusion.

The following layer model shows the levels of the rules from top to bottom, and below them the door and the clownfish (Section 4.1).

```mermaid
flowchart TB
    subgraph S1["Worldwide, the same for all"]
        R1["Rules 1–3: There is water. All clownfish help one another. All clownfish respect one another."]
    end
    subgraph S2["Region (geographic-cultural), in Berlin: City of Berlin"]
        R2["Rules 4–6: open, to be set by the City of Berlin"]
    end
    subgraph S3["Club commission, in Berlin: Clubcommission Berlin"]
        R3["Rules 7–9: open, to be set by the Clubcommission Berlin"]
    end
    subgraph S4["Club"]
        R4["Rule 10 (optional): protects guests from an event that is wrong for them"]
    end
    subgraph S5["Door"]
        T1["The door must not be bypassed. It keeps the final say."]
        T2["Trust is granted by the club, its door staff and its staff."]
        T3["Still open: how the advance of trust becomes visible at the door"]
    end
    subgraph S6["Clownfish"]
        C1["General advance of trust for clownfish who commit to rules 1–3"]
        C2["At most 2 fish. Fish are trust capital, not money."]
    end
    S1 --> S2 --> S3 --> S4 --> S5 --> S6
```

### 4.1 Trust

Today the people at a club's door act on what they believe the event, the club, the club commission and the city want. love-bln-world aims to build a general advance of trust: for clownfish who commit to rules 1–3. It is meant to give people who do not fit the expected picture a measure of objectivity.

- The door MUST NOT be bypassed. It keeps the final say.
- Trust is granted by the club, its door staff and its staff.
- Fish are trust capital, not money. They MUST NOT be bought, sold or redeemed.
- Trust MAY be lost. The club then marks the fish the person is currently carrying as "trust withdrawn" in the directory for 1 year. After that, the person MAY take part again and MUST earn the trust back, ask for it and request it again themselves.
- The lock applies to the fish, not to the person. The directory MUST NOT know any persons. The lock can therefore be circumvented; this is accepted for the sake of anonymity.
- Still open: how the advance of trust becomes visible at the door.

## 5. Partners and Roles

| Partner               | Role in the project            | Concrete contribution                                                                                                                   |
|-----------------------|--------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------|
| Chaos Computer Club   | Software and security          | Sole technical implementation of blockchain and security, limiting the number of fish, protecting clownfish from tracking              |
| Anthropic             | AI implementation              | Partnership requested, no consent. No sponsorship, no endorsement, no affiliation.                                                      |
| City of Berlin        | Region (geographic-cultural), Rules 4–6 | Support for Berlin clubs, setting the regional rules                                                                                    |
| Clubcommission Berlin | Club commission, Rules 7–9     | Anchoring in Berlin club culture and its conduct, setting Rules 7–9                                                                     |
| Berlin clubs          | Venues of the project, Rule 10 | Participation, optional own Rule 10                                                                                                     |
| Ravers worldwide      | Clownfish                      | Join in, spread the word, give feedback                                                                                                 |

## 6. Initiators

Only participants who have agreed are named as initiators. Anyone who declines is no longer named.

| Initiator             | Status                          |
|-----------------------|---------------------------------|
| Steffen Lohbrandt     | Initiator                       |
| Thomas Weisheit       | Initiator                       |
| Clubcommission Berlin | Requested, consent pending      |
| City of Berlin        | Requested, consent pending      |
| Chaos Computer Club   | Requested, consent pending      |
| Anthropic             | Requested, no consent           |
| FitzRoy, Berlin       | Supporter                       |
| Herold Vomeer | Supporter, communication consulting “Nightlife Berlin” ([Statement](../supporters/herold-vomeer.en.md)) |
| Henry Dankert | Supporter, hardware (Advanced Senior Hardware Developer, Dipl.-Ing. in electrical engineering, TU Dresden) |

Logos or trademarks of participants are used only with their written consent.

## 7. Security and Privacy

- Software for love-bln-world MUST be data-minimizing. It MUST NOT store or track club visits in a way that identifies individuals.
- Source code SHOULD be open and SHOULD be reviewed by an independent party before deployment, preferably together with the Chaos Computer Club.
- AI functions SHOULD NOT build profiles of guests and MAY process personal data only with explicit consent.

Threat model, data inventory, identifiers, checklist and open questions on anonymity: [Anonymity](0001/anonymitaet.en.md).

The technical implementation of blockchain and security rests exclusively with the Chaos Computer Club, provided it agrees. Until then, this part remains open.

## 8. Next Steps

1.  Send a cover letter to the partners.
2.  First joint conversation, preferably as an open meeting in a Berlin club.
3.  The City of Berlin and the Clubcommission Berlin set Rules 4–9.
4.  Develop a security and privacy concept with the CCC.
5.  Pilot with a few Berlin clubs, then opening to further geographic-cultural regions worldwide.
