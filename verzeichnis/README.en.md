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
docker compose up -d --wait
```

`startbestand.py` writes two first fish without parents into the empty log, because a birth needs two parents. Then
`club-a` checks both in and reports a birth:

```sh
sende() {
  SIGNATUR=$(printf %s "$2" | openssl dgst -sha256 -hmac "$(cat secrets/club-a)" | awk '{print $NF}')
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
says which); 2 log not readable or not completely readable. It does not judge the age of the checkpoint;
`nach_pruefpunkt` counts entries that the latest checkpoint does not cover yet.

## What the tests show

- A fish that is already swimming is rejected at a second check-in. If a club submits it later, the checker reports the duplicate.
- If one witness fails, things go on. If two fail, the log accepts entries, but there is no new checkpoint.
- If the operator rewrites the log, the witnesses do not cosign. If it alters cosigned entries, the checker reports it.
- “Trust withdrawn” locks a fish for 1 year.

## Limits

- **The lock can be circumvented:** It applies to the fish, not to the person. A new fish gets around it.
- **Abuse goes unnoticed:** A lock names no club. Whoever locks wrongly cannot be identified in the directory.
- **Fixed identifiers:** The log shows on which days a fish swam. Whoever reads its identifier in several clubs sees its path.
- **Times of day:** Cosignatures carry the time in seconds. It reveals when the log grew, not through whom. Countermeasure, not built: publish checkpoints only once a day.
- **Lost confirmation:** In rare cases, an entry is in the log although the answer was 503 or never came. Then send it again; the interface rejects duplicate check-ins, check-outs and births, and a duplicate lock does no harm.
- **Fish without parents:** The operator can write them directly into the log at any time. The checker does not report this.
- **Checker at the operator:** It uses the operator's copy of the witness keys. It is independent only with a copy of its own.
- **Tried only on a Mac with OrbStack.** The overall limit (1000) and the countries (only DE) are placeholders.

## Open questions for the CCC

1. What form should the directory take: this log, a blockchain or something else?
2. Who issues the first fish?
3. Should a fish get a new identifier each time it is handed out?
4. Which clubs take part, who operates the log, who witnesses it?
