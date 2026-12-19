#!/usr/bin/env python3
"""Prüfer: liest das Log, meldet Doppel und prüft, ob 2 von 3 Zeugen genau diese Einträge gegengezeichnet haben.

    docker compose run --rm pruefer

Ausgabe: JSON-Zeilen auf stdout, zuletzt die Summe; nie ein Club.
    {"fisch": ..., "tag": ..., "index": ...}    Check-in eines Fischs, der schon schwimmt
    {"unlesbar": index}                         Eintrag, der nicht ins Format passt, auch mit fremden Feldern
    {"fehler": ...}                             was nicht stimmt; bei Endstand 2 ohne Summe danach
    {"geprueft": n, "doppel": m, "gegengezeichnet": true|false, "pruefpunkt_groesse": k, "nach_pruefpunkt": x,
     "eintraege_echt": true|false}
`nach_pruefpunkt` zählt gelesene Einträge, die der Prüfpunkt noch nicht abdeckt; auch sie werden auf Doppel geprüft.
`eintraege_echt`: Die ersten k Einträge ergeben den Wurzelwert des gegengezeichneten Prüfpunkts (RFC 6962).
Ohne Gegenzeichnung ist nichts belegt, dann ist k = 0 und `eintraege_echt` false.

Endstand: 0 in Ordnung; 1 Doppel, nicht gegengezeichnet oder Einträge verändert; 2 Log nicht oder nicht ganz lesbar.
"""
import base64
import hashlib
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


def passt_ins_format(eintrag: dict) -> bool:
    """Genau die Felder der Art mit gültigen Werten. So fällt auf, wenn ein Club, ein Name oder eine Uhrzeit dabeisteht."""
    art, fisch, tag = eintrag["art"], eintrag["fisch"], eintrag["tag"]
    felder = regeln.FELDER[art] | {"art"} | ({"club"} if art == "geboren" else set())
    if set(eintrag) - {"nachgereicht"} != felder or eintrag.get("nachgereicht", True) is not True:
        return False
    if not regeln.HASH.fullmatch(fisch) or not regeln.TAG.fullmatch(tag):
        return False
    regeln.ein_jahr_spaeter(date.fromisoformat(tag))
    if art != "geboren":
        return True
    eltern = eintrag["eltern"]
    # Zwei verschiedene Eltern, oder keine: So schreibt startbestand.py die ersten Fische.
    return (isinstance(eltern, list) and len(eltern) in (0, 2) and len(set(eltern)) == len(eltern)
            and all(regeln.HASH.fullmatch(e) for e in eltern)
            and all(isinstance(eintrag[feld], str) and eintrag[feld] for feld in ("club", "land")))


def lies_eintrag(zeile: bytes) -> dict:
    """Der Eintrag, oder {} wenn er nicht ins Format passt (das Log ist Eingabe von außen)."""
    try:
        eintrag = json.loads(zeile)
        # Byte für Byte wie von der Schnittstelle geschrieben: Ein doppelter Schlüssel fiele beim Lesen sonst weg.
        if passt_ins_format(eintrag) and regeln.serialisiere(eintrag) == zeile:
            return eintrag
    except (ValueError, KeyError, TypeError, RecursionError):
        pass
    return {}


def wurzel(zeilen: list) -> bytes:
    """Wurzelwert nach RFC 6962: Blatt = SHA-256(0x00, Eintrag), Knoten = SHA-256(0x01, links, rechts)."""
    if not zeilen:
        return hashlib.sha256().digest()
    ebene = [hashlib.sha256(b"\x00" + z).digest() for z in zeilen]
    while len(ebene) > 1:
        # Ein Rest ohne Partner steigt unverändert auf.
        rest = ebene[-1:] if len(ebene) % 2 else []
        ebene = [hashlib.sha256(b"\x01" + a + b).digest() for a, b in zip(ebene[::2], ebene[1::2])] + rest
    return ebene[0]


def frage_werkzeug(befehl: list):
    """(Größe, Wurzelwert) des gegengezeichneten Prüfpunkts vom Go-Werkzeug (main.go), sonst None."""
    fertig = subprocess.run(befehl, stdout=subprocess.PIPE, text=True, timeout=30, check=False)
    if fertig.returncode == 1:
        return None
    if fertig.returncode != 0:
        raise OSError(f"Prüfpunkt nicht lesbar (Endstand {fertig.returncode})")
    groesse, wert = fertig.stdout.split()
    groesse, wert = int(groesse), base64.b64decode(wert, validate=True)
    if groesse < 0 or len(wert) != hashlib.sha256().digest_size:
        raise ValueError("Prüfpunkt mit ungültiger Größe oder Wurzel")
    return groesse, wert


def melde(**meldung) -> None:
    print(json.dumps(meldung, ensure_ascii=False), flush=True)


def lauf(ablage, pruefpunkt) -> int:
    """Ein Durchgang; `pruefpunkt` liefert (Größe, Wurzelwert) oder None. Gibt den Endstand zurück."""
    try:
        # Erst der Prüfpunkt, dann die Einträge: So kann das Log dazwischen nur wachsen.
        belegt = pruefpunkt()
        gegengezeichnet = belegt is not None
        groesse, soll = belegt if gegengezeichnet else (0, None)
        zeilen = ablage.alle()
        if len(zeilen) < groesse:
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
    echt = gegengezeichnet and wurzel(zeilen[:groesse]) == soll
    if gegengezeichnet and not echt:
        melde(fehler="Einträge passen nicht zum gegengezeichneten Prüfpunkt")
    melde(geprueft=len(zeilen), doppel=len(doppel), gegengezeichnet=gegengezeichnet, pruefpunkt_groesse=groesse,
          nach_pruefpunkt=len(zeilen) - groesse, eintraege_echt=echt)
    if gegengezeichnet and not echt:
        return 1  # auch wenn der veränderte Eintrag zugleich unlesbar ist
    if unlesbar:
        return 2
    return 1 if doppel or not gegengezeichnet else 0


def main() -> int:
    log = os.environ.get("LOG_ADRESSE", "http://log:2024")
    regel = os.environ.get("ZEUGEN_REGEL", "/etc/verzeichnis/zeugen-regel")
    return lauf(TesseraAblage(log), lambda: frage_werkzeug([WERKZEUG, f"-log={log}", f"-zeugen-regel={regel}"]))


if __name__ == "__main__":
    sys.exit(main())
