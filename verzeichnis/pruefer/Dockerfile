# Prüfer des Verzeichnis-Prototyps: pruefer.py (nur Standardbibliothek) und ein kleines Go-Werkzeug für die
# Gegenzeichnungen. Ein fertiges Programm für die Regel 2 von 3 gibt es in den gelesenen Quellen nicht; main.go ruft
# TLogPolicy.Verify auf (github.com/transparency-dev/formats @ 340a9e55b2b7, policy/tlog_policy.go:349).
# Quelle und Stand sind dieselben wie in log/Dockerfile.
FROM golang:1.27.5-alpine3.25@sha256:116c17d8c68fa18fe4d06e6701246279c4640780f2b45d91282fa33b3bc8e3b1 AS bau
ENV CGO_ENABLED=0 GOTOOLCHAIN=local GOFLAGS=-mod=readonly
ADD https://github.com/transparency-dev/tessera.git#722a65d032beaa5b2e651bfaa0c5e5b8b718b9ed /quelle
WORKDIR /quelle
RUN go mod download
COPY main.go cmd/verzeichnis-gegenzeichnung/
RUN go build -trimpath -o /aus/gegenzeichnung ./cmd/verzeichnis-gegenzeichnung

FROM python:3.14.11-alpine3.25@sha256:fc403c2c50f4565c87acd31ec1c134cd3bbd7819a35f3018307515d7ed1f6c86
ARG NUTZER=65532:65532
WORKDIR /app
COPY --from=bau /aus/gegenzeichnung /usr/local/bin/gegenzeichnung
# `api` ist der Ordner verzeichnis/api (additional_contexts in compose.yaml): dieselben Regeln wie die Schnittstelle.
COPY --from=api regeln.py ablage.py tessera_ablage.py ./
COPY pruefer.py ./
USER $NUTZER
ENTRYPOINT ["python3", "-B", "pruefer.py"]
