#!/usr/bin/env python3
"""Prüft die Diagramme (Mermaid, Schichtenmodell) in den RFCs: in allen sechs Sprachen gleich viele, ohne Netz.

Aufruf: python3 -m unittest discover -s tests/python -t .
"""
import pathlib
import re
import unittest

WURZEL = pathlib.Path(__file__).resolve().parents[2]
RFC = WURZEL / "docs" / "rfc"
DOKUMENTE = ["0001-love-bln-world", "0002-fisch-traeger"]
SPRACHEN = ["", ".en", ".fr", ".es", ".zh", ".ru"]


def diagramme(text):
    return re.findall(r"^```mermaid\n(.*?)^```", text, re.M | re.S)


class Diagramme(unittest.TestCase):
    def test_jedes_rfc_hat_ein_schichtenmodell(self):
        for d in DOKUMENTE:
            with self.subTest(dokument=d):
                bloecke = diagramme((RFC / f"{d}.md").read_text(encoding="utf-8"))
                self.assertGreaterEqual(len(bloecke), 1)
                self.assertTrue(any("subgraph" in b for b in bloecke), "Schichten als subgraph")

    def test_gleich_viele_in_allen_sprachen(self):
        for d in DOKUMENTE:
            anzahl = len(diagramme((RFC / f"{d}.md").read_text(encoding="utf-8")))
            for l in SPRACHEN[1:]:
                with self.subTest(datei=f"{d}{l}.md"):
                    self.assertEqual(len(diagramme((RFC / f"{d}{l}.md").read_text(encoding="utf-8"))), anzahl)

    def test_kein_netz_in_diagrammen(self):
        for d in DOKUMENTE:
            for l in SPRACHEN:
                with self.subTest(datei=f"{d}{l}.md"):
                    for b in diagramme((RFC / f"{d}{l}.md").read_text(encoding="utf-8")):
                        self.assertNotRegex(b, r"https?://|click ")


if __name__ == "__main__":
    unittest.main()
