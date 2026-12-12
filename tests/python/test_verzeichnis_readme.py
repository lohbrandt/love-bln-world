#!/usr/bin/env python3
"""Prüft die Anleitung verzeichnis/README*.md (sechs Sprachen, gleiche Befehle) und die Wortwahl im ganzen Ordner."""
import hashlib
import hmac
import re
import subprocess
import unittest
from pathlib import Path

from tests.python.test_skills import pruefe_privat

REPO = Path(__file__).resolve().parents[2]
ORDNER = REPO / "verzeichnis"
SPRACHEN = {"": "Deutsch", ".en": "English", ".fr": "Français", ".es": "Español", ".zh": "中文",
            ".ru": "Русский"}
LEISTE = "**Sprachen / Languages:** " + " · ".join(f"[{name}](README{l}.md)" for l, name in SPRACHEN.items())
# Fische stehen für Vertrauen, nicht für Geld: Diese Wörter kommen nicht vor, auch nicht in den Übersetzungen.
VERBOTEN = re.compile(r"währung|waehrung|bank|token|\bcoins?\b|currenc|monnaie|devise|banque|jeton|moneda|banco|divisa"
                      r"|货币|銀行|银行|代币|硬币|валют|банк|токен|монет", re.I)


def text(sprache: str) -> str:
    return (ORDNER / f"README{sprache}.md").read_text(encoding="utf-8")


def bloecke(inhalt: str, art: str) -> list:
    return re.findall(rf"^```{art}\n(.*?)^```", inhalt, re.M | re.S)


class AnleitungTests(unittest.TestCase):
    def test_sechs_sprachen_mit_leiste(self):
        for l in SPRACHEN:
            with self.subTest(sprache=l):
                self.assertEqual(text(l).splitlines()[2], LEISTE)

    def test_gleicher_aufbau_und_gleiche_befehle(self):
        deutsch = text("")
        self.assertGreaterEqual(len(bloecke(deutsch, "sh")), 2)
        self.assertEqual(len(bloecke(deutsch, "mermaid")), 1)
        for l in SPRACHEN:
            with self.subTest(sprache=l):
                self.assertEqual(bloecke(text(l), "sh"), bloecke(deutsch, "sh"))
                for muster in (r"^## ", r"^- ", r"^\d\. "):
                    self.assertEqual(len(re.findall(muster, text(l), re.M)), len(re.findall(muster, deutsch, re.M)),
                                     muster)
                schichten = bloecke(text(l), "mermaid")
                self.assertEqual(len(schichten), 1)
                self.assertNotRegex(schichten[0], r"https?://|click ")
                vorlage = bloecke(deutsch, "mermaid")[0]
                for muster in (r"subgraph S\d", r"-->.*|---.*"):
                    self.assertEqual(re.findall(muster, schichten[0]), re.findall(muster, vorlage))

    def test_beispiel_signiert_wie_die_schnittstelle(self):
        zeile = next(z for z in bloecke(text(""), "sh")[1].splitlines() if "SIGNATUR=$(" in z)
        koerper = '{"fisch":"a","tag":"2026-12-12"}'
        skript = zeile.replace("$(cat secrets/club-a)", "geheim") + '; printf %s "$SIGNATUR"'
        fertig = subprocess.run(["sh", "-c", skript, "sende", "schwimmt", koerper], check=True, capture_output=True,
                                text=True)
        erwartet = hmac.new(b"geheim", f"schwimmt\n0\n{koerper}".encode(), hashlib.sha256).hexdigest()
        self.assertEqual(fertig.stdout, erwartet)

    def test_beispiel_bricht_ohne_fische_ab(self):
        # Alles nach dem Startbestand darf ohne Fische nicht laufen; docker ist hier nachgebaut und liefert nichts.
        skript = bloecke(text(""), "sh")[0].split("docker compose build\n", 1)[1]
        fertig = subprocess.run(["sh", "-c", 'docker() { echo "docker $*" >&2; }\n' + skript],
                                cwd=ORDNER, capture_output=True, text=True)
        self.assertNotEqual(fertig.returncode, 0)
        self.assertIn("docker compose run", fertig.stderr)
        self.assertNotIn("docker compose up", fertig.stderr)

    def test_vorschlag_an_den_ccc(self):
        kopf = text("").split("\n## ", 1)[0]
        self.assertRegex(kopf, r"Vorschlag an den .*CCC")
        self.assertIn("nicht entschieden", kopf)

    def test_kurz(self):
        ohne_bloecke = re.sub(r"^```.*?^```", "", text(""), flags=re.M | re.S)
        self.assertLessEqual(len(ohne_bloecke.split()), 625)

    def test_wortwahl_im_ganzen_ordner(self):
        # Ohne secrets/ und .env: Was git ignoriert, wird nicht gelesen.
        dateien = subprocess.run(["git", "ls-files", "--cached", "--others", "--exclude-standard", "verzeichnis"],
                                 cwd=REPO, check=True, capture_output=True, text=True).stdout.splitlines()
        self.assertIn("verzeichnis/compose.yaml", dateien)
        for datei in dateien:
            with self.subTest(datei=datei):
                inhalt = (REPO / datei).read_text(encoding="utf-8")
                self.assertEqual(VERBOTEN.findall(inhalt), [])
                if datei.endswith(".md"):
                    pruefe_privat(self, datei, inhalt)


if __name__ == "__main__":
    unittest.main()
