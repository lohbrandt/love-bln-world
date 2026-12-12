#!/usr/bin/env python3
"""Prüfer: liest das Log, meldet Doppel und prüft, ob 2 von 3 Zeugen den Prüfpunkt gegengezeichnet haben.

    docker compose run --rm pruefer

Ausgabe: JSON-Zeilen auf stdout, zuletzt die Summe; nie ein Club.
    {"fisch": ..., "tag": ..., "index": ...}    Check-in eines Fischs, der schon schwimmt
    {"unlesbar": index}                         Eintrag, der nicht ins Format passt
    {"geprueft": n, "doppel": m, "gegengezeichnet": true|false, "pruefpunkt_groesse": k, "nach_pruefpunkt": x}
`nach_pruefpunkt` zählt gelesene Einträge, die der Prüfpunkt noch nicht abdeckt; auch sie werden auf Doppel geprüft.
Ohne Gegenzeichnung ist `pruefpunkt_groesse` nur die unbestätigte Angabe des Logs.

Endstand: 0 in Ordnung, 1 Doppel oder nicht gegengezeichnet, 2 Log nicht oder nicht ganz lesbar.

Grenze: Geprüft werden die Unterschriften unter dem Prüfpunkt, nicht, ob die gelesenen Einträge seinen Wurzelwert
ergeben.
"""
import json
import os
import subprocess
import sys
from datetime import date

import regeln
from tessera_ablage import TesseraAblage

WERKZEUG = "/usr/local/bin/gegenzeichnung"


def finde_doppel(eintraege: list) -> list:
    """Jedes `schwimmt` eines Fischs, der schon schwimmt, in der Reihenfolge des Logs. Leere Einträge zählen nur mit.

    Wann ein Fisch schwimmt, sagt regeln.Zustand. Geburten bleiben außen vor: Sonst verdeckte eine fehlende oder eine
    zweite Geburt, am Regelwerk vorbei ins Log geschrieben, ein Doppel.
    """
    zustand = regeln.Zustand(regeln.Konfig(0, ("-",)))
    doppel = []
    for index, eintrag in enumerate(eintraege):
        if not eintrag or eintrag["art"] == "geboren":
            continue
        fisch = eintrag["fisch"].lower()
        daten = zustand.fische.setdefault(fisch, {"geboren_am": None, "schwimmt": False, "gesperrt_bis": None})
        if eintrag["art"] == "schwimmt" and daten["schwimmt"]:
            doppel.append({"fisch": fisch, "tag": eintrag["tag"], "index": index})
        zustand.anwenden(eintrag)
    return doppel


def lies_eintrag(zeile: bytes) -> dict:
    """Der Eintrag, oder {} wenn er nicht ins Format passt (das Log ist Eingabe von außen)."""
    try:
        eintrag = json.loads(zeile)
        art, fisch, tag = eintrag["art"], eintrag["fisch"], eintrag["tag"]
        if art in regeln.FELDER and regeln.HASH.fullmatch(fisch) and regeln.TAG.fullmatch(tag):
            regeln.ein_jahr_spaeter(date.fromisoformat(tag))
            return eintrag
    except (ValueError, KeyError, TypeError, RecursionError):
        pass
    return {}


def frage_werkzeug(befehl: list) -> tuple:
    """(gegengezeichnet, Größe laut Prüfpunkt) vom Go-Werkzeug (main.go)."""
    fertig = subprocess.run(befehl, stdout=subprocess.PIPE, text=True, timeout=30, check=False)
    if fertig.returncode not in (0, 1):
        raise OSError(f"Prüfpunkt nicht lesbar (Endstand {fertig.returncode})")
    groesse = int(fertig.stdout)
    if groesse < 0:
        raise ValueError("Prüfpunkt mit negativer Größe")
    return fertig.returncode == 0, groesse


def melde(**meldung) -> None:
    print(json.dumps(meldung), flush=True)


def lauf(ablage, pruefpunkt) -> int:
    """Ein Durchgang; `pruefpunkt` liefert (gegengezeichnet, Größe). Gibt den Endstand zurück."""
    try:
        # Erst der Prüfpunkt, dann die Einträge: So kann das Log dazwischen nur wachsen.
        gegengezeichnet, groesse = pruefpunkt()
        zeilen = ablage.alle()
        if gegengezeichnet and len(zeilen) < groesse:
            raise ValueError(f"nur {len(zeilen)} von {groesse} gegengezeichneten Einträgen im Log")
    except Exception as fehler:  # Jeder Fehler heißt: keine Aussage, nie „in Ordnung“ und nie „Doppel“.
        print(f"Log nicht lesbar: {fehler}", file=sys.stderr)
        melde(fehler="log nicht lesbar")
        return 2
    eintraege = [lies_eintrag(z) for z in zeilen]
    unlesbar = [index for index, eintrag in enumerate(eintraege) if not eintrag]
    doppel = finde_doppel(eintraege)
    for fund in doppel:
        melde(**fund)
    for index in unlesbar:
        melde(unlesbar=index)
    melde(geprueft=len(zeilen), doppel=len(doppel), gegengezeichnet=gegengezeichnet, pruefpunkt_groesse=groesse,
          nach_pruefpunkt=max(0, len(zeilen) - groesse))
    if unlesbar:
        return 2
    return 1 if doppel or not gegengezeichnet else 0


def main() -> int:
    log = os.environ.get("LOG_ADRESSE", "http://log:2024")
    regel = os.environ.get("ZEUGEN_REGEL", "/etc/verzeichnis/zeugen-regel")
    return lauf(TesseraAblage(log), lambda: frage_werkzeug([WERKZEUG, f"-log={log}", f"-zeugen-regel={regel}"]))


if __name__ == "__main__":
    sys.exit(main())
