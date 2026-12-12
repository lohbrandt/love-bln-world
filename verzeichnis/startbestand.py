"""Startbestand für den lokalen Prototyp: schreibt die ersten Fische in ein leeres Log.

Eine Geburt braucht zwei Eltern; ein leeres Log hat keine. Die ersten Fische tragen darum `eltern: []`. Das geht nur
hier, nicht über die Schnittstelle: Sie verlangt immer zwei Eltern. Dass das Log leer sein muss, prüft dieses
Werkzeug, nicht das Log selbst. Die Kennungen sind Zufall. Wer im Betrieb die ersten Fische ausgibt, entscheidet der
CCC.

Läuft im Container der Schnittstelle (dort liegen die Regeln und der Weg zum Log), vor deren Start:
    docker compose run --rm -T verzeichnis-api python3 -B - --anzahl 2 < startbestand.py
Läuft die Schnittstelle schon, danach: docker compose restart verzeichnis-api (sie liest das Log nur beim Start).

Ausgabe: je Fisch eine Zeile mit seiner Kennung, sobald er im Log steht. Meldungen gehen nach stderr.
"""
import argparse
import os
import sys
from datetime import date
from pathlib import Path

from ablage import Ablage, StandVeraltet
from clubs import lade_geheimnisse
from regeln import Konfig, Zustand, serialisiere
from server import lies_konfig
from tessera_ablage import TesseraAblage


def lege_an(ablage: Ablage, konfig: Konfig, clubs, anzahl: int, club: str, land: str, heute: date) -> None:
    if club not in clubs:
        sys.exit(f"Unbekannter Club: {club}")
    if land not in konfig.laender:
        sys.exit(f"Unbekanntes Land: {land}")
    grenze = Zustand(konfig).kontingent(land)["grenze"]
    if not 2 <= anzahl <= grenze:
        sys.exit(f"Anzahl muss zwischen 2 (zwei Eltern) und {grenze} (Kontingent je Land) liegen.")
    for nummer in range(anzahl):
        fisch = os.urandom(32).hex()
        eintrag = {"art": "geboren", "fisch": fisch, "eltern": [], "club": club, "land": land,
                   "tag": heute.isoformat()}
        try:
            # Bedingt anhängen: Für den ersten Fisch muss das Log leer sein, danach darf niemand dazwischenschreiben.
            ablage.anhaengen(serialisiere(eintrag), nummer)
        except (StandVeraltet, OSError, ValueError) as fehler:
            if nummer == 0 and isinstance(fehler, StandVeraltet):
                sys.exit("Das Log ist nicht leer: kein Startbestand geschrieben.")
            grund = str(fehler) or "jemand schreibt gleichzeitig"
            sys.exit(f"Abgebrochen nach {nummer} von {anzahl} Fischen ({grund}). Neu anfangen: docker compose down -v")
        print(fisch, flush=True)


def main() -> None:
    schalter = argparse.ArgumentParser(prog="startbestand.py", description="Erste Fische in ein leeres Log schreiben.")
    schalter.add_argument("--anzahl", type=int, default=2, help="Zahl der Fische (Vorgabe 2)")
    schalter.add_argument("--club", default="club-a", help="Club, der sie ausgibt (Vorgabe club-a)")
    schalter.add_argument("--land", default="DE", help="Land, auf dessen Kontingent sie zählen (Vorgabe DE)")
    wahl = schalter.parse_args()
    try:
        konfig = lies_konfig(os.environ)
    except ValueError as fehler:
        sys.exit(f"Ungültige Konfiguration (GESAMTGRENZE, LAENDER): {fehler}")
    clubs = set(lade_geheimnisse(Path(os.environ.get("GEHEIMNIS_ORDNER", "/run/secrets/clubs"))))
    ablage = TesseraAblage(os.environ.get("LOG_ADRESSE", "http://log:2024"))
    lege_an(ablage, konfig, clubs, wahl.anzahl, wahl.club, wahl.land, date.today())


if __name__ == "__main__":
    main()
