# Stand

## Stand (fortschreiben)

Neue Einträge oben, mit Datum.

- 2026-12-19: Resident Advisor angefragt: Erlaubnis für einen schlichten Link zum Event-Guide Berlin in der Riff-App (ohne Tracking, ohne Logo) und Frage nach Unterstützung als Community-Projekt.
- 2026-12-19: Pflege zu Hause gebaut (Tamagotchi, `src/web/pflege.js`): füttern, Wasser wechseln, Sehnsucht mit Link zum RA-Guide Berlin, Tod nach 1 Jahr ohne Club. Zustand nur im Browser, ganze Tage. Entschieden (Steffen, PR #26): fehlende Pflege schwächt nur; Clownfische haben unterschiedliche Zeitgefühle (Erbgut); ob der Tod im Club sichtbar ist, stellt der Club ein, Vorgabe nein (noch nicht gebaut). Entwurf: `docs/superpowers/specs/2026-12-19-tamagotchi-pflege-design.md`.
- 2026-12-12: Verzeichnis-Prototyp unter `verzeichnis/` gebaut (signiertes Log, drei Zeugen, Prüfer; nur lokal, Branch `feat/verzeichnis-prototyp`): ein Vorschlag an den CCC, nicht entschieden. Grenzen und offene Fragen an den CCC stehen in `verzeichnis/README.md`.
- 2026-12-12: Brainstorming NFC, Wallet und Verzeichnis. Entschieden: Vertrauenskapital statt Währung; Club, Bouncer und Personal sprechen Vertrauen aus; verspielt heißt 1 Jahr „Vertrauen entzogen“ am Fisch, nicht an der Person. Vorschlag an den CCC: signiertes Verzeichnis statt Bank in jedem Club. Offen: Handy als Träger oder nur als Lesegerät. RFC und Handouts noch nicht nachgezogen.
- 2026-12-11: Steffen bestätigt die Annahmen zu Vertrauen (RFC 4.1) und gibt die deutschen Handouts frei; Übersetzungen in fünf Sprachen folgen im PR #19. Ebenen: 1–3 global, 4–6 geografisch-kulturell, 7–9 Kommission, 10 Club.
- 2026-12-11: Vertrauen als Kern aufgeschrieben (RFC 0001, Abschnitt 4.1, sechssprachig; Skill `konzept.md`). Fünf deutsche Handouts unter `docs/handouts/` (Clubs und Tür zuerst), Druck mit `python3 src/handout.py`. Neue Skills `lbw-ablauf` und `lbw-handout`, Trigger-Evals für alle Skills. Nächster Punkt: Steffen gibt die deutschen Handouts frei, dann Übersetzungen.
- 2026-12-08: Henry Dankert ist Supporter für Hardware. Nächster Punkt: Konzept, den Fisch statt auf dem USB-Stick auf einem NFC-Chip zu tragen.
- 2026-12-08: Erste Zusage: Herold Vomeer ist Supporter (Kommunikationsberatung „Nightlife Berlin“). Statement in `docs/supporters/`, im RFC nur Name und Rolle.
- 2026-12-08: Alle Anschreiben sind raus (Land Berlin, Clubcommission, FitzRoy, Anthropic, Rave The Planet; CCC per Brief). RFC 0001 ist sechssprachig gemergt. Jetzt Antworten abwarten und den Status im RFC nachtragen.
