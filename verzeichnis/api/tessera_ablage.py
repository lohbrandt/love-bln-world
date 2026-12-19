"""Ablage im Tessera-Log (verzeichnis/log/main.go), nur Standardbibliothek.

Gelesen werden die Eintragsbündel nach C2SP tlog-tiles: je Eintrag 2 Byte Länge (big-endian) und die Daten, höchstens
256 Einträge je Bündel. Wie weit zu lesen ist, sagt GET /groesse und nicht der Prüfpunkt: Fallen zwei Zeugen aus,
nimmt das Log weiter Einträge an, die erst ein späterer Prüfpunkt abdeckt.
"""
import urllib.error
import urllib.request

from ablage import StandVeraltet

BUENDEL = 256
# Das Log antwortet sonst nach gut 0,1 s; die Frist liegt weit darüber, damit ein Ergebnis selten unklar bleibt.
FRIST = 15


def lies_buendel(roh: bytes) -> list[bytes]:
    eintraege, stelle = [], 0
    while stelle < len(roh):
        anfang = stelle + 2
        ende = anfang + int.from_bytes(roh[stelle:anfang], "big")
        if anfang > len(roh) or ende > len(roh):
            raise ValueError("Eintragsbündel abgeschnitten")
        eintraege.append(roh[anfang:ende])
        stelle = ende
    return eintraege


def buendel_pfad(nummer: int, anzahl: int) -> str:
    """Pfad nach tlog-tiles: 1234 wird x001/234; ein Teilbündel trägt seine Anzahl (.p/<Anzahl>)."""
    ziffern = str(nummer)
    ziffern = ziffern.zfill((len(ziffern) + 2) // 3 * 3)
    gruppen = [ziffern[i:i + 3] for i in range(0, len(ziffern), 3)]
    pfad = "tile/entries/" + "/".join(["x" + g for g in gruppen[:-1]] + gruppen[-1:])
    return pfad if anzahl == BUENDEL else f"{pfad}.p/{anzahl}"


class TesseraAblage:
    def __init__(self, basis_url: str):
        self._basis = basis_url.rstrip("/")
        # Ohne Proxy: Das Log liegt im internen Netz.
        self._netz = urllib.request.build_opener(urllib.request.ProxyHandler({}))

    def _hole(self, pfad: str, koerper: bytes = None, kopf: dict = None) -> bytes:
        anfrage = urllib.request.Request(f"{self._basis}/{pfad}", data=koerper, headers=kopf or {})
        with self._netz.open(anfrage, timeout=FRIST) as antwort:
            return antwort.read()

    def anhaengen(self, zeile: bytes, erwartet: int = None) -> int:
        kopf = {} if erwartet is None else {"X-Groesse": str(erwartet)}
        try:
            return int(self._hole("add", zeile, kopf))
        except urllib.error.HTTPError as fehler:
            if fehler.code == 412:
                raise StandVeraltet from fehler
            raise

    def alle(self) -> list[bytes]:
        """Alle Einträge des Logs, auch gleiche und auch solche, die noch kein Prüfpunkt abdeckt."""
        groesse = int(self._hole("groesse"))
        zeilen = []
        for anfang in range(0, groesse, BUENDEL):
            zeilen += self._buendel(anfang // BUENDEL, min(BUENDEL, groesse - anfang))
        return zeilen

    def _buendel(self, nummer: int, anzahl: int) -> list[bytes]:
        try:
            roh = self._hole(buendel_pfad(nummer, anzahl))
        except urllib.error.HTTPError as fehler:
            if fehler.code != 404 or anzahl == BUENDEL:
                raise
            # Das Log räumt Teilbündel weg, sobald das volle Bündel da ist.
            roh = self._hole(buendel_pfad(nummer, BUENDEL))
        eintraege = lies_buendel(roh)
        if len(eintraege) < anzahl:
            raise ValueError(f"Eintragsbündel {nummer} hat {len(eintraege)} statt {anzahl} Einträge")
        return eintraege[:anzahl]

    def pruefpunkt(self) -> str:
        """Letzter veröffentlichter Prüfpunkt mit Gegenzeichnungen, ungeprüft."""
        return self._hole("checkpoint").decode("utf-8")
