#!/usr/bin/env python3
"""Tests für den Verzeichnis-Server: echter Server auf 127.0.0.1:0 mit SpeicherAblage."""
import hashlib
import hmac
import http.client
import json
import os
import sys
import threading
import unittest
from datetime import date

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "verzeichnis", "api"))
import ablage  # noqa: E402
import regeln  # noqa: E402
import server  # noqa: E402
import tessera_ablage  # noqa: E402

HEUTE = date(2026, 12, 12)
GEHEIMNIS = b"geheimnis-club-a-0123456789"
A, B, C, D = ("a" * 64, "b" * 64, "c" * 64, "d" * 64)


def mac(art, flag, koerper):
    """Das Format von Hand, nicht über clubs.py: So muss ein Club signieren (Anleitung: openssl)."""
    return hmac.new(GEHEIMNIS, f"{art}\n{flag}\n".encode() + koerper, hashlib.sha256).hexdigest()


class KaputteAblage:
    def anhaengen(self, zeile, erwartet=None):
        raise OSError("Platte voll")

    def alle(self):
        return [regeln.serialisiere({"art": "geboren", "fisch": A, "tag": "2026-12-01",
                                     "eltern": [C, D], "club": "club-a", "land": "DE"})]


class UnklareAblage(ablage.SpeicherAblage):
    """Hängt an und meldet trotzdem einen Fehler (z. B. Zeitüberschreitung); auf Wunsch ist auch das Lesen gestört."""

    def __init__(self):
        super().__init__()
        self.unklar = False
        self.lesen_gestoert = False
        self.gelesen = 0

    def anhaengen(self, zeile, erwartet=None):
        index = super().anhaengen(zeile, erwartet)
        if self.unklar:
            raise TimeoutError("keine Antwort")
        return index

    def alle(self):
        self.gelesen += 1
        if self.lesen_gestoert:
            raise OSError("Log nicht erreichbar")
        return super().alle()


class SpaeteAblage(ablage.SpeicherAblage):
    """Der erste Eintrag bleibt unterwegs hängen und kommt erst an, nachdem die Schnittstelle neu gelesen hat."""

    def __init__(self):
        super().__init__()
        self.haengt = False
        self.unterwegs = None

    def anhaengen(self, zeile, erwartet=None):
        if self.haengt:
            self.haengt, self.unterwegs = False, zeile
            raise TimeoutError("keine Antwort")
        return super().anhaengen(zeile, erwartet)

    def alle(self):
        zeilen = super().alle()
        if self.unterwegs:
            self._zeilen.append(self.unterwegs)
            self.unterwegs = None
        return zeilen


class VerschobeneAblage(ablage.SpeicherAblage):
    """Nennt beim nächsten Anhängen einen anderen Index als erwartet: Vor dem Eintrag steht schon ein fremder."""

    fremd = None

    def anhaengen(self, zeile, erwartet=None):
        if self.fremd:
            self._zeilen.append(self.fremd)
            self.fremd = None
        return super().anhaengen(zeile)


class ServerTests(unittest.TestCase):
    def setUp(self):
        self.ablage = ablage.SpeicherAblage()
        self.starte(self.ablage)

    def starte(self, abl, konfig=None):
        konfig = konfig or regeln.Konfig(gesamtgrenze=1000, laender=("DE",))
        self.httpd = server.baue_server(abl, {"club-a": GEHEIMNIS}, konfig, lambda: HEUTE, ("127.0.0.1", 0))
        self.port = self.httpd.server_address[1]
        threading.Thread(target=self.httpd.serve_forever, kwargs={"poll_interval": 0.01}, daemon=True).start()
        self.addCleanup(self.stoppe)

    def stoppe(self):
        self.httpd.shutdown()
        self.httpd.server_close()

    def anfrage(self, methode, pfad, koerper=None, kopf=None):
        verbindung = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        try:
            verbindung.request(methode, pfad, body=koerper, headers=kopf or {})
            antwort = verbindung.getresponse()
            roh = antwort.read()
            return antwort.status, (json.loads(roh) if roh else None)
        finally:
            verbindung.close()

    def poste(self, art, daten, club="club-a", signatur=None, nachgereicht=False, roh=None):
        koerper = roh if roh is not None else json.dumps(daten).encode()
        kopf = {"X-Club": club, "X-Signatur": signatur or mac(art, int(nachgereicht), koerper)}
        if nachgereicht:
            kopf["X-Nachgereicht"] = "1"
        return self.anfrage("POST", "/eintrag/" + art, koerper, kopf)

    def geburt(self, fisch, eltern, tag="2026-12-12"):
        return self.poste("geboren", {"fisch": fisch, "eltern": eltern, "land": "DE", "tag": tag})

    def vorbereiten(self):
        """Zwei Eltern per Ablage-Zeilen (Urgeburt braucht Eltern, die es schon gibt)."""
        for f in (A, B):
            self.ablage.anhaengen(regeln.serialisiere({"art": "geboren", "fisch": f, "tag": "2026-12-01",
                                                       "eltern": [C, D], "club": "club-a", "land": "DE"}))
        self.httpd.shutdown()
        self.httpd.server_close()
        self.starte(self.ablage)

    def test_geburt_und_checkin(self):
        self.vorbereiten()
        self.assertEqual(self.poste("schwimmt", {"fisch": A, "tag": "2026-12-12"}), (201, {"index": 2}))
        self.assertEqual(self.poste("schwimmt", {"fisch": B, "tag": "2026-12-12"}), (201, {"index": 3}))
        self.assertEqual(self.geburt("e" * 64, [A, B]), (201, {"index": 4}))
        status, fisch = self.anfrage("GET", "/fisch/" + A)
        self.assertEqual(status, 200)
        self.assertTrue(fisch["schwimmt"])
        self.assertEqual(self.anfrage("GET", "/kontingent/DE")[1], {"land": "DE", "grenze": 1000, "geboren": 3})
        self.assertEqual(self.anfrage("GET", "/gesund")[0], 200)

    def test_ohne_signatur_401(self):
        koerper = json.dumps({"fisch": A, "tag": "2026-12-12"}).encode()
        self.assertEqual(self.anfrage("POST", "/eintrag/schwimmt", koerper, {"X-Club": "club-a"})[0], 401)
        self.assertEqual(self.poste("schwimmt", {"fisch": A, "tag": "2026-12-12"}, club="fremd")[0], 401)
        self.assertEqual(self.poste("schwimmt", {"fisch": A, "tag": "2026-12-12"}, signatur="00" * 32)[0], 401)
        self.assertEqual(self.ablage.alle(), [])

    def test_signatur_grossbuchstaben_ok(self):
        self.vorbereiten()
        koerper = json.dumps({"fisch": A, "tag": "2026-12-12"}).encode()
        sig = mac("schwimmt", 0, koerper).upper()
        kopf = {"X-Club": "club-a", "X-Signatur": sig}
        self.assertEqual(self.anfrage("POST", "/eintrag/schwimmt", koerper, kopf)[0], 201)

    def test_vertauschter_koerper_401(self):
        signatur = mac("schwimmt", 0, json.dumps({"fisch": A, "tag": "2026-12-12"}).encode())
        self.assertEqual(self.poste("schwimmt", {"fisch": B, "tag": "2026-12-12"}, signatur=signatur)[0], 401)

    def test_abgefangene_anfrage_mit_anderer_art_401(self):
        # Check-in, Check-out und Sperre haben dieselben Felder: Ohne Bindung an die Art würde aus einem Check-in
        # eine Sperre.
        self.vorbereiten()
        daten = {"fisch": A, "tag": "2026-12-12"}
        signatur = mac("schwimmt", 0, json.dumps(daten).encode())
        for art in ("vertrauen_entzogen", "an_land"):
            with self.subTest(art):
                self.assertEqual(self.poste(art, daten, signatur=signatur), (401, {"grund": "signatur"}))
        self.assertEqual(len(self.ablage.alle()), 2)
        self.assertEqual(self.poste("schwimmt", daten, signatur=signatur)[0], 201)

    def test_nachgereicht_nachtraeglich_geaendert_401(self):
        self.vorbereiten()
        daten = {"fisch": A, "tag": "2026-12-12"}
        for signiert, gesendet in ((0, True), (1, False)):
            with self.subTest(signiert=signiert):
                signatur = mac("schwimmt", signiert, json.dumps(daten).encode())
                self.assertEqual(self.poste("schwimmt", daten, signatur=signatur, nachgereicht=gesendet),
                                 (401, {"grund": "signatur"}))
        self.assertEqual(len(self.ablage.alle()), 2)

    def test_doppel_409(self):
        self.vorbereiten()
        self.assertEqual(self.poste("schwimmt", {"fisch": A, "tag": "2026-12-12"})[0], 201)
        status, antwort = self.poste("schwimmt", {"fisch": A, "tag": "2026-12-12"})
        self.assertEqual((status, antwort), (409, {"grund": "schwimmt schon"}))
        self.assertEqual(len(self.ablage.alle()), 3)

    def test_fehlerhafte_eingabe_400(self):
        self.vorbereiten()
        self.assertEqual(self.poste("schwimmt", {"fisch": A, "tag": "2026-12-12", "club": "x"})[0], 400)
        self.assertEqual(self.poste("schwimmt", {"fisch": A, "tag": "2026-12-12T23:00"})[0], 400)
        self.assertEqual(self.poste("schwimmt", {"fisch": A, "tag": "2027-01-01"})[0], 400)
        self.assertEqual(self.poste("schwimmt", {"fisch": "zz", "tag": "2026-12-12"})[0], 400)
        self.assertEqual(self.poste("unsinn", {"fisch": A, "tag": "2026-12-12"})[0], 400)
        self.assertEqual(self.poste("schwimmt", None, roh=b"{kein json")[0], 400)
        self.assertEqual(self.poste("schwimmt", [1])[0], 400)
        self.assertEqual(self.poste("schwimmt", {"fisch": A, "tag": "2026-12-11"})[0], 400)  # online nur heute

    def test_nachgereicht(self):
        self.vorbereiten()
        status, _ = self.poste("schwimmt", {"fisch": A, "tag": "2026-12-05"}, nachgereicht=True)
        self.assertEqual(status, 201)
        zeile = json.loads(self.ablage.alle()[-1])
        self.assertTrue(zeile["nachgereicht"])

    def test_koerper_zu_gross_413(self):
        koerper = b"x" * 5000
        kopf = {"X-Club": "club-a", "X-Signatur": mac("schwimmt", 0, koerper)}
        self.assertEqual(self.anfrage("POST", "/eintrag/schwimmt", koerper, kopf)[0], 413)

    def test_ablage_enthaelt_keinen_club_bei_schwimmt(self):
        self.vorbereiten()
        self.poste("schwimmt", {"fisch": A, "tag": "2026-12-12"})
        self.poste("schwimmt", {"fisch": B, "tag": "2026-12-12"})
        self.geburt("e" * 64, [A, B])
        zeilen = [json.loads(z) for z in self.ablage.alle()]
        self.assertNotIn("club", zeilen[2])
        self.assertNotIn("club", zeilen[3])
        self.assertEqual(zeilen[4]["club"], "club-a")

    def test_neustart_liest_zustand_aus_ablage(self):
        self.vorbereiten()
        self.poste("schwimmt", {"fisch": A, "tag": "2026-12-12"})
        self.httpd.shutdown()
        self.httpd.server_close()
        self.starte(self.ablage)
        self.assertTrue(self.anfrage("GET", "/fisch/" + A)[1]["schwimmt"])
        self.assertEqual(self.poste("schwimmt", {"fisch": A, "tag": "2026-12-12"})[0], 409)

    def test_fisch_und_pfade(self):
        self.assertEqual(self.anfrage("GET", "/fisch/" + A)[0], 404)
        self.assertEqual(self.anfrage("GET", "/fisch/zz")[0], 404)
        self.assertEqual(self.anfrage("GET", "/gibtsnicht")[0], 404)
        self.assertEqual(self.anfrage("GET", "/kontingent/XX")[0], 404)
        self.assertEqual(self.anfrage("POST", "/gibtsnicht", b"{}", {"X-Club": "club-a"})[0], 404)

    def test_ablage_fehler_503_zustand_unveraendert(self):
        self.httpd.shutdown()
        self.httpd.server_close()
        self.starte(KaputteAblage())
        status, antwort = self.poste("schwimmt", {"fisch": A, "tag": "2026-12-12"})
        self.assertEqual(status, 503)
        self.assertIn("grund", antwort)
        self.assertFalse(self.anfrage("GET", "/fisch/" + A)[1]["schwimmt"])

    def test_unklares_anhaengen_wird_nachgelesen(self):
        self.ablage = UnklareAblage()
        self.vorbereiten()
        checkin = {"fisch": A, "tag": "2026-12-12"}
        self.ablage.unklar = True
        self.assertEqual(self.poste("schwimmt", checkin)[0], 503)
        self.ablage.unklar = False
        # Solange der Stand unklar ist und das Log nicht lesbar: nichts Neues annehmen.
        self.ablage.lesen_gestoert = True
        self.assertEqual(self.poste("schwimmt", checkin), (503, {"grund": "ablage nicht erreichbar"}))
        self.assertEqual(self.poste("schwimmt", {"fisch": B, "tag": "2026-12-12"})[0], 503)
        self.assertEqual(len(self.ablage._zeilen), 3)
        # Wieder lesbar: Der Eintrag steht im Log, die Wiederholung ist ein Doppel.
        self.ablage.lesen_gestoert = False
        self.assertEqual(self.poste("schwimmt", checkin), (409, {"grund": "schwimmt schon"}))
        self.assertTrue(self.anfrage("GET", "/fisch/" + A)[1]["schwimmt"])
        gelesen = self.ablage.gelesen
        self.assertEqual(self.poste("schwimmt", {"fisch": B, "tag": "2026-12-12"}), (201, {"index": 3}))
        self.assertEqual(self.ablage.gelesen, gelesen)  # Stand ist wieder klar, kein erneutes Lesen

    def test_spaet_angekommener_eintrag_ergibt_kein_doppel(self):
        self.ablage = SpaeteAblage()
        self.vorbereiten()
        checkin = {"fisch": A, "tag": "2026-12-12"}
        self.ablage.haengt = True
        self.assertEqual(self.poste("schwimmt", checkin)[0], 503)
        # Beim Neulesen fehlt der Eintrag noch, beim Anhängen steht er schon da.
        self.assertEqual(self.poste("schwimmt", checkin), (503, {"grund": "ablage nicht erreichbar"}))
        self.assertTrue(self.anfrage("GET", "/fisch/" + A)[1]["schwimmt"])  # sofort neu gelesen
        self.assertEqual(self.poste("schwimmt", checkin), (409, {"grund": "schwimmt schon"}))
        self.assertEqual(len(self.ablage._zeilen), 3)
        self.assertEqual(self.poste("schwimmt", {"fisch": B, "tag": "2026-12-12"}), (201, {"index": 3}))

    def test_spaete_sperre_gilt(self):
        self.ablage = SpaeteAblage()
        self.vorbereiten()
        self.ablage.haengt = True
        self.assertEqual(self.poste("vertrauen_entzogen", {"fisch": A, "tag": "2026-12-12"})[0], 503)
        checkin = {"fisch": A, "tag": "2026-12-12"}
        self.assertEqual(self.poste("schwimmt", checkin)[0], 503)
        self.assertEqual(self.poste("schwimmt", checkin), (409, {"grund": "gesperrt"}))

    def test_anderer_index_macht_den_stand_unklar(self):
        self.ablage = VerschobeneAblage()
        self.vorbereiten()
        self.ablage.fremd = regeln.serialisiere({"art": "schwimmt", "fisch": B, "tag": "2026-12-12"})
        self.assertEqual(self.poste("schwimmt", {"fisch": A, "tag": "2026-12-12"})[0], 503)
        for fisch in (A, B):
            self.assertEqual(self.poste("schwimmt", {"fisch": fisch, "tag": "2026-12-12"}),
                             (409, {"grund": "schwimmt schon"}))

    def test_ablage_nach_umgebung(self):
        self.assertIsInstance(server.waehle_ablage({"ABLAGE": "speicher"}), ablage.SpeicherAblage)
        for umgebung in ({}, {"ABLAGE": "tessera", "LOG_ADRESSE": "http://log:2024"}):
            self.assertIsInstance(server.waehle_ablage(umgebung), tessera_ablage.TesseraAblage)
        with self.assertRaises(SystemExit):
            server.waehle_ablage({"ABLAGE": "zettel"})

    def test_ohne_geheimnisse_kein_start(self):
        with self.assertRaises(SystemExit):
            server.main({"GEHEIMNIS_ORDNER": "/gibt/es/nicht"})


if __name__ == "__main__":
    unittest.main()
