"""Prüft den Mitwirkungs-Ordner: sechs Sprachen, Vorlage vorhanden, GitHub-Vorlagen verlinken ihn."""
import pathlib
import unittest

WURZEL = pathlib.Path(__file__).resolve().parents[2]
MITWIRKEN = WURZEL / "mitwirken"
SPRACHEN = ["Deutsch", "English", "Français", "Español", "中文", "Русский"]


class Mitwirken(unittest.TestCase):
    def test_readme_in_sechs_sprachen(self):
        text = (MITWIRKEN / "README.md").read_text(encoding="utf-8")
        for sprache in SPRACHEN:
            self.assertIn(f"## {sprache}", text)

    def test_vorlage_fuer_vorschlaege(self):
        self.assertTrue((MITWIRKEN / "vorschlaege" / "VORLAGE.md").is_file())

    def test_github_vorlagen_verweisen_auf_mitwirken(self):
        for datei in [".github/CONTRIBUTING.md", ".github/pull_request_template.md"]:
            self.assertIn("mitwirken/", (WURZEL / datei).read_text(encoding="utf-8"), datei)

    def test_issue_formulare(self):
        for datei in ["vorschlag.yml", "feedback.yml", "config.yml"]:
            self.assertTrue((WURZEL / ".github" / "ISSUE_TEMPLATE" / datei).is_file(), datei)


if __name__ == "__main__":
    unittest.main()
