#!/usr/bin/env python3
"""Tests für verzeichnis/api/regeln.py: Regeln des Verzeichnisses (ohne Docker, ohne Netz)."""
import os
import sys
import unittest
from datetime import date

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "verzeichnis", "api"))
from regeln import Abgelehnt, Konfig, Zustand, pruefe, serialisiere  # noqa: E402

K = Konfig(gesamtgrenze=10, laender=("DE", "FR"))
H = lambda n: f"{n:064x}"  # noqa: E731
T = date(2026, 12, 12)
TAG = "2026-12-12"


def geboren(fisch, tag="2026-01-01", land="DE", club="club-a", eltern=None):
    return {"art": "geboren", "fisch": fisch, "eltern": eltern or [H(900), H(901)],
            "club": club, "land": land, "tag": tag}


def schwimmt(fisch, tag=TAG):
    return {"art": "schwimmt", "fisch": fisch, "tag": tag}


def entzogen(fisch, tag=TAG):
    return {"art": "vertrauen_entzogen", "fisch": fisch, "tag": tag}


class RegelnTests(unittest.TestCase):
    def zustand(self, *eintraege):
        return Zustand.aus_eintraegen(list(eintraege), K)

    def test_schwimmt_ohne_club_im_eintrag(self):
        z = self.zustand(geboren(H(1)))
        e = pruefe(z, "schwimmt", {"fisch": H(1), "tag": TAG}, club="club-a", heute=T)
        self.assertEqual(e, {"art": "schwimmt", "fisch": H(1), "tag": TAG})

    def test_doppel_checkin_abgewiesen(self):
        z = self.zustand(geboren(H(1)), schwimmt(H(1)))
        with self.assertRaises(Abgelehnt) as c:
            pruefe(z, "schwimmt", {"fisch": H(1), "tag": TAG}, club="club-a", heute=T)
        self.assertEqual(c.exception.grund, "schwimmt schon")

    def test_nachgereicht_doppel_angenommen_und_markiert(self):
        z = self.zustand(geboren(H(1)), schwimmt(H(1)))
        e = pruefe(z, "schwimmt", {"fisch": H(1), "tag": TAG}, club="club-a", heute=T, nachgereicht=True)
        self.assertEqual(e["nachgereicht"], True)
        z.anwenden(e)
        self.assertTrue(z.fisch(H(1), T)["schwimmt"])

    def test_an_land_und_wieder_einchecken(self):
        z = self.zustand(geboren(H(1)), schwimmt(H(1)))
        e = pruefe(z, "an_land", {"fisch": H(1), "tag": TAG}, club="club-a", heute=T)
        self.assertEqual(e, {"art": "an_land", "fisch": H(1), "tag": TAG})
        z.anwenden(e)
        self.assertFalse(z.fisch(H(1), T)["schwimmt"])
        with self.assertRaises(Abgelehnt):
            pruefe(z, "an_land", {"fisch": H(1), "tag": TAG}, club="club-a", heute=T)
        pruefe(z, "schwimmt", {"fisch": H(1), "tag": TAG}, club="club-a", heute=T)

    def test_unbekannter_fisch_abgewiesen(self):
        z = self.zustand()
        for art in ("schwimmt", "an_land", "vertrauen_entzogen"):
            with self.assertRaises(Abgelehnt, msg=art):
                pruefe(z, art, {"fisch": H(7), "tag": TAG}, club="club-a", heute=T)

    def test_gesperrt_kein_checkin_bis_ein_jahr(self):
        z = self.zustand(geboren(H(1), tag="2026-12-01"))
        e = pruefe(z, "vertrauen_entzogen", {"fisch": H(1), "tag": TAG}, club="club-a", heute=T)
        self.assertEqual(e, {"art": "vertrauen_entzogen", "fisch": H(1), "tag": TAG})
        z.anwenden(e)
        self.assertEqual(z.fisch(H(1), T)["gesperrt_bis"], "2027-12-12")
        for heute in (date(2027, 11, 30), date(2027, 12, 11)):
            with self.assertRaises(Abgelehnt) as c:
                pruefe(z, "schwimmt", {"fisch": H(1), "tag": heute.isoformat()}, club="c", heute=heute)
            self.assertEqual(c.exception.grund, "gesperrt")
        # am Tag 2027-12-12 endet die Sperre
        self.assertEqual(z.fisch(H(1), date(2027, 12, 11))["gesperrt_bis"], "2027-12-12")
        self.assertIsNone(z.fisch(H(1), date(2027, 12, 12))["gesperrt_bis"])

    def test_zweite_sperre_mit_frueherem_tag_verkuerzt_nicht(self):
        z = self.zustand(geboren(H(1), tag="2026-06-01"))
        z.anwenden(entzogen(H(1), "2026-12-12"))
        z.anwenden(entzogen(H(1), "2026-07-01"))
        self.assertEqual(z.fisch(H(1), T)["gesperrt_bis"], "2027-12-12")

    def test_rueckdatiert_online_abgewiesen(self):
        z = self.zustand(geboren(H(1), tag="2026-01-01"))
        heute = date(2027, 6, 1)
        for art in ("schwimmt", "an_land", "vertrauen_entzogen"):
            with self.assertRaises(Abgelehnt, msg=art):
                pruefe(z, art, {"fisch": H(1), "tag": "2026-06-01"}, club="c", heute=heute)

    def test_nachgereicht_rueckdatiert_innerhalb_lebensdauer_angenommen(self):
        z = self.zustand(geboren(H(1), tag="2026-01-01"))
        e = pruefe(z, "schwimmt", {"fisch": H(1), "tag": "2026-06-01"}, club="c",
                   heute=date(2027, 6, 1), nachgereicht=True)
        self.assertEqual(e["tag"], "2026-06-01")
        with self.assertRaises(Abgelehnt):  # nach eigenem Tag abgelaufen
            pruefe(z, "schwimmt", {"fisch": H(1), "tag": "2027-02-01"}, club="c",
                   heute=date(2027, 6, 1), nachgereicht=True)

    def test_tag_vor_geburt_abgewiesen(self):
        z = self.zustand(geboren(H(1), tag="2026-06-01"), geboren(H(2), tag="2026-06-01"),
                         schwimmt(H(1), "2026-06-02"), schwimmt(H(2), "2026-06-02"))
        with self.assertRaises(Abgelehnt):
            pruefe(z, "schwimmt", {"fisch": H(1), "tag": "2026-05-31"}, club="c", heute=T, nachgereicht=True)
        with self.assertRaises(Abgelehnt):
            pruefe(z, "geboren", {"fisch": H(3), "eltern": [H(1), H(2)], "land": "DE", "tag": "2026-05-31"},
                   club="c", heute=T, nachgereicht=True)

    def test_konfig_ohne_laender_klare_fehlermeldung(self):
        with self.assertRaises(ValueError):
            Konfig(gesamtgrenze=10, laender=())

    def test_lebensdauer_ein_jahr(self):
        z = self.zustand(geboren(H(1), tag="2026-01-01"))
        self.assertEqual(z.fisch(H(1), T)["lebt_bis"], "2027-01-01")
        with self.assertRaises(Abgelehnt):
            pruefe(z, "schwimmt", {"fisch": H(1), "tag": "2027-01-01"}, club="c", heute=date(2027, 1, 1))
        pruefe(z, "schwimmt", {"fisch": H(1), "tag": "2026-12-31"}, club="c", heute=date(2026, 12, 31))

    def test_schalttag_geburt_lebt_bis_28_02(self):
        z = self.zustand(geboren(H(1), tag="2024-02-29"))
        self.assertEqual(z.fisch(H(1), date(2024, 3, 1))["lebt_bis"], "2025-02-28")

    def test_geburt_nur_wenn_beide_eltern_schwimmen(self):
        z = self.zustand(geboren(H(1)), geboren(H(2)), schwimmt(H(1)))
        daten = {"fisch": H(3), "eltern": [H(1), H(2)], "land": "DE", "tag": TAG}
        with self.assertRaises(Abgelehnt):
            pruefe(z, "geboren", daten, club="club-a", heute=T)
        z.anwenden(schwimmt(H(2)))
        pruefe(z, "geboren", daten, club="club-a", heute=T)

    def test_geburt_eltern_gesperrt_oder_zu_alt_oder_gleich(self):
        z = self.zustand(geboren(H(1)), geboren(H(2)), geboren(H(4), tag="2025-01-01"),
                         schwimmt(H(1), "2026-06-01"), schwimmt(H(2), "2026-06-01"))
        z.anwenden(entzogen(H(2), "2026-06-02"))
        z.anwenden(schwimmt(H(2), "2026-06-03"))  # trotz Sperre am Zustand schwimmend markiert
        daten = {"fisch": H(3), "eltern": [H(1), H(2)], "land": "DE", "tag": TAG}
        with self.assertRaises(Abgelehnt):
            pruefe(z, "geboren", daten, club="a", heute=T)
        gleich = {"fisch": H(3), "eltern": [H(1), H(1)], "land": "DE", "tag": TAG}
        with self.assertRaises(Abgelehnt):
            pruefe(z, "geboren", gleich, club="a", heute=T)
        alt = {"fisch": H(3), "eltern": [H(1), H(4)], "land": "DE", "tag": TAG}
        z.anwenden(schwimmt(H(4), "2026-06-01"))
        with self.assertRaises(Abgelehnt):
            pruefe(z, "geboren", alt, club="a", heute=T)

    def test_geburt_traegt_club_und_land(self):
        z = self.zustand(geboren(H(1)), geboren(H(2)), schwimmt(H(1)), schwimmt(H(2)))
        e = pruefe(z, "geboren", {"fisch": H(3), "eltern": [H(1), H(2)], "land": "DE", "tag": TAG},
                   club="club-a", heute=T)
        self.assertEqual(e["club"], "club-a")
        self.assertEqual(e["land"], "DE")
        self.assertEqual(e["art"], "geboren")

    def test_geburt_vorhandener_fisch_oder_unbekanntes_land(self):
        z = self.zustand(geboren(H(1)), geboren(H(2)), schwimmt(H(1)), schwimmt(H(2)))
        with self.assertRaises(Abgelehnt):
            pruefe(z, "geboren", {"fisch": H(1), "eltern": [H(1), H(2)], "land": "DE", "tag": TAG},
                   club="a", heute=T)
        with self.assertRaises(Abgelehnt):
            pruefe(z, "geboren", {"fisch": H(3), "eltern": [H(1), H(2)], "land": "XX", "tag": TAG},
                   club="a", heute=T)

    def test_kontingent_je_land(self):
        fische = [geboren(H(1)), geboren(H(2)), schwimmt(H(1)), schwimmt(H(2))]
        fische += [geboren(H(100 + i), eltern=[H(1), H(2)]) for i in range(5)]
        z = self.zustand(*fische)
        self.assertEqual(z.kontingent("DE"), {"land": "DE", "grenze": 5, "geboren": 7})
        z = self.zustand(*[geboren(H(i), eltern=[H(900), H(901)]) for i in range(1, 6)],
                         schwimmt(H(1)), schwimmt(H(2)))
        self.assertEqual(z.kontingent("DE")["geboren"], 5)
        with self.assertRaises(Abgelehnt) as c:
            pruefe(z, "geboren", {"fisch": H(50), "eltern": [H(1), H(2)], "land": "DE", "tag": TAG},
                   club="a", heute=T)
        self.assertEqual(c.exception.grund, "kontingent")
        pruefe(z, "geboren", {"fisch": H(50), "eltern": [H(1), H(2)], "land": "FR", "tag": TAG},
               club="a", heute=T)

    def test_kontingent_abgerundet(self):
        z = Zustand.aus_eintraegen([], Konfig(gesamtgrenze=10, laender=("DE", "FR", "ES")))
        self.assertEqual(z.kontingent("FR")["grenze"], 3)

    def test_fremde_felder_abgewiesen(self):
        z = self.zustand(geboren(H(1)))
        for extra in ({"club": "x"}, {"name": "x"}, {"uhrzeit": "12:00"}):
            with self.assertRaises(Abgelehnt):
                pruefe(z, "schwimmt", {"fisch": H(1), "tag": TAG, **extra}, club="club-a", heute=T)
        with self.assertRaises(Abgelehnt):
            pruefe(z, "schwimmt", {"fisch": H(1)}, club="club-a", heute=T)
        with self.assertRaises(Abgelehnt):
            pruefe(z, "unbekannt", {"fisch": H(1), "tag": TAG}, club="club-a", heute=T)

    def test_tag_mit_uhrzeit_oder_zukunft_abgewiesen(self):
        z = self.zustand(geboren(H(1)))
        for tag in ("2026-12-12T23:00", "2026-12-13", "12.12.2026", "2026-13-01", "2026-12-12 ", "", 20261212, None):
            with self.assertRaises(Abgelehnt, msg=repr(tag)):
                pruefe(z, "schwimmt", {"fisch": H(1), "tag": tag}, club="club-a", heute=T)

    def test_hash_pruefung(self):
        z = self.zustand(geboren(H(1)))
        with self.assertRaises(Abgelehnt):
            pruefe(z, "schwimmt", {"fisch": H(1)[:63], "tag": TAG}, club="club-a", heute=T)
        with self.assertRaises(Abgelehnt):
            pruefe(z, "schwimmt", {"fisch": "g" * 64, "tag": TAG}, club="club-a", heute=T)
        z = self.zustand(geboren("ab" * 32))
        e = pruefe(z, "schwimmt", {"fisch": "AB" * 32, "tag": TAG}, club="club-a", heute=T)
        self.assertEqual(e["fisch"], "ab" * 32)

    def test_geburt_ohne_club_abgewiesen(self):
        z = self.zustand(geboren(H(1)), geboren(H(2)), schwimmt(H(1)), schwimmt(H(2)))
        with self.assertRaises(Abgelehnt):
            pruefe(z, "geboren", {"fisch": H(3), "eltern": [H(1), H(2)], "land": "DE", "tag": TAG},
                   club="", heute=T)

    def test_aus_eintraegen_nach_serialisierung(self):
        import json
        eintraege = [geboren(H(1)), schwimmt(H(1), "2026-06-01")]
        gelesen = [json.loads(serialisiere(e)) for e in eintraege]
        z = Zustand.aus_eintraegen(gelesen, K)
        self.assertTrue(z.fisch(H(1), T)["schwimmt"])
        self.assertEqual(z.kontingent("DE")["geboren"], 1)

    def test_fisch_unbekannt(self):
        z = self.zustand()
        self.assertEqual(z.fisch(H(9), T), {"schwimmt": False, "gesperrt_bis": None, "lebt_bis": None})

    def test_serialisierung_stabil(self):
        self.assertEqual(serialisiere({"b": 1, "a": 2}), b'{"a":2,"b":1}')
        self.assertEqual(serialisiere({"a": "ä"}), '{"a":"ä"}'.encode())


if __name__ == "__main__":
    unittest.main()
