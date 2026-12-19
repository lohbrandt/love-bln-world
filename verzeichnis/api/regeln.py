"""Regeln des Verzeichnisses: reine Logik ohne Netz und ohne Speicher.

Einträge enthalten keine Personen, Zeit nur als Tag (JJJJ-MM-TT). Nur `geboren` trägt `club` und `land`;
`schwimmt`, `an_land` und `vertrauen_entzogen` tragen keinen Club (Entscheidung Steffen, 12.12.2026).
"""
import json
import re
from dataclasses import dataclass
from datetime import date

HASH = re.compile(r"[0-9a-fA-F]{64}")
TAG = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")

FELDER = {
    "geboren": {"fisch", "eltern", "land", "tag"},
    "schwimmt": {"fisch", "tag"},
    "an_land": {"fisch", "tag"},
    "vertrauen_entzogen": {"fisch", "tag"},
}


class Abgelehnt(Exception):
    def __init__(self, grund: str):
        super().__init__(grund)
        self.grund = grund


@dataclass(frozen=True)
class Konfig:
    gesamtgrenze: int
    laender: tuple

    def __post_init__(self):
        if not self.laender:
            raise ValueError("Konfiguration ohne Länder")


def ein_jahr_spaeter(tag: date) -> date:
    """Gleicher Tag im Folgejahr (29.02. wird 28.02.)."""
    try:
        return tag.replace(year=tag.year + 1)
    except ValueError:
        return tag.replace(year=tag.year + 1, day=28)


def serialisiere(eintrag: dict) -> bytes:
    return json.dumps(eintrag, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


class Zustand:
    """Je Fisch: geboren_am, schwimmt, gesperrt_bis; je Land: Zahl der Geburten."""

    def __init__(self, konfig: Konfig):
        self.konfig = konfig
        self.fische = {}
        self.geburten = {land: 0 for land in konfig.laender}

    @classmethod
    def aus_eintraegen(cls, eintraege: list, konfig: Konfig) -> "Zustand":
        zustand = cls(konfig)
        for eintrag in eintraege:
            zustand.anwenden(eintrag)
        return zustand

    def anwenden(self, eintrag: dict) -> None:
        """Übernimmt einen schon geprüften Eintrag (Log oder Ergebnis von pruefe).

        Im Log dürfen die ersten Fische ohne Eltern stehen (startbestand.py); pruefe verlangt immer zwei.
        """
        art = eintrag["art"]
        fisch = eintrag["fisch"].lower()
        tag = date.fromisoformat(eintrag["tag"])
        if art == "geboren":
            self.fische[fisch] = {"geboren_am": tag, "schwimmt": False, "gesperrt_bis": None}
            land = eintrag["land"]
            self.geburten[land] = self.geburten.get(land, 0) + 1
            return
        daten = self.fische.get(fisch)
        if daten is None:
            return
        if art == "schwimmt":
            daten["schwimmt"] = True
        elif art == "an_land":
            daten["schwimmt"] = False
        elif art == "vertrauen_entzogen":
            daten["schwimmt"] = False
            neu = ein_jahr_spaeter(tag)
            alt = daten["gesperrt_bis"]
            daten["gesperrt_bis"] = neu if alt is None else max(alt, neu)

    def kontingent(self, land: str) -> dict:
        grenze = self.konfig.gesamtgrenze // len(self.konfig.laender)
        return {"land": land, "grenze": grenze, "geboren": self.geburten.get(land, 0)}

    def fisch(self, hash: str, heute: date) -> dict:
        daten = self.fische.get(hash.lower())
        if daten is None:
            return {"schwimmt": False, "gesperrt_bis": None, "lebt_bis": None}
        gesperrt = daten["gesperrt_bis"]
        return {
            "schwimmt": daten["schwimmt"],
            "gesperrt_bis": gesperrt.isoformat() if gesperrt and heute < gesperrt else None,
            "lebt_bis": ein_jahr_spaeter(daten["geboren_am"]).isoformat(),
        }


def _hash(wert) -> str:
    if not isinstance(wert, str) or not HASH.fullmatch(wert):
        raise Abgelehnt("hash")
    return wert.lower()


def _tag(wert, heute: date) -> date:
    if not isinstance(wert, str) or not TAG.fullmatch(wert):
        raise Abgelehnt("tag")
    try:
        tag = date.fromisoformat(wert)
    except ValueError:
        raise Abgelehnt("tag") from None
    if tag > heute:
        raise Abgelehnt("tag in der Zukunft")
    return tag


def _nicht_vor_geburt(daten: dict, tag: date) -> None:
    if tag < daten["geboren_am"]:
        raise Abgelehnt("tag vor der Geburt")


def _bekannt(zustand: Zustand, fisch: str) -> dict:
    daten = zustand.fische.get(fisch)
    if daten is None:
        raise Abgelehnt("fisch unbekannt")
    return daten


def _darf_einchecken(daten: dict, tag: date) -> None:
    """Gilt für Check-in und für Eltern bei der Geburt: nicht gesperrt, nicht älter als 1 Jahr."""
    if daten["gesperrt_bis"] is not None and tag < daten["gesperrt_bis"]:
        raise Abgelehnt("gesperrt")
    if tag >= ein_jahr_spaeter(daten["geboren_am"]):
        raise Abgelehnt("zu alt")


def pruefe(zustand: Zustand, art: str, daten: dict, club: str, heute: date, nachgereicht: bool = False) -> dict:
    """Gibt den fertigen Eintrag zurück oder wirft Abgelehnt. Ändert den Zustand nicht."""
    if art not in FELDER:
        raise Abgelehnt("art unbekannt")
    if not isinstance(daten, dict) or set(daten) != FELDER[art]:
        raise Abgelehnt("felder")
    fisch = _hash(daten["fisch"])
    tag = _tag(daten["tag"], heute)
    if tag != heute and not nachgereicht:
        raise Abgelehnt("tag nicht heute")
    eintrag = {"art": art, "fisch": fisch, "tag": tag.isoformat()}

    if art == "geboren":
        if not isinstance(club, str) or not club:
            raise Abgelehnt("club")
        land = daten["land"]
        if land not in zustand.konfig.laender:
            raise Abgelehnt("land")
        eltern = daten["eltern"]
        if not isinstance(eltern, list) or len(eltern) != 2:
            raise Abgelehnt("eltern")
        eltern = [_hash(e) for e in eltern]
        if eltern[0] == eltern[1]:
            raise Abgelehnt("eltern gleich")
        if fisch in zustand.fische:
            raise Abgelehnt("fisch schon da")
        for e in eltern:
            d = _bekannt(zustand, e)
            _nicht_vor_geburt(d, tag)
            if not d["schwimmt"]:
                raise Abgelehnt("eltern schwimmen nicht")
            _darf_einchecken(d, tag)
        k = zustand.kontingent(land)
        if k["geboren"] >= k["grenze"]:
            raise Abgelehnt("kontingent")
        eintrag.update({"eltern": eltern, "club": club, "land": land})
    else:
        d = _bekannt(zustand, fisch)
        _nicht_vor_geburt(d, tag)
        if art == "schwimmt":
            _darf_einchecken(d, tag)
            if d["schwimmt"] and not nachgereicht:
                raise Abgelehnt("schwimmt schon")
        elif art == "an_land":
            if not d["schwimmt"]:
                raise Abgelehnt("schwimmt nicht")

    if nachgereicht:
        eintrag["nachgereicht"] = True
    return eintrag
