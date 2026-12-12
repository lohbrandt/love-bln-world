#!/usr/bin/env python3
"""Tests für den Prüfer ohne Docker; das Go-Werkzeug und das Log sind nachgebaut. Der echte Ablauf steht in
test_verzeichnis_ablauf.py."""
import base64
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


class WurzelTests(unittest.TestCase):
    """Bekannte Werte aus den Testdaten von Certificate Transparency (RFC 6962)."""
    BLAETTER = [bytes.fromhex(b) for b in ("", "00", "10", "2021", "3031", "40414243", "5051525354555657",
                                           "606162636465666768696a6b6c6d6e6f")]
    WURZELN = {
        0: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        1: "6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d",
        2: "fac54203e7cc696cf0dfcb42c92a1d9dbaf70ad9e621f4bd8d98662f00e3c125",
        3: "aeb6bcfe274b70a14fb067a5e5578264db0fa9b51af5e0ba159158f329e06e77",
        7: "ddb89be403809e325750d3d263cd78929c2942b7942a34b77e122c9594a74c8c",
        8: "5dc9da79a70659a9ad559cb701ded9a2ab9d823aad2f4960cfe370eff4604328",
    }

    def test_bekannte_werte(self):
        for anzahl, wurzel in self.WURZELN.items():
            with self.subTest(anzahl):
                self.assertEqual(pruefer.wurzel(self.BLAETTER[:anzahl]).hex(), wurzel)


class LaufTests(unittest.TestCase):
    def lauf(self, zeilen, gegengezeichnet=True, groesse=None, signiert=None):
        """Endstand und Meldungen; `zeilen` sind Einträge oder rohe Bytes. `signiert`: was die Zeugen gesehen haben."""
        ablage = SpeicherAblage()
        for zeile in zeilen:
            ablage.anhaengen(zeile if isinstance(zeile, bytes) else regeln.serialisiere(zeile))
        groesse = len(zeilen) if groesse is None else groesse
        if not gegengezeichnet:
            return self.starte(ablage, lambda: None)
        gesehen = ablage.alle() if signiert is None else [regeln.serialisiere(e) for e in signiert]
        return self.starte(ablage, lambda: (groesse, pruefer.wurzel(gesehen[:groesse])))

    def starte(self, ablage, pruefpunkt):
        aus = io.StringIO()
        with contextlib.redirect_stdout(aus), contextlib.redirect_stderr(io.StringIO()):
            endstand = pruefer.lauf(ablage, pruefpunkt)
        self.text = aus.getvalue()
        return endstand, [json.loads(z) for z in self.text.splitlines()]

    def test_alles_in_ordnung(self):
        self.assertEqual(self.lauf([geboren(), eintrag("schwimmt")]),
                         (0, [{"geprueft": 2, "doppel": 0, "gegengezeichnet": True, "pruefpunkt_groesse": 2,
                               "nach_pruefpunkt": 0, "eintraege_echt": True}]))

    def test_doppel_auch_nach_dem_pruefpunkt(self):
        endstand, meldungen = self.lauf([geboren(), eintrag("schwimmt"), eintrag("schwimmt")], groesse=1)
        self.assertEqual(endstand, 1)
        self.assertEqual(meldungen, [{"fisch": A, "tag": TAG, "index": 2},
                                     {"geprueft": 3, "doppel": 1, "gegengezeichnet": True, "pruefpunkt_groesse": 1,
                                      "nach_pruefpunkt": 2, "eintraege_echt": True}])

    def test_nicht_gegengezeichnet(self):
        # Ohne Gegenzeichnung ist nichts belegt: kein Eintrag abgedeckt, keiner als echt bestätigt.
        self.assertEqual(self.lauf([geboren()], gegengezeichnet=False),
                         (1, [{"geprueft": 1, "doppel": 0, "gegengezeichnet": False, "pruefpunkt_groesse": 0,
                               "nach_pruefpunkt": 1, "eintraege_echt": False}]))

    def test_veraenderter_eintrag(self):
        signiert = [geboren(), geboren(B), eintrag("schwimmt")]
        fehler = {"fehler": "Einträge passen nicht zum gegengezeichneten Prüfpunkt"}
        for ersatz in (eintrag("schwimmt", B), b"kaputt"):
            with self.subTest(ersatz):
                endstand, meldungen = self.lauf([*signiert[:2], ersatz], signiert=signiert)
                self.assertEqual(endstand, 1)
                self.assertIn(fehler, meldungen)
                self.assertEqual((meldungen[-1]["gegengezeichnet"], meldungen[-1]["eintraege_echt"]), (True, False))
        # Hinter dem Prüfpunkt ist noch nichts belegt, also auch nichts falsch.
        endstand, meldungen = self.lauf([*signiert[:2], eintrag("schwimmt", B)], signiert=signiert, groesse=2)
        self.assertEqual((endstand, meldungen[-1]["eintraege_echt"]), (0, True))

    def test_ausgabe_ohne_club(self):
        self.lauf([geboren(), eintrag("schwimmt"), eintrag("schwimmt"), eintrag("schwimmt", club="club-a"),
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

    def test_fremde_felder_und_falsche_werte_unlesbar(self):
        ohne_land = geboren()
        del ohne_land["land"]
        falsch = [eintrag("schwimmt", club="club-a"), eintrag("schwimmt", name="Kim"),
                  eintrag("schwimmt", uhrzeit="23:00"), eintrag("an_land", land="DE"),
                  eintrag("vertrauen_entzogen", club="club-a"), geboren(name="Kim"), ohne_land,
                  eintrag("schwimmt", nachgereicht=False), eintrag("schwimmt", nachgereicht="23:00"),
                  {**geboren(), "eltern": ["c" * 64]}, {**geboren(), "eltern": ["c" * 64, "Kim"]},
                  {**geboren(), "eltern": ["c" * 64] * 2}, {**geboren(), "eltern": "Kim"},
                  {**geboren(), "club": ["Kim"]}, {**geboren(), "club": ""}, {**geboren(), "land": 7},
                  # Ein doppelter Schlüssel fiele beim Lesen weg: im Log steht er trotzdem.
                  b'{"art":"schwimmt","fisch":"Kim","fisch":"' + A.encode() + b'","tag":"' + TAG.encode() + b'"}']
        for zeile in falsch:
            with self.subTest(zeile):
                endstand, meldungen = self.lauf([geboren(B), zeile])
                self.assertEqual((endstand, meldungen[0]), (2, {"unlesbar": 1}))
                self.assertNotIn("Kim", self.text)

    def test_erlaubte_formen(self):
        # Ohne Eltern: Startbestand. Nachgereicht ist bei jeder Art erlaubt.
        endstand, meldungen = self.lauf([
            {**geboren(), "eltern": []}, geboren(B, nachgereicht=True), eintrag("schwimmt", nachgereicht=True),
            eintrag("an_land", nachgereicht=True), eintrag("vertrauen_entzogen", nachgereicht=True)])
        self.assertEqual((endstand, len(meldungen)), (0, 1))

    def test_log_nicht_lesbar(self):
        def wirft(fehler):
            def ruf():
                raise fehler
            return ruf

        class Weg:
            alle = staticmethod(wirft(OSError("weg")))

        fehler = (2, [{"fehler": "log nicht lesbar"}])
        self.assertEqual(self.starte(SpeicherAblage(), wirft(OSError("weg"))), fehler)
        self.assertEqual(self.starte(Weg, lambda: (0, pruefer.wurzel([]))), fehler)
        # Weniger Einträge, als gegengezeichnet sind: Es fehlt etwas.
        self.assertEqual(self.lauf([geboren()], groesse=2), fehler)


class WerkzeugTests(unittest.TestCase):
    """Deutung des Go-Werkzeugs: Endstand 0 und 1 sind Aussagen, alles andere ist ein Fehler."""

    def frage(self, skript):
        return pruefer.frage_werkzeug([sys.executable, "-c", skript])

    def test_endstand(self):
        wurzel = bytes(range(32))
        zeile = "7 " + base64.b64encode(wurzel).decode()
        self.assertEqual(self.frage(f"print({zeile!r})"), (7, wurzel))
        self.assertIsNone(self.frage("raise SystemExit(1)"))
        for skript in ("raise SystemExit(2)", f"print({zeile!r}); raise SystemExit(2)", "pass", "print(7)",
                       "print('7 kurz')", "print('7 AAAA')", f"print('-' + {zeile!r})"):
            with self.subTest(skript), self.assertRaises((OSError, ValueError)):
                self.frage(skript)


if __name__ == "__main__":
    unittest.main()
