#!/usr/bin/env python3
"""Das Repository ist öffentlich: keine lokalen Rechnerpfade und keine Kontonummern in versionierten Dateien."""
import os
import re
import subprocess
import unittest

WURZEL = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VERBOTEN = [
    (re.compile(r"/Volumes/develop/"), "lokaler Pfad eines Entwicklerrechners"),
    (re.compile(r"\bDE\d{2}(?: ?\d{4}){4} ?\d{2}\b"), "IBAN"),
]


class Privat(unittest.TestCase):
    def test_keine_privaten_daten_in_versionierten_textdateien(self):
        dateien = subprocess.run(["git", "ls-files"], cwd=WURZEL, capture_output=True, text=True, check=True).stdout.split()
        funde = []
        for d in dateien:
            if d.endswith((".min.js", ".png", ".jpg", ".pdf", "package-lock.json")) or d == "tests/python/test_privat.py":
                continue
            try:
                with open(os.path.join(WURZEL, d), encoding="utf-8") as f:
                    text = f.read()
            except (UnicodeDecodeError, FileNotFoundError):
                continue
            for muster, art in VERBOTEN:
                for m in muster.finditer(text):
                    funde.append("%s:%d %s" % (d, text.count("\n", 0, m.start()) + 1, art))
        self.assertEqual(funde, [])


if __name__ == "__main__":
    unittest.main()
