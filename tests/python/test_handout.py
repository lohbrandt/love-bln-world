#!/usr/bin/env python3
"""Tests für handout.py: Markdown-Handout -> druckbare A4-Seite (ohne Netz, alles escaped)."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
import handout  # noqa: E402

MD = "# Titel\n\nEinleitung.\n\n## Unsere Bitte\n\nText.\n"


class HandoutTests(unittest.TestCase):
    def test_titel_und_ueberschriften(self):
        h = handout.zu_html(MD, "de")
        self.assertIn("<h1>Titel</h1>", h)
        self.assertIn("<h2>Unsere Bitte</h2>", h)

    def test_listen_und_fett(self):
        h = handout.zu_html(MD + "\n- eins\n- **zwei**\n- *drei* `x`\n", "de")
        self.assertIn("<ul>", h)
        self.assertIn("<li>eins</li>", h)
        self.assertIn("<li><strong>zwei</strong></li>", h)
        self.assertIn("<em>drei</em>", h)
        self.assertIn("<code>x</code>", h)

    def test_tabelle(self):
        h = handout.zu_html(MD + "\n| A | B |\n|---|---|\n| 1 | 2 |\n", "de")
        self.assertIn("<table>", h)
        self.assertIn("<th>A</th>", h)
        self.assertIn("<td>2</td>", h)

    def test_text_wird_escaped(self):
        h = handout.zu_html("# T\n\nx <script>alert(1)</script> & y\n", "de")
        self.assertIn("&lt;script&gt;", h)
        self.assertNotIn("<script>", h)
        self.assertIn("&amp;", h)

    def test_ohne_titel_fehler(self):
        with self.assertRaises(ValueError):
            handout.zu_html("Nur Text ohne Titel.\n", "de")

    def test_kein_netz(self):
        h = handout.zu_html(MD + "\n[Link](https://example.org)\n", "de")
        import re
        for tag in re.findall(r"<(?:link|script)[^>]*>", h):
            self.assertNotIn("http", tag)

    def test_a4_druck(self):
        self.assertIn("@page { size: A4", handout.zu_html(MD, "de"))

    def test_lang_attribut(self):
        self.assertIn('<html lang="fr">', handout.zu_html(MD, "fr"))
        self.assertEqual(handout.sprache_aus_name("clubs-tuer.en.md"), "en")
        self.assertEqual(handout.sprache_aus_name("clubs-tuer.md"), "de")


if __name__ == "__main__":
    unittest.main()


class Auswahl(unittest.TestCase):
    def test_readme_wird_nicht_gedruckt(self):
        import tempfile
        with tempfile.TemporaryDirectory() as ordner:
            for name in ["README.md", "clubs-tuer.md", "clubs-tuer.en.md", "notiz.txt"]:
                open(os.path.join(ordner, name), "w").close()
            namen = [os.path.basename(p) for p in handout.handout_dateien(ordner)]
            self.assertEqual(namen, ["clubs-tuer.en.md", "clubs-tuer.md"])
