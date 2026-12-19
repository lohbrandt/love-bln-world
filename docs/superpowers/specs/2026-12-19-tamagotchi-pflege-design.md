# Pflegen, Sterben und Sehnsucht zu Hause (Tamagotchi) – Entwurf

Stand 2026-12-19. Auftrag: Steffen („Perfekt“ zum Vorschlag, Pflegen und Sterben in der Zuhause-Ansicht zu bauen
und dabei die Sehnsucht zu tanzen sichtbar zu machen; Ergänzung: Sehnsucht wie der Aufkleber, „Wo kann ich tanzen
gehen?“ mit RA-Guide). Steffen war nicht erreichbar; die Annahmen unten sind Claudes Vorschlag und im PR benannt.

## Warum

Der Fisch vom Stick soll zu Hause ein Gegenüber sein, um das man sich kümmert, und Lust auf den nächsten Clubabend
machen. Das Konzept (handschriftlich, 2026-12-08): Fische sterben nach 1 Jahr und verjüngen sich nur im Club.

## Ziele, Nicht-Ziele, Anti-Ziele

- Ziel: zwei einfache Pflegehandlungen, sichtbare Folgen von Pflege und Vernachlässigung, Tod nach 1 Jahr ohne Club,
  Sehnsucht nach dem Club mit einem Weg dorthin.
- Nicht-Ziel: Vermehrung zu Hause (RFC 0001), Änderungen am Stick oder Server, Club-Suche in der App.
- Anti-Ziel: neue Spur. Keine Uhrzeiten, kein Datum auf dem Stick, kein Abruf aus dem Netz, kein Tracking.
  Kein Stress: Pflege einmal am Tag reicht, ein Tod löscht nichts.

## Ansätze

1. **Zustand im Browser des eigenen Geräts, nur Tage (gewählt).** Stick und Server bleiben unverändert; ein Finder
   des Sticks oder ein Kescher im Club sieht nichts Neues.
2. Zustand in `zuhause.json` auf dem Stick: reist mit, verrät aber jedem Leser des Sticks den letzten Clubtag.
3. Echte Stunden wie beim klassischen Tamagotchi: braucht Uhrzeiten, widerspricht der Tagesgenauigkeit (Anonymität,
   Schutzziel 3) und macht Stress.

## Regeln (Annahmen, in `src/web/pflege.js` als Konstanten)

| Was | Wert |
|---|---|
| Ankunft | unbekannte Fischdatei = frisch aus dem Club: satt, frisches Wasser, Tag 0 |
| Pflege | Füttern und Wasser wechseln (Regel 1: Es gibt Wasser), je einmal am Tag |
| Bedarf / schwach | 1 / 3 Tage ohne eins von beiden; an fehlender Pflege stirbt er nie (Steffen) |
| Alter | 365 Tage nach dem letzten Club tot; jung nur im Club (neue Datei vom Kescher) |
| Sehnsucht | ab 7 Tagen ohne Club, ab 28 sehr; Fr–So „Endlich Wochenende, ich will tanzen!“ |
| Zeitgefühl | je Fisch Faktor 0,5–1,5 aus dem Erbgut `rhythmus` (Mitte 1); verschiebt Schwäche (mindestens 2 Tage) und Sehnsucht, nicht das Jahr (Steffen: „Clownfische haben unterschiedliche Zeitgefühle“) |
| Begleiter | `/zuhause/fisch` schickt `begleiter_datei`; der Begleiter zählt ab seiner Ankunft mit |
| Tanz | Lust 1, schwach 0,5, Sehnsucht ×0,8 / ×0,6, tot 0: der Fisch tanzt sichtbar müder |
| Tod | Bild grau, Knöpfe weg, Text: was passiert ist, dass er auf dem Stick bleibt, Club gibt neuen Fisch |
| Tanzen gehen | schlichter Link `https://ra.co/events/de/berlin`, neuer Tab, `noopener noreferrer`, kein Referrer |

## Oberfläche (ui-ux-behaves)

Hinweise oben am Bild, Statuszeile als `role="status"` (polite), nimmt nie den Fokus; jede Meldung sagt, was los ist,
warum und was hilft. Knöpfe mindestens 44 px hoch, Kontrast wie der Startknopf. Zweimal füttern am Tag ist kein
Fehler, sondern ein ruhiger Hinweis. Um Mitternacht rechnet die Seite den Tag neu.

## Entschieden (Steffen, PR #26)

- Fehlende Pflege schwächt nur, sie tötet nicht.
- Der Server schickt den Dateinamen des Begleiters mit.
- Ob der Tod auch im Club sichtbar wird, stellt der Club ein; Vorgabe nein. Noch nicht gebaut (bräuchte eine Angabe
  auf dem Stick, also eine neue Spur, und eine Einstellung des Clubs).
- Clownfische haben unterschiedliche Zeitgefühle (Zeile Zeitgefühl oben).

## Offen
- RA-Link fest auf Berlin; für andere Städte später je Region.
