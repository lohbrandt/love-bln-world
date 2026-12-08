#!/usr/bin/env python3
"""Startet das Riff für die Browser-Tests: kopiert den Test-Stick in einen frischen Ordner (zuhause.json und
gefangene Fische landen nicht im Repository) und startet src/riff.py ohne Browser.

  python3 tests/e2e/server.py zuhause|panorama|leer PORT
"""
import os
import shutil
import sys
import tempfile

WURZEL = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(WURZEL, "src"))
import riff  # noqa: E402

ansicht, port = sys.argv[1], sys.argv[2]
stick = tempfile.mkdtemp(prefix="riff-stick-")
if ansicht != "leer":
    for n in os.listdir(os.path.join(WURZEL, "tests", "e2e", "stick")):
        shutil.copy(os.path.join(WURZEL, "tests", "e2e", "stick", n), stick)
server, _ = riff.starte(["panorama" if ansicht == "panorama" else "zuhause", "--stick", stick, "--port", port, "--ohne-browser"])
try:
    server.serve_forever()
finally:
    shutil.rmtree(stick, ignore_errors=True)
