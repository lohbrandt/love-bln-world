"""Tests für den Aufkleber-Generator (ohne Node: mit einem kleinen festen Fischbild)."""
import json
import sys
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

WURZEL = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(WURZEL / "src" / "aufkleber"))
import aufkleber as A  # noqa: E402

BILD = {"spalten": 4, "zeilen": 2, "ebenen": {
    "hauptfisch": [[0, 0, "@", "#ff9a2e"], [1, 0, "#", "#ff9a2e"], [2, 1, "<", "#ffffff"]],
    "nebenfische": [], "riff": [[3, 1, "/", "#ff5a6e"]]}}
INK = "{http://www.inkscape.org/namespaces/inkscape}"


def vorlage(**mehr):
    v = A.lade_vorlage(WURZEL / "src" / "aufkleber" / "vorlagen" / "standard.json")
    v.update(mehr)
    return v


class AufkleberTest(unittest.TestCase):
    def ebenen(self, svg):
        wurzel = ET.fromstring(svg.encode("utf-8"))
        return {g.get(INK + "label"): g for g in wurzel.iter("{http://www.w3.org/2000/svg}g")
                if g.get(INK + "groupmode") == "layer"}

    def test_alle_ebenen_in_fester_reihenfolge(self):
        ebenen = self.ebenen(A.baue_svg(vorlage(), BILD))
        self.assertEqual(list(ebenen), A.EBENEN)

    def test_masse_mit_beschnitt(self):
        wurzel = ET.fromstring(A.baue_svg(vorlage(), BILD).encode("utf-8"))
        self.assertEqual(wurzel.get("width"), "74.0mm")
        self.assertEqual(wurzel.get("viewBox"), "-2.0 -2.0 74.0 74.0")

    def test_sprachen(self):
        for sprache in A.SPRACHEN:
            svg = A.baue_svg(vorlage(), BILD, sprache)
            self.assertIn(vorlage()["texte"]["unten"][sprache].upper().split()[0][:4], svg)
        with self.assertRaises(ValueError):
            A.baue_svg(vorlage(), BILD, "xx")

    def test_zeichen_werden_maskiert(self):
        self.assertIn("&lt;", A.baue_svg(vorlage(), BILD))

    def test_schneidekontur_traegt_namen_der_druckerei(self):
        svg = A.baue_svg(vorlage(schneidekontur={"name": "Stanzkontur", "farbe": "#00ff00"}), BILD)
        kontur = self.ebenen(svg)["schneidekontur"][0]
        self.assertEqual(kontur.get("id"), "Stanzkontur")
        self.assertEqual(kontur.get("fill"), "none")

    def test_ausgeblendete_ebene_bleibt_in_der_datei(self):
        ebenen = self.ebenen(A.baue_svg(vorlage(ebenen=["hintergrund", "hauptfisch", "schneidekontur"]), BILD))
        self.assertEqual(ebenen["riff"].get("style"), "display:none")
        self.assertIsNone(ebenen["hauptfisch"].get("style"))

    def test_rechteck(self):
        svg = A.baue_svg(vorlage(form="rechteck", breite_mm=90, hoehe_mm=50), BILD)
        self.assertIn("<rect", svg)
        self.assertIn('height="54.0mm"', svg)

    def test_vorlage_wird_geprueft(self):
        pfad = WURZEL / "tests" / "python" / "_falsche_vorlage.json"
        pfad.write_text(json.dumps({"form": "dreieck", "breite_mm": 70}), encoding="utf-8")
        try:
            with self.assertRaises(ValueError):
                A.lade_vorlage(pfad)
        finally:
            pfad.unlink()

    def test_laeufe_fassen_gleiche_farbe_einer_zeile_zusammen(self):
        laeufe = A.zeichenlauf(BILD["ebenen"]["hauptfisch"])
        self.assertEqual(laeufe[0], (0, "#ff9a2e", [(0, "@"), (1, "#")]))




class KontrastTest(unittest.TestCase):
    """WCAG 2.2 AA: Text 4.5:1, Grafik 3:1 (Kriterien 1.4.3 und 1.4.11)."""

    def test_kontrast_nach_wcag(self):
        self.assertAlmostEqual(A.kontrast("#000000", "#ffffff"), 21.0, places=2)
        self.assertAlmostEqual(A.kontrast("#777777", "#ffffff"), 4.48, places=2)
        self.assertEqual(A.kontrast("#123456", "#123456"), 1.0)

    def test_dunkle_farbe_wird_angehoben_bis_der_kontrast_reicht(self):
        neu = A.anheben("#5a1e00", "#0d2a3d", 4.5)
        self.assertGreaterEqual(A.kontrast(neu, "#0d2a3d"), 4.5)
        r, g, b = (int(neu[i:i + 2], 16) for i in (1, 3, 5))
        self.assertGreater(r, b)                          # bleibt rötlich

    def test_helle_farbe_bleibt_unveraendert(self):
        self.assertEqual(A.anheben("#ffe9c8", "#0d2a3d", 4.5), "#ffe9c8")

    def test_alle_zeichen_im_svg_erreichen_den_mindestkontrast(self):
        v = vorlage()
        svg = A.baue_svg(v, BILD)
        hell = v["wasser"][0]
        wurzel = ET.fromstring(svg.encode("utf-8"))
        for t in wurzel.iter("{http://www.w3.org/2000/svg}text"):
            if t.get("fill"):
                self.assertGreaterEqual(A.kontrast(t.get("fill"), hell), v["kontrast"]["zeichen"] - 0.01, t.get("fill"))
        self.assertGreaterEqual(A.kontrast(v["textfarbe"], hell), v["kontrast"]["text"])


class SchriftUndLeserichtungTest(unittest.TestCase):
    def test_schrift_aus_der_vorlage(self):
        svg = A.baue_svg(vorlage(schrift={"familie": "Testschrift", "gewicht": 300}), BILD)
        self.assertIn('font-family="Testschrift', svg)
        self.assertIn('font-weight="300"', svg)

    def test_leserichtung_rechts_nach_links(self):
        svg = A.baue_svg(vorlage(leserichtung="rtl"), BILD)
        self.assertIn('direction="rtl"', svg)
        with self.assertRaises(ValueError):
            A.baue_svg(vorlage(leserichtung="quer"), BILD)

    def test_fischbild_bleibt_monospace(self):
        svg = A.baue_svg(vorlage(schrift={"familie": "Testschrift"}), BILD)
        self.assertIn("monospace", svg.split("ebene-hauptfisch")[1].split("</g></g>")[0])


import shutil  # noqa: E402


@unittest.skipUnless(shutil.which("node"), "Node fehlt")
class FischbildAusDerAppTest(unittest.TestCase):
    def test_fische_kommen_aus_src_web(self):
        bild = A.fischbild(vorlage())
        self.assertGreater(len(bild["ebenen"]["hauptfisch"]), 500)
        farben = {z[3] for z in bild["ebenen"]["hauptfisch"]}
        self.assertTrue(any(f.startswith("#ff") for f in farben))   # Orange aus der App-Palette


if __name__ == "__main__":
    unittest.main()
