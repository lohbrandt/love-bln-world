#!/usr/bin/env python3
"""Tests für verzeichnis/api/clubs.py: Club-Prüfung per HMAC-SHA256 (ohne Docker, ohne Netz)."""
import hashlib
import hmac
import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "verzeichnis", "api"))
from clubs import ist_echt, lade_geheimnisse, signiere  # noqa: E402

GEHEIMNIS = b"x" * 32
KOERPER = b'{"art":"schwimmt","fisch":"abc","tag":"2026-12-12"}'


class ClubsTests(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.ordner = Path(self._tmp.name)

    def tearDown(self):
        self._tmp.cleanup()

    def test_echte_signatur(self):
        signatur = signiere(GEHEIMNIS, "schwimmt", False, KOERPER)
        self.assertEqual(signatur, hmac.new(GEHEIMNIS, b"schwimmt\n0\n" + KOERPER, hashlib.sha256).hexdigest())
        self.assertTrue(ist_echt({"club-a": GEHEIMNIS}, "club-a", "schwimmt", False, KOERPER, signatur))

    def test_falscher_koerper(self):
        signatur = signiere(GEHEIMNIS, "schwimmt", False, KOERPER)
        geaendert = bytearray(KOERPER)
        geaendert[0] ^= 0x01
        self.assertFalse(ist_echt({"club-a": GEHEIMNIS}, "club-a", "schwimmt", False, bytes(geaendert), signatur))

    def test_andere_art_oder_nachgereicht(self):
        signatur = signiere(GEHEIMNIS, "schwimmt", False, KOERPER)
        for art, nachgereicht in (("vertrauen_entzogen", False), ("schwimmt", True)):
            with self.subTest(art=art, nachgereicht=nachgereicht):
                self.assertFalse(ist_echt({"club-a": GEHEIMNIS}, "club-a", art, nachgereicht, KOERPER, signatur))

    def test_unbekannter_club(self):
        signatur = signiere(GEHEIMNIS, "schwimmt", False, KOERPER)
        self.assertFalse(ist_echt({"club-a": GEHEIMNIS}, "club-b", "schwimmt", False, KOERPER, signatur))

    def test_falsches_geheimnis_und_leere_signatur(self):
        signatur = signiere(b"y" * 32, "schwimmt", False, KOERPER)
        self.assertFalse(ist_echt({"club-a": GEHEIMNIS}, "club-a", "schwimmt", False, KOERPER, signatur))
        self.assertFalse(ist_echt({"club-a": GEHEIMNIS}, "club-a", "schwimmt", False, KOERPER, ""))

    def test_lade_geheimnisse_ueberspringt_leere(self):
        (self.ordner / "club-a").write_bytes(GEHEIMNIS)
        (self.ordner / "club-leer").write_bytes(b"")
        (self.ordner / "club-nur-whitespace").write_bytes(b" \n\t\n")
        self.assertEqual(lade_geheimnisse(self.ordner), {"club-a": GEHEIMNIS})

    def test_lade_geheimnisse_entfernt_abschliessenden_zeilenumbruch(self):
        (self.ordner / "club-a").write_bytes(GEHEIMNIS + b" \r\n")
        self.assertEqual(lade_geheimnisse(self.ordner), {"club-a": GEHEIMNIS})

    def test_lade_geheimnisse_ueberspringt_kurze(self):
        (self.ordner / "club-kurz").write_bytes(b"x" * 15 + b"\n")
        (self.ordner / "club-genau").write_bytes(b"x" * 16)
        self.assertEqual(lade_geheimnisse(self.ordner), {"club-genau": b"x" * 16})

    def test_lade_geheimnisse_ueberspringt_punktdateien_und_ordner(self):
        (self.ordner / ".club-a").write_bytes(GEHEIMNIS)
        (self.ordner / "unterordner").mkdir()
        (self.ordner / "club-a").write_bytes(GEHEIMNIS)
        self.assertEqual(lade_geheimnisse(self.ordner), {"club-a": GEHEIMNIS})

    def test_lade_geheimnisse_fehlender_ordner(self):
        self.assertEqual(lade_geheimnisse(self.ordner / "gibt-es-nicht"), {})


if __name__ == "__main__":
    unittest.main()
