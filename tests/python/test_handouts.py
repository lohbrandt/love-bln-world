#!/usr/bin/env python3
"""Prüft die Handouts unter docs/handouts/: kurz, fester Aufbau, Vertrauen drin, keine privaten Daten.

Aufruf: python3 -m unittest discover -s tests/python -t .
"""
import pathlib
import re
import unittest

from tests.python.test_skills import pruefe_privat

WURZEL = pathlib.Path(__file__).resolve().parents[2]
ORDNER = WURZEL / "docs" / "handouts"
ZIELGRUPPEN = ["clubs-tuer", "clownfische", "club-technik", "entwicklung", "clubcommission-land"]
DEUTSCH = [ORDNER / f"{z}.md" for z in ZIELGRUPPEN]


def woerter(text):
    ohne_code = re.sub(r"`[^`]*`", "x", text)
    return re.findall(r"[\w’'-]+", ohne_code)


class Handouts(unittest.TestCase):
    def test_alle_zielgruppen_da(self):
        for datei in DEUTSCH:
            self.assertTrue(datei.is_file(), f"{datei.name} fehlt")

    def test_handouts_kurz(self):
        for datei in DEUTSCH:
            with self.subTest(datei=datei.name):
                self.assertLessEqual(len(woerter(datei.read_text(encoding="utf-8"))), 300)

    def test_aufbau(self):
        for datei in DEUTSCH:
            with self.subTest(datei=datei.name):
                text = datei.read_text(encoding="utf-8")
                self.assertRegex(text, r"^# love-bln-world – für ")
                ueberschriften = re.findall(r"^## (.+)$", text, re.M)
                self.assertEqual(ueberschriften[0], "Unsere Bitte")
                self.assertIn("Vertrauen", ueberschriften)
                self.assertEqual(ueberschriften[-1], "Mitmachen")
                self.assertIn("letzte Wort", text)
                self.assertIn("github.com/lohbrandt/love-bln-world", text)

    def test_keine_privaten_daten(self):
        for datei in ORDNER.glob("*.md"):
            with self.subTest(datei=datei.name):
                pruefe_privat(self, datei.name, datei.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
