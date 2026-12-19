#!/usr/bin/env python3
"""Prüft alle Projekt-Skills unter .claude/skills/: Form, Trigger-Evals und keine privaten Daten.

Aufruf: python3 -m unittest discover -s tests/python -t .
"""
import json
import pathlib
import re
import unittest

WURZEL = pathlib.Path(__file__).resolve().parents[2]
SKILL_ORDNER = WURZEL / ".claude" / "skills"
SKILLS = sorted(p.parent for p in SKILL_ORDNER.glob("*/SKILL.md"))

# Nur öffentliche, institutionelle Adressen dürfen in Skills stehen.
ERLAUBTE_MAILS = {"info@clubcommission.de", "post@kultur.berlin.de", "noreply@anthropic.com"}
PRIVAT_MUSTER = {
    "IBAN": r"\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,}",
    "Betrag": r"\d\s*(?:€|EUR\b|Euro\b)|€\s*\d",
    "Telefon": r"(?:\+\d{2}|\b0\d{2,4})[\s/-]?\d{3,}[\s/-]?\d{2,}",
}


def frontmatter(text):
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    if not m:
        return None, text
    felder = {}
    for zeile in m.group(1).splitlines():
        k, _, v = zeile.partition(":")
        felder[k.strip()] = v.strip()
    return felder, text[m.end():]


def pruefe_privat(testfall, name, text):
    for art, muster in PRIVAT_MUSTER.items():
        testfall.assertNotRegex(text, muster, f"{name}: {art}")
    for adresse in re.findall(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", text):
        testfall.assertIn(adresse.lower(), ERLAUBTE_MAILS, f"{name}: {adresse}")


class Skills(unittest.TestCase):
    def test_es_gibt_die_skills(self):
        namen = {p.name for p in SKILLS}
        self.assertTrue({"love-bln-world", "riff-app", "lbw-ablauf", "lbw-handout"} <= namen, namen)

    def test_jeder_skill_hat_frontmatter(self):
        for ordner in SKILLS:
            with self.subTest(skill=ordner.name):
                felder, _ = frontmatter((ordner / "SKILL.md").read_text(encoding="utf-8"))
                self.assertIsNotNone(felder, "YAML-Frontmatter fehlt")
                self.assertEqual(felder.get("name"), ordner.name)
                self.assertRegex(felder["name"], r"^[a-z0-9-]{1,64}$")
                beschreibung = felder.get("description", "")
                self.assertTrue(0 < len(beschreibung) <= 1024, "description fehlt oder zu lang")
                self.assertNotRegex(beschreibung, r"[<>]")

    def test_skill_rumpf_knapp(self):
        for ordner in SKILLS:
            with self.subTest(skill=ordner.name):
                _, rumpf = frontmatter((ordner / "SKILL.md").read_text(encoding="utf-8"))
                self.assertLess(len(rumpf.splitlines()), 120)

    def test_jeder_skill_hat_evals(self):
        for ordner in SKILLS:
            with self.subTest(skill=ordner.name):
                datei = ordner / "evals" / "evals.json"
                self.assertTrue(datei.is_file(), "evals/evals.json fehlt")
                daten = json.loads(datei.read_text(encoding="utf-8"))
                self.assertEqual(daten.get("skill"), ordner.name)
                evals = daten.get("trigger_evals", [])
                ja = [e for e in evals if e.get("should_trigger") is True]
                nein = [e for e in evals if e.get("should_trigger") is False]
                self.assertGreaterEqual(len(ja), 3, "mindestens 3 Prompts, die auslösen sollen")
                self.assertGreaterEqual(len(nein), 3, "mindestens 3 Prompts, die nicht auslösen sollen")
                namen = {p.name for p in SKILLS}
                for e in evals:
                    self.assertTrue(e.get("prompt", "").strip(), "leerer Prompt")
                for e in nein:
                    self.assertIn(e.get("zustaendig"), namen | {"keiner"}, f"zustaendig fehlt: {e['prompt']}")

    def test_keine_privaten_daten(self):
        for datei in SKILL_ORDNER.rglob("*"):
            if datei.suffix in {".md", ".json"}:
                with self.subTest(datei=str(datei.relative_to(WURZEL))):
                    pruefe_privat(self, datei.name, datei.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
