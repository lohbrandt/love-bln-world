# Schnittstelle des Verzeichnis-Prototyps: nur Python-Standardbibliothek, deshalb kein pip.
FROM python:3.14.11-alpine3.25@sha256:fc403c2c50f4565c87acd31ec1c134cd3bbd7819a35f3018307515d7ed1f6c86
ARG NUTZER=65532:65532
WORKDIR /app
COPY *.py ./
USER $NUTZER
EXPOSE 8470
CMD ["python3", "-B", "server.py"]
