#!/usr/bin/env python3
"""Tests für die Ansicht „Zuhause“ in riff_server.py: welcher Fisch vom Stick zu Hause schwimmt.

Regel: Beim allerersten Start wird zufällig einer der (höchstens zwei) Fische gewählt. Danach immer der Fisch,
der neu aus dem Club auf den Stick kam (der jüngste unter den neuen). Kam nichts Neues, bleibt der bisherige.
Gemerkt wird das in ORDNER/zuhause.json.

Aufruf: python3 -m unittest discover -s tests/python -t .
"""
import http.client
import json
import os
import shutil
import sys
import tempfile
import threading
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "src"))
import riff_server  # noqa: E402

FISCH = {"art": "riff-fisch", "version": 1, "name": "Ayo", "generation": 2, "erbgut": {"laenge": 1.2}, "alter": 30, "paarungen": 1}


def lege(ordner, datei, name, zeit):
    pfad = os.path.join(ordner, datei)
    with open(pfad, "w", encoding="utf-8") as f:
        json.dump(dict(FISCH, name=name), f)
    os.utime(pfad, (zeit, zeit))


class Auswahl(unittest.TestCase):
    """waehle_zuhause(ordner, zufall) ohne HTTP."""

    def setUp(self):
        self.ordner = tempfile.mkdtemp()

    def tearDown(self):
        shutil.rmtree(self.ordner, ignore_errors=True)

    def zustand(self):
        with open(os.path.join(self.ordner, "zuhause.json"), encoding="utf-8") as f:
            return json.load(f)

    def test_leerer_stick_hat_keinen_fisch(self):
        self.assertIsNone(riff_server.waehle_zuhause(self.ordner, lambda xs: xs[0]))
        self.assertFalse(os.path.exists(os.path.join(self.ordner, "zuhause.json")))

    def test_erster_start_waehlt_zufaellig_unter_beiden(self):
        lege(self.ordner, "fisch-aaaaaaaa.json", "Ayo", 1000)
        lege(self.ordner, "fisch-bbbbbbbb.json", "Mika", 2000)
        angeboten = []

        def zufall(xs):
            angeboten.append(list(xs))
            return xs[1]

        w = riff_server.waehle_zuhause(self.ordner, zufall)
        self.assertEqual(angeboten, [["fisch-aaaaaaaa.json", "fisch-bbbbbbbb.json"]])
        self.assertEqual((w["datei"], w["grund"], w["fisch"]["name"]), ("fisch-bbbbbbbb.json", "zufall", "Mika"))
        self.assertEqual(w["begleiter"]["name"], "Ayo")
        self.assertEqual(w["begleiter_datei"], "fisch-aaaaaaaa.json", "für die Pflege zu Hause (pflege.js)")
        self.assertEqual(self.zustand(), {"aktuell": "fisch-bbbbbbbb.json", "gesehen": ["fisch-aaaaaaaa.json", "fisch-bbbbbbbb.json"]})

    def test_ohne_neuen_fisch_bleibt_der_bisherige(self):
        lege(self.ordner, "fisch-aaaaaaaa.json", "Ayo", 1000)
        lege(self.ordner, "fisch-bbbbbbbb.json", "Mika", 2000)
        riff_server.waehle_zuhause(self.ordner, lambda xs: xs[0])
        w = riff_server.waehle_zuhause(self.ordner, lambda xs: self.fail("kein Zufall beim zweiten Start"))
        self.assertEqual((w["datei"], w["grund"]), ("fisch-aaaaaaaa.json", "bleibt"))

    def test_frisch_aus_dem_club_wird_gewaehlt(self):
        lege(self.ordner, "fisch-aaaaaaaa.json", "Ayo", 1000)
        lege(self.ordner, "fisch-bbbbbbbb.json", "Mika", 2000)
        riff_server.waehle_zuhause(self.ordner, lambda xs: xs[0])
        # im Club: Ayo zurückgebracht, Noor neu gefangen
        os.makedirs(os.path.join(self.ordner, "zurueck"))
        os.replace(os.path.join(self.ordner, "fisch-aaaaaaaa.json"), os.path.join(self.ordner, "zurueck", "fisch-aaaaaaaa.json"))
        lege(self.ordner, "fisch-cccccccc.json", "Noor", 3000)
        w = riff_server.waehle_zuhause(self.ordner, lambda xs: self.fail("kein Zufall, es gibt einen frischen"))
        self.assertEqual((w["datei"], w["grund"], w["fisch"]["name"]), ("fisch-cccccccc.json", "frisch", "Noor"))
        self.assertEqual(w["begleiter"]["name"], "Mika")

    def test_unter_mehreren_neuen_der_juengste(self):
        lege(self.ordner, "fisch-aaaaaaaa.json", "Ayo", 1000)
        riff_server.waehle_zuhause(self.ordner, lambda xs: xs[0])
        os.remove(os.path.join(self.ordner, "fisch-aaaaaaaa.json"))
        lege(self.ordner, "fisch-cccccccc.json", "Noor", 5000)
        lege(self.ordner, "fisch-dddddddd.json", "Kim", 4000)
        w = riff_server.waehle_zuhause(self.ordner, lambda xs: self.fail("kein Zufall"))
        self.assertEqual((w["datei"], w["grund"]), ("fisch-cccccccc.json", "frisch"))

    def test_bisheriger_fort_und_nichts_neues_dann_zufall(self):
        lege(self.ordner, "fisch-aaaaaaaa.json", "Ayo", 1000)
        lege(self.ordner, "fisch-bbbbbbbb.json", "Mika", 2000)
        riff_server.waehle_zuhause(self.ordner, lambda xs: xs[0])
        os.remove(os.path.join(self.ordner, "fisch-aaaaaaaa.json"))
        w = riff_server.waehle_zuhause(self.ordner, lambda xs: xs[0])
        self.assertEqual((w["datei"], w["grund"], w["begleiter"]), ("fisch-bbbbbbbb.json", "zufall", None))
        self.assertIsNone(w["begleiter_datei"])

    def test_kaputte_dateien_und_fremde_namen_zaehlen_nicht(self):
        with open(os.path.join(self.ordner, "fisch-kaputt00.json"), "w") as f:
            f.write("{nix")
        with open(os.path.join(self.ordner, "fisch-ffffffff.json"), "w") as f:
            json.dump({"art": "etwas-anderes"}, f)
        lege(self.ordner, "ayo.json", "Fremd", 1000)
        self.assertIsNone(riff_server.waehle_zuhause(self.ordner, lambda xs: xs[0]))

    def test_kaputter_zustand_gilt_wie_erster_start(self):
        lege(self.ordner, "fisch-aaaaaaaa.json", "Ayo", 1000)
        with open(os.path.join(self.ordner, "zuhause.json"), "w") as f:
            f.write("[kaputt")
        w = riff_server.waehle_zuhause(self.ordner, lambda xs: xs[0])
        self.assertEqual((w["datei"], w["grund"]), ("fisch-aaaaaaaa.json", "zufall"))


class Server(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.seiten = os.path.join(self.tmp, "seiten")
        self.stick = os.path.join(self.tmp, "stick")
        os.mkdir(self.seiten)
        os.mkdir(self.stick)
        self.server = riff_server.baue_server(0, "127.0.0.1", self.seiten, zuhause=self.stick)
        self.port = self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        shutil.rmtree(self.tmp, ignore_errors=True)

    def frage(self, methode, weg):
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        c.request(methode, weg)
        r = c.getresponse()
        inhalt = json.loads(r.read())
        c.close()
        return r.status, inhalt

    def test_fisch_kommt_als_json(self):
        lege(self.stick, "fisch-aaaaaaaa.json", "Ayo", 1000)
        status, w = self.frage("GET", "/zuhause/fisch")
        self.assertEqual(status, 200)
        self.assertEqual((w["datei"], w["grund"], w["fisch"]["name"], w["begleiter"]), ("fisch-aaaaaaaa.json", "zufall", "Ayo", None))

    def test_leerer_stick_404(self):
        self.assertEqual(self.frage("GET", "/zuhause/fisch"), (404, {"art": "leer"}))

    def test_stick_abgezogen_503(self):
        shutil.rmtree(self.stick)
        self.assertEqual(self.frage("GET", "/zuhause/fisch"), (503, {"art": "ordner_fehlt"}))

    def test_zu_hause_gibt_es_keine_boerse(self):
        self.assertEqual(self.frage("GET", "/boerse/stand")[0], 404)
        self.assertEqual(self.frage("POST", "/zuhause/fisch")[0], 404)
        self.assertEqual(self.frage("GET", "/zuhause/anderes")[0], 404)


class OhneZuhause(unittest.TestCase):
    def test_ohne_ordner_ist_zuhause_404(self):
        tmp = tempfile.mkdtemp()
        server = riff_server.baue_server(0, "127.0.0.1", tmp)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            c = http.client.HTTPConnection("127.0.0.1", server.server_address[1], timeout=5)
            c.request("GET", "/zuhause/fisch")
            self.assertEqual(c.getresponse().status, 404)
            c.close()
        finally:
            server.shutdown()
            server.server_close()
            shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    unittest.main()
