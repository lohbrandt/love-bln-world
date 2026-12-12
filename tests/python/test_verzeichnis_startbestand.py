#!/usr/bin/env python3
"""Tests für verzeichnis/startbestand.py: erste Fische ohne Eltern, nur in ein leeres Log (ohne Docker, ohne Netz)."""
import contextlib
import io
import json
import sys
import unittest
from datetime import date
from pathlib import Path

ORDNER = Path(__file__).resolve().parents[2] / "verzeichnis"
sys.path[:0] = [str(ORDNER), str(ORDNER / "api")]
import startbestand  # noqa: E402
from ablage import SpeicherAblage  # noqa: E402
from regeln import Abgelehnt, Konfig, Zustand, pruefe, serialisiere  # noqa: E402

K = Konfig(gesamtgrenze=10, laender=("DE", "FR"))
T = date(2026, 12, 12)
TAG = "2026-12-12"


class AblageMitAusfall(SpeicherAblage):
    """Fällt beim dritten Anhängen aus."""

    def anhaengen(self, zeile, erwartet=None):
        if len(self.alle()) == 2:
            raise OSError("Log weg")
        return super().anhaengen(zeile, erwartet)


class AblageMitFremdemEintrag(SpeicherAblage):
    """Nach dem ersten Fisch schreibt jemand anderes dazwischen."""

    def anhaengen(self, zeile, erwartet=None):
        index = super().anhaengen(zeile, erwartet)
        super().anhaengen(b"fremd")
        return index


class StartbestandTests(unittest.TestCase):
    def lege_an(self, ablage, anzahl=2, club="club-a", land="DE"):
        """Gibt die ausgegebenen Fische zurück; eine Absage kommt als SystemExit mit Grund."""
        self.ausgabe = io.StringIO()
        with contextlib.redirect_stdout(self.ausgabe):
            startbestand.lege_an(ablage, K, {"club-a", "club-b"}, anzahl, club, land, T)
        return self.ausgabe.getvalue().splitlines()

    def test_gruender_ohne_eltern_im_log(self):
        ablage = SpeicherAblage()
        fische = self.lege_an(ablage, 3)
        self.assertEqual(len(set(fische)), 3)
        for fisch in fische:
            self.assertRegex(fisch, r"^[0-9a-f]{64}$")
        self.assertEqual(ablage.alle(), [serialisiere({"art": "geboren", "fisch": f, "eltern": [], "club": "club-a",
                                                       "land": "DE", "tag": TAG}) for f in fische])

    def test_gruender_koennen_eltern_werden(self):
        ablage = SpeicherAblage()
        fische = self.lege_an(ablage)
        zustand = Zustand.aus_eintraegen([json.loads(z) for z in ablage.alle()], K)
        self.assertEqual(zustand.kontingent("DE")["geboren"], 2)
        for fisch in fische:
            zustand.anwenden(pruefe(zustand, "schwimmt", {"fisch": fisch, "tag": TAG}, "club-a", T))
        kind = {"fisch": "e" * 64, "eltern": fische, "land": "DE", "tag": TAG}
        self.assertEqual(pruefe(zustand, "geboren", kind, "club-a", T)["eltern"], fische)

    def test_schnittstelle_verlangt_weiter_zwei_eltern(self):
        zustand = Zustand(K)
        for eltern in ([], ["a" * 64]):
            with self.assertRaises(Abgelehnt) as c:
                pruefe(zustand, "geboren", {"fisch": "e" * 64, "eltern": eltern, "land": "DE", "tag": TAG}, "club-a", T)
            self.assertEqual(c.exception.grund, "eltern")

    def test_nur_in_ein_leeres_log(self):
        ablage = SpeicherAblage()
        self.lege_an(ablage)
        vorher = ablage.alle()
        with self.assertRaisesRegex(SystemExit, "nicht leer"):
            self.lege_an(ablage)
        self.assertEqual(ablage.alle(), vorher)
        self.assertEqual(self.ausgabe.getvalue(), "")

    def test_unpassende_angaben_schreiben_nichts(self):
        for angaben in ({"anzahl": 1}, {"anzahl": 6}, {"club": "club-x"}, {"land": "XX"}):
            ablage = SpeicherAblage()
            with self.subTest(angaben), self.assertRaises(SystemExit):
                self.lege_an(ablage, **angaben)
            self.assertEqual(ablage.alle(), [])

    def test_ausfall_unterwegs_wird_gemeldet(self):
        ablage = AblageMitAusfall()
        with self.assertRaisesRegex(SystemExit, "nach 2 von 4 .*down -v"):
            self.lege_an(ablage, 4)
        # Ausgegeben ist genau, was sicher im Log steht.
        self.assertEqual(self.ausgabe.getvalue().splitlines(), [json.loads(z)["fisch"] for z in ablage.alle()])

    def test_fremder_eintrag_dazwischen_bricht_mit_grund_ab(self):
        with self.assertRaisesRegex(SystemExit, r"nach 1 von 2 Fischen \(jemand schreibt gleichzeitig\)"):
            self.lege_an(AblageMitFremdemEintrag())
        self.assertEqual(len(self.ausgabe.getvalue().splitlines()), 1)


if __name__ == "__main__":
    unittest.main()
