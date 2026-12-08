#!/usr/bin/env python3
"""panorama_server.py – liefert riff-web für das Riff-Panorama am Mac aus, ohne dass der Browser etwas aufhebt.

Aufruf wie `python3 -m http.server`:  panorama_server.py PORT --bind ADRESSE --directory ORDNER [--boerse ORDNER]

Der eingebaute Server schickt nur Last-Modified. Der Browser hebt die Skripte dann nach eigenem Ermessen auf,
und ein Fenster rechnet nach dem Neuladen mit alten Dateien weiter. Darum steht hier bei jeder Antwort
Cache-Control: no-store.

FISCH-BÖRSE (nur mit --boerse ORDNER, sonst sind alle Wege unter /boerse/ 404). Der Ordner ist der Stick eines
Gastes (in der Demo ipad/boerse-demo/): höchstens zwei Fische hinaus, einer zurück. Antworten sind JSON.
  GET  /boerse/stand   200 {"fische": [{"datei", "name"}], "zurueck": n}
  POST /boerse/fang    Körper = Fischdatei (JSON-Objekt mit "art": "riff-fisch", höchstens 4096 Bytes)
                       201 {"datei"} | 409 {"art": "voll"} | 400 {"art": "ungueltig"}
  POST /boerse/rueck   200 der älteste Fisch; seine Datei wandert nach ORDNER/zurueck/
                       409 {"art": "schon_zurueck"} | 404 {"art": "leer"} | 400 {"art": "ungueltig"} (Datei unlesbar)
  Ordner fehlt oder nicht beschreibbar: 503 {"art": "ordner_fehlt"}.
Gezählt wird je Ordner: hinaus = Fische im Ordner + zurückgebrachte, also nie mehr als zwei; zurück höchstens einer.
Geschrieben wird nur in diesen Ordner, unter selbst erzeugten Namen (fisch-<8 Hexzeichen>.json), nie unter einem Namen
aus der Anfrage. POST nur mit Content-Type application/json und ohne fremden Origin (sonst 403), damit keine
fremde Webseite im Browser des Macs Fische ablegen kann.
"""
import argparse
import functools
import http.server
import json
import os
import re
import secrets
from urllib.parse import urlsplit

MAX_BYTES = 4096
MAX_HINAUS = 2
MAX_ZURUECK = 1
NAME = re.compile(r"^fisch-[0-9a-z]{8}\.json$")


class Frisch(http.server.SimpleHTTPRequestHandler):
    boerse = None  # Ordner der Börse oder None

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):  # still: der Server läuft im Hintergrund
        pass

    # ---------- Börse ----------

    def antworte(self, status, inhalt):
        daten = json.dumps(inhalt, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(daten)))
        self.end_headers()
        self.wfile.write(daten)

    def fische(self):
        """Fischdateien im Ordner, älteste zuerst."""
        namen = [n for n in os.listdir(self.boerse) if NAME.match(n) and os.path.isfile(os.path.join(self.boerse, n))]
        return sorted(namen, key=lambda n: (os.path.getmtime(os.path.join(self.boerse, n)), n))

    def zurueck(self):
        ordner = os.path.join(self.boerse, "zurueck")
        return len([n for n in os.listdir(ordner) if NAME.match(n)]) if os.path.isdir(ordner) else 0

    def eigene_herkunft(self):
        herkunft = self.headers.get("Origin")
        if herkunft and urlsplit(herkunft).netloc != self.headers.get("Host"):
            return False
        return (self.headers.get("Content-Type") or "").split(";")[0].strip().lower() == "application/json"

    def do_GET(self):
        weg = urlsplit(self.path).path
        if not weg.startswith("/boerse/") and weg != "/boerse":
            return super().do_GET()
        if not self.boerse or weg != "/boerse/stand":
            return self.antworte(404, {"art": "unbekannt"})
        try:
            fische = []
            for n in self.fische():
                try:
                    with open(os.path.join(self.boerse, n), encoding="utf-8") as f:
                        name = json.load(f).get("name")
                except (ValueError, AttributeError, OSError):
                    name = None
                fische.append({"datei": n, "name": name if isinstance(name, str) else "?"})
            self.antworte(200, {"fische": fische, "zurueck": self.zurueck()})
        except OSError:
            self.antworte(503, {"art": "ordner_fehlt"})

    def do_POST(self):
        weg = urlsplit(self.path).path
        if not self.boerse or weg not in ("/boerse/fang", "/boerse/rueck"):
            return self.antworte(404, {"art": "unbekannt"})
        if not self.eigene_herkunft():
            return self.antworte(403, {"art": "fremd"})
        try:
            laenge = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            laenge = -1
        if laenge < 0 or laenge > MAX_BYTES:
            return self.antworte(400, {"art": "ungueltig"})
        koerper = self.rfile.read(laenge) if laenge else b""
        try:
            if weg == "/boerse/fang":
                self.fang(koerper)
            else:
                self.rueck()
        except OSError:
            self.antworte(503, {"art": "ordner_fehlt"})

    def fang(self, koerper):
        try:
            fisch = json.loads(koerper.decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            fisch = None
        if not isinstance(fisch, dict) or fisch.get("art") != "riff-fisch":
            return self.antworte(400, {"art": "ungueltig"})
        if len(self.fische()) + self.zurueck() >= MAX_HINAUS:
            return self.antworte(409, {"art": "voll"})
        name = "fisch-%s.json" % secrets.token_hex(4)
        ziel = os.path.join(self.boerse, name)
        vorlaeufig = ziel + ".tmp"
        with open(vorlaeufig, "w", encoding="utf-8") as f:
            json.dump(fisch, f, ensure_ascii=False)
        os.replace(vorlaeufig, ziel)
        self.antworte(201, {"datei": name})

    def rueck(self):
        fische = self.fische()
        if self.zurueck() >= MAX_ZURUECK:
            return self.antworte(409, {"art": "schon_zurueck"})
        if not fische:
            return self.antworte(404, {"art": "leer"})
        quelle = os.path.join(self.boerse, fische[0])
        try:
            with open(quelle, encoding="utf-8") as f:
                fisch = json.load(f)
        except ValueError:
            fisch = None
        if not isinstance(fisch, dict) or fisch.get("art") != "riff-fisch" or os.path.getsize(quelle) > MAX_BYTES:
            return self.antworte(400, {"art": "ungueltig"})
        ablage = os.path.join(self.boerse, "zurueck")
        os.makedirs(ablage, exist_ok=True)
        os.replace(quelle, os.path.join(ablage, fische[0]))
        self.antworte(200, fisch)


def baue_server(port, bind="127.0.0.1", directory=".", boerse=None):
    klasse = type("FrischMitBoerse", (Frisch,), {"boerse": os.path.abspath(boerse) if boerse else None})
    return http.server.ThreadingHTTPServer((bind, port), functools.partial(klasse, directory=directory))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("port", type=int)
    p.add_argument("--bind", default="127.0.0.1")
    p.add_argument("--directory", default=".")
    p.add_argument("--boerse", default=None, help="Ordner der Fisch-Börse (Stick eines Gastes); ohne Angabe gibt es keine Börse")
    a = p.parse_args()
    baue_server(a.port, a.bind, a.directory, a.boerse).serve_forever()


if __name__ == "__main__":
    main()
