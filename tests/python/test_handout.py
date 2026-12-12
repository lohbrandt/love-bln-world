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


class Review(unittest.TestCase):
    def test_link_und_code_werden_nicht_hervorgehoben(self):
        h = handout.zu_html("# T\n\n[x](https://a.b/c**d**e) und `a**b**c`\n", "de")
        self.assertIn('<a href="https://a.b/c**d**e">x</a>', h)
        self.assertIn("<code>a**b**c</code>", h)
        self.assertNotIn("<strong>", h)

    def test_hervorhebung_im_linktext_bleibt(self):
        h = handout.zu_html("# T\n\n[**fett**](https://a.b)\n", "de")
        self.assertIn('<a href="https://a.b"><strong>fett</strong></a>', h)

    def test_attribut_wird_escaped(self):
        h = handout.zu_html('# T\n\n[x](https://a.b/?q="1"&r=2)\n', "de")
        self.assertIn('href="https://a.b/?q=&quot;1&quot;&amp;r=2"', h)

    def test_listenpunkt_mit_folgezeile(self):
        h = handout.zu_html("# T\n\n- item one\n  continued\n- two\n", "de")
        self.assertEqual(h.count("<ul>"), 1)
        self.assertIn("<li>item one continued</li>", h)
        self.assertIn("<li>two</li>", h)

    def test_absatzzeile_mit_zahl_beginnt_keine_liste(self):
        h = handout.zu_html("# T\n\nim Jahr\n2026. Dann ging es los\n", "de")
        self.assertNotIn("<ol>", h)
        self.assertIn("<p>im Jahr 2026. Dann ging es los</p>", h)

    def test_absatzzeile_mit_strich_beginnt_keine_liste(self):
        h = handout.zu_html("# T\n\nText\n- weiter\n", "de")
        self.assertNotIn("<ul>", h)

    def test_liste_nach_ueberschrift_und_leerzeile(self):
        self.assertIn("<ul>", handout.zu_html("# T\n- a\n- b\n", "de"))
        self.assertIn("<ol>", handout.zu_html("# T\n\nText\n\n1. a\n2. b\n", "de"))

    def test_relative_links(self):
        h = handout.zu_html("# T\n\n[DE](clubs-tuer.md) [EN](clubs-tuer.en.md#x)\n", "de")
        self.assertIn('<a href="clubs-tuer.html">DE</a>', h)
        self.assertIn('<a href="clubs-tuer.en.html#x">EN</a>', h)

    def test_gefaehrliche_schemata_bleiben_text(self):
        for ziel in ["javascript:alert(1)", "data:text/html,x", "JaVaScRiPt:alert(1)", "//evil.example/x", "mailto:a@b.c"]:
            h = handout.zu_html("# T\n\n[x](%s)\n" % ziel, "de")
            self.assertNotIn("<a ", h, ziel)
