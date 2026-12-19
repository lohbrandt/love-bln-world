# RFC love-bln-world: Regelwerk für Awareness, Vielfalt und Liebe in der Clubkultur

**Sprachen / Languages:** [Deutsch](0001-love-bln-world.md) · [English](0001-love-bln-world.en.md) · [Français](0001-love-bln-world.fr.md) · [Español](0001-love-bln-world.es.md) · [中文](0001-love-bln-world.zh.md) · [Русский](0001-love-bln-world.ru.md)

| Feld      | Wert                                                                                                                                |
|-----------|-------------------------------------------------------------------------------------------------------------------------------------|
| Dokument  | RFC love-bln-world-0001                                                                                                             |
| Status    | Entwurf, zur Kommentierung (Request for Comments)                                                                                   |
| Kategorie | Informational, offener Community-Standard                                                                                           |
| Autoren   | Steffen Lohbrandt, Thomas Weisheit; ausgearbeitet mit Claude, einem KI-Assistenten von Anthropic (keine Zugehörigkeit zu Anthropic) |
| Datum     | 8\. Dezember 2026                                                                                                                   |

## Abstract

Dieses Dokument beschreibt love-bln-world, ein offenes, mehrstufiges Regelwerk für Awareness, Vielfalt und Liebe in Clubs. Es legt drei weltweit gültige Grundregeln fest und beschreibt, wie geografisch-kulturelle Regionen, Clubkommissionen und Clubs eigene Regeln ergänzen. Das Regelwerk startet in Berlin und ist für Raver weltweit gedacht.

## 1. Einleitung

Das Bild hinter dem Projekt ist der Clownfisch: Er lebt in Symbiose mit seiner Anemone, schützt sie und wird von ihr geschützt. So sollen sich auch Menschen im Club begegnen. Eine weltweit gleiche Grundlage wird um Regeln ergänzt, die vor Ort entstehen, damit jeder Gast weiß, worauf er sich verlassen kann.

**Anlass:** Den Anstoß gab eine konkrete Erfahrung in der Berliner Clubszene. Ich, Steffen Lohbrandt, als Clownfisch, Raver und Sonderfall, hätte eine Veranstaltung nicht besuchen dürfen, weil ich äußerlich nicht als Teil der queeren Community wahrgenommen werde. Daraus entstand Regel 10: Clubs machen vorher transparent, für wen eine Veranstaltung gedacht ist, damit niemand umsonst kommt, Geld ausgibt oder abgewiesen wird, und geschützte Räume trotzdem geschützt bleiben.

## 2. Terminologie

Die Schlüsselwörter MUSS, DARF NICHT, SOLL, SOLL NICHT und KANN sind im Sinne von [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) (MUST, MUST NOT, SHOULD, SHOULD NOT, MAY) zu verstehen.

## 3. Begriffe

- **Clownfisch:** Jede Person darf ein Clownfisch sein.
- **Fisch:** Ein digitales Wesen, das einem Clownfisch gehört. Jeder Clownfisch KANN höchstens 2 Fische besitzen. Diese beiden sind untereinander nicht fruchtbar.
- **Teilnehmender Club:** Ein Club weltweit, der diesem Regelwerk zugestimmt hat und über Clubkommission und geografisch-kulturelle Region eingebunden ist.
- **Riff:** Das Interieur eines Clubs, in dem Fische sich begegnen.
- **Begleitfiguren:** Nicht fortpflanzungsfähige Wesen im Riff, etwa Türsteherfische, Putzfische, Garderobenfische und Seesterne.

### 3.1 Lebenszyklus eines Fisches

1.  Ein Clownfisch nimmt bis zu 2 Fische mit nach Hause. Ihre Lebensdauer beträgt derzeit 1 Jahr.
2.  Zu Hause kann er sie mit der freien Software aus dem Projekt-Repository anschauen und nutzen. Dort vermehren sie sich NICHT.
3.  Einen Fisch KANN er in einen teilnehmenden Club mitnehmen. Nur dort KANN sich der Fisch mit Fischen anderer Clownfische vermehren.
4.  Danach KANN er einen Fisch wieder mit nach Hause nehmen, wo er weiter tanzen und feiern kann.

### 3.2 Vermehrung, Blockchain und Verteilung

- Vermehrung MUSS in einem gemeinsamen, signierten Verzeichnis festgehalten werden, etwa einer Blockchain; die Form entscheidet der Chaos Computer Club. Für Berlin verwaltet sie die Clubcommission Berlin mit Unterstützung des Chaos Computer Clubs.
- Nur teilnehmende Clubs DÜRFEN Fische vermehren, und nur Fische dieses Regelwerks.
- Die Gesamtzahl der Fische MUSS begrenzt sein. Die Grenze legt der Chaos Computer Club fest.
- Fische MÜSSEN gleichmäßig auf alle Länder der Erde verteilt werden, mit gleichen Rechten für alle.

Das folgende Diagramm zeigt das Verzeichnis zwischen denen, die über es entscheiden und es verwalten, und den teilnehmenden Clubs (siehe auch Abschnitt 4.1).

```mermaid
flowchart TB
    subgraph V1["Entscheidung und Verwaltung"]
        A1["Chaos Computer Club: entscheidet die Form des Verzeichnisses und legt die Grenze der Gesamtzahl der Fische fest"]
        A2["Clubcommission Berlin: verwaltet es für Berlin, mit Unterstützung des Chaos Computer Clubs"]
        A3["Offen, bis der Chaos Computer Club zustimmt (Abschnitt 7)"]
    end
    subgraph V2["Verzeichnis: gemeinsam, signiert, etwa eine Blockchain"]
        B1["Hält die Vermehrung fest"]
        B2["„Vertrauen entzogen“ für 1 Jahr: gilt dem Fisch, nicht der Person"]
        B3["Kennt keine Personen"]
    end
    subgraph V3["Teilnehmender Club"]
        D1["Nur teilnehmende Clubs dürfen Fische vermehren, und nur Fische dieses Regelwerks"]
        D2["Ist Vertrauen verspielt, setzt der Club die Fische, die die Person gerade trägt, auf „Vertrauen entzogen“ (Abschnitt 4.1)"]
    end
    V1 --- V2 --- V3
```

### 3.3 Gestaltung des Riffs

| Ebene                                                      | Gestaltet                       |
|------------------------------------------------------------|---------------------------------|
| Land und Unterverwaltung (in Deutschland die Bundesländer) | Etikette                        |
| Clubkommission                                             | Clubkultur und Verhaltensregeln |
| Club                                                       | Aussehen der Begleitfiguren     |
| Club, Clubkommission und Land gemeinsam                    | Optik des Riffs                 |

Begleitfiguren und Seesterne vermehren sich NICHT. Hypothetisch könnte Anthropic eine eigene Begleitfigur beisteuern, etwa einen Krebs. Das setzt eine vorherige schriftliche Zustimmung von Anthropic voraus und ist derzeit nicht vereinbart.

## 4. Regelwerk

Jeder teilnehmende Club MUSS mindestens 9 Regeln haben und KANN eine 10. Regel festlegen. Jede Ebene legt ihre Regeln selbst fest. Eine Regel DARF NICHT einer Regel einer höheren Ebene widersprechen.

| Regeln        | Festgelegt von            | In Berlin             | Inhalt                                                                                                                  |
|---------------|---------------------------|-----------------------|-------------------------------------------------------------------------------------------------------------------------|
| 1–3           | Weltweit, für alle gleich | –                     | 1\. Es gibt Wasser. 2. Alle Clownfische helfen sich untereinander. 3. Alle Clownfische respektieren sich untereinander. |
| 4–6           | Region (geografisch-kulturell) | Stadt Berlin          | Offen, von der Stadt Berlin festzulegen                                                                                 |
| 7–9           | Clubkommission            | Clubcommission Berlin | Offen, von der Clubcommission Berlin festzulegen                                                                        |
| 10 (optional) | Club                      | Jeder Club selbst     | Schützt Gäste vor einer für sie falschen Veranstaltung                                                                  |

Regel 10 SOLL vorab sichtbar machen, was eine Veranstaltung ausmacht, zum Beispiel eine bestimmte geschlechtliche Ausrichtung oder bestimmte angebotene Praktiken, die nicht jeder Clownfisch für sich gutheißt. Sie MUSS vor dem Ticketkauf veröffentlicht sein. Sie dient der informierten Entscheidung, nicht dem Ausschluss.

Das folgende Schichtenmodell zeigt die Ebenen des Regelwerks von oben nach unten, darunter die Tür und den Clownfisch (Abschnitt 4.1).

```mermaid
flowchart TB
    subgraph S1["Weltweit, für alle gleich"]
        R1["Regeln 1–3: Es gibt Wasser. Alle Clownfische helfen sich untereinander. Alle Clownfische respektieren sich untereinander."]
    end
    subgraph S2["Region (geografisch-kulturell), in Berlin: Stadt Berlin"]
        R2["Regeln 4–6: offen, von der Stadt Berlin festzulegen"]
    end
    subgraph S3["Clubkommission, in Berlin: Clubcommission Berlin"]
        R3["Regeln 7–9: offen, von der Clubcommission Berlin festzulegen"]
    end
    subgraph S4["Club"]
        R4["Regel 10 (optional): schützt Gäste vor einer für sie falschen Veranstaltung"]
    end
    subgraph S5["Tür"]
        T1["Die Tür darf nicht übergangen werden. Sie behält das letzte Wort."]
        T2["Vertrauen sprechen der Club, die Bouncer und das Personal im Club aus."]
        T3["Offen: wie der Vertrauensvorschuss an der Tür sichtbar wird"]
    end
    subgraph S6["Clownfisch"]
        C1["Allgemeiner Vertrauensvorschuss für Clownfische, die sich auf die Regeln 1–3 einlassen"]
        C2["Höchstens 2 Fische. Fische sind Vertrauenskapital, kein Geld."]
    end
    S1 --> S2 --> S3 --> S4 --> S5 --> S6
```

### 4.1 Vertrauen

Heute setzen die Menschen an der Tür eines Clubs um, was sie für die Haltung von Veranstaltung, Club, Clubkommission und Stadt halten. love-bln-world will einen allgemeinen Vertrauensvorschuss erarbeiten: für Clownfische, die sich auf die Regeln 1–3 einlassen. Er soll Menschen, die nicht ins erwartete Bild passen, ein Stück Objektivität geben.

- Die Tür DARF NICHT übergangen werden. Sie behält das letzte Wort.
- Vertrauen sprechen der Club, die Bouncer und das Personal im Club aus.
- Fische sind Vertrauenskapital, kein Geld. Sie DÜRFEN NICHT gekauft, verkauft oder eingelöst werden.
- Vertrauen KANN verspielt werden. Dann setzt der Club die Fische, die die Person gerade trägt, im Verzeichnis für 1 Jahr auf „Vertrauen entzogen“. Danach KANN sie wieder teilnehmen und MUSS das Vertrauen selbst wieder erarbeiten, erbitten und anfragen.
- Die Sperre gilt dem Fisch, nicht der Person. Das Verzeichnis DARF NICHT Personen kennen. Die Sperre lässt sich darum umgehen; das wird zugunsten der Anonymität in Kauf genommen.
- Offen ist noch, wie der Vertrauensvorschuss an der Tür sichtbar wird.

## 5. Partner und Rollen

| Partner               | Rolle im Projekt            | Konkreter Beitrag                                                                                                             |
|-----------------------|-----------------------------|-------------------------------------------------------------------------------------------------------------------------------|
| Chaos Computer Club   | Software und Security       | Alleinige technische Umsetzung von Blockchain und Sicherheit, Begrenzung der Fischanzahl, Schutz der Clownfische vor Tracking |
| Anthropic             | KI-Umsetzung                | Partnerschaft angefragt, keine Zustimmung. Kein Sponsoring, keine Billigung, keine Zugehörigkeit.                             |
| Stadt Berlin          | Region (geografisch-kulturell), Regeln 4–6 | Unterstützung der Berliner Clubs, Festlegung der regionalen Regeln                                                            |
| Clubcommission Berlin | Clubkommission, Regeln 7–9  | Verankerung in der Berliner Clubkultur und deren Verhalten, Festlegung der Regeln 7–9                                         |
| Berliner Clubs        | Orte des Projekts, Regel 10 | Teilnahme, optionale eigene Regel 10                                                                                          |
| Raver weltweit        | Clownfische                 | Mitmachen, weitertragen, Feedback geben                                                                                       |

## 6. Initiatoren

Als Initiatoren stehen nur Beteiligte, die zugestimmt haben. Wer ablehnt, wird nicht mehr genannt.

| Initiator             | Status                           |
|-----------------------|----------------------------------|
| Steffen Lohbrandt     | Initiator                        |
| Thomas Weisheit       | Initiator                        |
| Clubcommission Berlin | Angefragt, Zustimmung ausstehend |
| Stadt Berlin          | Angefragt, Zustimmung ausstehend |
| Chaos Computer Club   | Angefragt, Zustimmung ausstehend |
| Anthropic             | Angefragt, keine Zustimmung      |
| FitzRoy, Berlin       | Supporter                        |
| Herold Vomeer         | Supporter, Kommunikationsberatung „Nightlife Berlin“ ([Statement](../supporters/herold-vomeer.md)) |
| Henry Dankert         | Supporter, Hardware (Advanced Senior Hardware Developer, Dipl.-Ing. Elektrotechnik, TU Dresden) |

Logos oder Markenzeichen von Beteiligten werden nur mit deren schriftlicher Zustimmung verwendet.

## 7. Sicherheit und Datenschutz

- Software für love-bln-world MUSS datensparsam sein. Clubbesuche DARF sie NICHT personenbezogen speichern oder tracken.
- Quellcode SOLL offen sein und vor dem Einsatz von unabhängiger Seite geprüft werden, bevorzugt mit dem Chaos Computer Club.
- KI-Funktionen SOLLEN keine Profile von Gästen bilden und DÜRFEN nur mit ausdrücklicher Zustimmung personenbezogene Daten verarbeiten.

Bedrohungsmodell, Datenkatalog, Kennungen, Prüfliste und offene Fragen zur Anonymität: [Anonymität](0001/anonymitaet.md).

Die technische Umsetzung von Blockchain und Sicherheit obliegt ausschließlich dem Chaos Computer Club, sofern er zustimmt. Bis dahin ist dieser Teil offen.

## 8. Nächste Schritte

1.  Anschreiben an die Partner versenden.
2.  Erstes gemeinsames Gespräch, gern als offener Termin in einem Berliner Club.
3.  Stadt Berlin und Clubcommission Berlin legen die Regeln 4–9 fest.
4.  Mit dem CCC ein Sicherheits- und Datenschutzkonzept erarbeiten.
5.  Pilot mit einigen Berliner Clubs, danach Öffnung für weitere geografisch-kulturelle Regionen weltweit.
