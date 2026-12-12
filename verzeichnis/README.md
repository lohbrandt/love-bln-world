# Verzeichnis-Prototyp: signiertes Log mit drei Zeugen

**Sprachen / Languages:** [Deutsch](README.md) · [English](README.en.md) · [Français](README.fr.md) · [Español](README.es.md) · [中文](README.zh.md) · [Русский](README.ru.md)

Ein Vorschlag an den Chaos Computer Club (CCC), sofern er zustimmt; nicht entschieden und nicht mit ihm abgestimmt.
[RFC 0001, 3.2](../docs/rfc/0001-love-bln-world.md) verlangt ein gemeinsames, signiertes Verzeichnis der Fische, die Form entscheidet der CCC. Dieser
Prototyp läuft nur auf dem eigenen Rechner, ohne echte Clubs und Fische. Er ist für alle, die den Vorschlag prüfen
und angreifen wollen.

## Aufbau

```mermaid
flowchart TB
    subgraph S1["Club"]
        C1["meldet signiert: Geburt, Check-in, Check-out, Vertrauen entzogen"]
    end
    subgraph S2["Schnittstelle"]
        A1["prüft die Regeln und hängt Einträge an"]
    end
    subgraph S3["Log beim Betreiber"]
        L1["nur fortschreibbar, signierte Prüfpunkte"]
    end
    subgraph S4["Drei Zeugen (Vorschlag: Clubs, freiwillig)"]
        W1["zeichnen gegen, wenn das Log nur gewachsen ist, 2 von 3 genügen"]
    end
    subgraph S5["Prüfer"]
        P1["liest das Log, prüft Gegenzeichnungen, meldet Doppel"]
    end
    S1 --> S2 --> S3 --> S4
    S3 --> S5
```

Einträge kennen keine Personen und nur den Tag. Nur die Geburt nennt Club und Land.

## Starten

Nötig sind Docker mit Compose, `openssl` und `curl`; Internet nur beim Bauen.

```sh
cd verzeichnis
bash schluessel.sh
docker compose build
FISCHE=$(docker compose run --rm -T verzeichnis-api python3 -B - --anzahl 2 < startbestand.py)
: "${FISCHE:?}" && docker compose up -d --wait
```

`startbestand.py` schreibt zwei erste Fische ohne Eltern in das leere Log, denn eine Geburt braucht zwei Eltern.
Danach checkt `club-a` beide ein und meldet eine Geburt:

```sh
sende() {
  SIGNATUR=$(printf '%s\n0\n%s' "$1" "$2" | openssl dgst -sha256 -hmac "$(cat secrets/club-a)" | awk '{print $NF}')
  curl -s -H "X-Club: club-a" -H "X-Signatur: $SIGNATUR" --data-binary "$2" "http://127.0.0.1:8470/eintrag/$1"; echo
}
TAG=$(date -u +%F)
A=$(echo "$FISCHE" | sed -n 1p)
B=$(echo "$FISCHE" | sed -n 2p)
sende schwimmt "{\"fisch\":\"$A\",\"tag\":\"$TAG\"}"
sende schwimmt "{\"fisch\":\"$B\",\"tag\":\"$TAG\"}"
sende geboren "{\"fisch\":\"$(openssl rand -hex 32)\",\"eltern\":[\"$A\",\"$B\"],\"land\":\"DE\",\"tag\":\"$TAG\"}"
```

Jede Antwort nennt den Platz im Log, etwa `{"index": 2}`. `openssl` zeigt das Geheimnis kurz in der Prozessliste:
nur zum Ausprobieren. Prüfen, dann alles löschen:

```sh
docker compose run --rm --build pruefer
docker compose down -v
```

Endstand des Prüfers: 0 in Ordnung; 1 Doppel, fehlende Gegenzeichnung **oder** veränderte Einträge (was davon, steht in
der Ausgabe); 2 Log nicht oder nicht ganz lesbar, auch wenn ein Eintrag fremde Felder hat. Das Alter des Prüfpunkts
beurteilt er nicht; `nach_pruefpunkt` zählt Einträge, die der letzte Prüfpunkt noch nicht abdeckt.

## Was die Tests zeigen

- Ein Fisch, der schon schwimmt, wird beim zweiten Check-in abgewiesen. Reicht ein Club ihn nach, meldet der Prüfer das Doppel.
- Fällt ein Zeuge aus, geht es weiter. Fallen zwei aus, nimmt das Log Einträge an, aber es gibt keinen neuen Prüfpunkt.
- Schreibt der Betreiber das Log um, zeichnen die Zeugen nicht gegen. Verändert er gegengezeichnete Einträge, meldet es der Prüfer.
- „Vertrauen entzogen“ sperrt einen Fisch für 1 Jahr.

## Grenzen

- **Sperre umgehbar:** Sie gilt dem Fisch, nicht der Person. Mit einem neuen Fisch ist sie umgangen.
- **Missbrauch fällt nicht auf:** Eine Sperre nennt keinen Club. Wer zu Unrecht sperrt, ist im Verzeichnis nicht zu erkennen.
- **Feste Kennungen:** Das Log zeigt, an welchen Tagen ein Fisch schwamm. Wer seine Kennung in mehreren Clubs abliest, sieht seinen Weg.
- **Geburten:** Eine Geburt nennt Club, Tag und beide Eltern. Sie verrät also, wo die Eltern an diesem Tag schwammen.
- **Uhrzeiten:** Prüfpunkte erscheinen im Sekundentakt. Wer mitliest, sieht, wann welcher Fisch eingetragen wurde, außer bei Geburten aber nicht, von welchem Club. Gegenmittel, nicht gebaut: Einträge und Prüfpunkte nur täglich veröffentlichen.
- **Betreiber der Schnittstelle:** Er sieht Club und genaue Zeit jeder Anfrage. Dass er nichts davon speichert, lässt sich nicht prüfen.
- **Rückdatieren:** Nachgereichte Einträge kann ein Club beliebig zurückdatieren, bis zur Geburt des Fischs. So kann ein abgelaufener Fisch wieder einchecken und sich vermehren.
- **Verlorene Bestätigung:** Selten steht ein Eintrag im Log, obwohl die Antwort 503 war oder ausblieb. Dann noch einmal senden. Einen doppelten Check-in weist die Schnittstelle ab, solange der Fisch schwimmt und der Eintrag nicht als nachgereicht markiert ist (`X-Nachgereicht`); ein nachgereichter steht dann doppelt im Log, und der Prüfer meldet ihn. Doppelte Geburten weist sie ab, eine doppelte Sperre schadet nicht.
- **Wiederholte Anfragen:** Die Signatur hat keinen Einmalwert. Wer eine signierte Anfrage abfängt, kann sie unverändert noch einmal senden, etwa einen nachgereichten Check-in oder am selben Tag einen Check-out, sobald der Fisch wieder schwimmt.
- **Prüfer prüft nicht alles:** Er prüft Doppel, Form der Einträge, Gegenzeichnungen und Wurzel-Hash, nicht aber Sperre, Lebensdauer, Kontingent und Eltern. Schreibt der Betreiber Fische ohne Eltern direkt ins Log, meldet er das nicht.
- **Prüfer beim Betreiber:** Er nutzt dessen Kopie der Zeugen-Schlüssel. Unabhängig ist er erst mit einer eigenen.
- **OrbStack öffnet das Log:** Auf dem Mac erreicht jedes Programm Log und Zeugen direkt (`*.orb.local`). Es kann das Log lesen und ohne Signatur Einträge hineinschreiben, an allen Regeln vorbei.
- **Nur auf dem Mac mit OrbStack erprobt.** Gesamtgrenze (1000) und Länder (nur DE) sind Platzhalter.

## Offene Fragen an den CCC

1. Welche Form soll das Verzeichnis haben: dieses Log, eine Blockchain oder etwas anderes?
2. Wer gibt die ersten Fische aus?
3. Soll ein Fisch bei jeder Ausgabe eine neue Kennung bekommen?
4. Welche Clubs nehmen teil, wer betreibt das Log, wer bezeugt es?
