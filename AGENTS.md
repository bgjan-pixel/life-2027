# AGENTS.md — Anforderungen für life.2027

## Zweck

life.2027 ist eine persönliche Webapp zum Erfassen und Verfolgen eines gesamten
Jahres. Die App ist auf Deutsch, modern, ruhig und für Handy sowie Desktop
optimiert.

## Technische Grundlagen

- React, TypeScript und Vite
- Tailwind CSS
- Recharts für Diagramme
- Lucide Icons
- Git zur Versionsverwaltung
- Zunächst lokale Speicherung über einen austauschbaren Storage-Adapter
- Später Supabase für Login, Datenbank und Synchronisierung
- Später PWA-Unterstützung

## Arbeitsregeln

- BACKLOG.md vor der Planung lesen und bei neuen Funktionen, Fehlern,
  Designwünschen und Verbesserungen verbindlich pflegen. Stabile ID,
  Bereich, Beschreibung, Priorität, Aufwand, Abhängigkeiten, Abnahmekriterien,
  Phase und Status festhalten. Bei Abschluss Prüfergebnisse und offene Fälle
  dokumentieren und mit ROADMAP.md und README.md abgleichen.

- Ausschließlich innerhalb des Projektordners arbeiten.
- Keine persönlichen Nutzerdaten ungefragt überschreiben.
- Beispieldaten eindeutig als Beispiele kennzeichnen.
- Vor kostenpflichtigen Diensten oder weiterreichenden Berechtigungen fragen.
- Modular, wartbar und erweiterbar arbeiten.
- Wiederverwendbare Komponenten und klare Datentypen verwenden.
- Unnötige Abhängigkeiten vermeiden.
- Nach jeder Entwicklungsphase Build und Linter prüfen.
- Wichtige technische Entscheidungen in der README oder ROADMAP dokumentieren.

## Design

- Die zwölf Paletten in src/ui.css sind maßgeblich. Pastell-Lila bleibt Standard.
- Für neue Komponenten die semantischen Variablen verwenden. Individuelle Farben
  erhalten und auf Vollflächen mit iconInk kombinieren. Die lokale variable
  Plus Jakarta Sans und die drei Profildichten berücksichtigen.
- Abgerundete Karten, dezente Schatten, viel Freiraum
- Gute Lesbarkeit und moderne Typografie
- Keine grellen Farben oder Farbverläufe
- Desktop: seitliche Navigation
- Handy: kompakte untere Navigation und Menü für weitere Bereiche

## Navigation

Dashboard, Schule, Sport, Habits, Persönliche Ziele, Lesen, Aufgaben,
Statistiken und Einstellungen.

## Phase 1

Phase 1 umfasst:

1. React/TypeScript/Vite-Projekt
2. Tailwind CSS, Recharts und Lucide Icons
3. Pastell-Lila-Design
4. Responsive Navigation
5. Hauptdashboard
6. Jahresfortschritt
7. Habit-System mit individuellen Frequenzen
8. Dynamisches Radar-Diagramm
9. Lokale Datenspeicherung
10. Platzhalterseiten für spätere Bereiche

## Habit-System

Ein Habit besitzt Name, Icon, Farbe, Startdatum, Häufigkeitsverlauf, Main-Habit-
Status, Archivierungsstatus und Einträge. Unterstützte Häufigkeiten:

- Täglich
- Bestimmte Wochentage
- Individuelle Anzahl pro Woche
- Individuelle Anzahl pro Monat

Die Fortschrittsberechnung muss Startdatum, laufende Zeiträume, spätere
Häufigkeitsänderungen und zukünftige Zeiträume berücksichtigen. Zukünftige
Tage dürfen nicht als versäumt gezählt werden. Die Quote ist auf 100 % begrenzt.

## Datenspeicherung

Die Benutzeroberfläche darf nicht direkt auf `localStorage` zugreifen. Die
speichernde Schicht liegt in `src/lib/storage.ts` und kann später durch einen
Supabase-Adapter ersetzt werden. Bei bereits vorhandenen Daten darf kein
automatisches Überschreiben stattfinden.

## Spätere Bereiche

Persönliche Ziele und Einstellungen werden erst in späteren Phasen vollständig
implementiert. Sport, Aufgaben, Schultracker, Lesetracker und zentrale
Statistiken sind bereits umgesetzt.

## Aktueller Entwicklungsstand

Phase 7.1 ist technisch vollständig integriert:

- React Error Boundary
- Speicherfehleranzeige mit der aktuellen Speicherstatus-API
- GitHub Actions CI und Vercel-Konfiguration
- Relative Vite-Asset-Pfade
- Deutsche HTML-Metadaten und `viewport-fit=cover`

Phase 7.2 ist technisch umgesetzt:

- Zentrale Schema-Versionierung und Zod-Validierung
- Zentrale Migration-Registry für bisherige LocalStorage-Daten
- Sichere Sicherung vor Migration, Import und Zurücksetzen
- Vollständiger JSON-Export und validierter Import
- Einstellungsbereich „Daten und Speicher“
- Bewusst leere Daten werden nicht durch Beispiele ersetzt
- Beschädigte oder unbekannte Daten werden nicht automatisch überschrieben
- Asynchrone Repository-Schnittstelle als Vorbereitung auf Supabase

Phase 7.3 ist technisch umgesetzt:

- Zentraler typisierter Supabase-Client
- Öffentliche Publishable-Key-Konfiguration
- Supabase Auth für Registrierung, Login und Passwort-Reset
- Persistente Sitzungen und Hash-kompatible Auth-Callbacks
- Profile und Account-Einstellungen
- Versionierte Datenbankmigrationen und RLS
- Text-IDs für bestehende lokale IDs
- Korrekte Fremdschlüssel-Löschregeln und RLS bereits in Migration 2
- Vollständige lokale Datenstruktur einschließlich Lerntimer
- Keine automatische Übernahme lokaler Trackerdaten
- Reale Authentifizierung und Passwortwechsel mit Wiederherstellung von A
  durch den Betreiber bestätigt. Der frühere Anmeldefehler ist nicht mehr
  reproduzierbar, seine Ursache ungeklärt.
- 7.3.3 real bestanden mit 496 Prüfungen für 20 Tabellen und 14 Beziehungen
  sowie 40 Endkontrollen einschließlich beider wiederhergestellter Profile.
  Der Notentrigger greift teils vor RLS. Details stehen in README.md.

## Testregeln ab 7.3.1

- Nur `npm run test` für lokale Prüfungen und CI. Keine echten Konten in CI.
- Reale Tests nur ausdrücklich einzeln starten. `test:supabase-auth` prüft
  Anmeldungen, `test:supabase-rls` schreibt Testdaten und
  `test:supabase-password` ändert vorübergehend das Passwort von A.
- Nur bestätigte synthetische Konten ohne persönliche Daten verwenden.
  Vor Schreibtests die Konto-IDs unabhängig prüfen und lokal freigeben.
  Keine Secrets, Rohfehler oder Sitzungen protokollieren. Kein Service-Role-Key.
- Vorgehen und Wiederherstellung stehen in README.md. Die ROADMAP enthält
  alle offenen Befunde. RLS ersetzt kurzzeitig beide synthetischen
  Profile. Bei Abbruch ist die Wiederherstellung gefährdet. Keine parallele
  Nutzung.
- 7.3.4 ist für die lokale Entwicklung technisch abgeschlossen. Der mit Mocks reproduzierte Stillstand bei
  `checking` wurde behoben. 18 neue lokale Verhaltenstests ergänzen die Suite.
  Die Browser-Abnahme ist teilweise bestätigt. Keine Veröffentlichungsfreigabe.
  Offene Fälle aus README.md vor der Veröffentlichung gesammelt abnehmen.
- Prüfungen möglichst automatisieren. Manuelle Benutzertests auf wesentliche
  Abläufe und nicht zuverlässig automatisierbare Fälle begrenzen.
- Beim Kontowechsel bleiben lokale Trackerdaten im selben Browserprofil
  sichtbar. Ihre Trennung nach Konto ist Pflichtbestandteil von 7.4.
- Auth-Ereignisse synchron entgegennehmen und SDK-Aufrufe zeitversetzt
  starten. Sitzungswechsel müssen ältere Antworten entwerten.
  `profiles.display_name` ist maßgeblich. Auth-Metadaten dienen als Startwert.
  PKCE-Codes einmal verarbeiten und aus der URL entfernen. Nach einem Timeout
  den Stand erneut lesen, keine automatischen Schreibwiederholungen.
- Globale IDs (7.3.5) bleiben offen. Die lokale Umsetzung von 8.1 ist vorgezogen.
  Auth-Eingaben wurden lokal korrigiert. Prüfstand in README und BACKLOG. Der persönliche Jahresziel-Tracker bleibt zurückgestellt.
  Keine Synchronisierung, Capacitor-Integration oder Veröffentlichung vor
  Abschluss von 7.3. Lokale Tracker bleiben vom Konto unabhängig.

## Lokaler Stand nach Abschnitt 2

- Schema 3 mit gesicherter v2-Migration. SQL 004/005 nur lokal geprüft. Keine reale Ausführung ohne Freigabe.
- Termine aus taskRows für aktive und abgeschlossene Aufgaben sowie Hausaufgaben ableiten. Keine Kopien anlegen. Jahresziele nach lokalem Abschlussdatum auswerten.
- Für Symbolauswahlen IconPicker und iconInk verwenden. Timer aus Zeitstempeln rekonstruieren, Pausen ausschließen.
- Nächster Abschnitt ist die Modulregistrierung laut ROADMAP. Sichtbarkeit und Datenverfügbarkeit getrennt behandeln. Lokale Tracker sind weiterhin browsergebunden.

## Lokale Erweiterung nach Abschnitt 4

- Schema 4 akzeptiert ältere Sicherungen. Vor Migration oder Datenkorrektur den Originalbestand sichern. Nur gültige Abschlussdaten zählen. Im Dashboard und Lesetracker dieselbe Jahresberechnung verwenden.
- Neue Bereiche in src/lib/modules.ts registrieren. Die ID dient als Route. Ausblenden wirkt auf die Oberfläche. Abhängige Daten wie Hausaufgaben bleiben erhalten.
- Notizen, Navigation und Schnellaktionen über den aktuellen Profilbereich speichern. Keine Gastdaten automatisch zuordnen. Die älteren Tracker bleiben bis 7.4 gemeinsam. Export und Import auf die Profilgrenze prüfen.
- SQL 006 ist nur lokal geprüft. Keine Freigabe für Echtmigrationen oder Veröffentlichung. Isolierte Zusatzprüfungen unter .local-checks sind in README.md beschrieben.

## Abschnitt 5

Schema 5 speichert Layout und Design im Profil. Bei Erststart keine Beispiel-Habits anlegen. Modulwechsel dürfen die Widget-Reihenfolge nicht verändern.

## Abschnitt 6

Kalender und Suche leiten Einträge über project aus den aktiven Quellen ab. Nur eigene Termine und Wochenfelder im Profil speichern. Geplante Trainings erzeugen keine Sportaktivität.

## Abschnitt 7

Lokales Schema 7. Alle UI-Änderungen an Trackern über usePersonalSpace.field und Profiländerungen über update verarbeiten. Keine getrennten Speicher-Effekte ergänzen. Der Adapter schreibt den gesamten Übergang inklusive Papierkorb gemeinsam. Nur der aktive Profilbereich gehört in Export und Wiederherstellung. Unbekannte oder veraltete Zustände dürfen keine neuen Daten ersetzen. Kein automatischer Ablauf für gelöschte Einträge. Vor endgültigem Löschen ausdrücklich bestätigen.

Zusätzliche lokale Browserprüfungen stehen unter .local-checks. Vorher Produktionsbuild erstellen. Die isolierte SQL-Prüfung umfasst 001 bis 007. Keine realen Migrationen, keine Änderung der bisherigen Freigabegrenzen.

## Abschnitt 8

Lokales Schema 8 ergänzt profilbezogene Regeln, Zustellstände, Fokus und Sitzungen. Änderungen mit der Quelle zusammen speichern. Keine Berechtigungsabfrage ohne Benutzeraktion. Der vorhandene Lerntimer ist die einzige Zeitbasis. SQL 008 ausschließlich isoliert testen. Keine Freigabe zur Veröffentlichung.

## Abschnitt 9

Bei Änderungen an Formularen ModalLayer und bei langen Listen Batch wiederverwenden. Vor einer Freigabe den Produktionsbuild mit den isolierten Edge-Skripten in .local-checks prüfen. Die Leistungsmessung separat ohne parallele Browserläufe starten. Lokale SQL-Tests sind keine Freigabe für eine Live-Migration.

### Ergänzung zu Abschnitt 9 – Schule und Statistiken

Statistikrouten über die Modulregistrierung auflösen. Die globale Ansicht und alle fünf Bereichsansichten verwenden StatisticsPage. Bei Änderungen an Navigation und Auswertung zusätzlich .local-checks/statistics.mjs, journeys.mjs und goal.mjs gegen den lokalen Produktionsbuild prüfen. Die fünf Formularaktionen der Schule bleiben über Unterbereiche und konfigurierbare Schnellaktionen verfügbar.

### Nachprüfung der Abschnitte 8 und 9

Bei Änderungen an Erinnerungen alerts.mjs und delivery.mjs unter .local-checks ausführen. Die Terminvorschau hängt vom lokalen Kalendertag ab, die Zustellung von der aktuellen Uhrzeit. Bei Formularänderungen fields.mjs und quality.mjs prüfen. Bei Speicheränderungen backup.mjs und recovery.mjs ergänzend ausführen. Eine Dateirettung bei Schreibsperre muss rein lesend bleiben und die Profilgrenze beachten. Browserfenster mit mobilen Abmessungen separat von echten Gerätetests dokumentieren.

## UI/UX-Nachprüfung

- Gemeinsame Komponenten PageHeader, MoreActions, EmptyState und ModalLayer nutzen. Tägliche Aktionen direkt erreichbar lassen.
- Profilfelder calendarView, density, collapsed, timetableMode und weeks[Montag].goals bleiben optional. Freitext in goal erhalten. Den Stundenplan über alternating und schoolWeek auswerten. Beim Modellwechsel keine Zuordnungen umschreiben.
- Nach dem Build zusätzlich .local-checks/polish.mjs ausführen und die erzeugten PNGs in dist prüfen. Nur synthetische Daten verwenden. Screenshots bleiben lokal. performance.mjs allein starten.
- Physische Geräte und reale Screenreader stehen weiterhin aus. Die Sicherheitsgrenzen der Abschnitte 8 und 9 bleiben bestehen.

## Phase 7.3.5 – lokaler Prüfstand

[Verbindlicher Prüfablauf](supabase/PHASE_735.md). 001–008 unverändert lassen. Für Änderungen an Tabellen, Schlüsseln oder Policies sowohl verify.mjs als auch phase735.mjs unter .local-checks ausführen. Typen nur aus geprüftem isoliertem Katalog erzeugen. Einen passenden Profilnamen oder eine UUID nie als Nachweis für die Zuordnung gemeinsam gespeicherter Alttracker verwenden. Keine Vorschau an die UI oder einen automatischen Upload anschließen. Reale Migrationen, Bucket und Integrationstests benötigen gesonderte Freigaben. 7.4 bleibt gesperrt.

## Arbeitsfolge für Life Analytics

Zuerst T735 einschließlich realer Sicherheitsabnahme, dann T74 einschließlich lokaler Kontotrennung, erst danach LA80 bis LA89 laut [Spezifikation](docs/PHASE_8_SPECIFICATION.md). Vor jeder Implementierungsphase Stand, Wiederverwendung, Abhängigkeiten, Risiken, Datenmodell und Migrationen prüfen, konkreten Plan vorlegen und ausdrückliche Freigabe abwarten. Nach jeder Phase Tests, TypeScript, Lint, Build, Browser, Datenintegrität und Sicherheit prüfen, dokumentieren, in Git sichern und mit offenen Fällen berichten. Danach auf die nächste Freigabe warten. Reale Eingriffe und Veröffentlichungen brauchen separate Zustimmung. Keine kostenpflichtigen Dienste oder Monetarisierung. Bestehende Funktionen erhalten. Keine zweiten Dashboard-, Statistik-, Timer- oder Benachrichtigungssysteme.

## Vorgezogene UI-Freigabe

Die lokale Umsetzung von LA80, dem räumlichen Teil von LA85, Navigation und Habit-Nachträgen ist freigegeben. Keine pauschale Freigabe für weitere Phasen. Positionsdaten über Card.grid und Instanzschlüssel verwalten. Layoutentwürfe erst bei Speichern übernehmen. Habit-Korrekturen mit recordDay im aktiven Profil speichern. corrected liefert eine reine Ansicht für Anzeige und Auswertungen. Abgeleitete amounts niemals in die gemeinsamen Alttracker schreiben. Vor einer Cloud-Übernahme müssen Mengen und Rücknahmen fachlich migriert sein. Für Dashboard-Änderungen zusätzlich .local-checks/spatial.mjs und board.mjs nach dem Build ausführen. Den Build während der Browserproben unverändert lassen.

## Arbeitspaket B · lokales Schema 9

[Technischer Stand](docs/ARBEITSPAKET_B.md). Die Freigabe umfasst lokale Tracker und die hierfür notwendige Trennung der Quellen. Frühere Hinweise zu gemeinsam genutzten Trackern beschreiben Schema 8. Bestehende Quellen bleiben unzugeordnet im Gastbereich. Über loadData(owner) und commitProfile arbeiten. Interne sources nie direkt an UI, Cloud oder Export geben. Bei Änderungen am Speicher Gast, zwei Konten, Export, Notfallkopie, Import und Reset testen. Historische Pläne über preservePlan sichern. Tages- und Wochenwerte mit dailyScore und weekSummary ableiten. Keine automatische Zuordnung oder Übertragung. Vor jeder Freigabe zusätzlich .local-checks/trackers.mjs gegen den Produktionsbuild prüfen. Reale Datenbank, RLS, Sync, Push-Benachrichtigungen und Veröffentlichung bleiben gesonderte Schritte.

## Arbeitspaket C · Schema 10

Die Route statistics und die fünf Fachrouten verwenden weiterhin StatisticsPage. Die sichtbare zentrale Bezeichnung lautet Life Analytics. Für Reihen und Ziele series und summarize aus metrics verwenden, für Zeiträume resolve aus analytics. Trends wird auch in MetricViews verwendet. Keine berechneten Messwerte im Profil speichern. Der Cache setzt unveränderliche Profil- und Quelldaten voraus.

Card.linked verweist auf eine gespeicherte Analyse des aktiven Profils. Card.snapshot enthält ausschließlich die eigenständige Konfiguration. Beim Entfernen der Vorlage nur verknüpfte Instanzen mit entfernen. Vor Cloud-Übernahme müssen das Modell, Rechte und Konflikte für beide Fälle geklärt sein.

Bei Änderungen zusätzlich .local-checks/analytics.mjs und separat .local-checks/analytics-load.mjs auf dem Produktionsbuild prüfen. Profilgebundene Wiederherstellung und Abwärtskompatibilität der Importe bis Version 9 erhalten.
