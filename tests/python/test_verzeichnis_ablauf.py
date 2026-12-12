#!/usr/bin/env python3
"""Tests für die Ablage im Tessera-Log: erst ohne Docker (nachgebautes Log), dann Ablauftests gegen den echten Aufbau.

Ablauftests starten:  VERZEICHNIS_ABLAUF=1 python3 -m unittest tests.python.test_verzeichnis_ablauf -v
Sie nutzen ein eigenes Compose-Projekt (verzeichnis-test) mit eigenen Schlüsseln, eigenem Port und eigenen Volumes und
räumen es am Ende ab. Ein laufendes verzeichnis-prototyp bleibt unberührt.
"""
import http.client
import json
import os
import re
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ORDNER = Path(__file__).resolve().parents[2] / "verzeichnis"
sys.path.insert(0, str(ORDNER / "api"))
import clubs  # noqa: E402
import regeln  # noqa: E402
from ablage import SpeicherAblage, StandVeraltet  # noqa: E402
from tessera_ablage import TesseraAblage, buendel_pfad, lies_buendel  # noqa: E402

PROJEKT = "verzeichnis-test"
WARTEN = 12  # Sekunden; das Log versucht jede Sekunde einen Prüfpunkt, bei Fehlern mit bis zu 5 s Frist


def als_buendel(eintraege: list) -> bytes:
    return b"".join(len(e).to_bytes(2, "big") + e for e in eintraege)


class NachgebautesLog:
    """Antwortet wie verzeichnis/log/main.go, aber aus einem Wörterbuch {Pfad: (Status, Körper)}."""

    def __init__(self, testfall):
        self.antworten, self.angehaengt = {}, []
        log = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, format, *args):
                pass

            def antworte(self, status, roh):
                self.send_response(status)
                self.send_header("Content-Length", str(len(roh)))
                self.end_headers()
                self.wfile.write(roh)

            def do_GET(self):
                self.antworte(*log.antworten.get(self.path, (404, b"fehlt")))

            def do_POST(self):
                koerper = self.rfile.read(int(self.headers["Content-Length"]))
                log.angehaengt.append((self.path, koerper, self.headers.get("X-Groesse")))
                self.antworte(*log.antworten.get(self.path, (404, b"fehlt")))

        self.httpd = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=self.httpd.serve_forever, kwargs={"poll_interval": 0.01}, daemon=True).start()
        testfall.addCleanup(self.httpd.server_close)
        testfall.addCleanup(self.httpd.shutdown)
        self.adresse = f"http://127.0.0.1:{self.httpd.server_address[1]}"


class TesseraAblageTests(unittest.TestCase):
    def setUp(self):
        self.log = NachgebautesLog(self)
        self.ablage = TesseraAblage(self.log.adresse + "/")

    def test_buendel_lesen(self):
        eintraege = [b'{"art":"schwimmt"}', "ü".encode(), b"x" * 300, b"x" * 300]
        self.assertEqual(lies_buendel(als_buendel(eintraege)), eintraege)
        self.assertEqual(lies_buendel(b""), [])
        for kaputt in (b"\x00", b"\x00\x05abc", als_buendel(eintraege) + b"\x01"):
            with self.assertRaises(ValueError):
                lies_buendel(kaputt)

    def test_buendel_pfad(self):
        self.assertEqual(buendel_pfad(0, 5), "tile/entries/000.p/5")
        self.assertEqual(buendel_pfad(7, 256), "tile/entries/007")
        self.assertEqual(buendel_pfad(1234, 1), "tile/entries/x001/234.p/1")
        self.assertEqual(buendel_pfad(1234067, 256), "tile/entries/x001/x234/067")

    def test_alle_ueber_mehrere_buendel_auch_ohne_pruefpunkt(self):
        # Gleiche Zeilen bleiben stehen; einen Prüfpunkt braucht alle() nicht (/checkpoint fehlt hier).
        eintraege = [b"gleich", b"gleich"] + [f"e{i}".encode() for i in range(256)]
        self.log.antworten = {
            "/groesse": (200, b"258"),
            "/tile/entries/000": (200, als_buendel(eintraege[:256])),
            "/tile/entries/001.p/2": (200, als_buendel(eintraege[256:])),
        }
        self.assertEqual(self.ablage.alle(), eintraege)

    def test_alle_leer_und_volles_buendel(self):
        self.log.antworten = {"/groesse": (200, b"0")}
        self.assertEqual(self.ablage.alle(), [])
        voll = [b"e"] * 256
        self.log.antworten = {"/groesse": (200, b"256"), "/tile/entries/000": (200, als_buendel(voll))}
        self.assertEqual(self.ablage.alle(), voll)

    def test_teilbuendel_inzwischen_voll(self):
        # Das Log räumt Teilbündel weg, sobald das volle da ist: dann das volle lesen und kürzen.
        self.log.antworten = {"/groesse": (200, b"3"),
                              "/tile/entries/000": (200, als_buendel([bytes([i]) for i in range(256)]))}
        self.assertEqual(self.ablage.alle(), [b"\x00", b"\x01", b"\x02"])

    def test_alle_wirft_statt_luecken_zu_liefern(self):
        for antworten in (
            {},
            {"/groesse": (200, b"viele")},
            {"/groesse": (200, b"2")},
            {"/groesse": (200, b"2"), "/tile/entries/000.p/2": (500, b"")},
            {"/groesse": (200, b"2"), "/tile/entries/000.p/2": (200, als_buendel([b"nur einer"]))},
        ):
            self.log.antworten = antworten
            with self.subTest(antworten), self.assertRaises((OSError, ValueError)):
                self.ablage.alle()

    def test_anhaengen_und_pruefpunkt(self):
        self.log.antworten = {"/add": (200, b"41"), "/checkpoint": (200, "name\n42\n— zeuge".encode())}
        self.assertEqual(self.ablage.anhaengen(b"zeile"), 41)
        self.assertEqual(self.log.angehaengt, [("/add", b"zeile", None)])
        self.assertEqual(self.ablage.anhaengen(b"zeile", 41), 41)
        self.assertEqual(self.log.angehaengt[-1], ("/add", b"zeile", "41"))
        self.assertEqual(self.ablage.pruefpunkt(), "name\n42\n— zeuge")
        for antwort in ((503, b"nicht angehaengt"), (200, b"kein index")):
            self.log.antworten = {"/add": antwort}
            with self.subTest(antwort), self.assertRaises((OSError, ValueError)):
                self.ablage.anhaengen(b"zeile")

    def test_anhaengen_nur_bei_erwarteter_groesse(self):
        self.log.antworten = {"/add": (412, b"andere groesse")}
        with self.assertRaises(StandVeraltet):
            self.ablage.anhaengen(b"zeile", 0)
        speicher = SpeicherAblage()
        self.assertEqual(speicher.anhaengen(b"zeile", 0), 0)
        with self.assertRaises(StandVeraltet):
            speicher.anhaengen(b"zeile", 0)
        self.assertEqual(speicher.alle(), [b"zeile"])


def warum_kein_ablauf() -> str:
    """Grund zum Überspringen oder leer. Docker wird nur gefragt, wenn der Ablauf gewünscht ist."""
    if os.environ.get("VERZEICHNIS_ABLAUF") != "1":
        return ("Ablauftest braucht Docker und rund 2 Minuten, deshalb nicht im schnellen Unit-Lauf und nicht in "
                "der CI; starten mit VERZEICHNIS_ABLAUF=1")
    try:
        subprocess.run(["docker", "info"], check=True, capture_output=True, timeout=20)
    except (OSError, subprocess.SubprocessError):
        return "Docker/OrbStack nicht gestartet"
    return ""


KEIN_ABLAUF = warum_kein_ablauf()


def groesse_von(pruefpunkt: str) -> int:
    return int(pruefpunkt.splitlines()[1])


def gegenzeichnungen(pruefpunkt: str) -> set:
    return {z.split()[1] for z in pruefpunkt.splitlines() if z.startswith("— zeuge-")}


class Aufbau(unittest.TestCase):
    """Startet den echten Aufbau als eigenes Projekt. Jede Testklasse beginnt mit leeren Volumes."""

    @classmethod
    def setUpClass(cls):
        ordner = tempfile.TemporaryDirectory(prefix="verzeichnis-test-")
        cls.addClassCleanup(ordner.cleanup)
        cls.ordner = Path(ordner.name).resolve()
        with socket.socket() as frei:
            frei.bind(("127.0.0.1", 0))
            cls.port = frei.getsockname()[1]
        cls.umgebung = dict(os.environ, VERZEICHNIS_PORT=str(cls.port), VERZEICHNIS_SECRETS=str(cls.ordner / "secrets"),
                            VERZEICHNIS_UID=str(os.getuid()), VERZEICHNIS_GID=str(os.getgid()))
        cls.befehl("bash", str(ORDNER / "schluessel.sh"))
        cls.geheimnis = (cls.ordner / "secrets" / "club-a").read_bytes().strip()
        # Als Aufräumer angemeldet und nicht in tearDownClass: läuft so auch, wenn der Start scheitert.
        cls.addClassCleanup(cls.compose, "down", "-v", "--remove-orphans")
        cls.compose("down", "-v", "--remove-orphans")  # Reste eines abgebrochenen Laufs
        cls.compose("up", "-d", "--build", "--wait", "--wait-timeout", "120")

    @classmethod
    def befehl(cls, *teile) -> str:
        fertig = subprocess.run(teile, env=cls.umgebung, capture_output=True, text=True, timeout=600)
        if fertig.returncode:
            raise AssertionError(f"{' '.join(teile)}\n{fertig.stdout}\n{fertig.stderr}")
        return fertig.stdout

    @classmethod
    def compose(cls, *teile) -> str:
        return cls.befehl("docker", "compose", "-p", PROJEKT, "-f", str(ORDNER / "compose.yaml"), *teile)

    @classmethod
    def pruefer(cls, *schalter) -> tuple:
        """Startet den Prüfer; gibt Endstand und Meldungen zurück (ein Endstand über 0 ist hier kein Fehler)."""
        fertig = subprocess.run(
            ["docker", "compose", "-p", PROJEKT, "-f", str(ORDNER / "compose.yaml"), "run", "--rm", "-T", *schalter,
             "pruefer"], env=cls.umgebung, capture_output=True, text=True, timeout=120)
        try:
            return fertig.returncode, [json.loads(z) for z in fertig.stdout.splitlines()]
        except ValueError:
            raise AssertionError(f"{fertig.returncode}\n{fertig.stdout}\n{fertig.stderr}") from None

    @classmethod
    def in_schnittstelle(cls, ausdruck: str, *argumente) -> str:
        """Log und Zeugen haben keinen Port auf dem Rechner; gefragt wird aus dem Container der Schnittstelle."""
        skript = ("import sys; from datetime import date; from tessera_ablage import TesseraAblage; "
                  f"log = TesseraAblage('http://log:2024'); print({ausdruck}, end='')")
        return cls.compose("exec", "-T", "verzeichnis-api", "python3", "-B", "-c", skript, *argumente)

    @classmethod
    def status_beim_anhaengen(cls, zeile: str, groesse) -> int:
        skript = ("import http.client, sys; v = http.client.HTTPConnection('log', 2024, timeout=10); "
                  "v.request('POST', '/add', sys.argv[1].encode(), {'X-Groesse': sys.argv[2]}); "
                  "print(v.getresponse().status)")
        return int(cls.compose("exec", "-T", "verzeichnis-api", "python3", "-c", skript, zeile, str(groesse)))

    @classmethod
    def pruefpunkt(cls) -> str:
        return cls.in_schnittstelle("log.pruefpunkt()")

    @classmethod
    def eintraege(cls) -> list:
        return [json.loads(z) for z in cls.in_schnittstelle("b'\\n'.join(log.alle()).decode()").splitlines()]

    @classmethod
    def heute(cls) -> str:
        return cls.in_schnittstelle("date.today()")  # Uhr des Containers (UTC), nicht die des Rechners

    @classmethod
    def lege_fische_an(cls, *fische):
        """Die ersten Fische haben keine Eltern im Log; sie kommen am Regelwerk vorbei direkt hinein."""
        for fisch in fische:
            cls.in_schnittstelle("log.anhaengen(sys.argv[1].encode())", regeln.serialisiere({
                "art": "geboren", "fisch": fisch, "eltern": ["c" * 64, "d" * 64], "club": "club-a", "land": "DE",
                "tag": cls.heute()}).decode())
        cls.starte_schnittstelle_neu()

    @classmethod
    def starte_schnittstelle_neu(cls):
        cls.compose("restart", "verzeichnis-api")
        cls.warte(lambda: cls.anfrage("GET", "/gesund")[0] == 200, "Schnittstelle antwortet nicht")

    @classmethod
    def anfrage(cls, methode, pfad, koerper=None, kopf=None):
        verbindung = http.client.HTTPConnection("127.0.0.1", cls.port, timeout=30)
        try:
            verbindung.request(methode, pfad, body=koerper, headers=kopf or {})
            antwort = verbindung.getresponse()
            return antwort.status, json.loads(antwort.read())
        finally:
            verbindung.close()

    @classmethod
    def poste(cls, art, fisch, **kopf):
        return cls.poste_koerper(art, {"fisch": fisch, "tag": cls.heute()}, **kopf)

    @classmethod
    def poste_koerper(cls, art, daten, **kopf):
        koerper = json.dumps(daten).encode()
        signatur = clubs.signiere(cls.geheimnis, art, kopf.get("X-Nachgereicht") == "1", koerper)
        return cls.anfrage("POST", "/eintrag/" + art, koerper, {"X-Club": "club-a", "X-Signatur": signatur, **kopf})

    @staticmethod
    def warte(bedingung, meldung, sekunden=WARTEN):
        ende = time.monotonic() + sekunden
        while True:
            try:
                if bedingung():
                    return
            except (OSError, http.client.HTTPException):
                pass
            if time.monotonic() > ende:
                raise AssertionError(meldung)
            time.sleep(0.3)

    @classmethod
    def warte_auf_pruefpunkt(cls, groesse: int) -> str:
        """Prüfpunkt ab `groesse` Einträgen; dieselbe Frist gilt, wo er ausbleiben muss."""
        cls.warte(lambda: groesse_von(cls.pruefpunkt()) >= groesse, f"kein Prüfpunkt für {groesse} Einträge")
        return cls.pruefpunkt()


@unittest.skipIf(KEIN_ABLAUF, KEIN_ABLAUF)
class AblaufTests(Aufbau):
    FISCHE = [f"{n:064x}" for n in range(1, 7)]

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.lege_fische_an(*cls.FISCHE)
        cls.warte_auf_pruefpunkt(len(cls.FISCHE))

    def alle_zeugen_zurueck(self):
        self.compose("start", "--wait", "zeuge-a", "zeuge-b", "zeuge-c")
        self.warte_auf_pruefpunkt(len(self.eintraege()))

    def test_doppel_checkin_409(self):
        fisch = self.FISCHE[0]
        status, antwort = self.poste("schwimmt", fisch)
        self.assertEqual(status, 201)
        self.assertEqual(self.poste("schwimmt", fisch), (409, {"grund": "schwimmt schon"}))
        self.assertEqual(self.eintraege()[antwort["index"]], {"art": "schwimmt", "fisch": fisch, "tag": self.heute()})
        self.assertGreaterEqual(len(gegenzeichnungen(self.warte_auf_pruefpunkt(antwort["index"] + 1))), 2)

    def test_gleiche_zeilen_bleiben_beide(self):
        fisch = self.FISCHE[1]
        for art in ("schwimmt", "an_land", "schwimmt"):
            self.assertEqual(self.poste(art, fisch)[0], 201, art)
        self.assertEqual([e["art"] for e in self.eintraege() if e["fisch"] == fisch],
                         ["geboren", "schwimmt", "an_land", "schwimmt"])

    def test_log_lehnt_andere_groesse_ab(self):
        fisch = self.FISCHE[4]
        zeile = regeln.serialisiere({"art": "schwimmt", "fisch": fisch, "tag": self.heute()}).decode()
        stand = len(self.eintraege())
        for groesse, status in ((stand - 1, 412), (stand + 1, 412), ("viele", 400), (stand, 200)):
            self.assertEqual(self.status_beim_anhaengen(zeile, groesse), status, groesse)
        self.assertEqual(len(self.eintraege()), stand + 1)
        # Die Schnittstelle kennt den Eintrag nicht, der an ihr vorbei kam: erst 503, dann nach neuem Stand ein Doppel.
        self.assertEqual(self.poste("schwimmt", fisch), (503, {"grund": "ablage nicht erreichbar"}))
        self.assertEqual(self.poste("schwimmt", fisch), (409, {"grund": "schwimmt schon"}))
        self.assertEqual(len(self.eintraege()), stand + 1)

    def test_ein_zeuge_aus_es_geht_weiter(self):
        self.addCleanup(self.alle_zeugen_zurueck)
        self.compose("stop", "zeuge-c")
        status, antwort = self.poste("schwimmt", self.FISCHE[2])
        self.assertEqual(status, 201)
        neu = self.warte_auf_pruefpunkt(antwort["index"] + 1)
        self.assertEqual(gegenzeichnungen(neu), {"zeuge-a", "zeuge-b"})

    def test_pruefer_meldet_nachgereichtes_doppel(self):
        self.compose("build", "pruefer")
        fisch = self.FISCHE[5]
        self.assertEqual(self.poste("schwimmt", fisch)[0], 201)
        stand = len(self.eintraege())
        self.warte_auf_pruefpunkt(stand)
        self.assertEqual(self.pruefer(), (0, [{"geprueft": stand, "doppel": 0, "gegengezeichnet": True,
                                               "pruefpunkt_groesse": stand, "nach_pruefpunkt": 0,
                                               "eintraege_echt": True}]))

        # Ein Zeuge fehlt: Das Doppel wird trotzdem gemeldet, 2 von 3 reichen.
        self.addCleanup(self.alle_zeugen_zurueck)
        self.compose("stop", "zeuge-c")
        self.assertEqual(self.poste("schwimmt", fisch, **{"X-Nachgereicht": "1"}), (201, {"index": stand}))
        self.warte_auf_pruefpunkt(stand + 1)
        doppel = {"fisch": fisch, "tag": self.heute(), "index": stand}
        summe = {"geprueft": stand + 1, "doppel": 1, "gegengezeichnet": True, "pruefpunkt_groesse": stand + 1,
                 "nach_pruefpunkt": 0, "eintraege_echt": True}
        self.assertEqual(self.pruefer(), (1, [doppel, summe]))
        self.assertNotIn("zeuge-c", self.compose("ps", "--services", "--status", "running").split())

        # Gegenprobe: Verlangt die Regel 3 von 3, reicht derselbe Prüfpunkt nicht.
        regel = (self.ordner / "secrets" / "oeffentlich" / "zeugen-regel").read_text(encoding="utf-8")
        self.assertIn("group zeugen 2 ", regel)
        streng = self.ordner / "strenge-regel"
        streng.write_text(regel.replace("group zeugen 2 ", "group zeugen 3 "), encoding="utf-8")
        self.assertEqual(self.pruefer("-v", f"{streng}:/tmp/regel:ro", "-e", "ZEUGEN_REGEL=/tmp/regel"),
                         (1, [doppel, {**summe, "gegengezeichnet": False, "pruefpunkt_groesse": 0,
                                       "nach_pruefpunkt": stand + 1, "eintraege_echt": False}]))

        # Ohne Log keine Aussage.
        self.addCleanup(self.compose, "start", "--wait", "log")
        self.compose("stop", "log")
        self.assertEqual(self.pruefer(), (2, [{"fehler": "log nicht lesbar"}]))

    def test_zwei_zeugen_aus_kein_neuer_pruefpunkt(self):
        fisch = self.FISCHE[3]
        vorher = self.warte_auf_pruefpunkt(len(self.eintraege()))
        self.addCleanup(self.alle_zeugen_zurueck)
        self.compose("stop", "zeuge-b", "zeuge-c")
        status, antwort = self.poste("schwimmt", fisch)
        self.assertEqual(status, 201)
        time.sleep(WARTEN)
        self.assertEqual(self.pruefpunkt(), vorher)
        # Der Eintrag gilt trotzdem: /groesse liegt vor dem Prüfpunkt, und auch nach einem Neustart fehlt nichts.
        self.assertEqual(int(self.in_schnittstelle("log._hole('groesse').decode()")), antwort["index"] + 1)
        self.assertGreater(antwort["index"] + 1, groesse_von(vorher))
        self.starte_schnittstelle_neu()
        self.assertEqual(self.poste("schwimmt", fisch), (409, {"grund": "schwimmt schon"}))
        # Gegenprobe: Mit zwei Zeugen erscheint der Prüfpunkt in derselben Frist.
        self.compose("start", "--wait", "zeuge-b")
        self.warte_auf_pruefpunkt(antwort["index"] + 1)


@unittest.skipIf(KEIN_ABLAUF, KEIN_ABLAUF)
class StartbestandTests(Aufbau):
    """Der Weg aus der Anleitung; eigene Klasse, weil er ein leeres Log braucht."""

    def startbestand(self, *schalter):
        """Startet startbestand.py wie in der Anleitung: über stdin in einem Container der Schnittstelle."""
        with open(ORDNER / "startbestand.py", "rb") as skript:
            return subprocess.run(
                ["docker", "compose", "-p", PROJEKT, "-f", str(ORDNER / "compose.yaml"), "run", "--rm", "-T",
                 "verzeichnis-api", "python3", "-B", "-", *schalter],
                env=self.umgebung, stdin=skript, capture_output=True, text=True, timeout=120)

    def test_startbestand_dann_geburt_ueber_die_schnittstelle(self):
        fertig = self.startbestand("--anzahl", "2")
        self.assertEqual(fertig.returncode, 0, fertig.stderr)
        eltern = fertig.stdout.splitlines()
        self.assertEqual([(e["fisch"], e["eltern"]) for e in self.eintraege()], [(f, []) for f in eltern])
        self.starte_schnittstelle_neu()  # sie lief hier schon und kennt die Fische sonst nicht

        # Ohne Eltern geht es über die Schnittstelle nicht.
        kind = {"fisch": "e" * 64, "land": "DE", "tag": self.heute()}
        self.assertEqual(self.poste_koerper("geboren", {**kind, "eltern": []}), (400, {"grund": "eltern"}))
        for fisch in eltern:
            self.assertEqual(self.poste("schwimmt", fisch)[0], 201)
        self.assertEqual(self.poste_koerper("geboren", {**kind, "eltern": eltern}), (201, {"index": 4}))
        self.assertEqual(self.anfrage("GET", "/kontingent/DE")[1]["geboren"], 3)

        # Ein zweiter Startbestand wird abgelehnt und ändert nichts.
        nochmal = self.startbestand()
        self.assertEqual((nochmal.returncode, nochmal.stdout), (1, ""))
        self.assertIn("nicht leer", nochmal.stderr)
        self.assertEqual(len(self.eintraege()), 5)

        self.warte_auf_pruefpunkt(5)
        self.compose("build", "pruefer")
        self.assertEqual(self.pruefer(), (0, [{"geprueft": 5, "doppel": 0, "gegengezeichnet": True,
                                               "pruefpunkt_groesse": 5, "nach_pruefpunkt": 0,
                                               "eintraege_echt": True}]))


@unittest.skipIf(KEIN_ABLAUF, KEIN_ABLAUF)
class UmgeschriebenesLogTests(Aufbau):
    """Eigene Klasse, weil das Log danach unbrauchbar ist: Die Zeugen zeichnen es nie wieder gegen."""

    def im_log_ordner(self, befehl: str):
        self.befehl("docker", "run", "--rm", "--network", "none", "--cap-drop", "ALL",
                    "--user", f"{os.getuid()}:{os.getgid()}", "--volume", f"{PROJEKT}_log-daten:/daten",
                    "--volume", f"{self.ordner / 'sicherung'}:/sicherung",
                    "verzeichnis-prototyp/api", "sh", "-ec", befehl)

    def ablehnungen(self) -> Counter:
        """Je Zeuge: Ablehnungen wegen des Inhalts (Antwort 422), wie sie das Log protokolliert."""
        muster = r'url=http://(zeuge-[abc]):8100 error="consistency proof invalid"'
        return Counter(re.findall(muster, self.compose("logs", "log")))

    def test_umgeschriebenes_log_wird_nicht_gegengezeichnet(self):
        a, b = "a" * 64, "b" * 64
        self.lege_fische_an(a, b)
        self.warte_auf_pruefpunkt(2)

        # Stand mit 2 Einträgen sichern, dann den dritten anhängen und gegenzeichnen lassen.
        (self.ordner / "sicherung").mkdir()
        self.compose("stop", "log")
        self.im_log_ordner("cp -a /daten/. /sicherung/")
        self.compose("start", "--wait", "log")
        self.assertEqual(self.poste("schwimmt", a), (201, {"index": 2}))
        gesehen = self.warte_auf_pruefpunkt(3)
        self.assertGreaterEqual(len(gegenzeichnungen(gesehen)), 2)

        # Der Betreiber setzt das Log zurück, als hätte es den dritten Eintrag nie gegeben.
        self.compose("stop", "log")
        self.im_log_ordner("find /daten -mindepth 1 -delete; cp -a /sicherung/. /daten/")
        self.compose("start", "--wait", "log")
        self.starte_schnittstelle_neu()
        alt = self.pruefpunkt()
        self.assertEqual(groesse_von(alt), 2)

        # Gleich groß mit anderem Inhalt, danach größer als das, was die Zeugen kennen: beides zeichnen sie nicht gegen.
        for index, art in ((2, "schwimmt"), (3, "an_land")):
            self.assertEqual(self.poste(art, b), (201, {"index": index}))
            vorher = self.ablehnungen()
            time.sleep(WARTEN)
            self.assertEqual(self.pruefpunkt(), alt)
            # Mindestens zwei Zeugen antworten in dieser Zeit mehrfach, aber mit Nein zum Inhalt.
            neu = self.ablehnungen() - vorher
            self.assertGreaterEqual(len([z for z, anzahl in neu.items() if anzahl >= 3]), 2, neu)
        self.assertEqual([e["art"] for e in self.eintraege()], ["geboren", "geboren", "schwimmt", "an_land"])
        # Es lag an den Zeugen, nicht an einem Ausfall: Alle drei laufen.
        self.assertEqual(set(self.compose("ps", "--services", "--status", "running").split()),
                         {"log", "zeuge-a", "zeuge-b", "zeuge-c", "verzeichnis-api"})

        # Der alte Prüfpunkt ist echt und deckt die ersten zwei Einträge ab.
        self.compose("build", "pruefer")
        summe = {"geprueft": 4, "doppel": 0, "gegengezeichnet": True, "pruefpunkt_groesse": 2, "nach_pruefpunkt": 2,
                 "eintraege_echt": True}
        self.assertEqual(self.pruefer(), (0, [summe]))
        # Der Betreiber lässt ihn stehen und liefert dazu einen veränderten Eintrag aus.
        self.im_log_ordner("""python3 -c '
from pathlib import Path
datei = Path("/daten/tile/entries/000.p/4")
roh = datei.read_bytes()
assert roh.count(b"a" * 64) == 1
datei.write_bytes(roh.replace(b"a" * 64, b"e" * 64))'""")
        self.assertEqual(self.pruefpunkt(), alt)
        self.assertEqual(self.pruefer(), (1, [{"fehler": "Einträge passen nicht zum gegengezeichneten Prüfpunkt"},
                                              {**summe, "eintraege_echt": False}]))


if __name__ == "__main__":
    unittest.main()
