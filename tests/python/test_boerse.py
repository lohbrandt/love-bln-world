#!/usr/bin/env python3
"""Tests für riff_server.py: Auslieferung ohne Zwischenspeicher und der Börsenordner (zwei Fische hinaus, einer zurück).

Aufruf: python3 -m unittest discover -s tests/python -t .
"""
import http.client
import json
import os
import shutil
import sys
import tempfile
import threading
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "src"))
import riff_server  # noqa: E402

FISCH = {"art": "riff-fisch", "version": 1, "name": "Ayo", "generation": 2, "erbgut": {"laenge": 1.2}, "alter": 30, "paarungen": 1}


class Basis(unittest.TestCase):
    MIT_BOERSE = True

    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.seiten = os.path.join(self.tmp, "seiten")
        self.ordner = os.path.join(self.tmp, "boerse")
        os.mkdir(self.seiten)
        os.mkdir(self.ordner)
        with open(os.path.join(self.seiten, "index.html"), "w") as f:
            f.write("<p>Riff</p>")
        self.server = riff_server.baue_server(0, "127.0.0.1", self.seiten, self.ordner if self.MIT_BOERSE else None)
        self.port = self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        shutil.rmtree(self.tmp, ignore_errors=True)

    def frage(self, methode, weg, koerper=None, kopf=None, roh=None):
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        k = {"Content-Type": "application/json"} if methode == "POST" else {}
        k.update(kopf or {})
        daten = roh if roh is not None else (json.dumps(koerper).encode() if koerper is not None else None)
        c.request(methode, weg, body=daten, headers=k)
        r = c.getresponse()
        text = r.read()
        c.close()
        try:
            inhalt = json.loads(text)
        except ValueError:
            inhalt = text
        return r.status, inhalt, r

    def dateien(self):
        return sorted(n for n in os.listdir(self.ordner) if n.endswith(".json"))


class Boerse(Basis):
    def test_zwei_hinaus_der_dritte_wird_abgelehnt(self):
        a = self.frage("POST", "/boerse/fang", FISCH)
        b = self.frage("POST", "/boerse/fang", dict(FISCH, name="Mika"))
        c = self.frage("POST", "/boerse/fang", dict(FISCH, name="Noor"))
        self.assertEqual([a[0], b[0], c[0]], [201, 201, 409])
        self.assertEqual(c[1], {"art": "voll"})
        self.assertEqual(len(self.dateien()), 2)
        self.assertRegex(a[1]["datei"], r"^fisch-[0-9a-f]{8}\.json$")
        self.assertIn(a[1]["datei"], self.dateien())
        with open(os.path.join(self.ordner, a[1]["datei"])) as f:
            self.assertEqual(json.load(f), FISCH)

    def test_stand_nennt_die_fische(self):
        self.assertEqual(self.frage("GET", "/boerse/stand")[1], {"fische": [], "zurueck": 0})
        self.frage("POST", "/boerse/fang", FISCH)
        time.sleep(0.02)
        self.frage("POST", "/boerse/fang", dict(FISCH, name="Mika"))
        status, stand, antwort = self.frage("GET", "/boerse/stand")
        self.assertEqual(status, 200)
        self.assertEqual([f["name"] for f in stand["fische"]], ["Ayo", "Mika"])
        self.assertEqual(stand["zurueck"], 0)
        self.assertEqual(antwort.getheader("Cache-Control"), "no-store")

    def test_einer_zurueck_dann_keiner_mehr(self):
        self.frage("POST", "/boerse/fang", FISCH)
        time.sleep(0.02)
        self.frage("POST", "/boerse/fang", dict(FISCH, name="Mika"))
        status, fisch, _ = self.frage("POST", "/boerse/rueck")
        self.assertEqual((status, fisch["name"]), (200, "Ayo"))
        self.assertEqual(len(self.dateien()), 1)
        self.assertEqual(len(os.listdir(os.path.join(self.ordner, "zurueck"))), 1)
        self.assertEqual(self.frage("POST", "/boerse/rueck")[:2], (409, {"art": "schon_zurueck"}))
        self.assertEqual(self.frage("GET", "/boerse/stand")[1]["zurueck"], 1)
        # der Platz des Zurückgebrachten wird nicht wieder frei: es bleiben höchstens zwei je Ordner
        self.assertEqual(self.frage("POST", "/boerse/fang", dict(FISCH, name="Noor"))[0], 409)

    def test_leerer_ordner_hat_nichts_zurueckzugeben(self):
        self.assertEqual(self.frage("POST", "/boerse/rueck")[:2], (404, {"art": "leer"}))

    def test_fremde_eingaben_werden_abgelehnt(self):
        gross = dict(FISCH, name="x" * 5000)
        for koerper in (gross, [], {"art": "x"}, "text", 5):
            self.assertEqual(self.frage("POST", "/boerse/fang", koerper)[:2], (400, {"art": "ungueltig"}), koerper)
        self.assertEqual(self.frage("POST", "/boerse/fang", roh=b"{kein json")[0], 400)
        self.assertEqual(self.frage("POST", "/boerse/fang", roh=b"")[0], 400)
        self.assertEqual(self.dateien(), [])

    def test_fremde_herkunft_und_falscher_inhaltstyp(self):
        self.assertEqual(self.frage("POST", "/boerse/fang", FISCH, {"Origin": "http://evil.example"})[0], 403)
        self.assertEqual(self.frage("POST", "/boerse/rueck", kopf={"Origin": "http://evil.example"})[0], 403)
        self.assertEqual(self.frage("POST", "/boerse/fang", FISCH, {"Content-Type": "text/plain"})[0], 403)
        self.assertEqual(self.frage("POST", "/boerse/fang", FISCH, {"Origin": "http://127.0.0.1:%d" % self.port})[0], 201)
        self.assertEqual(len(self.dateien()), 1)

    def test_ordner_fort(self):
        shutil.rmtree(self.ordner)
        self.assertEqual(self.frage("POST", "/boerse/fang", FISCH)[:2], (503, {"art": "ordner_fehlt"}))
        self.assertEqual(self.frage("GET", "/boerse/stand")[:2], (503, {"art": "ordner_fehlt"}))
        self.assertEqual(self.frage("POST", "/boerse/rueck")[:2], (503, {"art": "ordner_fehlt"}))

    def test_nichts_ausserhalb_des_ordners(self):
        for weg in ("/boerse/../x", "/boerse/fang/../../x", "/boerse/zurueck/x.json", "/boerse/unbekannt"):
            self.assertIn(self.frage("POST", weg, FISCH)[0], (403, 404), weg)
        self.assertEqual(self.frage("POST", "/index.html", FISCH)[0], 404)
        self.assertEqual(sorted(os.listdir(self.tmp)), ["boerse", "seiten"])
        self.assertEqual(os.listdir(self.ordner), [])
        self.assertEqual(os.listdir(self.seiten), ["index.html"])

    def test_kaputte_datei_im_ordner_stoert_nicht(self):
        with open(os.path.join(self.ordner, "fisch-kaputt00.json"), "w") as f:
            f.write("{nix")
        status, stand, _ = self.frage("GET", "/boerse/stand")
        self.assertEqual(status, 200)
        self.assertEqual(len(stand["fische"]), 1)
        self.assertEqual(self.frage("POST", "/boerse/rueck")[:2], (400, {"art": "ungueltig"}))

    def test_seiten_weiter_ohne_zwischenspeicher(self):
        status, text, antwort = self.frage("GET", "/index.html")
        self.assertEqual((status, text), (200, b"<p>Riff</p>"))
        self.assertEqual(antwort.getheader("Cache-Control"), "no-store")


class OhneBoerse(Basis):
    MIT_BOERSE = False

    def test_alles_unter_boerse_ist_404(self):
        self.assertEqual(self.frage("GET", "/boerse/stand")[0], 404)
        self.assertEqual(self.frage("POST", "/boerse/fang", FISCH)[0], 404)
        self.assertEqual(self.frage("POST", "/boerse/rueck")[0], 404)
        self.assertEqual(os.listdir(self.ordner), [])


if __name__ == "__main__":
    unittest.main()


class FremderHost(Basis):
    """DNS-Rebinding: eine fremde Seite, deren Name auf 127.0.0.1 zeigt, schickt Host und Origin mit ihrem Namen."""

    def kopf(self):
        return {"Host": "boese.example:%d" % self.port, "Origin": "http://boese.example:%d" % self.port}

    def test_fang_mit_fremdem_host_wird_abgelehnt(self):
        status, inhalt, _ = self.frage("POST", "/boerse/fang", FISCH, kopf=self.kopf())
        self.assertEqual((status, inhalt), (403, {"art": "fremd"}))
        self.assertEqual(self.dateien(), [])

    def test_stand_mit_fremdem_host_wird_abgelehnt(self):
        self.assertEqual(self.frage("GET", "/boerse/stand", kopf=self.kopf())[0], 403)

    def test_seiten_mit_fremdem_host_werden_abgelehnt(self):
        self.assertEqual(self.frage("GET", "/index.html", kopf=self.kopf())[0], 403)

    def test_localhost_ist_erlaubt(self):
        k = {"Host": "localhost:%d" % self.port, "Origin": "http://localhost:%d" % self.port}
        self.assertEqual(self.frage("POST", "/boerse/fang", FISCH, kopf=k)[0], 201)


class Gleichzeitig(Basis):
    def test_viele_gleichzeitige_faenge_bleiben_bei_zwei(self):
        ergebnisse = []
        schranke = threading.Barrier(20)

        def werfen():
            schranke.wait()
            ergebnisse.append(self.frage("POST", "/boerse/fang", FISCH)[0])

        faeden = [threading.Thread(target=werfen) for _ in range(20)]
        for t in faeden:
            t.start()
        for t in faeden:
            t.join()
        self.assertEqual(len(ergebnisse), 20, "jede Anfrage bekommt eine Antwort, keine wird abgewiesen")
        self.assertEqual(ergebnisse.count(201), 2)
        self.assertEqual(len(self.dateien()), 2)

    def test_warteschlange_fasst_viele_gleichzeitige_anfragen(self):
        # macOS weist Verbindungen ab (Connection reset), sobald die Warteschlange voll ist; Vorgabe sind nur 5.
        self.assertGreaterEqual(self.server.request_queue_size, 64)

    def test_grosse_datei_im_ordner_wird_im_stand_nicht_gelesen(self):
        with open(os.path.join(self.ordner, "fisch-0000abcd.json"), "w") as f:
            json.dump(dict(FISCH, name="X" * (riff_server.MAX_BYTES + 10)), f)
        status, stand, _ = self.frage("GET", "/boerse/stand")
        self.assertEqual(status, 200)
        self.assertEqual(stand["fische"][0]["name"], "?")
