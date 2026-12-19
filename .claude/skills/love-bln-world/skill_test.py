"""Prüft den Projekt-Skill: Form nach Anthropic-Vorgabe und keine privaten Daten.

Start: python3 .claude/skills/love-bln-world/skill_test.py
"""
import pathlib
import re
import unittest

ORDNER = pathlib.Path(__file__).resolve().parent
SKILL = ORDNER / "SKILL.md"
README = ORDNER / "README.md"

# Nur öffentliche, institutionelle Adressen dürfen im Skill stehen.
ERLAUBTE_MAILS = {"info@clubcommission.de", "post@kultur.berlin.de"}


def frontmatter(text):
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    if not m:
        return None, text
    felder = {}
    for zeile in m.group(1).splitlines():
        k, _, v = zeile.partition(":")
        felder[k.strip()] = v.strip()
    return felder, text[m.end():]


REFERENZEN = ["konzept.md", "zielgruppen.md", "dokumente.md", "partner.md", "stand.md"]


def alle_texte():
    return {str(p.relative_to(ORDNER)): p.read_text(encoding="utf-8") for p in ORDNER.rglob("*.md")}


class Form(unittest.TestCase):
    def test_frontmatter_hat_name_und_beschreibung(self):
        felder, _ = frontmatter(SKILL.read_text(encoding="utf-8"))
        self.assertIsNotNone(felder, "SKILL.md braucht YAML-Frontmatter")
        self.assertEqual(felder.get("name"), ORDNER.name)
        self.assertRegex(felder["name"], r"^[a-z0-9-]{1,64}$")
        beschreibung = felder.get("description", "")
        self.assertTrue(beschreibung, "description fehlt")
        self.assertLessEqual(len(beschreibung), 1024)
        self.assertNotRegex(beschreibung, r"[<>]")

    def test_skill_bleibt_knapp(self):
        # Schlank: SKILL.md ist nur der Einstieg, Details stehen in references/.
        _, rumpf = frontmatter(SKILL.read_text(encoding="utf-8"))
        self.assertLess(len(rumpf.splitlines()), 60)

    def test_kategorien_als_unterdateien_verlinkt(self):
        text = SKILL.read_text(encoding="utf-8")
        for datei in REFERENZEN:
            self.assertTrue((ORDNER / "references" / datei).is_file(), f"references/{datei} fehlt")
            self.assertIn(f"references/{datei}", text, f"SKILL.md verlinkt references/{datei} nicht")

    def test_stand_ist_fortschreibbar(self):
        self.assertIn("## Stand", (ORDNER / "references" / "stand.md").read_text(encoding="utf-8"))

    def test_readme_in_sechs_sprachen(self):
        text = README.read_text(encoding="utf-8")
        for sprache in ["Deutsch", "English", "Français", "Español", "中文", "Русский"]:
            self.assertIn(f"## {sprache}", text)


class KeinePrivatenDaten(unittest.TestCase):
    def test_keine_iban(self):
        for name, text in alle_texte().items():
            self.assertNotRegex(text, r"\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,}", name)

    def test_keine_betraege(self):
        for name, text in alle_texte().items():
            self.assertNotRegex(text, r"\d\s*(?:€|EUR\b|Euro\b)|€\s*\d", name)

    def test_keine_telefonnummern(self):
        for name, text in alle_texte().items():
            self.assertNotRegex(text, r"(?:\+\d{2}|\b0\d{2,4})[\s/-]?\d{3,}[\s/-]?\d{2,}", name)

    def test_nur_institutionelle_mailadressen(self):
        for name, text in alle_texte().items():
            for adresse in re.findall(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", text):
                self.assertIn(adresse.lower(), ERLAUBTE_MAILS, f"{name}: {adresse}")


if __name__ == "__main__":
    unittest.main()
