"""Ablage des Verzeichnisses: nur anhängen, nie ändern. Eine Zeile ist ein fertig serialisierter Eintrag."""
from typing import Protocol


class Ablage(Protocol):
    def anhaengen(self, zeile: bytes) -> int:
        """Hängt eine Zeile an und gibt ihren Index zurück. Wirft bei Fehlern.

        Nach einem Fehler ist offen, ob die Zeile gespeichert ist (z. B. Zeitüberschreitung): neu lesen mit alle().
        """
        ...

    def alle(self) -> list[bytes]:
        """Alle Zeilen in der Reihenfolge des Anhängens."""
        ...


class SpeicherAblage:
    """Liste im Speicher, für Tests."""

    def __init__(self):
        self._zeilen: list[bytes] = []

    def anhaengen(self, zeile: bytes) -> int:
        self._zeilen.append(bytes(zeile))
        return len(self._zeilen) - 1

    def alle(self) -> list[bytes]:
        return list(self._zeilen)
