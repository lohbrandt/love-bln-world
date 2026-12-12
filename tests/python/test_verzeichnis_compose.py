#!/usr/bin/env python3
"""Statische Prüfung des Compose-Aufbaus im Verzeichnis-Prototyp (ohne Docker, ohne YAML-Bibliothek: Textprüfung)."""
import os
import re
import subprocess
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
ORDNER = REPO / "verzeichnis"
GO_DIENSTE = {"log", "zeuge-a", "zeuge-b", "zeuge-c"}
EINMALIG = {"pruefer"}  # läuft auf Abruf, meldet und endet
DIENSTE = GO_DIENSTE | {"verzeichnis-api"} | EINMALIG


def ohne_kommentare(text: str) -> str:
    return "\n".join(z for z in text.splitlines() if not z.lstrip().startswith("#"))


def compose() -> str:
    return ohne_kommentare((ORDNER / "compose.yaml").read_text(encoding="utf-8"))


def abschnitt(text: str, name: str, einzug: int) -> str:
    """Zeilen unter `name:` bis zur nächsten Zeile mit gleichem oder kleinerem Einzug."""
    zeilen, drin = [], False
    for zeile in text.splitlines():
        if drin:
            if zeile.strip() and len(zeile) - len(zeile.lstrip()) <= einzug:
                break
            zeilen.append(zeile)
        elif re.match(rf"^ {{{einzug}}}{re.escape(name)}:", zeile):
            drin = True
    return "\n".join(zeilen)


def dienste() -> dict:
    block = abschnitt(compose(), "services", 0)
    return {n: abschnitt(block, n, 2) for n in re.findall(r"(?m)^  ([a-z][a-z0-9-]*):", block)}


def dockerfiles() -> list:
    return sorted(ORDNER.rglob("Dockerfile"))


class ComposeTests(unittest.TestCase):
    def test_dienste_vorhanden(self):
        self.assertLessEqual(DIENSTE, set(dienste()))

    def test_ports_nur_localhost(self):
        gefunden = []
        for name, block in dienste().items():
            for zeile in abschnitt(block, "ports", 4).splitlines():
                if zeile.strip():
                    self.assertRegex(zeile.strip(), r'^- "127\.0\.0\.1:', name)
                    gefunden.append((name, zeile.strip()))
        self.assertEqual(gefunden, [("verzeichnis-api", '- "127.0.0.1:${VERZEICHNIS_PORT:-8470}:8470"')])
        # Kurzform `ports: [...]` würde die Prüfung oben umgehen.
        self.assertNotRegex(compose(), r"(?m)^ *ports: *\S")
        self.assertNotIn("network_mode", compose())

    def test_keine_secrets_als_env(self):
        verdacht = re.compile(r"KEY|SECRET|PASSWOR[DT]|SCHLUESSEL|GEHEIMNIS", re.I)
        for name, block in dienste().items():
            self.assertNotRegex(block, r"(?m)^ *(env_file:|environment: *\S)", name)
            self.assertNotRegex(abschnitt(block, "environment", 4), verdacht, name)
        for datei in dockerfiles():
            for zeile in ohne_kommentare(datei.read_text(encoding="utf-8")).splitlines():
                if re.match(r"\s*(ENV|ARG)\b", zeile):
                    self.assertNotRegex(zeile, verdacht, str(datei))

    def test_images_gepinnt(self):
        self.assertGreaterEqual({d.parent.name for d in dockerfiles()}, {"api", "log", "pruefer", "zeuge"})
        for datei in dockerfiles():
            text = ohne_kommentare(datei.read_text(encoding="utf-8"))
            stufen = set(re.findall(r"(?mi)^FROM\s+\S+\s+AS\s+(\S+)", text))
            for bild in re.findall(r"(?mi)^FROM\s+(\S+)", text):
                if bild not in stufen:
                    self.assertRegex(bild, r":[^@]+@sha256:[0-9a-f]{64}$", str(datei))
            for zeile in text.splitlines():
                if "github.com" in zeile or "git clone" in zeile:
                    self.assertRegex(zeile, r"[#@ ][0-9a-f]{40}\b", str(datei))
            self.assertNotIn("@latest", text)
        # Fertige Images in compose.yaml nur mit Prüfsumme; eigene werden gebaut.
        for bild in re.findall(r"(?m)^\s*image:\s*(\S+)", compose()):
            self.assertTrue("@sha256:" in bild or bild.startswith("verzeichnis-prototyp/"), bild)

    def test_read_only_und_user(self):
        for name, block in dienste().items():
            self.assertRegex(block, r"(?m)^    read_only: true$", name)
            nutzer = re.search(r"(?m)^    user: (.+)$", block)
            self.assertIsNotNone(nutzer, name)
            self.assertNotRegex(nutzer.group(1), r'^"?(0|root)\b', name)
            self.assertNotIn("privileged", block, name)

    def test_gesundheit_und_reihenfolge(self):
        alle = dienste()
        for name, block in alle.items():
            if name not in EINMALIG:
                self.assertRegex(block, r"(?m)^    healthcheck:", name)
        self.assertEqual(abschnitt(alle["log"], "depends_on", 4).count("condition: service_healthy"), 3)
        self.assertIn("condition: service_healthy", abschnitt(alle["verzeichnis-api"], "depends_on", 4))

    def test_log_und_zeugen_nur_intern(self):
        self.assertIn("internal: true", abschnitt(abschnitt(compose(), "networks", 0), "intern", 2))
        for name in GO_DIENSTE | EINMALIG:
            self.assertRegex(dienste()[name], r"(?m)^    networks: \[intern\]$", name)

    def test_pruefer_nur_auf_abruf_und_ohne_geheimnisse(self):
        block = dienste()["pruefer"]
        self.assertRegex(block, r"(?m)^    <<: \*absicherung$")
        self.assertRegex(block, r"(?m)^    profiles: \[pruefer\]$")
        self.assertRegex(block, r'(?m)^    restart: "no"$')
        for verboten in ("secrets", "volumes", "ports"):
            self.assertNotRegex(block, rf"(?m)^    {verboten}:", verboten)
        self.assertEqual(re.findall(r"source: (\S+)", abschnitt(block, "configs", 4)), ["zeugen-regel"])
        # Sonst startet `docker compose run pruefer` ausgefallene Dienste neu, statt den Ausfall zu melden.
        self.assertNotIn("depends_on", block)
        # secrets/ liegt in verzeichnis/ und darf nie in einen Bau geraten.
        self.assertEqual(re.findall(r"(?m)^ *(?:context|api): (\S+)$", block), ["pruefer", "api"])

    def test_pruefer_baut_aus_derselben_quelle_wie_das_log(self):
        def quelle(ordner):
            text = (ORDNER / ordner / "Dockerfile").read_text(encoding="utf-8")
            return re.findall(r"(?m)^(?:FROM golang|ADD ).*$", text)
        self.assertEqual(len(quelle("log")), 2)
        self.assertEqual(quelle("pruefer"), quelle("log"))

    def test_secrets_ignoriert(self):
        for pfad in ("verzeichnis/secrets/log", "verzeichnis/secrets/oeffentlich/logs.yaml", "verzeichnis/.env"):
            fertig = subprocess.run(["git", "check-ignore", "-q", pfad], cwd=REPO, check=False)
            self.assertEqual(fertig.returncode, 0, pfad)
        verfolgt = subprocess.run(["git", "ls-files", "verzeichnis"], cwd=REPO, check=True, capture_output=True, text=True)
        self.assertNotRegex(verfolgt.stdout, r"(?m)^verzeichnis/(secrets/|\.env$)")

    def test_zeugen_regel_zwei_von_drei(self):
        quelle = (ORDNER / "log" / "schluessel" / "main.go").read_text(encoding="utf-8")
        self.assertIn("group zeugen 2 zeuge-a zeuge-b zeuge-c", quelle)
        self.assertIn("quorum zeugen", quelle)

    def test_log_verwirft_gleiche_eintraege_nicht(self):
        # Ein Fisch darf am selben Tag zweimal schwimmen: gleiche Zeile, zwei Einträge.
        quelle = (ORDNER / "log" / "main.go").read_text(encoding="utf-8")
        self.assertNotIn(".WithAntispam(", quelle)
        self.assertNotRegex(quelle, r"FailOpen:\s*true|FailOpen\s*=")

    def test_schnittstelle_schreibt_ins_log(self):
        umgebung = abschnitt(dienste()["verzeichnis-api"], "environment", 4)
        self.assertRegex(umgebung, r'(?m)^ *ABLAGE: "tessera"$')
        self.assertRegex(umgebung, r'(?m)^ *LOG_ADRESSE: "http://log:2024"$')

    def test_secrets_ordner_umstellbar(self):
        # Ablauftests nutzen einen eigenen Ordner; ohne Angabe bleibt es bei verzeichnis/secrets.
        dateien = re.findall(r"(?m)^ *file: (\S+)$", compose())
        self.assertEqual(len(dateien), 8)
        for datei in dateien:
            self.assertTrue(datei.startswith("${VERZEICHNIS_SECRETS:-./secrets}/"), datei)
        self.assertIn('"${VERZEICHNIS_SECRETS:-secrets}"', (ORDNER / "schluessel.sh").read_text(encoding="utf-8"))

    def test_schluesselskript(self):
        skript = ORDNER / "schluessel.sh"
        self.assertTrue(os.access(skript, os.X_OK))
        subprocess.run(["bash", "-n", str(skript)], check=True)


if __name__ == "__main__":
    unittest.main()
