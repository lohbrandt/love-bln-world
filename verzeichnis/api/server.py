"""HTTP-Schnittstelle des Verzeichnisses (nur Standardbibliothek, Antworten nur JSON).

POST /eintrag/<art>   Kopfzeilen X-Club, X-Signatur (HMAC über Art, Nachgereicht und Körper, siehe clubs.py),
                      optional X-Nachgereicht: 1
GET  /kontingent/<land>, GET /fisch/<hash>, GET /gesund   ohne Signatur
Es wird nichts protokolliert: weder Körper noch Club-Namen.

Umgebung: ABLAGE=tessera (Vorgabe, Log unter LOG_ADRESSE) oder ABLAGE=speicher (nur für Tests, nichts bleibt erhalten).
"""
import json
import os
import re
import sys
import threading
from datetime import date
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Callable

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ablage import Ablage, SpeicherAblage, StandVeraltet  # noqa: E402
from clubs import ist_echt, lade_geheimnisse  # noqa: E402
from regeln import Abgelehnt, Konfig, Zustand, pruefe, serialisiere  # noqa: E402
from tessera_ablage import TesseraAblage  # noqa: E402

MAX_KOERPER = 4096
HASH = re.compile(r"[0-9a-fA-F]{64}")
# Zustandskonflikte (409); alle übrigen Ablehnungen sind fehlerhafte Eingaben (400).
KONFLIKTE = {
    "schwimmt schon", "schwimmt nicht", "gesperrt", "zu alt", "kontingent", "fisch schon da",
    "fisch unbekannt", "eltern schwimmen nicht", "tag vor der Geburt",
}


def baue_server(ablage: Ablage, geheimnisse: dict, konfig: Konfig, heute: Callable[[], date],
                adresse: tuple) -> ThreadingHTTPServer:
    sperre = threading.Lock()

    zustand, groesse, unklar = None, 0, True

    def lies_neu() -> None:
        """Baut den Zustand aus allen Einträgen; `groesse` ist die Zahl der Einträge, auf denen er beruht."""
        nonlocal zustand, groesse, unklar
        zeilen = ablage.alle()
        zustand, groesse, unklar = Zustand.aus_eintraegen([json.loads(z) for z in zeilen], konfig), len(zeilen), False

    def haenge_an(eintrag: dict) -> int:
        """Hängt nur an, wenn das Log noch so groß ist wie der Stand, gegen den geprüft wurde.

        Nach einem Fehler ist offen, ob der Eintrag im Log steht, und er kann auch später noch ankommen. Dann wird vor
        dem nächsten Schreiben neu gelesen; kommt er erst danach an, passt die Größe nicht mehr.
        """
        nonlocal groesse, unklar
        unklar = True
        try:
            index = ablage.anhaengen(serialisiere(eintrag), groesse)
        except StandVeraltet:
            lies_neu()
            raise
        if index != groesse:
            raise ValueError("Index passt nicht zum Stand")
        zustand.anwenden(eintrag)
        groesse += 1
        unklar = False
        return index

    lies_neu()

    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, format, *args):  # nichts protokollieren
            pass

        def antworte(self, status: int, inhalt: dict, schliessen: bool = False):
            roh = json.dumps(inhalt, ensure_ascii=False).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(roh)))
            if schliessen:
                self.send_header("Connection", "close")
                self.close_connection = True
            self.end_headers()
            self.wfile.write(roh)

        def do_GET(self):
            pfad = self.path.split("?", 1)[0]
            if pfad == "/gesund":
                return self.antworte(200, {"ok": True})
            if pfad.startswith("/kontingent/"):
                land = pfad[len("/kontingent/"):]
                if land not in konfig.laender:
                    return self.antworte(404, {"grund": "land unbekannt"})
                with sperre:
                    return self.antworte(200, zustand.kontingent(land))
            if pfad.startswith("/fisch/"):
                fisch = pfad[len("/fisch/"):]
                if not HASH.fullmatch(fisch):
                    return self.antworte(404, {"grund": "fisch unbekannt"})
                with sperre:
                    if fisch.lower() not in zustand.fische:
                        return self.antworte(404, {"grund": "fisch unbekannt"})
                    return self.antworte(200, zustand.fisch(fisch, heute()))
            return self.antworte(404, {"grund": "nicht gefunden"})

        def do_POST(self):
            pfad = self.path.split("?", 1)[0]
            if not pfad.startswith("/eintrag/") or "/" in pfad[len("/eintrag/"):]:
                return self.antworte(404, {"grund": "nicht gefunden"}, schliessen=True)
            art = pfad[len("/eintrag/"):]
            laenge = self.headers.get("Content-Length", "")
            if not laenge.isdigit():
                return self.antworte(400, {"grund": "laenge"}, schliessen=True)
            if int(laenge) > MAX_KOERPER:
                return self.antworte(413, {"grund": "koerper zu gross"}, schliessen=True)
            koerper = self.rfile.read(int(laenge))
            club = self.headers.get("X-Club")
            signatur = self.headers.get("X-Signatur")
            nachgereicht = self.headers.get("X-Nachgereicht") == "1"
            if not isinstance(club, str) or not isinstance(signatur, str) \
                    or not ist_echt(geheimnisse, club, art, nachgereicht, koerper, signatur.strip().lower()):
                return self.antworte(401, {"grund": "signatur"})
            try:
                daten = json.loads(koerper)
            except (ValueError, RecursionError):
                return self.antworte(400, {"grund": "json"})
            with sperre:
                if unklar:
                    try:
                        lies_neu()
                    except Exception:
                        return self.antworte(503, {"grund": "ablage nicht erreichbar"})
                try:
                    eintrag = pruefe(zustand, art, daten, club, heute(), nachgereicht)
                except Abgelehnt as fehler:
                    return self.antworte(409 if fehler.grund in KONFLIKTE else 400, {"grund": fehler.grund})
                try:
                    index = haenge_an(eintrag)
                except Exception:
                    return self.antworte(503, {"grund": "ablage nicht erreichbar"})
            return self.antworte(201, {"index": index})

    return ThreadingHTTPServer(adresse, Handler)


def waehle_ablage(umgebung) -> Ablage:
    art = umgebung.get("ABLAGE", "tessera")
    if art == "tessera":
        return TesseraAblage(umgebung.get("LOG_ADRESSE", "http://log:2024"))
    if art == "speicher":
        return SpeicherAblage()
    sys.exit(f"ABLAGE muss tessera oder speicher sein, nicht {art!r}.")


def lies_konfig(umgebung) -> Konfig:
    """Gesamtgrenze und Länder aus der Umgebung; wirft ValueError, wenn sie nicht passen."""
    laender = tuple(l.strip() for l in umgebung.get("LAENDER", "DE").split(",") if l.strip())
    return Konfig(gesamtgrenze=int(umgebung.get("GESAMTGRENZE", "1000")), laender=laender)


def main(umgebung=None) -> None:
    umgebung = os.environ if umgebung is None else umgebung
    ordner = umgebung.get("GEHEIMNIS_ORDNER", "/run/secrets/clubs")
    geheimnisse = lade_geheimnisse(Path(ordner))
    if not geheimnisse:
        sys.exit(f"Keine Club-Geheimnisse in {ordner} gefunden: Der Server startet nicht.")
    try:
        konfig = lies_konfig(umgebung)
    except ValueError as fehler:
        sys.exit(f"Ungültige Konfiguration (GESAMTGRENZE, LAENDER): {fehler}")
    ablage = waehle_ablage(umgebung)
    try:
        httpd = baue_server(ablage, geheimnisse, konfig, date.today, ("0.0.0.0", 8470))
    except (OSError, ValueError) as fehler:
        sys.exit(f"Log nicht lesbar, der Server startet nicht: {fehler}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
