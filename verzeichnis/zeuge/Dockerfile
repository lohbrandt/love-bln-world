# Zeuge des Verzeichnis-Prototyps: OmniWitness, unverändert (Apache 2.0, spricht C2SP tlog-witness).
#
# Befund aus der Quelle, github.com/transparency-dev/witness @ beb422d5c80ebdba7ec03e206876e2b02ac3d320 (10.12.2026):
# - omniwitness/omniwitness.go:160: einziger Weg ist POST /add-checkpoint. Der Zeuge fragt selbst kein Log ab, das Log
#   meldet sich bei ihm. Er passt also zu einem Log ohne Internet. Ausgehende Verbindungen gibt es nur mit
#   --rest_distro_url, --bastion_addr oder --public_witness_config_url; keines davon ist gesetzt.
# - cmd/omniwitness/monolith.go:49 --private_key_path (Datei), :53 --listen, :54 --metrics_listen (leer = aus),
#   :55 --db_file (SQLite), :66 --additional_logs (YAML: Logs mit Origin, URL, PublicKey; omniwitness/configs.go:45).
# - Eingebaut ist zusätzlich eine Liste öffentlicher Logs (monolith.go:125). Sie bleibt ohne Wirkung, weil der Zeuge
#   nur im internen Netz erreichbar ist.
# - Schlüssel: Note-Form mit Ed25519 (cmd/generate_keys/main.go:62); der Zeuge zeichnet damit als cosignature/v1
#   (monolith.go:217).
# - Achtung, offen: cosignature/v1 enthält die Uhrzeit der Gegenzeichnung in Sekunden (C2SP tlog-cosignature). Die
#   Einträge selbst kennen nur den Tag, aber wer jeden Prüfpunkt mitliest, sieht, wann das Log gewachsen ist.
# - Es gibt keine Versionsnummern in der Quelle, daher der Commit. Es ist derselbe, den Tessera in go.mod nennt.
FROM golang:1.27.5-alpine3.25@sha256:116c17d8c68fa18fe4d06e6701246279c4640780f2b45d91282fa33b3bc8e3b1 AS bau
ENV CGO_ENABLED=0 GOTOOLCHAIN=local GOFLAGS=-mod=readonly
ADD https://github.com/transparency-dev/witness.git#beb422d5c80ebdba7ec03e206876e2b02ac3d320 /quelle
WORKDIR /quelle
RUN go mod download
COPY sonde.go /sonde/
RUN go build -trimpath -o /aus/omniwitness ./cmd/omniwitness && go build -trimpath -o /aus/sonde /sonde/sonde.go \
    && mkdir /daten

FROM gcr.io/distroless/static-debian13:nonroot@sha256:8ce6dd87e9823c5b48dcfb2c8604714ccb351ce59607327bcc4957448da279b5
ARG NUTZER=65532:65532
COPY --from=bau /aus/ /
# Ein neues Volume übernimmt Besitzer und Rechte dieses Ordners.
COPY --from=bau --chown=$NUTZER /daten /daten
USER $NUTZER
EXPOSE 8100
ENTRYPOINT ["/omniwitness"]
