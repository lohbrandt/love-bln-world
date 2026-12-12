"""Ablage des Verzeichnisses: nur anhängen, nie ändern. Eine Zeile ist ein fertig serialisierter Eintrag."""
from typing import Protocol


class StandVeraltet(Exception):
    """Das Log hat nicht die erwartete Größe; die Zeile wurde nicht angehängt."""


class Ablage(Protocol):
    def anhaengen(self, zeile: bytes, erwartet: int = None) -> int:
        """Hängt eine Zeile an und gibt ihren Index zurück. Wirft bei Fehlern.

        Mit `erwartet` nur, wenn bisher genau so viele Zeilen gespeichert sind, sonst StandVeraltet.
        Nach jedem anderen Fehler ist offen, ob die Zeile gespeichert ist (z. B. Zeitüberschreitung):
        neu lesen mit alle().
        """
        ...

    def alle(self) -> list[bytes]:
        """Alle Zeilen in der Reihenfolge des Anhängens."""
        ...


class SpeicherAblage:
    """Liste im Speicher, für Tests."""

    def __init__(self):
        self._zeilen: list[bytes] = []

    def anhaengen(self, zeile: bytes, erwartet: int = None) -> int:
        if erwartet is not None and erwartet != len(self._zeilen):
            raise StandVeraltet
        self._zeilen.append(bytes(zeile))
        return len(self._zeilen) - 1

    def alle(self) -> list[bytes]:
        return list(self._zeilen)
