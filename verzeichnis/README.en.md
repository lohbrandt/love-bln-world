# Directory prototype: signed log with three witnesses

**Sprachen / Languages:** [Deutsch](README.md) · [English](README.en.md) · [Français](README.fr.md) · [Español](README.es.md) · [中文](README.zh.md) · [Русский](README.ru.md)

*In case of doubt, the German version prevails.*

A proposal to the Chaos Computer Club (CCC), subject to its consent; not decided and not agreed with the CCC. [RFC 0001, 3.2](../docs/rfc/0001-love-bln-world.en.md)
requires a shared, signed directory of the fish; the CCC decides its form. This prototype runs only on your own
computer, without real clubs or fish. It is for everyone who wants to examine and attack the proposal.

## Structure

```mermaid
flowchart TB
    subgraph S1["Club"]
        C1["reports, signed: birth, check-in, check-out, trust withdrawn"]
    end
    subgraph S2["Interface"]
        A1["checks the rules and appends entries"]
    end
    subgraph S3["Log at the operator"]
        L1["append-only, signed checkpoints"]
    end
    subgraph S4["Three witnesses (proposal: clubs, voluntary)"]
        W1["cosign if the log has only grown, 2 of 3 are enough"]
    end
    subgraph S5["Checker"]
        P1["reads the log, checks cosignatures, reports duplicates"]
    end
    S1 --> S2 --> S3 --> S4
    S3 --> S5
```

Entries know no persons and only the day. Only the birth names club and country.

## Getting started

You need Docker with Compose, `openssl` and `curl`; internet only for building.

```sh
cd verzeichnis
bash schluessel.sh
docker compose build
FISCHE=$(docker compose run --rm -T verzeichnis-api python3 -B - --anzahl 2 < startbestand.py)
: "${FISCHE:?}" && docker compose up -d --wait
```

`startbestand.py` writes two first fish without parents into the empty log, because a birth needs two parents. Then
`club-a` checks both in and reports a birth:

```sh
sende() {
  SIGNATUR=$(printf '%s\n0\n%s' "$1" "$2" | openssl dgst -sha256 -hmac "$(cat secrets/club-a)" | awk '{print $NF}')
  curl -s -H "X-Club: club-a" -H "X-Signatur: $SIGNATUR" --data-binary "$2" "http://127.0.0.1:8470/eintrag/$1"; echo
}
TAG=$(date -u +%F)
A=$(echo "$FISCHE" | sed -n 1p)
B=$(echo "$FISCHE" | sed -n 2p)
sende schwimmt "{\"fisch\":\"$A\",\"tag\":\"$TAG\"}"
sende schwimmt "{\"fisch\":\"$B\",\"tag\":\"$TAG\"}"
sende geboren "{\"fisch\":\"$(openssl rand -hex 32)\",\"eltern\":[\"$A\",\"$B\"],\"land\":\"DE\",\"tag\":\"$TAG\"}"
```

Each answer gives the position in the log, such as `{"index": 2}`. `openssl` briefly shows the secret in the process
list: for trying out only. Check, then delete everything:

```sh
docker compose run --rm --build pruefer
docker compose down -v
```

Exit code of the checker (`pruefer`): 0 all right; 1 duplicate, missing cosignature **or** altered entries (the output
says which); 2 log not readable or not completely readable, also if an entry has foreign fields. It does not judge the
age of the checkpoint; `nach_pruefpunkt` counts entries that the latest checkpoint does not cover yet.

## What the tests show

- A fish that is already swimming is rejected at a second check-in. If a club submits it later, the checker reports the duplicate.
- If one witness fails, things go on. If two fail, the log accepts entries, but there is no new checkpoint.
- If the operator rewrites the log, the witnesses do not cosign. If it alters cosigned entries, the checker reports it.
- “Trust withdrawn” locks a fish for 1 year.

## Limits

- **The lock can be circumvented:** It applies to the fish, not to the person. A new fish gets around it.
- **Abuse goes unnoticed:** A lock names no club. Whoever locks wrongly cannot be identified in the directory.
- **Fixed identifiers:** The log shows on which days a fish swam. Whoever reads its identifier in several clubs sees its path.
- **Births:** A birth names the club, the day and both parents. So it reveals where the parents swam on that day.
- **Times of day:** Checkpoints appear every second. Whoever reads along sees when which fish was entered but, except for births, not by which club. Countermeasure, not built: publish entries and checkpoints only once a day.
- **Operator of the interface:** It sees the club and the exact time of every request. That it stores none of this cannot be verified.
- **Backdating:** A club can backdate entries submitted later as far as it likes, back to the birth of the fish. This way an expired fish can check in again and multiply.
- **Lost confirmation:** In rare cases, an entry is in the log although the answer was 503 or never came. Then send it again. The interface rejects a duplicate check-in as long as the fish is swimming and the entry is not marked as submitted late (`X-Nachgereicht`); a late one is then in the log twice, and the checker reports it. It rejects duplicate births, and a duplicate lock does no harm.
- **Repeated requests:** The signature contains no one-time value. Whoever intercepts a signed request can send it again unchanged, for example a check-in submitted late or, on the same day, a check-out as soon as the fish is swimming again.
- **The checker does not check everything:** It checks duplicates, the form of the entries, cosignatures and the root hash, but not locks, lifespan, quota and parents. If the operator writes fish without parents directly into the log, it does not report this.
- **Checker at the operator:** It uses the operator's copy of the witness keys. It is independent only with a copy of its own.
- **OrbStack opens the log:** On the Mac, every program can reach the log and the witnesses directly (`*.orb.local`). It can read the log and write entries into it without a signature, bypassing all rules.
- **Tried only on a Mac with OrbStack.** The overall limit (1000) and the countries (only DE) are placeholders.

## Open questions for the CCC

1. What form should the directory take: this log, a blockchain or something else?
2. Who issues the first fish?
3. Should a fish get a new identifier each time it is handed out?
4. Which clubs take part, who operates the log, who witnesses it?
