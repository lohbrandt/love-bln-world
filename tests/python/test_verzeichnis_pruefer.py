#!/usr/bin/env python3
"""Tests für den Prüfer ohne Docker; das Go-Werkzeug und das Log sind nachgebaut. Der echte Ablauf steht in
test_verzeichnis_ablauf.py."""
import contextlib
import io
import json
import sys
import unittest
from pathlib import Path

ORDNER = Path(__file__).resolve().parents[2] / "verzeichnis"
sys.path[:0] = [str(ORDNER / "api"), str(ORDNER / "pruefer")]
import pruefer  # noqa: E402
import regeln  # noqa: E402
from ablage import SpeicherAblage  # noqa: E402

A, B = "a" * 64, "b" * 64
TAG = "2026-12-12"


def eintrag(art, fisch=A, tag=TAG, **mehr):
    return {"art": art, "fisch": fisch, "tag": tag, **mehr}


def geboren(fisch=A, **mehr):
    return eintrag("geboren", fisch, eltern=["c" * 64, "d" * 64], club="club-a", land="DE", **mehr)


class FindeDoppelTests(unittest.TestCase):
    def test_nachgereichtes_doppel_gemeldet(self):
        eintraege = [geboren(), geboren(B), eintrag("schwimmt"), eintrag("schwimmt", B),
                     eintrag("schwimmt", tag="2026-12-11", nachgereicht=True), eintrag("schwimmt")]
        self.assertEqual(pruefer.finde_doppel(eintraege), [{"fisch": A, "tag": "2026-12-11", "index": 4},
                                                           {"fisch": A, "tag": TAG, "index": 5}])

    def test_kein_doppel_nach_an_land(self):
        for ende in ("an_land", "vertrauen_entzogen"):
            with self.subTest(ende):
                eintraege = [geboren(), eintrag("schwimmt"), eintrag(ende), eintrag("schwimmt")]
                self.assertEqual(pruefer.finde_doppel(eintraege), [])

    def test_geburt_spielt_keine_rolle(self):
        # Am Regelwerk vorbei geschrieben: Fisch ohne Geburt, oder zweite Geburt zwischen zwei Check-ins.
        self.assertEqual([d["index"] for d in pruefer.finde_doppel([eintrag("schwimmt"), eintrag("schwimmt")])], [1])
        eintraege = [geboren(), eintrag("schwimmt"), geboren(), eintrag("schwimmt", A.upper())]
        self.assertEqual(pruefer.finde_doppel(eintraege), [{"fisch": A, "tag": TAG, "index": 3}])


class LaufTests(unittest.TestCase):
    def lauf(self, zeilen, gegengezeichnet=True, groesse=None):
        """Endstand und Meldungen; `zeilen` sind Einträge oder rohe Bytes."""
        ablage = SpeicherAblage()
        for zeile in zeilen:
            ablage.anhaengen(zeile if isinstance(zeile, bytes) else regeln.serialisiere(zeile))
        groesse = len(zeilen) if groesse is None else groesse
        return self.starte(ablage, lambda: (gegengezeichnet, groesse))

    def starte(self, ablage, pruefpunkt):
        aus = io.StringIO()
        with contextlib.redirect_stdout(aus), contextlib.redirect_stderr(io.StringIO()):
            endstand = pruefer.lauf(ablage, pruefpunkt)
        self.text = aus.getvalue()
        return endstand, [json.loads(z) for z in self.text.splitlines()]

    def test_alles_in_ordnung(self):
        self.assertEqual(self.lauf([geboren(), eintrag("schwimmt")]),
                         (0, [{"geprueft": 2, "doppel": 0, "gegengezeichnet": True, "pruefpunkt_groesse": 2,
                               "nach_pruefpunkt": 0}]))

    def test_doppel_auch_nach_dem_pruefpunkt(self):
        endstand, meldungen = self.lauf([geboren(), eintrag("schwimmt"), eintrag("schwimmt")], groesse=1)
        self.assertEqual(endstand, 1)
        self.assertEqual(meldungen, [{"fisch": A, "tag": TAG, "index": 2},
                                     {"geprueft": 3, "doppel": 1, "gegengezeichnet": True, "pruefpunkt_groesse": 1,
                                      "nach_pruefpunkt": 2}])

    def test_nicht_gegengezeichnet(self):
        endstand, meldungen = self.lauf([geboren()], gegengezeichnet=False)
        self.assertEqual((endstand, meldungen[-1]["gegengezeichnet"]), (1, False))

    def test_ausgabe_ohne_club(self):
        self.lauf([geboren(), eintrag("schwimmt", club="club-a"), eintrag("schwimmt", club="club-a"),
                   b'{"club":"club-a"}'])
        self.assertIn(A, self.text)
        self.assertNotIn("club", self.text)

    def test_unlesbarer_eintrag_verdeckt_kein_doppel(self):
        kaputt = [b"\xff", b"[]", b"[" * 4096, b"{}", regeln.serialisiere(eintrag("geht")),
                  regeln.serialisiere(eintrag("schwimmt", "kurz")), regeln.serialisiere(eintrag("schwimmt", 7)),
                  regeln.serialisiere(eintrag("schwimmt", tag="2026-12-12T23:00")),
                  regeln.serialisiere(eintrag("schwimmt", tag="2026-02-30")),
                  regeln.serialisiere(eintrag("vertrauen_entzogen", tag="9999-12-12")),
                  regeln.serialisiere({"art": ["schwimmt"], "fisch": A, "tag": TAG})]
        endstand, meldungen = self.lauf([eintrag("schwimmt"), *kaputt, eintrag("schwimmt")])
        self.assertEqual(endstand, 2)
        self.assertEqual([m["unlesbar"] for m in meldungen if "unlesbar" in m], list(range(1, len(kaputt) + 1)))
        self.assertIn({"fisch": A, "tag": TAG, "index": len(kaputt) + 1}, meldungen)
        self.assertEqual(meldungen[-1]["doppel"], 1)

    def test_log_nicht_lesbar(self):
        def wirft(fehler):
            def ruf():
                raise fehler
            return ruf

        class Weg:
            alle = staticmethod(wirft(OSError("weg")))

        fehler = (2, [{"fehler": "log nicht lesbar"}])
        self.assertEqual(self.starte(SpeicherAblage(), wirft(OSError("weg"))), fehler)
        self.assertEqual(self.starte(Weg, lambda: (True, 0)), fehler)
        # Weniger Einträge, als gegengezeichnet sind: Es fehlt etwas.
        self.assertEqual(self.lauf([geboren()], groesse=2), fehler)


class WerkzeugTests(unittest.TestCase):
    """Deutung des Go-Werkzeugs: Endstand 0 und 1 sind Aussagen, alles andere ist ein Fehler."""

    def frage(self, skript):
        return pruefer.frage_werkzeug([sys.executable, "-c", skript])

    def test_endstand(self):
        self.assertEqual(self.frage("print(7)"), (True, 7))
        self.assertEqual(self.frage("print(7); raise SystemExit(1)"), (False, 7))
        for skript in ("raise SystemExit(2)", "print(7); raise SystemExit(2)", "pass", "print('viele')", "print(-1)"):
            with self.subTest(skript), self.assertRaises((OSError, ValueError)):
                self.frage(skript)


if __name__ == "__main__":
    unittest.main()
