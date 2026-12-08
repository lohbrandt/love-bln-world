#!/usr/bin/env python3
"""Tests für riff.py, das Startprogramm (Mac, Windows, Linux) für die zwei Ansichten Panorama und Zuhause.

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
import riff  # noqa: E402

FISCH = {"art": "riff-fisch", "version": 1, "name": "Ayo", "generation": 2, "erbgut": {"laenge": 1.2}, "alter": 30, "paarungen": 1}


class Start(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.geoeffnet = []

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def starte(self, *argumente):
        server, adresse = riff.starte(list(argumente) + ["--port", "0"], oeffne=self.geoeffnet.append)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        return server, adresse

    def hole(self, server, weg):
        c = http.client.HTTPConnection("127.0.0.1", server.server_address[1], timeout=5)
        c.request("GET", weg)
        r = c.getresponse()
        daten = r.read()
        c.close()
        return r.status, daten

    def test_zuhause_zeigt_die_seite_und_den_fisch_vom_stick(self):
        with open(os.path.join(self.tmp, "fisch-aaaaaaaa.json"), "w") as f:
            json.dump(FISCH, f)
        server, adresse = self.starte("zuhause", "--stick", self.tmp)
        self.assertTrue(adresse.endswith("/zuhause.html"), adresse)
        self.assertEqual(self.geoeffnet, [adresse])
        self.assertEqual(self.hole(server, "/zuhause.html")[0], 200)
        status, daten = self.hole(server, "/zuhause/fisch")
        self.assertEqual((status, json.loads(daten)["fisch"]["name"]), (200, "Ayo"))
        self.assertEqual(self.hole(server, "/boerse/stand")[0], 404)

    def test_panorama_mit_boerse_im_angegebenen_ordner(self):
        server, adresse = self.starte("panorama", "--stick", self.tmp)
        self.assertTrue(adresse.endswith("/panorama.html"), adresse)
        self.assertEqual(self.hole(server, "/panorama.html")[0], 200)
        self.assertEqual(self.hole(server, "/boerse/stand")[0], 200)
        self.assertEqual(self.hole(server, "/zuhause/fisch")[0], 404)

    def test_nur_auf_diesem_rechner(self):
        server, _ = self.starte("zuhause", "--stick", self.tmp)
        self.assertEqual(server.server_address[0], "127.0.0.1")

    def test_ohne_browser(self):
        self.starte("zuhause", "--stick", self.tmp, "--ohne-browser")
        self.assertEqual(self.geoeffnet, [])

    def test_stick_fehlt(self):
        with self.assertRaises(SystemExit):
            riff.starte(["zuhause", "--stick", os.path.join(self.tmp, "gibtsnicht"), "--port", "0"], oeffne=self.geoeffnet.append)

    def test_unbekannte_ansicht(self):
        with self.assertRaises(SystemExit):
            riff.starte(["kino", "--port", "0"], oeffne=self.geoeffnet.append)


if __name__ == "__main__":
    unittest.main()
