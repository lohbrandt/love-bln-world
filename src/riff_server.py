#!/usr/bin/env python3
"""riff_server.py – liefert src/web für das Riff (Panorama und Zuhause) aus, ohne dass der Browser etwas aufhebt.

Aufruf wie `python3 -m http.server`:  riff_server.py PORT --bind ADRESSE --directory ORDNER [--boerse ORDNER] [--zuhause ORDNER]

Der eingebaute Server schickt nur Last-Modified. Der Browser hebt die Skripte dann nach eigenem Ermessen auf,
und ein Fenster rechnet nach dem Neuladen mit alten Dateien weiter. Darum steht hier bei jeder Antwort
Cache-Control: no-store.

FISCH-BÖRSE (nur mit --boerse ORDNER, sonst sind alle Wege unter /boerse/ 404). Der Ordner ist der Stick eines
Gastes (in der Demo boerse-demo/ im Projektordner): höchstens zwei Fische hinaus, einer zurück. Antworten sind JSON.
  GET  /boerse/stand   200 {"fische": [{"datei", "name"}], "zurueck": n}
  POST /boerse/fang    Körper = Fischdatei (JSON-Objekt mit "art": "riff-fisch", höchstens 4096 Bytes)
                       201 {"datei"} | 409 {"art": "voll"} | 400 {"art": "ungueltig"}
  POST /boerse/rueck   200 der älteste Fisch; seine Datei wandert nach ORDNER/zurueck/
                       409 {"art": "schon_zurueck"} | 404 {"art": "leer"} | 400 {"art": "ungueltig"} (Datei unlesbar)
  Ordner fehlt oder nicht beschreibbar: 503 {"art": "ordner_fehlt"}.
ZUHAUSE (nur mit --zuhause ORDNER, sonst ist /zuhause/fisch 404). Der Ordner ist der Stick zu Hause; gelesen wird nur,
geschrieben wird allein ORDNER/zuhause.json (welcher Fisch gerade schwimmt und welche Dateien schon bekannt sind).
  GET  /zuhause/fisch  200 {"datei", "grund", "fisch", "begleiter", "begleiter_datei"} | 404 {"art": "leer"} | 503 {"art": "ordner_fehlt"}
  grund: "zufall"  erster Start (oder der bisherige Fisch ist fort und nichts Neues kam): zufällig einer der Fische
         "frisch"  ein Fisch ist neu aus dem Club auf dem Stick: der jüngste der neuen
         "bleibt"  nichts Neues: derselbe Fisch wie beim letzten Mal
  begleiter = der andere Fisch auf dem Stick oder null, begleiter_datei sein Dateiname (für die Pflege zu Hause). Zu Hause vermehren sich die Fische nicht (RFC 0001).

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
import random
import re
import secrets
import threading
from urllib.parse import urlsplit

MAX_BYTES = 4096
MAX_HINAUS = 2
MAX_ZURUECK = 1
NAME = re.compile(r"^fisch-[0-9a-z]{8}\.json$")


ZUSTAND = "zuhause.json"
EIGENE_NAMEN = {"127.0.0.1", "localhost", "[::1]"}
SPERRE = threading.Lock()  # Zählen und Schreiben im Börsenordner nie gleichzeitig (sonst mehr als zwei Fische)


def lies_fisch(pfad):
    """Fischdatei als dict, oder None, wenn sie keine ist (zu groß, kein JSON, falsche Art)."""
    try:
        if os.path.getsize(pfad) > MAX_BYTES:
            return None
        with open(pfad, encoding="utf-8") as f:
            fisch = json.load(f)
    except (ValueError, UnicodeDecodeError):
        return None
    return fisch if isinstance(fisch, dict) and fisch.get("art") == "riff-fisch" else None


def waehle_zuhause(ordner, zufall=random.choice):
    """Welcher Fisch vom Stick zu Hause schwimmt (siehe ZUHAUSE oben). None, wenn kein Fisch da ist.

    zufall(liste) wählt ein Element (für die Tests austauschbar). OSError, wenn der Ordner fehlt.
    """
    fische = {}
    for n in sorted(os.listdir(ordner)):
        pfad = os.path.join(ordner, n)
        if NAME.match(n) and os.path.isfile(pfad):
            fisch = lies_fisch(pfad)
            if fisch is not None:
                fische[n] = (os.path.getmtime(pfad), fisch)
    if not fische:
        return None
    try:
        with open(os.path.join(ordner, ZUSTAND), encoding="utf-8") as f:
            zustand = json.load(f)
        gesehen = set(zustand["gesehen"])
        aktuell = zustand["aktuell"]
    except (OSError, ValueError, KeyError, TypeError):
        zustand = None
    namen = sorted(fische)
    if zustand is None:
        datei, grund = zufall(namen), "zufall"
    else:
        neu = [n for n in namen if n not in gesehen]
        if neu:
            datei, grund = max(neu, key=lambda n: (fische[n][0], n)), "frisch"
        elif aktuell in fische:
            datei, grund = aktuell, "bleibt"
        else:
            datei, grund = zufall(namen), "zufall"
    vorlaeufig = os.path.join(ordner, ZUSTAND + ".tmp")
    with open(vorlaeufig, "w", encoding="utf-8") as f:
        json.dump({"aktuell": datei, "gesehen": namen}, f, ensure_ascii=False)
    os.replace(vorlaeufig, os.path.join(ordner, ZUSTAND))
    andere = [n for n in namen if n != datei]
    return {"datei": datei, "grund": grund, "fisch": fische[datei][1], "begleiter": fische[andere[0]][1] if andere else None,
            "begleiter_datei": andere[0] if andere else None}


class Frisch(http.server.SimpleHTTPRequestHandler):
    boerse = None  # Ordner der Börse oder None
    zuhause = None  # Ordner des Sticks zu Hause oder None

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

    def eigener_host(self):
        """Nur Anfragen an diesen Rechner selbst (Schutz vor DNS-Rebinding: fremder Name, der auf 127.0.0.1 zeigt)."""
        erlaubt = EIGENE_NAMEN | {self.server.server_address[0]}
        port = self.server.server_address[1]
        return (self.headers.get("Host") or "").lower() in {"%s:%d" % (n, port) for n in erlaubt}

    def send_head(self):
        if not self.eigener_host():
            self.antworte(403, {"art": "fremd"})
            return None
        return super().send_head()

    def eigene_herkunft(self):
        herkunft = self.headers.get("Origin")
        if herkunft and urlsplit(herkunft).netloc != self.headers.get("Host"):
            return False
        return (self.headers.get("Content-Type") or "").split(";")[0].strip().lower() == "application/json"

    def do_GET(self):
        weg = urlsplit(self.path).path
        if not self.eigener_host():
            return self.antworte(403, {"art": "fremd"})
        if weg == "/zuhause" or weg.startswith("/zuhause/"):
            return self.fisch_zuhause(weg)
        if not weg.startswith("/boerse/") and weg != "/boerse":
            return super().do_GET()
        if not self.boerse or weg != "/boerse/stand":
            return self.antworte(404, {"art": "unbekannt"})
        try:
            fische = []
            for n in self.fische():
                try:
                    name = (lies_fisch(os.path.join(self.boerse, n)) or {}).get("name")
                except OSError:
                    name = None
                fische.append({"datei": n, "name": name if isinstance(name, str) else "?"})
            self.antworte(200, {"fische": fische, "zurueck": self.zurueck()})
        except OSError:
            self.antworte(503, {"art": "ordner_fehlt"})

    def fisch_zuhause(self, weg):
        if not self.zuhause or weg != "/zuhause/fisch":
            return self.antworte(404, {"art": "unbekannt"})
        try:
            wahl = waehle_zuhause(self.zuhause)
        except OSError:
            return self.antworte(503, {"art": "ordner_fehlt"})
        if wahl is None:
            return self.antworte(404, {"art": "leer"})
        self.antworte(200, wahl)

    def do_POST(self):
        weg = urlsplit(self.path).path
        if not self.boerse or weg not in ("/boerse/fang", "/boerse/rueck"):
            return self.antworte(404, {"art": "unbekannt"})
        if not self.eigener_host() or not self.eigene_herkunft():
            return self.antworte(403, {"art": "fremd"})
        try:
            laenge = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            laenge = -1
        if laenge < 0 or laenge > MAX_BYTES:
            return self.antworte(400, {"art": "ungueltig"})
        koerper = self.rfile.read(laenge) if laenge else b""
        try:
            with SPERRE:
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


class Server(http.server.ThreadingHTTPServer):
    # Vorgabe von socketserver sind 5 wartende Verbindungen. macOS weist jede weitere sofort ab (Connection reset),
    # etwa wenn mehrere Riff-Fenster gleichzeitig laden oder der Test 20 Fänge auf einmal wirft.
    request_queue_size = 64


def baue_server(port, bind="127.0.0.1", directory=".", boerse=None, zuhause=None):
    klasse = type("FrischMitBoerse", (Frisch,), {"boerse": os.path.abspath(boerse) if boerse else None,
                                                 "zuhause": os.path.abspath(zuhause) if zuhause else None})
    return Server((bind, port), functools.partial(klasse, directory=directory))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("port", type=int)
    p.add_argument("--bind", default="127.0.0.1")
    p.add_argument("--directory", default=".")
    p.add_argument("--boerse", default=None, help="Ordner der Fisch-Börse (Stick eines Gastes); ohne Angabe gibt es keine Börse")
    p.add_argument("--zuhause", default=None, help="Ordner des Sticks zu Hause (Ansicht zuhause.html); ohne Angabe keine")
    a = p.parse_args()
    baue_server(a.port, a.bind, a.directory, a.boerse, a.zuhause).serve_forever()


if __name__ == "__main__":
    main()
