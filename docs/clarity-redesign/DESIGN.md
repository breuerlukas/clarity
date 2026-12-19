# Clarity Redesign: Anweisungen für Claude Code

Ziel: Das Frontend von Clarity soll exakt so aussehen wie die sieben Referenzseiten im Ordner `referenz/`. Es ändert sich nur die Darstellung. Datenquellen, API Aufrufe, Routen und Logik bleiben unverändert.

## So gehst du vor

1. Öffne jede Datei in `referenz/` im Browser und lies ihren Quelltext. Alle Maße, Farben und Abstände stehen dort als Inline Styles und sind verbindlich.
2. Lies die bestehende Struktur des Frontends (Routen unter `/s/home/...`, Layout, Komponenten, Theme) und ordne jede Referenzseite ihrer Route zu.
3. Lege zuerst die Design Tokens und die gemeinsamen Bausteine an (Sidebar, Seitenkopf, Karte, Kennzahlenzeile, Listenzeile, Balken, Linienchart, Umschalter, Buttons).
4. Baue dann Seite für Seite um, in dieser Reihenfolge: Überblick, Transaktionen, Fixkosten, Statistik, Depot, Sparziele, Konten.
5. Die Zahlen in den Referenzdateien sind Demodaten. Binde überall die echten Daten der App an. Zeigt die Referenz einen Wert, den die App nicht liefert, lass ihn weg und erfinde nichts.
6. Vergleiche am Ende jede Seite bei 1440 px Breite neben der Referenz und gleiche Abweichungen aus.

| Referenz | Route |
|---|---|
| `Main.html` | `/s/home` (Überblick) |
| `Transaktionen.html` | `/s/home/transactions` |
| `Fixkosten.html` | `/s/home/subscriptions` |
| `Sparziele.html` | `/s/home/goals` |
| `Depot.html` | `/s/home/investments` |
| `Statistik.html` | `/s/home/statistics` (Tabs über `?tab=`) |
| `Konten.html` | `/s/home/accounts` |

## Design Tokens

Schrift: Manrope (400, 500, 600, 700, 800). Zahlen immer mit `font-variant-numeric: tabular-nums` und `letter-spacing: -0.01em`.

| Token | Wert | Einsatz |
|---|---|---|
| bg | `#0B0D10` | Seitenhintergrund, Text auf grünen Buttons |
| sidebar | `#0F1216` | Sidebar, Rand rechts `#1E232B` |
| surface | `#13171C` | Karten, sekundäre Buttons |
| border | `#20262E` | Kartenrand |
| border-control | `#262D36` | Rand von Buttons und Feldern |
| divider | `#1E242C` | Trennlinien in Karten, Gitterlinien |
| track | `#222831` | Hintergrund von Balken |
| active | `#232932` | aktiver Eintrag in Umschaltern |
| text | `#F2F4F7` | Haupttext |
| muted | `#98A2AE` | Labels, Nebentext |
| faint | `#7D8794` | Achsen, Gruppentitel |
| green | `#5CCB8F` | Akzent, positiv, Hauptbutton |
| green-tint | `#15281F` / `#14231C` | Chip Hintergrund / aktiver Sidebar Eintrag |
| blue | `#8FA8FF` | Ausgaben, Sparen, zweite Datenreihe |
| orange | `#FFB86B` | Warnung, Fristen |
| red-soft | `#FF9F7A` | negativ, überzogen, Zahlung fehlt |
| violet | `#B9A6FF` | dritte Datenreihe |
| warn-surface | `#1A1712`, Rand `#3A2E1C`, Text `#FFD9A8` | Hinweiszeile |

Weitere Kategoriefarben: `#E7C873`, `#6FB7D9`, `#C7CED6`.

Radien: Karte 22 px, Kennzahlkachel 18 px, Hinweiszeile 14 px, Button und Feld 12 px, Button in Karte 10 px, Chip 999 px.

Abstände: Seite `padding: 24px 32px 40px`, Inhalt `max-width: 1120px` und zentriert, 16 px zwischen allen Blöcken und Karten, Karteninnenabstand `20px 22px` (große Karten `22px 24px`).

Schriftgrößen: Seitentitel 26/800 mit `letter-spacing: -0.03em`. Kartentitel 15/700. Hauptzahl 52/800 mit `-0.045em`. Zweitzahl 36, 30 oder 26/800. Kennzahl in der Zeile 22/800. Listenzeile 14/700, Nebentext 12 in muted. Gruppentitel 11/700 in Großbuchstaben mit `0.06em`.

## Feste Regeln

- Dark Mode und Sidebar bleiben. Das Logo bleibt das bisherige (grünes Quadrat mit drei Linien).
- Keine grünen Flächen. Grün gibt es nur als Akzent: Hauptbutton, Chips, Balken, Linien, positive Zahlen, Strich in der Sidebar.
- Keine Boxen in Boxen. In einer Karte wird nur mit Trennlinien und Abstand gegliedert. Ausnahmen sind echte Bedienelemente.
- Einheitliche Höhen: alles in der Kopfzeile 44 px (Buttons, Icon Buttons, Umschalter, Suchfeld, Auswahlfeld, jeweils `box-sizing: border-box`), Buttons in Karten 36 px.
- Karten in einer Reihe sind gleich hoch (`align-items: stretch`). Fußzeilen mit Buttons sitzen per `margin-top: auto` unten. Paare werden so gewählt, dass keine Karte leer gestreckt wird.
- Inhalte sind vertikal mittig: Kennzahlzeilen und Listenzeilen mit `align-items: center`.
- Listen haben feste Spalten. Beträge stehen rechtsbündig in einer festen Breite (100 px), Kategorie Labels in einer festen Breite davor (130 px), damit nichts versetzt ist.
- Liniencharts haben unter der Linie einen Verlauf nach unten: Linienfarbe mit 32 % Deckkraft oben bis 0 % unten. Linie 2,5 px, runde Ecken. Balken in der Statistik laufen von voller Farbe oben auf 35 % unten aus.
- Kompakt und auf einen Blick: keine Erklärsätze, kurze Labels, pro Karte eine Aussage.
- Responsiv: Reihen sind `flex-wrap` mit Basisbreiten wie in der Referenz. Die Sidebar rutscht auf schmalen Bildschirmen über den Inhalt.

## Bausteine

**Sidebar** (240 px): Logo mit „Clarity“ und Bereich, Gruppen „Finanzen“ und „Banken“ als 11 px Großbuchstaben. Eintrag 14/600 in muted mit 18 px Icon. Aktiv: Hintergrund `#14231C`, Text weiß, Icon grün, dazu ein 3 px breiter grüner Strich am linken Rand der Sidebar (rechts abgerundet). Unten Nutzer mit Avatar hinter einer Trennlinie, ohne Box.

**Seitenkopf**: Titel links, Aktionen rechts. Hauptaktion grün gefüllt mit dunklem Text (800), Nebenaktionen als surface Button mit Rand.

**Karte**: surface, 1 px border, Radius 22. Kopf: Titel links, rechts optional Nebentext 12 px in muted oder Link in grün.

**Kennzahlenzeile**: gleich breite Kacheln (Radius 18, Mindesthöhe 62), Label links 13/600 in muted, Wert rechts 22/800.

**Hinweiszeile**: eine Zeile mit Icon, Text und Frist rechts in warn-surface. Nur für Dinge, die ein Handeln brauchen.

**Umschalter**: Container surface mit Rand und 3 px Innenabstand, Einträge 36 px hoch, aktiver Eintrag `#232932`.

**Chip**: 13/800 grün auf `#15281F`, `padding: 6px 11px`, steht neben einer großen Zahl.

**Fortschrittsbalken**: 6 bis 8 px hoch, track als Hintergrund. In den Budgets zeigt ein 2 px breiter weißer Strich die Position „heute“.

## Seiten

**Überblick** (`Main.html`)
1. Kopf mit Datum, Titel, rechts Vermögen als kleine Zahl und Aktualisieren.
2. Hinweiszeile (z. B. Kündigungsfrist).
3. Zwei gleich große Karten: „Frei bis zum Gehalt“ (Zahl, Chip mit Betrag pro Tag, Balken mit Strich „heute“, darunter Kontostand, Fixkosten bis dahin, Für Sparziele) und „Depot“ (Wert, Chip mit Gewinn, Verlauf, darunter die Positionen mit Prozent). Das Depot ist hier bewusst gleichwertig.
4. Konten mit Verlauf (2/3) neben „Demnächst fällig“ (1/3).
5. Letzte Transaktionen (2/3) neben Budgets (1/3).
6. Sparziele als drei kleine Karten.

**Transaktionen** (`Transaktionen.html`)
- Kopf: Titel, Monatswechsler, CSV als Icon Button, Barbuchung als unauffälliger Nebenbutton, „Beleg scannen“ als Hauptbutton. Die Barbuchung öffnet weiterhin den bestehenden Dialog.
- Links (2/3): Suche und Kategoriefilter frei über der Liste, darunter eine Karte mit der Liste nach Tagen. Tageskopf mit Tagessumme rechts. Zeile: Icon 34 px, Name, Kategorie, Betrag. Umbuchungen gedimmt und zu einer Zeile zusammengefasst.
- Rechts (1/3): eine Karte „Ausgaben im Monat“ mit Summe, Eingängen und variablem Anteil, darunter die Kategorien mit Farbe, Anteil, Betrag und dünnem Balken. Darunter „Offener Beleg“ als kleine Karte mit „Zuordnen“.

**Fixkosten** (`Fixkosten.html`)
- Kennzahlenzeile: Pro Monat, Pro Jahr, Nächste 30 Tage.
- Eine Karte „Als Nächstes fällig“ mit vier Spalten, getrennt durch senkrechte Linien. Der nächste Termin hat ein grünes Datum.
- Gruppen als Karten in zwei Spalten. Zeile: Name mit optionalem Badge (teurer, Zahlung fehlt, Beendet), Rhythmus und nächster Termin, Betrag und Jahresbetrag.

**Statistik** (`Statistik.html`)
- Kopf mit Zeitraum Umschalter. Darunter Tabs Überblick, Kategorien, Empfänger (wie bisher über `?tab=`).
- Überblick: vier Kennzahlen, dann Balken „Ein und Ausgaben pro Monat“ mit Überschuss unter jedem Monat neben dem Kontostand Verlauf. Der laufende Monat ist blasser.
- Kategorien: zwei gleich hohe Karten nebeneinander. Links die Liste: Titel mit Gesamtsumme, gestapelter Balken, darunter einspaltig alle Kategorien als 40 px hohe Zeilen (Farbpunkt, Name, Prozent, Betrag in festen Spalten). Die gewählte Zeile ist getönt (`#14231C`) mit grünem Strich links, ein Klick wählt die Kategorie. Rechts das Detail der gewählten Kategorie: Name mit Farbpunkt, Summe 44 px, Chip mit Anteil, eine Zeile mit Ø pro Monat, Zahlungen und höchstem Monat zwischen zwei Trennlinien, dann die Monatsbalken, die die restliche Höhe füllen (`flex: 1`, gestrichelte Linie für den Schnitt), unten die Empfänger der Kategorie.
- Empfänger: Kennzahlenzeile (größter Empfänger, häufigster Empfänger, größte Einzelausgabe), darunter zwei gleich hohe Karten mit identischem Zeilenraster (56 px, Rang, Name mit Nebenzeile, Mittelspalte, Betrag 104 px rechtsbündig). „Top Empfänger“ zeigt in der Nebenzeile Anzahl und Schnitt und in der Mittelspalte einen kurzen Balken (120 px) statt eines Balkens über die volle Breite. „Größte Ausgaben“ zeigt das Datum in der Nebenzeile und die Kategorie mit Farbpunkt in der Mittelspalte.
- Vorschau der Tabs in der Referenz: `Statistik.html#K` und `Statistik.html#E`.

**Depot** (`Depot.html`)
- Große Karte: Gesamtwert 52 px, Chip mit Gewinn, Zeitraum Umschalter, Verlauf über die volle Breite mit Verlauf nach unten, gestrichelte Linie für das Eingezahlte, Legende darunter.
- Eine Karte pro Position: Name, Stück und Kurs, Gewichtung als Chip, Mini Verlauf (grün bei Gewinn, `#FF9F7A` bei Verlust), Wert und Gewinn.
- Schmale Zeile: Aufteilung als gestapelter Balken mit Legende, rechts der Sparplan mit nächster Rate.

**Sparziele** (`Sparziele.html`)
- Kennzahlenzeile: Gespart, Auf dem Girokonto reserviert, Pro Monat nötig.
- Eine Karte pro Ziel, alle gleichwertig: Name, Zieldatum, Stand von Ziel, Prozent, Balken, kurze Notiz und Button „Zurücklegen“. Ziele, die einem Konto folgen, zeigen „automatisch“ statt des Buttons.

**Konten** (`Konten.html`)
- Kennzahlenzeile: Alltag, Sparen, Gesamt.
- Eine Karte pro Bank und eine für Bargeld, in einer Reihe. Zeile: Kontoname, IBAN gekürzt, Kontoart als farbiges Wort mit Pfeil (Alltag grün, Sparen blau), Saldo. Status oben rechts (Zugriff bis, läuft ab in orange). Aktionen unten rechts.

## Abnahme

- Keine grüne Fläche außer Hauptbuttons.
- Alle Elemente der Kopfzeile sind 44 px hoch.
- Karten in einer Reihe enden auf gleicher Höhe.
- Beträge stehen in jeder Liste exakt untereinander.
- Jede Linie hat den Verlauf nach unten.
- Aktiver Sidebar Eintrag hat den grünen Strich links.
