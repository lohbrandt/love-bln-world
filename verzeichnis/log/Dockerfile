# Log des Verzeichnis-Prototyps: eigenes kleines Programm um Tessera (Apache 2.0).
#
# Befund aus der Quelle, github.com/transparency-dev/tessera @ 722a65d032beaa5b2e651bfaa0c5e5b8b718b9ed (10.12.2026):
# - cmd/conformance/posix/main.go:44-51: Flags --storage_dir, --listen, --private_key, --mirror_policy; keines für
#   Zeugen. Deshalb ein eigenes main.go, gebaut im Modul der Quelle (deren go.mod und go.sum gelten).
# - append_lifecycle.go:1192 WithWitnessPolicy; der letzte Stand mit Versionsnummer (v1.0.4) kennt sie noch nicht,
#   daher ein Commit statt einer Version. FailOpen (:1267) bleibt aus: ohne genug Zeugen kein neuer Prüfpunkt.
# - cmd/conformance/posix/main.go:129 POST /add antwortet mit dem Index; :154-155 GET /checkpoint und GET /tile/.
#   Eintragsbündel: tile/entries/<N>[.p/<Anzahl>] (api/layout/paths.go:125).
# - cmd/conformance/posix/main.go:105 WithAntispam fasst gleiche Einträge zusammen; hier bewusst nicht übernommen.
# - storage/posix/files.go:591: Schon beim ersten Start entsteht ein Prüfpunkt (Größe 0), der Gegenzeichnungen
#   braucht; deshalb wartet `log` in compose.yaml auf gesunde Zeugen.
# github.com/transparency-dev/formats @ 340a9e55b2b7 (aus go.mod der Quelle), policy/tlog_policy.go:179-255:
#   witness <name> <vkey> <url> / group <name> <k> <mitglieder...> / quorum <name>; Schlüssel der Zeugen nur als
#   cosignature (0x04, :197). Signaturschlüssel: PRIVATE+KEY+<name>+<hash>+<base64> (note/note.go:46).
FROM golang:1.27.5-alpine3.25@sha256:116c17d8c68fa18fe4d06e6701246279c4640780f2b45d91282fa33b3bc8e3b1 AS bau
ENV CGO_ENABLED=0 GOTOOLCHAIN=local GOFLAGS=-mod=readonly
ADD https://github.com/transparency-dev/tessera.git#722a65d032beaa5b2e651bfaa0c5e5b8b718b9ed /quelle
WORKDIR /quelle
RUN go mod download
COPY main.go cmd/verzeichnis-log/
COPY schluessel cmd/verzeichnis-schluessel/
RUN go build -trimpath -o /aus/ ./cmd/verzeichnis-log ./cmd/verzeichnis-schluessel && mkdir /daten

# Werkzeug für schluessel.sh, gehört zu keinem Dienst.
FROM gcr.io/distroless/static-debian13:nonroot@sha256:8ce6dd87e9823c5b48dcfb2c8604714ccb351ce59607327bcc4957448da279b5 AS schluessel
COPY --from=bau /aus/verzeichnis-schluessel /verzeichnis-schluessel
ENTRYPOINT ["/verzeichnis-schluessel"]

FROM gcr.io/distroless/static-debian13:nonroot@sha256:8ce6dd87e9823c5b48dcfb2c8604714ccb351ce59607327bcc4957448da279b5 AS log
ARG NUTZER=65532:65532
COPY --from=bau /aus/verzeichnis-log /verzeichnis-log
# Ein neues Volume übernimmt Besitzer und Rechte dieses Ordners.
COPY --from=bau --chown=$NUTZER /daten /daten
USER $NUTZER
EXPOSE 2024
ENTRYPOINT ["/verzeichnis-log"]
