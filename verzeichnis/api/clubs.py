"""Club-Prüfung: jeder Club signiert seine Anfragen mit einem eigenen Geheimnis (HMAC-SHA256).

Signiert wird Art, Zeilenumbruch, "1" (nachgereicht) oder "0", Zeilenumbruch, Körper. So taugt eine abgefangene
Signatur nicht für eine andere Art, und niemand macht nachträglich eine nachgereichte Anfrage daraus.

Die Geheimnisse liegen als Compose-Secrets je Datei vor: Dateiname = Club-Kennung, Inhalt = Geheimnis.
Reine Logik ohne Netz; die Dateien werden nur gelesen, nie geschrieben.
"""
import hashlib
import hmac
from pathlib import Path

MINDESTLAENGE = 16


def lade_geheimnisse(ordner: Path) -> dict[str, bytes]:
    """Liest je Datei ein Geheimnis. Überspringt Punktdateien, Ordner, unlesbare und zu kurze Dateien."""
    geheimnisse = {}
    try:
        eintraege = sorted(Path(ordner).iterdir())
    except OSError:
        return geheimnisse
    for pfad in eintraege:
        if pfad.name.startswith(".") or not pfad.is_file():
            continue
        try:
            inhalt = pfad.read_bytes().rstrip(b" \t\r\n")
        except OSError:
            continue
        if len(inhalt) < MINDESTLAENGE:
            continue
        geheimnisse[pfad.name] = inhalt
    return geheimnisse


def signiere(geheimnis: bytes, art: str, nachgereicht: bool, koerper: bytes) -> str:
    kopf = f"{art}\n{'1' if nachgereicht else '0'}\n".encode()
    return hmac.new(geheimnis, kopf + koerper, hashlib.sha256).hexdigest()


def ist_echt(geheimnisse: dict[str, bytes], club: str, art: str, nachgereicht: bool, koerper: bytes,
             signatur: str) -> bool:
    geheimnis = geheimnisse.get(club)
    if geheimnis is None or not isinstance(signatur, str):
        return False
    erwartet = signiere(geheimnis, art, nachgereicht, koerper)
    return hmac.compare_digest(erwartet.encode("ascii"), signatur.encode("utf-8"))
