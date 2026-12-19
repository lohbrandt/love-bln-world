#!/usr/bin/env bash
# Legt Schlüssel und Club-Geheimnisse für den lokalen Prototyp in verzeichnis/secrets/ an.
# Vorhandenes bleibt stehen; private Schlüssel werden nie ausgegeben. Erzeugt wird in einem Container ohne Netz,
# mit dem Werkzeug aus log/schluessel/ (dieselbe gepinnte Quelle wie das Log).
#
# VERZEICHNIS_SECRETS=ORDNER nimmt statt secrets/ einen anderen Ordner (Ablauftests).
#
# Aufruf: bash schluessel.sh      Neu anfangen: docker compose down -v && rm -r secrets .env
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

if [ "$(id -u)" -eq 0 ]; then
  echo "Bitte nicht als root ausführen: Die Dienste laufen mit der Kennung, der die Schlüssel gehören." >&2
  exit 1
fi

umask 077
secrets="${VERZEICHNIS_SECRETS:-secrets}"
mkdir -p "$secrets"
secrets="$(cd "$secrets" >/dev/null && pwd)"
bild=verzeichnis-prototyp/schluessel
docker build --quiet --target schluessel --tag "$bild" log >/dev/null
docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges:true \
  --user "$(id -u):$(id -g)" --volume "$secrets:/secrets" "$bild"
find "$secrets" -maxdepth 1 -type f -exec chmod 600 {} +

# Nutzer-Kennung für compose.yaml (siehe dort), kein Geheimnis.
if ! grep -qs '^VERZEICHNIS_UID=' .env; then
  printf 'VERZEICHNIS_UID=%s\nVERZEICHNIS_GID=%s\n' "$(id -u)" "$(id -g)" >> .env
fi
