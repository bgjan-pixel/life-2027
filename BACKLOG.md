# Backlog life.2027

Bestandsaufnahme zu `2047875` auf main. Lokale Umsetzung vorgezogen. T74 und T75 bleiben Voraussetzungen für Kontotrennung und Cloud-Betrieb. Prüfstand in README.md. P0 blockiert Folgearbeiten, P1 betrifft Datenkorrektheit oder Kernabläufe, P2 Komfort und Ausbau. Schätzungen in Personentagen für eine Person inklusive lokaler Tests und Dokumentation, ohne Wartezeiten, Freigaben oder externe Prüfungen. Reihenfolge laut [Roadmap](ROADMAP.md).

| ID | Bereich und Ziel | Phase | Priorität | Aufwand | Voraussetzung | Stand |
|---|---|---|---|---|---|---|
| T735 | Kontobezogene Schlüssel | 7.3.5 | P0 | 3–6 | FK-Inventar | lokal geprüft, reale Abnahme offen |
| T74 | Isolation und Sync | 7.4 | P0 | 15–30 | T735 | lokale Profiltrennung umgesetzt, Altzuordnung und Sync offen |
| T75 | Sicherheit und Datenschutz | 7.5 | P0 | 5–10 | T74 | teilweise |
| F07 | Grafische Symbolauswahl | 8.1A | P1 | 2–4 | T75 | lokal geprüft |
| F01 | Aufgabenkategorien | 8.1A | P1 | 4–7 | F07, T74 | lokal, Löschung eingeschränkt |
| F02 | Mehrere Genres je Buch | 8.1A | P1 | 6–10 | T74, T75 | lokal und SQL isoliert geprüft |
| F05 | Fachvorlagen | 8.1A | P2 | 2–4 | F07 | lokal geprüft |
| F06 | Schulübersichten | 8.1B | P1 | 5–9 | T74, Fachmodell | lokal, Trends offen |
| F08 | Statistik und Zeiträume | 8.1C | P1 | 12–20 | F01, F02, F06 | Redesign integriert, Detailabnahme offen |
| F03 | Online-Buchsuche | 8.1D | P2 | 8–15 | F02, Anbieterprüfung | Live-Suche geprüft, Anbieterrechte vor Betrieb prüfen |
| F04 | Empfehlungen | 8.1E | P2 | 7–13 | F02, F03, Kandidatenrechte | lokale Wertung mit manuellem Abruf |
| UX01 | Auth-Formulare | 8.1F | P1 | 1–3 | Designregeln | Rahmen korrigiert und geprüft |
| UX02 | Design, Mobil und Browserabnahme | 8.1A–F | P1 | 5–9 | fortlaufend | Edge geprüft, Geräteabnahme offen |

## Technische Voraussetzungen und Abnahme

- **T735** – Feste IDs in `src/data` kollidieren bei kontoübergreifender Übernahme mit globalen Textschlüsseln in SQL 002. Für alle 20 Tabellen und 14 Beziehungen Primärschlüssel, eindeutige Indizes, Trigger und Löschregeln inventarisieren. Zusammengesetzte Schlüssel aus Eigentümer und ID bevorzugt prüfen, bestehende Paare (id, user_id) nutzen. Abnahme mit identischen lokalen IDs zweier Konten, intakten Verweisen, getrennten Updates und Löschungen, weiterhin abgewiesenen Fremdverweisen und unveränderten Bestandsdaten. Migrationsprobe und Wiederherstellung vor realer Ausführung.
- **T74** – Hooks wie `useTasks` speichern noch über appStorage. LocalStorageRepository hinter der asynchronen Schnittstelle ausbauen. Gastbestand, Konten, Backups, Zwischenspeicher und ausstehende Änderungen trennen. Nur nach Vorschau und Zustimmung übernehmen. Wechsel A → B → offline → A darf weder fremde Daten anzeigen noch verspätete Antworten übernehmen. Konflikte, Löschungen und erneute Übertragung ohne Duplikate testen.
- **T75** – RLS, minimale Rechte, Aufbewahrung, Löschung, Bildquellen, Speichergrenzen, Abhängigkeiten und CSP prüfen. Abnahme umfasst dokumentierte Datenflüsse, keine Geheimnisse in Client oder Logs und geprüfte Zugriffstrennung. Weitere Sicherheitsarbeiten laut Roadmap.
- Für jede Modelländerung neue SQL-Migration, sofern SQL betroffen ist. Ausgeführte Migrationen bleiben unverändert. Datenbanktypen, Domänentypen, Zod, lokale Schemaversion und Migrationen, Repository, Sync und JSON-Sicherung gemeinsam prüfen. Sicherung vor Konvertierung, Tests für Altbestand, leere und beschädigte Daten, Export/Import, Offline-Konflikte und RLS. Keine parallele Übergangsspeicherung.

## F07 · Habits und gemeinsame Icon-Auswahl

HabitForm zeigt Namen im Select. HabitIcon rendert neun statisch importierte Symbole mit Sparkles als Ersatz. Sport hat eine eigene Zuordnung.

**Abnahme** – Beim Anlegen und Bearbeiten zeigt ein gemeinsames Lucide-Raster die Auswahl in Habit-Farbe, mit deutscher Suche, Tooltips, sichtbarem Fokus, Tastatur- und Touchbedienung. Alte IDs bleiben lesbar. Nur geprüfte Einzelimporte, Bundle vergleichen. Für Kategorien, Sport, Fächer und später Ziele nutzbar. Keine Schemaänderung erwartet.

Optionale Gruppen – Sport & Fitness, Gesundheit, Ernährung, Schlaf, Schule & Lernen, Lesen, Produktivität, Persönliche Entwicklung, Achtsamkeit, Haushalt, Finanzen, Freizeit, Natur, Sonstiges.

Motivwünsche – Hantel, Herz, Wassertropfen, Mond, Sonne, Buch, Stift, Gehirn, Uhr, Kalender, Zielscheibe, Flamme, Stern, Pflanze, Tasse, Musiknote, Fahrrad, Laufsymbol, Computer, Checkmark.

## F01 · Aufgaben

TaskForm legt beim Speichern eine Kategorie per Name an. App.tsx vergibt UUID und feste Farbe. TasksPage filtert nach ID. TaskCategory enthält ID, Name und Farbe. SQL setzt beim Löschen nur category_id auf NULL.

**Abnahme** – Im offenen Formular Vorlagen suchen, auswählen oder eigene Kategorie anlegen, ohne Eingaben zu verlieren. Farbige Chips mit Icon auch im Filter. Name, Farbe und Symbol editierbar, Archivierung erhält Links. Vor Löschen Anzahl betroffener Aufgaben zeigen und Umhängen oder Entfernen der Zuordnung bestätigen. Keine Aufgabe löschen. Icon und Archivstatus ergänzen. Vorlagen erst bei Auswahl materialisieren, stabilen Vorlagenschlüssel pro Konto eindeutig halten und bewusst entfernte Vorlagen beim Sync nicht wieder anlegen. Bestehende Namen vor Zuordnung prüfen.

Vorlagen – Schule & Bildung, Arbeit, Haushalt, Sport & Fitness, Gesundheit, Ernährung, Finanzen, Freunde & Familie, Persönliches, Projekte, Termine, Einkaufen, Freizeit, Reisen, Sonstiges.

## F02 · Bibliothek

Book.genre, Zod und SQL genre text erlauben genau einen optionalen Freitext. ReadingPage filtert per Gleichheit und zeigt Genreanteile. Eine Liste allein reicht für Umbenennen und Archivieren nicht aus.

**Abnahme** – Suchbare farbige Mehrfachauswahl im Buchformular mit Sofortanlage, Bearbeiten, Archivieren und bestätigtem Entfernen ohne Buchverlust. Filter findet jede Zuordnung. Je Buch und Genre einmal zählen, Gesamtsumme nach eindeutigen Büchern. Präferenzen für F04 nutzbar.

Früherer Vorschlag für neue Tabellen `genres` und `book_genres` mit Eigentümer, eindeutiger Zuordnung, kontogebundenen Fremdschlüsseln und RLS. Lokal Genre-Stammdaten und genreIds. Pro Konto identische Altwerte einmal übernehmen, Freitext inklusive Kommas unverändert erhalten, leere Werte ohne Zuordnung belassen. Konflikte nicht still zusammenführen. Altfeld erst nach geprüftem Abgleich ausmustern.

Vorlagen – Fantasy, High Fantasy, Urban Fantasy, Romantasy, Science-Fiction, Romance, Dark Romance, Contemporary, Young Adult, New Adult, Thriller, Psychothriller, Krimi, Mystery, Horror, Historischer Roman, Abenteuer, Klassiker, Sachbuch, Biografie, Persönlichkeitsentwicklung, Psychologie, Philosophie, Geschichte, Wirtschaft & Finanzen, Wissenschaft, Dystopie, Manga, Graphic Novel, Sonstiges.

**Lokale Umsetzung** – Mehrfachwerte am Buch, Katalog und Archiv in ReadingData. Einzelwerte werden beim Lesen berücksichtigt und erst beim Bearbeiten in die Liste überführt. Migration 004 nutzt Arrays unter bestehender RLS. Konflikte bei parallelen Umbenennungen vor Sync klären.

## F05 · Schule

SchoolPage unterstützt freie Fächer, Kürzel, Farbe, Icon-Text, Lehrkraft, Noten oder Punkte, Ziele, Gewichtungsgruppen und Faktoren, Schuljahr, Halbjahr und Archiv. Subject reicht voraussichtlich aus.

**Abnahme** – Nur gewählte Vorlagen erzeugen Fächer. Farbe und passendes Symbol je Vorlage vorschlagen (z. B. Rechner, Blatt, Laborgefäß, Atom, Code, Globus, Säule, Hantel, Note, Palette), alle Felder änderbar. Bei gleichem Namen im selben Jahr und Halbjahr warnen. Bestehende IDs, Noten, Prüfungen, Lernzeiten und Stundenplan bleiben erhalten.

Schulformübergreifende Auswahl – Deutsch, Englisch, Französisch, Spanisch, Latein, Italienisch, Griechisch, Mathematik, Mathematik-Vertiefung, Physik, Chemie, Biologie, Informatik, Natur und Technik, Geschichte, Geographie, Politik und Gesellschaft, Sozialkunde, Wirtschaft und Recht, Wirtschaft, Psychologie, Pädagogik, Sozialwissenschaften, Kunst, Musik, Sport, Religion, Ethik, Philosophie, W-Seminar, P-Seminar, Weitere Seminarfächer.

## F06 · Schule und Hauptdashboard

SchoolPage hat Übersicht, Tagesplan, Schnellaktionen, Prüfungslisten, Timer und Hausaufgaben aus Tasks. Dashboard verlinkt bereits eine Schulkarte mit Durchschnitt, Anzahl, Lernzeit und nächsten Terminen. Risiko in Dashboard.tsx ab Zeile 138 – Fachmittel werden ohne Trennung der Skalen gemittelt.

**Abnahme** – Gemeinsame Berechnungen für beide Ansichten, keine zweite Hausaufgabentabelle. Kompakte hellblaue Hauptkarte zeigt nächste Prüfungen, offene Hausaufgaben, Überfälliges und Link. Schulstartseite ergänzt folgende Details.

- Prüfungen zeitlich sortiert mit Fach, Art, Datum, verfügbarer Uhrzeit, Thema, Resttagen und optional Lernstatus. Nahe Fristen hervorheben.
- Schulaufgaben aus source=school mit Fach, Titel, Termin, Priorität und Status einschließlich überfälliger Vorkommen. Änderungen erscheinen in beiden Ansichten einmal.
- Aktuelle und nächste Stunde mit Zeiten, Fach, Raum und Lehrkraft. A/B, Ferien, Ausfälle und Änderungen gemeinsam testen. Für datumsbezogene Ausnahmen prüfen, ob eine zusätzliche Datumsspalte nötig ist.
- Letzte Leistungen, Fachmittel, Trends und Zielabstand getrennt nach Skala. Lernzeit heute, diese Woche und je Fach. Direkt Fach, Prüfung, Aufgabe, Note und Lernzeit erfassen sowie Timer starten.

## F08 · Statistik

StatisticsPage und lib/statistics.ts bündeln bereits fünf Bereiche, Vergleichszeiträume und Filter von heute bis Jahr einschließlich Quartal und freier Grenzen. Fachseiten haben eigene Auswertungen. readingStatisticsForRange beschränkt Abschlüsse vorab auf das Referenzjahr und bezieht Genrewerte aus einer separaten Berechnung. Jahresübergreifende Filter zuerst mit Tests absichern.

**Abnahme** – Gemeinsame Kennzahlenkarten, dann Verlauf, dann optionale Details. Sichtbarer Zeitraum für alle zugehörigen Werte einschließlich neuer Gesamtauswahl. Jahresziele separat beschriften. Gemeinsame Diagrammcontainer, konsistente Tooltips, lesbare Achsen, ehrliche Skalen, Leerzustände und keine redundanten Diagramme. Zentrale Monats- und Jahresübersicht verlinkt kompakte Bereichswerte. Keine neue Tabelle für abgeleitete Werte.

| Bereich | Fachliche Abnahme und Regression |
|---|---|
| Habits | Quote, Erledigungen, Fortschritt, aktuelle und längste Serien, stärkste und schwächste Habits, Balken, Heatmap, Verlauf, Vergleich und Main-Radar. Start, Frequenzwechsel, Teilperioden, Zukunft und 100-%-Grenze testen. |
| Sport | Einheiten, aktive Tage, Gesamt- und mittlere Dauer, häufigste Arten, Verlauf, Verteilung, Kalender und Vergleich. Fehlende Dauer zählt als Einheit, nicht als gemessene Null. |
| Aufgaben | Offen, erledigt, überfällig, Quote, Kategorie, Priorität und Verlauf. Jedes reale Vorkommen einmal zählen. Historische Bestände nur bei ausreichender Datenlage. |
| Lesen | Bücher, Seiten, Jahresziel, mittlere Bewertung und Seitenzahl, Genres, Autoren, Monatsverlauf und Bewertungsverteilung. Nur belegte Fortschritte, keine erfundenen Lesetage. Mehrfachgenres und Jahreswechsel testen. |
| Schule | Fachmittel, Entwicklung pro Fach, Ziele, Lernzeitverlauf und Verteilung je Fach, kommende Prüfungen. Punkte und Noten getrennt ausweisen, keine Trendlinie zwischen verschiedenen Fächern. |

## F03 · Online-Buchsuche

BookForm und BookCard unterstützen manuelle Bücher, Cover-URL und optionale Angaben. Die Bibliothekssuche durchsucht den Bestand. Externe Suche und Ausgabenmodell fehlen.

**Abnahme** – Optional nach Titel, Autor, Kombination oder ISBN-10/13 auf Deutsch und Englisch suchen. Verzögerte Vorschläge, Abbruch alter Anfragen, Dublettenprüfung, Lade-, Leer-, Fehler- und Limitzustände. Responsive Karten mit Cover oder Ersatz, Titel, Autor, Jahr, Sprache, Seiten, Verlag, ISBN, Genre und Beschreibung soweit vorhanden. Hardcover, Taschenbuch und E-Book nach Ausgabe unterscheiden, nur bei belastbarer Werk-ID gruppieren. Auswahl füllt editierbare Felder. Manuelle Eingabe und gespeicherte Bücher bleiben offline nutzbar.

Austauschbarer Adapter mit einheitlichem Ergebnis, begrenztem Cache nach Nutzungsrechten, Quoten und Wartezeit bei 429. Anbieter, Werk- und Ausgaben-ID, ISBN, Format, Verlag, Jahr und Beschreibung optional ergänzen, soweit Speicherung erlaubt ist. Vor Doppelanlage warnen. Keine geheimen Schlüssel im Client. Nur Suchtext übertragen, keine Bibliothek, Kontokennung oder Notizen. Externe Coverabrufe können IP und Titelinteresse offenlegen.

### Anbieterentscheidung vor 8.1D

| Kandidat | Nutzen und Grenzen |
|---|---|
| [Google Books](https://developers.google.com/books/docs/v1/using) | Erster Prüfkandidat für DE/EN-Suche mit Banddaten und Bildern. API-Key serverseitig, Projektquote und Kosten verifizieren. [Bedingungen](https://developers.google.com/books/terms) schränken Gebühren für die App ein. Vor Speicherung, Export und Bildnutzung Rechte klären. |
| [Open Library](https://openlibrary.org/developers/api) | [Werk- und Ausgabensuche](https://openlibrary.org/dev/docs/api/search), Cover teils lückenhaft zu erwarten. Ohne Identifikation 1 Anfrage/s, für kleine interaktive Abfragen. Kein allgemeines Backend für hohen kommerziellen Verkehr. |
| [Deutsche Nationalbibliothek](https://www.dnb.de/SharedDocs/Downloads/DE/Professionell/Metadatendienste/linkedDataZugriff.pdf) | Ergänzung für deutsche Ausgaben und ISBN. Ältere Dokumentation nennt kostenfreien SRU-Zugang nach Freischaltung. Aktuelle Limits, Zugriff und Rechte prüfen. Englische Abdeckung und Cover nicht voraussetzen. |

Keine Produktionsentscheidung ohne Stichprobe mit denselben deutschen und englischen Titeln, ISBN, Übersetzungen und Formaten. Trefferquote, richtige Ausgabe, Feldvollständigkeit, Bildqualität, Latenz, Ausfälle, Quoten, Kosten, Datenschutz und Lizenz für Anzeige, Cache, Offline-Kopie und Weitergabe vergleichen. Bei unklaren Rechten manuelle Eingabe erhalten. Kein Vertrag ohne Freigabe.

## F04 · Empfehlungen

Status wishlist, read und abandoned, Bewertungen, Autoren und Sprache sind vorhanden. Kandidatenbeschaffung, Präferenzen, Feedback und Ranking fehlen.

**Abnahme** – Lokal oder im eigenen Backend nach Genre, Autorenhäufigkeit, Bewertung, Sprache, Interessen, Wunschliste und optional Textähnlichkeit gewichten. Vielfalt berücksichtigen, Abbruch nicht pauschal abwerten. Gelesenes und Ausgeblendetes ausschließen. Ohne Historie Genres und optional Autoren abfragen, allgemeine Vorschläge ehrlich kennzeichnen.

Responsive Coverreihen mit Titel, Autor, kurzer Begründung und Wunschlistenaktion für persönliche Tipps, gelesene Bücher, Lieblingsgenres und -autoren, Neues, ähnliche Bücher und belegte Folgebände. Interessant markieren, ausblenden, aktualisieren, Favoriten ändern und abschalten. Kontogebundene Präferenzen und Feedback je stabiler Kandidaten-ID mit RLS, Löschung und Export. Keine Übertragung persönlicher Lesehistorien, keine bezahlte KI. Mit festen Kandidaten Reihenfolge, Kaltstart und Kontowechsel testen.

## UX01 und UX02 · Querschnitt

- **UX01** – Bekannter Kontrastfehler bei Anzeigename, E-Mail, Passwort und Bestätigung. Registrierung, Login und Passwortabläufe in beiden Farbschemata mit sichtbaren Rändern, Fokus, Fehlern, Passwortanzeige, Tastatur und Smartphone abnehmen.
- **UX02** – Ab A Palette aus AGENTS.md und Akzente Schule #D4DDF0, Sport #D3E5D9, Habits #E0D3ED, Ziele #F0DFCC, Lesen #EDD6E1, Aufgaben #E5DFF0. Einheitliche Typografie, Karten, Abstände, Buttons, Felder, Icons, Lade- und Leerzustände. Hell/Dunkel, Kontrast, reduzierte Bewegung, Touchflächen, mobile Navigation, scrollbare Dialoge, Bildschirmtastatur, Safe Areas und dynamische Höhe prüfen. Kein Seitenüberlauf oder Diagrammbeschnitt. Browserprüfungen für kleine und große Ansichten, Auth, Navigation, Import und Kernformulare automatisieren. Performance und Bundle vor und nach Änderungen vergleichen.
- Je Implementierungsphase lint, lokale Tests, build inklusive tsc -b und git diff --check. Neue Tests in das explizite npm-Testskript aufnehmen. Reale Supabase-Prüfungen nur separat nach AGENTS.md. Offene Browserfälle aus README bleiben offen, manuelle Abnahme auf wesentliche Restfälle begrenzen.

## Erweiterungsauftrag · Abschnitte 1–9

Ergänzung zu F01–F08. Aufwand wie oben in Personentagen. Prüfungen und Einschränkungen in README.md.

| ID | Bereich und Abnahme | Priorität | Aufwand | Abhängigkeit | Abschnitt | Status |
|---|---|---|---|---|---|---|
| A1–A4 | Lesen · exklusive Sterngruppen, lokale Abschlussjahre, kompakte Verwaltung, getrennte Chips | P1 | 2–3 | F02 | 1 | lokal geprüft |
| A5 | Empfehlungen · Werk pro Abruf nur einmal, Sprachfilter und fachliche Gründe | P1 | 2–4 | F03/F04 | 1 | lokal geprüft, Qualität abhängig von Metadaten |
| A6–A8 | Aufgaben · Verwaltung im Dialog, alle Abschlüsse einzeln suchen und zurücknehmen, Schulansicht synchron | P1 | 2–4 | F01/F06 | 1 | lokal geprüft |
| A9–A10 | Sport · gemeinsamer Picker, Vorlagen, eigene Sportarten umordnen und sicher archivieren | P1 | 3–5 | F07 | 2 | lokal geprüft, Sync offen |
| A11 | Timer · vier Modi, Pausen ausschließen, Neustart und einmalige Speicherung | P1 | 3–5 | Schema 3 | 2 | lokal geprüft, Gerätesignale offen |
| B1–B2 | Modulregister und sortierbare Navigation · Ausblenden ohne Datenverlust, Dashboard und Einstellungen immer erreichbar | P0 | 5–9 | Kontozuordnung T74 | 3 | lokal umgesetzt, Geräteabnahme offen |
| C1–C2 | Ein Plus · Aufgabe, Training, Notiz direkt öffnen, bis vier Aktionen mit Tastatur und Fokusführung | P1 | 3–5 | B1, D1 | 4 | lokal umgesetzt, Geräteabnahme offen |
| D1–D6 | Notizen · Text, Checklisten, Suche, Farben, Pins, Archiv, Autosave und Wiederherstellung | P1 | 7–12 | B1, T74 | 4 | lokal umgesetzt, Geräteabnahme offen |
| B3–B4, E5 | Überspringbares Onboarding bei leerem lokalen Erststart, sortierbare Widgets, Größen und Favoriten | P2 | 7–12 | B1 | 5 | lokal umgesetzt, Geräteabnahme offen |
| H1–H2 | Sechs Farbthemen mit Hell/Dunkel/System und Kontrastprüfung | P2 | 3–6 | B1 | 5 | lokal umgesetzt, Geräteabnahme offen |
| E1–E4 | Suche, Kalender, Wochenplan und Rückblick aus aktiven Originaldaten ohne Dubletten | P1 | 12–20 | B1, D1 | 6 | lokal umgesetzt, Geräteabnahme offen |
| F1–F2 | Papierkorb und Rücknahme mit Referenzprüfung und Bestätigung vor endgültiger Löschung | P1 | 6–10 | T74 | 7 | lokal umgesetzt, Geräteabnahme offen |
| G1–G3 | Erinnerungen und Zentrale nur nach Zustimmung, aufgabenbezogener Fokus mit Timer | P2 | 7–12 | B1, A11 | 8 | lokal umgesetzt, Geräteabnahme offen |
| H3–H6 | Formulare, sichere mobile Ränder, Tastatur, Statistik und Leistung je Modul prüfen | P1 | 5–10 | B1 | 9 | lokale Browserprüfung, reale Geräte und Screenreader offen |
| I1–I2 | Eigene Lebensbereiche mit konfigurierbaren Vorlagen und persönlicher Sichtbarkeit | P2 | separat schätzen | B1, T74 | später | vorgemerkt |

## Nachprüfung · Lesen und Personalisierung

- 2026 mit zwei gültigen Daten im Browser bestätigt. Alte Datumsformate, fehlende Daten, die vergessene Jahresauswahl und die widersprüchliche statische Lesekarte sind bearbeitet. Die Ursache bei den persönlichen Büchern bleibt ohne deren Daten unbestätigt.
- Offen bleiben echte Bildschirmtastaturen, Safe Areas und Screenreader sowie Konflikte bei zeitgleichen Schreibzugriffen mehrerer Geräte. Die lokale Revisionsprüfung kann zeitversetzte Änderungen erkennen.
- SQL 006 vor produktiver Nutzung zusammen mit den Erweiterungen 004 und 005 prüfen. Reale Tests für Notizen und Navigation benötigen eine eigene Freigabe. Die vorherige RLS-Abnahme deckt die neue Tabelle nicht ab.

## Abschnitt 5

Dashboard, Favoriten, Design und Einrichtung lokal umgesetzt. Farbkontraste auf physischen Geräten und Drag-and-drop per Touch bleiben zur Geräteabnahme.

## Abschnitt 6

Kalender, Suche und Wochenplanung lokal integriert. Spätere Ergänzungen sind Serienausnahmen, Erinnerungen und ein Abgleich geplanter mit absolvierten Trainings.

## Abschnitt 7

Für weitere Datentypen sind eigene Abhängigkeitsregeln erforderlich. Kategorien und Fächer werden bei der Rückholung als Referenzen berücksichtigt. Für Schulnoten und Prüfungen müssen vor einer eigenständigen Wiederherstellung die wechselseitige Verknüpfung und mögliche Ersatznoten geprüft werden. Persönliche Ziele sind weiterhin zurückgestellt. Es gibt keine automatische Aufbewahrungsfrist. Profilgebundene Papierkorbdaten sind bei der späteren Kontotrennung mitzunehmen.

## Abschnitt 8

Offen bleiben Tests an echten Geräten mit Gerätesperre, Browserberechtigungen und Hintergrunddrosselung sowie ein späterer plattformspezifischer Zustelladapter. Keine externen Push-Dienste eingerichtet.

## Abschnitt 9

Erledigt sind die schrittweise Anzeige langer Listen, die gemeinsame Dialogsteuerung und Korrekturen für Notenverweise und Habit-Verläufe. Offen bleiben die vollständige Kontrastprüfung, echte Mobilgeräte mit Bildschirmtastatur, Screenreader und der Lasttest auf langsamer Hardware. Besonders die erste Anzeige von Aufgaben, Büchern und Statistiken dauert im großen Testbestand noch rund 0,9 Sekunden.

### Ergänzung zu Abschnitt 9 – Schule und Statistiken

Erledigt sind die vereinfachte Schulübersicht, responsive Kennzahlenkarten, Zeitraumsteuerung, fünf eigene Statistikrouten und die Unterscheidung von Singular und Plural in den Detailauswertungen. Beim Jahresleseziel besteht kein Korrekturauftrag. Die Regression prüft weiterhin zwei Abschlüsse und gleicht Dashboard, globale Statistik und Lesestatistik ab.

### Nachprüfung der Abschnitte 8 und 9

| ID | Bereich und Abnahmekriterium | Phase | Priorität | Aufwand | Voraussetzung | Stand |
|---|---|---|---|---|---|---|
| G4 | Serien, Verschiebung und Ruhezeit mit zwei Tabs prüfen, Fokus ohne Schule nach Neuladen fortsetzen und auswerten | 8 | P1 | 1–2 | G1–G3 | Edge mit simulierter Zustellung bestanden, reale Signale offen |
| H7 | Beschriftete, erreichbare Eingaben und Tastaturführung bei acht Breiten prüfen | 9 | P1 | 1–2 | H3–H6 | Lokale Feldprüfung bestanden, Geräte und Screenreader offen |
| H8 | Bei voller Speicherquote gültigen letzten Stand ohne Schreibzugriff und ohne fremde Profilbereiche herunterladen und wieder importieren | 9 | P1 | 1 | Schema 8 | Lokal und in Edge bei 375 und 1280 Pixeln bestanden |

Die automatische Feldprüfung umfasst 21 Abläufe einschließlich der Unterbereiche der Schule. Sie deckt nicht jede dynamische Kombination ab. Der gemeinsame Bestand älterer Tracker bleibt Gegenstand von T74. Beide Abschnitte bleiben in der Abnahme.

## UI/UX-Überarbeitung nach Abschnitt 9

| ID | Bereich und Abnahmekriterium | Phase | Priorität | Aufwand | Voraussetzung | Stand |
|---|---|---|---|---|---|---|
| U01 | Alle sechs Themen in Hell und Dunkel, lokale Schrift, drei Dichten, erkennbare Felder und Fokus | UI 1 | P1 | 3–5 | H7 | Edge und Kontraststichproben bestanden |
| U02 | Sidebar nach Neuladen erhalten, Seitenaktionen bündeln, Menüs per Tastatur, neun Einstellungsbereiche | UI 2 | P1 | 3–5 | U01 | Lokal geprüft, Touch und Screenreader offen |
| U03 | Monatsraster ab Montag, mobile Tagesdetails, Filter, KW, bearbeitbare Wochenlisten und Reflexionen | UI 3 | P1 | 4–6 | E1–E4 | Schaltjahr, Wechsel, Listen und Dateiwiederherstellung geprüft |
| U04 | Beide Stundenplanmodelle mit Referenzwoche und unveränderten Zuordnungen | UI 3 | P1 | 1–2 | U03 | Modellwechsel und Jahresgrenze bestanden |
| U05 | Acht Radarachsen, fünf Stufen, Serien und Heatmap im aktiven Theme, Statistikrouten und Leseziel erhalten | UI 4 | P1 | 2–3 | U01 | Edge und Screenshotstichproben bestanden |
| U06 | Kontextsensitive Leerzustände, kurze Übergänge und Menüpositionen bei acht Breiten prüfen | UI 5 | P2 | 2–3 | U02 | Lokal geprüft, weitere Zustände und reale Geräte offen |
| U07 | Geräteabnahme mit Tastatur, Safe Areas, Screenreader, reduzierter Bewegung und Leistung auf schwächerer Hardware | UI 6 | P1 | 2–4 | U01–U06 | offen |

135 lokale Tests, 15 funktionale Edge-Skripte, isolierte SQL-Prüfung und Einzelmessungen. Die Prüfung deckte unter anderem einen Überlauf der Serienkarten, zu große mobile Kopfbereiche und überlappende Radarwerte auf. Korrekturen und erneute Prüfung im selben Arbeitsabschnitt. Die Plattformgrenzen von G4 und H7 bleiben bestehen.

## T735 – aktualisierte Abnahme

Die Ausgangslage mit 20 Tabellen und 14 Beziehungen ist historisch. Jetzt 25 Tabellen, 20 Fach-FKs und 138 bestandene lokale Tests. Neuaufbau und Upgrade einschließlich gleicher IDs, Fremdzugriffen und Rollback isoliert bestanden. [Prüfprotokoll und Durchführung](supabase/PHASE_735.md).

| ID | Bereich und Ziel | Phase | Priorität | Aufwand | Voraussetzung | Stand |
|---|---|---|---|---|---|---|
| T735-DB | Inventar, Restore-Probe und fehlende Migrationen bis 010 | 7.3.5 | P0 | 1–2 | Freigabe, Sicherung | real offen |
| T735-ST | Privater Cover-Bucket und 011 | 7.3.5 | P0 | 1 | T735-DB, separate Freigabe | isoliert geprüft |
| T735-QA | Reale Benutzerisolation und Aufräumen | 7.3.5 | P0 | 1–2 | T735-ST, Testfreigabe | Harness vorbereitet |

Abnahme DB bei abgeglichenem Inventar, erhaltenen Beziehungen und nachgewiesener Rücksicherung. Storage bei wirksamen Typ-, Größen- und Pfadgrenzen, verweigertem Fremdzugriff und bestätigter Löschung. QA bei nachgewiesener Isolation aller Tabellen und Verweise, identischen lokalen IDs ohne Konflikte und vollständig wiederhergestellten Testkonten.

## Life Analytics · verbindlicher Anforderungskatalog

[Technische Spezifikation samt Teilanforderungen und Testmatrix](docs/PHASE_8_SPECIFICATION.md). Die IDs LA80–LA89 unterscheiden die neuen Pakete von bisherigen 8.x-Einträgen. Aufwand in Personentagen. Für die vollständigen Cloud-Pakete gelten T735 und T74 als Vorbedingungen. Für die ausdrücklich vorgezogene lokale UI gilt der neue Prüfstand unten. Die letzte Spalte ergänzt die vollständigen Kriterien der jeweiligen Spezifikation.

| ID | Bereich und Ziel | Phase | Priorität | Aufwand | Voraussetzung | Stand | Abnahme |
|---|---|---|---|---|---|---|---|
| LA80 | Jahresleseziel · ReadingPage und ModalLayer anpassen, Zielberechnung unverändert lassen | 8.0 | P1 | 2–4 | T74 für Sync | lokal umgesetzt | Historische Jahre, optionales Seitenziel, Abbrechen, Fokus und Speichern auf Mobilgerät prüfen |
| LA81 | Daily Score · Tagesplanung versionieren, Berechnung testen, Ring, Details und Verlauf anbinden | 8.1 | P1 | 10–17 | LA80 | lokal umgesetzt, Mehrgerät offen | 8/10 ergibt 80, kein Plan bleibt leer, nachträgliche Korrektur genau einmal, alte Tage bleiben stabil |
| LA82 | Universelle Tracker · Konfiguration und Zielhistorie, Eingaben, Verwaltung, Schlaf und Bildschirmzeit | 8.2 | P1 | 16–26 | LA81 | lokal umgesetzt, Cloud offen | Alle Vorlagen, Typen und Aggregationen, Nullwerte, Zeitwechsel und vollständiger Import-Rundlauf |
| LA83 | Modulquellen · Quellenadapter für Sport, Schule, Fokus, Lesen, Aufgaben und Habits | 8.3 | P1 | 8–14 | LA82 | lokale Quellen umgesetzt | Abgleich mit Originalen, keine Kopien, doppelte Zeiten oder erfundenen Seitenwerte |
| LA84 | Life Analytics · StatisticsPage um Zeiträume, Kennzahlen, Diagramme und Vergleiche erweitern | 8.4 | P1 | 11–19 | LA83, F08 | Zentrale lokal umgesetzt, Geräteabnahme offen | Lücken, Einheiten, Vergleichsbasis, Bedienung per Tastatur und Touch geprüft |
| LA85 | Dashboard · Board auf Instanzen migrieren, Bibliothek, Bearbeitungsmodus und Schnelleingabe ergänzen | 8.5 | P1 | 12–21 | LA84 | lokale Instanzen, Eingabe und Analyse-Widgets umgesetzt, Sync offen | Zwei Instanzen unabhängig, Layout nach Offline-Konflikt, Login und Restore erhalten |
| LA86 | Weekly Recap · Wochenaggregation, Ansicht, Archiv, Vergleich und Korrekturen | 8.6 | P1 | 9–16 | LA85 | Vorwoche, Ziele und Rekorde vorbereitet, Recap offen | Genau ein Rückblick je Woche, 590/7 gerundet 84, Version und Lesestatus nachvollziehbar |
| LA87 | Recap-Termine · Zeitplanung, In-App-Zustellung und vorhandene Kanäle verbinden | 8.7 | P1 | 6–11 | LA86 | geplant, gesperrt | Montag 08 Uhr, alternative Termine, Zeitwechsel, Ruhezeiten, Offline-Nachholung ohne Duplikate |
| LA88 | Teilen · Auswahl, Vorschau, lokale Bildausgabe und systemseitiges Teilen | 8.8 | P1 | 6–11 | LA87 | geplant, gesperrt | PNG 9:16 und 1:1, sensible Felder standardmäßig aus, Abbruch ohne Übertragung |
| LA89 | Gesamtabnahme · Navigation, Sicherheit, Datenkonsistenz, Zugriff, Performance und UX prüfen | 8.9 | P0 | 10–18 | LA88, UX01, UX02 | geplant, gesperrt | Gesamte Testmatrix dokumentiert, keine offenen kritischen Fehler, Gerätebefunde getrennt |

UX01 bei 1daefba erneut geprüft. fields.mjs meldet im lokalen Edge-Build über alle geprüften Ansichten 3184 Feldprüfungen ohne geometrischen Befund einschließlich Login, Registrierung, Passwort vergessen und Reset. Rahmenkontrast und reale Bildschirmtastaturen bleiben Teil der UX-Abnahme. Kein neuer reproduzierbarer Defekt.

## Lokale UI-Freigabe und ergänzende Abnahmekriterien

| ID | Bereich und Ziel | Phase | Priorität | Aufwand | Voraussetzung | Stand | Abnahme |
|---|---|---|---|---|---|---|---|
| LA85-R | Räumliches Raster im Board | 8.5 lokal | P1 | 4–7 | Profile und Layout | lokal geprüft | Pointer, Vorschau, Größen, Kollisionsfreiheit, Entwurf, Reload und Altlayout |
| UX03 | Gruppierte, personalisierte Sidebar | UI | P1 | 1–2 | Modulregister | lokal geprüft | Einklappen, Ausblenden, Reset und reaktivierte Module ohne Datenverlust |
| HAB01 | Historische Einträge und Mengen | UI | P1 | 3–5 | Frequenzhistorie und Profile | lokal geprüft | Stichtagsgrenzen, Mengen, Rücknahme, Archivzugriff, Serien und Backup |
| T74-H | Mengen, Rücknahmen und Instanzen auf mehreren Geräten | 7.4 | P0 | 3–6 | T735 und Kontozuordnung | offen | Zwei Konten und Geräte, Offline-Konflikte, keine doppelten Einträge oder verlorenen Mengen |

143 lokale Tests bestanden. Automatisierte Edge-Prüfungen mit Maus und simulierter Touch-Eingabe, keine physische Geräteabnahme. Offene UX02-Prüfungen und T74-H bleiben bestehen. Die Ergebnisse von LA85-R ersetzen keine vollständige Abnahme von LA85.

## Arbeitspaket B · Prüfergebnisse und Folgebedarf

[Abnahme](docs/ARBEITSPAKET_B.md). 156/156 lokale Prüfungen einschließlich 13 neuer Tests. Edge mit synthetischen Kontrolldaten für Score, Tracker, Offline-Bearbeitung, Schlaf, Bildschirmzeit und Mehrfachwidgets bestanden. Schema 8 → 9 einschließlich Sicherung und Trennung zweier synthetischer Profil-IDs geprüft. Reale Geräte und Konten bleiben offen.

| ID | Bereich und Ziel | Phase | Priorität | Aufwand | Voraussetzung | Stand | Abnahme |
|---|---|---|---|---|---|---|---|
| T74-B | Tracker und Planversionen synchronisieren | 7.4 | P0 | 6–12 | T735, T74-H | offen | RLS, Fremdverweise, Konflikte, Löschungen und wiederholte Offline-Aufträge mit zwei Konten und Geräten prüfen |
| T74-L | Sichere explizite Zuordnung von Altbeständen und verwaisten Verweisen | 7.4 | P0 | 3–6 | Schema 9 | offen | Vorschau, Bestätigung und Rücksicherung ohne automatisches Zusammenführen |
| LA86-B | Korrekturen und Zustellschlüssel | 8.6–8.7 | P1 | 3–5 | weekSummary, T74 | vorbereitet | Gleiche Woche neu berechnen, Archivrevision nachvollziehen, keine doppelte Benachrichtigung |

Schätzungen in Personentagen, als Teil der jeweiligen Gesamtaufgabe. Die Erfassung historischer Seiten und Scores ist auf belegbare Quelldaten begrenzt.

## Arbeitspaket C · lokale Abnahme

[Prüfergebnisse](docs/ARBEITSPAKET_C.md). 164 lokale Tests einschließlich acht neuer Fälle bestanden. Automatisierte Edge-Prüfungen mit synthetischen Daten für Vergleiche, Heatmap, Speichern, Offline-Nutzung und Dashboard-Varianten. Physische Geräte und Live-Konten stehen aus.

| ID | Bereich und Ziel | Phase | Priorität | Aufwand in Personentagen | Voraussetzung | Stand | Abnahme |
|---|---|---|---|---|---|---|---|
| LA84-C | Konfigurationen und Zeiträume | 8.4 | P1 | 4–7 | LA83 | lokal geprüft | Getrennte Einheiten, Vergleich ohne Division durch null, Lücken und Korrekturen, profilbezogener Restore |
| LA85-C | Dashboard-Verknüpfungen und Kopien | 8.5 | P1 | 2–4 | LA84-C, LA85-R | lokal geprüft | Vorlage ändern und löschen, Kopie und Messungen erhalten |
| T74-C | Analysen geräteübergreifend synchronisieren | 7.4 | P0 | 3–6 | T74-B, LA84-C | offen | Rechte, UUID-Verweise, Konflikte, gelöschte Vorlagen und Wiederherstellung auf zwei Geräten mit zwei Konten prüfen |
| LA89-C | Physische Abnahme von Diagrammen und Kalender | 8.9 | P1 | 1–3 | LA84-C | offen | Reale Touch-Bedienung, Screenreader, Rotation und lange Reihen auf Android und iOS prüfen |
| LA89-P | Leistung der Übersicht gegenüber 217ffee prüfen | 8.9 | P1 | 1–3 | LA84-C | offen | Mit identischer Laufzeitkonfiguration, Gerät und Datenbasis Navigation und Rendering getrennt messen. Die zentrale Browserprobe dauerte lokal 480 ms länger. Keine Grenzwerte erhöhen. |
