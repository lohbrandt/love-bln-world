#!/usr/bin/env python3
"""riff.py – startet das Clownfisch-Riff mit einer der zwei Ansichten. Läuft auf Mac, Windows und Linux, braucht nur Python 3.

  python3 src/riff.py zuhause  [--stick ORDNER]   dein Fisch zu Hause: die Kamera folgt dem Fisch vom Stick
  python3 src/riff.py panorama [--stick ORDNER]   das ganze Riff des Clubs, mit Fisch-Börse (Kescher)

  --stick ORDNER   der USB-Stick (z. B. /Volumes/STICK, E:\\, /media/NAME/STICK). Ohne Angabe: boerse-demo (im Projektordner)
  --port N         Vorgabe 8010
  --ohne-browser   keinen Browser öffnen, nur die Adresse zeigen

Der Server lauscht nur auf diesem Rechner (127.0.0.1), nichts geht ins Netz. Beenden mit Strg+C.
Zuhause: welcher Fisch schwimmt, steht in riff_server.py (ZUHAUSE). Zu Hause gibt es keine Börse.
"""
import argparse
import os
import sys
import webbrowser

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import riff_server  # noqa: E402

SEITEN = os.path.join(HIER, "web")
DEMO = os.path.join(os.path.dirname(HIER), "boerse-demo")
ANSICHTEN = {"zuhause": "zuhause.html", "panorama": "panorama.html"}


def starte(argumente, oeffne=webbrowser.open):
    """Baut den Server (läuft noch nicht) und öffnet die Seite. → (server, adresse). SystemExit bei falschen Angaben."""
    p = argparse.ArgumentParser(prog="riff.py", description="Clownfisch-Riff: Ansicht zuhause oder panorama")
    p.add_argument("ansicht", choices=sorted(ANSICHTEN))
    p.add_argument("--stick", default=None)
    p.add_argument("--port", type=int, default=8010)
    p.add_argument("--ohne-browser", action="store_true")
    a = p.parse_args(argumente)
    if a.stick is None:
        os.makedirs(DEMO, exist_ok=True)
        stick = DEMO
    elif os.path.isdir(a.stick):
        stick = a.stick
    else:
        p.exit(2, "Ordner nicht gefunden: %s\nIst der Stick eingesteckt? Pfad prüfen.\n" % a.stick)
    try:
        if a.ansicht == "zuhause":
            server = riff_server.baue_server(a.port, "127.0.0.1", SEITEN, zuhause=stick)
        else:
            server = riff_server.baue_server(a.port, "127.0.0.1", SEITEN, boerse=stick)
    except OSError as e:
        p.exit(1, "Port %d ist belegt (%s). Läuft das Riff schon? Sonst: --port 8020\n" % (a.port, e.strerror))
    adresse = "http://localhost:%d/%s" % (server.server_address[1], ANSICHTEN[a.ansicht])
    if not a.ohne_browser:
        oeffne(adresse)
    return server, adresse


def main():
    server, adresse = starte(sys.argv[1:])
    print("Riff läuft: %s\nNicht schließen, solange das Riff laufen soll. Beenden: Strg+C" % adresse, flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nBeendet.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
