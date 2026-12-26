# ROADMAP

## Phase 1 — Basis und Habits

Status: umgesetzt

- React, TypeScript und Vite
- Tailwind CSS, Recharts und Lucide Icons
- Pastell-Lila-Design
- Desktop- und Handy-Navigation
- Hauptdashboard
- Jahresfortschritt 2027
- Habit-CRUD, Archivierung und Löschen
- Individuelle Frequenzen und nachträgliche Einträge
- Dynamisches Radar-Diagramm
- Lokale dauerhafte Speicherung
- Platzhalterseiten für die übrigen Bereiche

## Phase 2 — Aufgaben

Status: umgesetzt

- Einmalige und wiederkehrende Aufgaben
- Tägliche, wöchentliche, zwei-/dreiwöchentliche, monatliche und jährliche
  Wiederholungen
- Benutzerdefinierte Intervalle in Tagen, Wochen oder Monaten
- Fälligkeitsdatum, optional Uhrzeit, Priorität und Kategorien
- Erstellen, Bearbeiten, Löschen und Abhaken
- Separates Historienmodell für erledigte Wiederholungen
- Ansichten für Heute, Anstehend, Überfällig, Alle, Wiederkehrend, Erledigt
  und Kalender
- Filter nach Kategorie, Priorität und Zeitraum
- Aufgabenübersicht und Schnellzugriff auf dem Dashboard
- Dauerhafte lokale Speicherung
- Tests für Wiederholungslogik und Monatswechsel

## Phase 3 — Sport und Aktivitätstracker

Status: umgesetzt

- Sechs Standard-Sportarten mit Pastellfarben
- Eigene Sportarten mit individuellen Farben und Icons
- Sporteinheiten mit Datum, optionaler Dauer und Notizen
- Mehrere Einheiten am selben Tag
- Bearbeiten, Löschen und nachträgliches Erfassen
- Gesamtzahl und erfasste Sportstunden
- Einheiten je Sportart
- Ringdiagramm und Monatsbalkendiagramm
- Wochen-, Monats- und Jahresansicht
- Monatskalender mit mehreren Einheiten pro Tag
- Direktes Hinzufügen über den Kalender
- Liste zuletzt absolvierter Einheiten
- Sportübersicht auf dem Hauptdashboard
- Dauerhafte lokale Speicherung
- Tests für Datumsfilter, Statistiken und Monatswechsel

## Phase 4 — Schultracker

Status: umgesetzt

- Schulübersicht und zentrale Schulnavigation
- Individuelle Fächer mit Farben, Icons, Lehrkraft und Notenzielen
- Schulnoten 1–6 und Oberstufenpunkte 0–15
- Gewichtete Durchschnitte, Leistungsarten und prozentuale Gruppen
- Halbjahres- und Schuljahresfilter
- Notenziele und Statusanzeigen
- Notenentwicklung als Liniendiagramm
- Prüfungskalender und chronologische Prüfungsliste
- Hausaufgaben über die gemeinsame Aufgabenquelle
- Manuelle Lernzeit und persistenter Start-/Pause-/Stopp-Timer
- A-/B-Wochenstundenplan mit individuellen Unterrichtszeiten
- Manuelle Ferien- und schulfreie Tage
- Schulkarte auf dem Hauptdashboard
- Tests für Notensysteme, Gewichtung, Ziele, Lernzeit, Stundenplan und Ferien

## Phase 5 — Lesetracker und persönliche Bibliothek

Status: umgesetzt

- Persönliche Bibliothek mit allen Lesestatus
- Buchcover per URL oder lokalem Upload
- Fortschritt, Schnellaktionen und korrigierbare Historie
- Individuelles Jahresleseziel für Bücher und Seiten
- Listen- und Rasteransicht
- Suche, Sortierung und Filter
- Bewertungen, Rezensionen, Zitate und Erkenntnisse
- Wochen-, Monats- und Jahresstatistiken
- Ring- und Balkendiagramme für Lesestatistiken
- Lesekarte auf dem Hauptdashboard
- Dauerhafte lokale Speicherung
- Tests für Fortschritt, Ziele, Korrekturen und Statistiken

## Phase 6 — Übergreifende Statistiken und Jahresauswertung

Status: umgesetzt

- Zentraler Statistikbereich für Habits, Aufgaben, Sport, Schule und Lesen
- Zeiträume Heute, Woche, Monat, Quartal, Jahr und eigener Zeitraum
- Navigation zwischen vergangenen und zukünftigen Zeiträumen
- Habit-Erfüllung, historische Frequenzen und Aktivitäts-Heatmap
- Aufgaben-, Sport-, Schul- und Lesestatistiken
- Vergleich mit dem vorherigen vergleichbaren Zeitraum
- Automatischer Monats- und Jahresrückblick
- Lazy Loading der Recharts-Seiten
- Tests für Zeiträume, Heatmap, Habit-Frequenzen und Aufgabenstatistiken

Der erweiterte Jahresziel-Tracker mit Hauptzielen, Unterzielen und
Handlungsschritten bleibt ausdrücklich zurückgestellt.

## Phase 7.1 — Technische Stabilisierung und GitHub

Status: technisch umgesetzt; GitHub- und Vercel-Einrichtung bleibt manuell

- Technische Stabilisierung des bestehenden Projektstands
- Versionsverwaltung und Hauptbranch `main`
- Build-, Lint- und Testvorbereitung
- GitHub-Actions- und Vercel-Vorbereitung
- React Error Boundary und verständliche Fehlerseite
- Speicherfehleranzeige auf Basis der Phase-7.2-Status-API
- Relative Vite-Asset-Pfade und native-taugliche HTML-Metadaten
- Keine Veröffentlichung ohne ausdrückliche Zustimmung

## Phase 7.2 — Datenspeicherung, Backup und Migration

Status: technisch umgesetzt; manuelle Prüfung der Einstellungsseite offen

- Zentrale Schema-Versionierung und Zod-Runtime-Validierung
- Validierung aller Trackerdaten einschließlich verschachtelter Historien
- Unterscheidung zwischen fehlenden, leeren, beschädigten und unbekannten Daten
- Zentrale Migration-Registry für bisherige LocalStorage-Formate
- Sicherung vor Migration, Import und Zurücksetzen
- Idempotente Migration und Deduplizierung bekannter Eintrags-IDs
- Wiederherstellung bei fehlgeschlagenen Migrationen und Importen
- Vollständiger JSON-Datenexport mit Schema-Version und Exportzeitpunkt
- Import-Vorschau, Validierung und ausdrückliche Bestätigung
- Einstellungsbereich „Daten und Speicher“
- Speicherstatus, geschätzter Verbrauch und letzte erfolgreiche Sicherung
- Asynchrone Repository-Schnittstelle als Vorbereitung für Supabase
- Tests für Migration, leere Daten, beschädigte Daten, unbekannte Versionen,
  Speicherfehler, Export/Import, Rollback und historische Beziehungen

## Phase 7.3 — Supabase und Benutzerkonten

Realer RLS-Test bestanden. 7.3.4 ist lokal technisch abgeschlossen. 7.3.5 und die Sammelabnahme vor Veröffentlichung sind offen.

- Zentraler, typisierte Supabase-Client und Umgebungsvalidierung
- Öffentlicher Publishable Key ausschließlich im Frontend
- Registrierung, Login, E-Mail-Verifizierung und erneutes Senden
- Passwort vergessen und Passwort zurücksetzen
- Persistente Sessions, Session-Aktualisierung und Seitenreload
- Hash-Navigation-kompatible Auth-Callbacks
- Anzeigename, E-Mail und Verifizierungsstatus
- Anzeigenamen bearbeiten, Passwort ändern und Abmelden
- Profile-Tabelle mit automatischer Profilerstellung
- Versionierte SQL-Migrationen für alle vorhandenen Trackerdaten
- RLS für eigene Daten und Benutzerisolation
- Text-IDs für Kompatibilität mit bestehenden lokalen IDs
- Spaltenspezifisches `ON DELETE SET NULL` für optionalen Kategorien-/Prüfungs-
  Bezug und `ON DELETE RESTRICT` für Schulfach-Bezüge
- Vollständige Persistierung des Lerntimers
- RLS bereits in Migration 2, vollständige Policies in Migration 3
- Partial Unique Indexes für Soft-Delete-kompatible natürliche Schlüssel
- Vollständige SQL-Prüfung einschließlich aller PL/pgSQL-Funktionen und
  Trigger in einer isolierten PostgreSQL-Umgebung
- Vorbereitung für spätere Synchronisierung und Soft-Deletes
- Lokaler Modus bleibt getrennt; keine automatische Cloud-Übernahme
- Mock- und statische Tests für Konfiguration, Auth-Validierung, Callbacks,
  Session-Zustände und RLS-Migration
- Manuelle Authentifizierungstests wurden erfolgreich durchgeführt
- Beide synthetischen Konten sind bestätigt und manuell nutzbar.
  Der bisherige Integrationstest meldete `Invalid login credentials`.
- Account-Löschung bleibt ausdrücklich Phase 7.5 vorbehalten

### Abschluss 7.3 und Befunde der Übernahme

- **7.3.1 umgesetzt** – Lokale Tests und drei explizite Supabase-Befehle
  getrennt. CI bleibt lokal. Node-Parser, kontobezogene Fehlermeldungen,
  UID-Freigaben, einmalige Passwortwiederherstellung, getrennte Fehler bei
  der Bereinigung, geprüfte Löschung und konkrete SQLSTATE-Prüfungen.
  Das frühere automatische Ändern von Testdaten und Passwörtern entfällt.
  Abbruchrisiko und manuelle Wiederherstellung sind in README.md beschrieben.
- **7.3.2 geprüft** – Reale Anmeldungen beider Konten sowie Passwortwechsel
  und Wiederherstellung von A vom Betreiber bestätigt. Der frühere Fehler
  ist nicht reproduzierbar. Keine gesicherte Ursachenfeststellung.
- **7.3.3 abgeschlossen** – Reale Prüfung am 25.12.2026 mit 496 bestandenen
  Fällen für 20 Tabellen und 14 Beziehungen sowie 40 Endkontrollen.
  Beide synthetischen Profile vollständig wiederhergestellt. Matrix und
  Grenzen des Nachweises (Notentrigger, API-Sicht, Abbruchrisiko) in README.md.
- **7.3.4 technisch abgeschlossen für die lokale Entwicklung** – Mit einem simulierten
  Login blieb der alte Provider auf `checking`. Die neue Sitzungsverwaltung
  prüft zeitversetzt mit Frist und verwirft veraltete Antworten. Bereinigte
  Callback-Routen unterstützen beide Hash-Formen und einen einmaligen
  PKCE-Austausch. Profiländerungen schreiben ausschließlich die Profilzeile.
  18 neue lokale Tests decken unter anderem Konto- und Tokenwechsel,
  Netzwerkausfälle, verspätete Antworten, Profilfehler und Links ab.
  Im Browser bestätigt wurden Start und Direktrouten, Registrierung und
  Erstbestätigung, Anmeldung, Reload, Abmeldung, Kontowechsel, Profiländerung,
  Offline-Fehlerbehandlung und automatische Wiederverbindung.
  Keine Veröffentlichungsfreigabe. Erneuter Mailversand (Versandlimit)
  und alle übrigen offenen Fälle laut README.md sind für die Sammelabnahme
  vor Veröffentlichung ausstehend. Automatisierbare Prüfungen vorziehen.
  Ein Timeout lässt den tatsächlichen Schreibstand offen. Vor Wiederholung
  nachlesen. Keine Dashboard- oder SQL-Änderung vorgesehen.
- **7.3.5 offen** – Globale Text-Primärschlüssel kollidieren bei unveränderter
  Übernahme fester IDs von Standardsportarten und Beispiel-Habits mehrerer
  Konten. Eindeutigkeit und Erhalt aller abhängigen Beziehungen klären.

### Weitere Qualitätsthemen

- Stabilisierung 7.1/7.2 – Lokales Node 26 gegenüber CI Node 22 angleichen,
  eigenständige Habit-Tests ergänzen und manuelle Speicherprüfung nachholen.
  Bei wachsendem Umfang die Verantwortlichkeiten von App.tsx überprüfen.
- 7.4 – Lokale Daten sind browsergebunden, beim Kontowechsel gemeinsam
  sichtbar und noch ohne Cloud-Sicherung. Kontozuordnung, Schutz vor
  Überschreiben und ausdrückliche Zustimmung zur Übernahme festlegen.
- 7.5 – Speicherverbrauch durch Cover und Sicherungen, Aufbewahrung,
  Datenschutz externer Bild-URLs und Abhängigkeitsprüfung berücksichtigen.
- 8.1 – Fehlende Browser-End-to-End-Tests für Auth, Navigation, Import und
  mobile Formulare ergänzen. Kontrastkorrektur der Registrierung auf Geräten abnehmen.
- Der persönliche Jahresziel-Tracker bleibt zurückgestellt.

## Phase 7.4 — Geräteübergreifende Synchronisierung

Status: offen

- **Pflicht für 7.4** – Die im Browser erneut bestätigte gemeinsame Sicht
  auf lokale Trackerdaten beim Kontowechsel beheben. Daten nach Konto trennen,
  bestehende Daten nur mit Zustimmung zuordnen und den Wechsel zwischen
  Konten sowie die Abmeldung automatisiert auf Datenisolation prüfen.
- Local-first Speicherung und Sync-Queue
- Server-Revisions und Geräte-ID
- Offline- und Retry-Verhalten
- Konfliktauflösung und Soft-Deletes
- Geräteübergreifende Datenübernahme
- Synchronisationsstatus und Tests

## Phase 7.5 — Sicherheit und Datenschutz

Status: offen

- Datenschutz- und Support-Seiten
- Sicherheits-Header und CSP
- Sichere native Authentifizierung
- Bildkomprimierung und Objekt-Storage
- App-Store-Datenschutzangaben
- Monitoring, Crash-Reporting und Fehleranalyse

## Phase 8.1 — Funktionserweiterungen und mobile Optimierung

Status: lokale Umsetzung nach Freigabe vorgezogen. 7.3.5–7.5 bleiben offen.
Keine Freigabe für Cloud-Migration oder Veröffentlichung. [Prüfstand](README.md).

- 8.1A – F07, F01, F05 und F02 lokal integriert. Migration 004 isoliert geprüft.
- 8.1B – F06 mit getrennten Skalen und gemeinsamen Fristen. Trendhinweise offen.
- 8.1C – F08 mit Bereichsdetails und Zeitraumkorrekturen. Restfälle im Backlog.
- 8.1D/E – F03 und F04 mit Open Library und lokalem Ranking. Anbieterrechte vor Veröffentlichung prüfen.
- 8.1F – Kontrast und responsive Dialoge in Edge geprüft. Geräteabnahme offen.

Umfang und Abnahme im [Backlog](BACKLOG.md). UX02 gilt ab der ersten
Teilphase. Das Risiko gemischter Notenskalen vor dem Ausbau absichern.

### 8.1A — Kategorien, Genres und Vorlagen

F07 zuerst für F01 und F05 nutzen. F02 mit eigener Datenmigration
vor Genre-Auswertungen und Buchempfehlungen abschließen.

### 8.1B — Schulübersichten

F06 erweitert beide vorhandenen Ansichten mit gemeinsamen Berechnungen.

### 8.1C — Statistiken

F08 beginnt mit Regressionstests für Zeiträume und Notensysteme.
Danach Fachansichten und zentrale Zusammenfassung vereinheitlichen.

### 8.1D — Online-Buchsuche

F03 erst nach Anbieter-, Datenschutz- und Rechteprüfung integrieren.

### 8.1E — Empfehlungen

F04 benötigt stabile Ausgabenkennungen und erlaubte Kandidatendaten.

### 8.1F — Auth-Formulare und mobile Abnahme

UX01 und UX02 abschließen, einschließlich Hell- und Dunkelmodus,
Performance und automatisierter Browserprüfungen.

Status: offen

- Mobile-First-Layout und Safe-Area-Unterstützung
- Dynamische Viewport-Höhen
- Touch Targets und Tastaturverhalten
- Fokus-Management und Accessibility
- Responsive-, Native- und Accessibility-Tests
- Authentifizierungsformulare vollständig überarbeiten:
  - sichtbare Umrandungen und Kontrast
  - klare Fokuszustände
  - Eingabefelder auf Registrierung, Login und Passwort-Ansichten
  - responsive Darstellung auf Smartphone und Desktop
- Registrierungsfelder lokal korrigiert. Kontrast auf echten Geräten prüfen.

## Phase 8.2 — Vercel und öffentliche Webapp

Status: offen

- GitHub- und Vercel-Deployment
- Preview- und Production-Umgebungen
- Custom Domain und HTTPS
- Öffentliche Webapp nach ausdrücklicher Zustimmung
- Web-Performance und Monitoring

## Phase 8.3 — PWA

Status: offen

- PWA-Manifest und App-Icons
- Service Worker und Offline-Unterstützung
- Update- und Cache-Strategie
- Installations- und Offline-Tests

## Phase 9.1 — Capacitor

Status: offen

- Capacitor-Konfiguration und statischer Build
- Android- und iOS-Projekte
- App-ID, Bundle-ID und Signing-Vorbereitung
- Native Plugins und Safe-Area-Integration
- Capacitor-Smoke-Tests

## Phase 9.2 — Android

Status: offen

- Android-App-Signing und App-Bundle
- Google-Play-Store-Konfiguration
- Android-Store-Listing und Datenschutz
- Interne Tests und Release-Prüfung

## Phase 9.3 — iOS

Status: offen

- iOS-App-Signing und Provisioning
- Apple-App-Store-Connect-Konfiguration
- App-Privacy und Store-Listing
- TestFlight und Release-Prüfung

## Phase 9.4 — Store-Veröffentlichung

Status: offen

- Google Play und Apple App Store
- Datenschutz- und Altersfreigabeangaben
- Store-Review und Account-Löschung
- Release-, Rollback- und Monitoring-Prozess

Der erweiterte Jahresziel-Tracker bleibt ausdrücklich zurückgestellt.

## Lokale Erweiterung · Stand nach Abschnitt 7

1. Lesen, Empfehlungen und offene bzw. erledigte Aufgaben lokal korrigiert.
2. Gemeinsame Symbole, Sportverwaltung und vier Lernmodi lokal integriert. Schema 3, SQL 005 nur isoliert geprüft. Geräte- und Dialogabnahme offen.
3. Modulregister, Navigation und Favoriten lokal umgesetzt. Die Schulansicht nutzt auch bei ausgeblendetem Aufgabenbereich die gemeinsamen Aufgaben.
4. Notizen und globales Plus lokal integriert. Schema 4 speichert pro Profil. SQL 006 nur isoliert ausgeführt.
5. Persönliches Dashboard mit Widgets, Favoriten, Design und überspringbarer Ersteinrichtung lokal umgesetzt.
6. Globale Suche, Kalender, Wochenplanung und Rückblick lokal umgesetzt.
7. Profilbezogener Papierkorb und geprüfte Rücknahmen lokal umgesetzt.
8. Erinnerungen, Benachrichtigungszentrale und aufgabenbezogener Fokus.
9. Geräte-, Bedienungs-, Statistik- und Performanceabnahme über alle Module.

Abschnitte 8 und 9 sind lokal integriert. Die technischen Freigabeschritte 7.3.5–7.5 bleiben erforderlich. Individuell definierte Tracker sind eine spätere eigenständige Erweiterung.

## Abschnitt 5

Layout, Einrichtung und Design sind lokal umgesetzt. Kalenderkarten folgen mit Abschnitt 6.

## Abschnitt 6

Abschnitt 6 lokal umgesetzt. Die Anschlussarbeit am Papierkorb ist in Abschnitt 7 beschrieben.

## Abschnitt 7

Lokale Abschnitte 5, 6 und 7 sind integriert.

## Abschnitt 8

Lokale Erinnerungen und ein gemeinsamer Fokusmodus sind integriert. Native Zustellung, Live-Migrationen und Cloud-Synchronisierung bleiben ausstehend.

## Abschnitt 9

Die lokale Prüfung umfasst Listen, Kalender, Statistiken, Formulare und Datenbeziehungen. Als Nächstes in 7.3.5 die ID-Erzeugung aller Module inventarisieren und eine kollisionsfreie Zuordnung alter IDs samt abhängigen Verweisen zunächst an synthetischen Exporten testen. Danach in 7.4 die Kontotrennung für ältere lokale Tracker absichern. Vor Veröffentlichung stehen reale Geräte, Screenreader, Hintergrundverhalten und die separat freizugebende Datenbankprüfung aus.

### Ergänzung zu Abschnitt 9 – Schule und Statistiken

Die Statistikansichten nutzen gemeinsame Zeiträume, Berechnungen und Karten. Der globale Menüpunkt und die Einzelrouten sind unabhängig schaltbar über die Sichtbarkeit der jeweiligen Module. Die Browserprüfung deckt Direktaufruf, Verlauf, Neuladen, Modulfilter, alle sechs Designs in beiden Helligkeitsmodi und acht Breiten ab. Auf echten Geräten bleiben Datumseingaben, Bildschirmtastatur und Screenreader zu prüfen. Der nächste technische Schritt bleibt 7.3.5.

### Abnahmestand der Abschnitte 8 und 9

Beide Abschnitte bleiben bis zur jeweiligen Abnahme offen. Für Abschnitt 8 sind die lokalen Funktionen einschließlich Fokusstatistik, Serienzuordnung und Schutz vor mehrfacher Zustellung mit Web Locks vorhanden. Ausstehend sind echte Berechtigungen, Signale, Sperre und Wiederaufnahme auf Zielgeräten. PWA-Push und native Terminplanung folgen erst mit der jeweiligen Plattformintegration.

Abschnitt 9 umfasst jetzt zusätzlich Feldprüfungen in Hoch- und Querformat, Tastaturwechsel in der Suche und Dateirettung bei vollem Speicher. Offen bleiben die vollständige Barrierefreiheitsprüfung einschließlich Screenreader, reale Bildschirmtastaturen, sichere Bildschirmränder und langsame Hardware. Die Freigabegrenzen und die Reihenfolge 7.3.5 vor 7.4 bleiben bestehen.

## UI/UX nach Abschnitt 9 · lokale Umsetzung und laufende Abnahme

Ausgangsstand 841133f mit 133 Tests. Die lokalen Schritte sind in 50cd691 (Paletten und Schrift), 654ce5c (Navigation), 4c19b04 (Kalender und Schule), 3d233b6 (Statistiken) und 967de23 (Nacharbeit nach Sichtprüfung) gesichert. Prüfszenarien und Dokumentation folgen im gemeinsamen Abschlusscommit. Technischer Stand und Messwerte stehen in README.md.

Nächster Abnahmeschritt U07 ist ein Durchlauf auf einem physischen Smartphone mit eingeblendeter Tastatur. Zuerst ein Wochenziel bearbeiten, die Tagesdetails öffnen und die Einstellungen mit Screenreader bedienen. Danach die Kalender- und Diagrammansicht auf langsamer Hardware prüfen. Offene Fälle aus Abschnitt 8 und 9 bleiben bestehen. Keine Freigabe zur Veröffentlichung, zur Synchronisierung oder für reale Migrationen. Persönliche Jahresziele bleiben zurückgestellt.

## 7.3.5 – aktuelle Entscheidung

Lokale Umstellung der 17 globalen Schlüssel und Erweiterung auf 25 Tabellen und 20 fachliche Beziehungen isoliert bestanden. [Reihenfolge und Freigabegrenzen](supabase/PHASE_735.md). 7.3.5 bleibt offen. Zuerst 001–008 mit dem realen Inventar abgleichen, Sicherung und Restore prüfen, fehlende Schritte bis 010 einzeln freigeben, danach privaten Bucket und 011 kontrollieren. Reale RLS- und Storage-Abnahme mit synthetischen Konten ausstehend. Erst anschließend 7.4 mit Lokalisierung der Altbestände je Konto, Konfliktbehandlung und Offline-Abgleich beginnen. Keine Veröffentlichung oder native Integration.

## Verbindliche Reihenfolge ab 1daefba · Life Analytics

7.3.5 vollständig abnehmen → 7.4 vollständig abnehmen → 8.0 bis 8.9 einzeln freigeben. Alle Anforderungen und Abnahmefälle der [technischen Spezifikation](docs/PHASE_8_SPECIFICATION.md) sind Teil dieser Roadmap. Aufwand in Personentagen für eine Person einschließlich lokaler Tests und Dokumentation. Keine Implementierungsfreigabe.

1. T735-DB, T735-ST und T735-QA gemäß [Betriebsanleitung](supabase/PHASE_735.md). Kein automatischer Übergang bei erfolgreicher lokaler Probe.
2. T74 in vier Schritten. Erst Gast, Altbestand und Konten trennen, dann Repository und dauerhafte Offline-Warteschlange absichern, anschließend Pull, Konflikte und Löschungen integrieren, zuletzt Kontowechsel, zwei Geräte und Wiederherstellung abnehmen. Schätzung 15–30 Tage aus dem Backlog bei Freigabe mit der geprüften Serverstruktur neu bewerten.
3. Je Phase die unten verlinkten Anforderungen und jeweiligen Backlog-Kriterien abnehmen. Nach jeder Phase anhalten.

| Phase | ID | Arbeitsschritt | Tage |
|---|---|---|---|
| 8.0 · Jahresleseziel | LA80 | ReadingPage und ModalLayer anpassen, Zielberechnung unverändert lassen | 2–4 |
| 8.1 · Daily Score | LA81 | Tagesplanung versionieren, Berechnung testen, Ring, Details und Verlauf anbinden | 10–17 |
| 8.2 · Universelle Tracker | LA82 | Konfiguration und Zielhistorie, Eingaben, Verwaltung, Schlaf und Bildschirmzeit | 16–26 |
| 8.3 · Modulquellen | LA83 | Quellenadapter für Sport, Schule, Fokus, Lesen, Aufgaben und Habits | 8–14 |
| 8.4 · Life Analytics | LA84 | StatisticsPage um Zeiträume, Kennzahlen, Diagramme und Vergleiche erweitern | 11–19 |
| 8.5 · Dashboard | LA85 | Board auf Instanzen migrieren, Bibliothek, Bearbeitungsmodus und Schnelleingabe ergänzen | 12–21 |
| 8.6 · Weekly Recap | LA86 | Wochenaggregation, Ansicht, Archiv, Vergleich und Korrekturen | 9–16 |
| 8.7 · Recap-Termine | LA87 | Zeitplanung, In-App-Zustellung und vorhandene Kanäle verbinden | 6–11 |
| 8.8 · Teilen | LA88 | Auswahl, Vorschau, lokale Bildausgabe und systemseitiges Teilen | 6–11 |
| 8.9 · Gesamtabnahme | LA89 | Navigation, Sicherheit, Datenkonsistenz, Zugriff, Performance und UX prüfen | 10–18 |

**Bestandsschutz.** Die bisherigen 8.1A–F bleiben über F01–F08 und UX01/02 referenzierbar. Offene Arbeiten dort werden mit den passenden LA-Aufgaben abgeglichen. Die früheren 8.2 und 8.3 heißen in neuen Verweisen WEB und PWA. T75 bleibt als Sicherheits- und Datenschutzarbeit vor öffentlichem Betrieb bestehen. Sicherheitsanforderungen gelten schon während der Entwicklung. WEB → PWA → 9.1–9.4 bleiben eigene spätere Freigaben nach der Gesamtintegration und den jeweils relevanten Sicherheitsprüfungen. Lokale „Abschnitte 8 und 9“ bezeichnen die frühere Erinnerungs- und UX-Arbeit. Persönliche Ziele bleiben zurückgestellt.

## Vorgezogene lokale UI · aktueller Stand nach der Einzelgenehmigung

LA80 ist lokal umgesetzt. LA85 besitzt ein räumliches Raster für die vorhandenen Widgets mit responsiven Entwürfen, Tastatur- und Pointer-Bedienung sowie profilgebundener Speicherung. Die Navigation bleibt bei den verfügbaren Modulen. Tageskorrekturen und die historische Frequenzauswertung liefern Grundlagen für LA81 und LA86. Die allgemeine Reihenfolge für die übrigen Funktionen bleibt bestehen.

Nächste technische Voraussetzung ist die reale Abnahme von T735 nach Freigabe. T74 muss Alttracker eindeutig zuordnen und für Habit-Tagesstände Menge, Gültigkeitsdatum, Änderungszeit, Rücknahme und Konfliktauflösung abbilden. Für Dashboard-Instanzen sind Layoutkonflikte je Bildschirmklasse zu lösen. Auswertungen nach Änderungen anhand betroffener Tage und Wochen invalidieren. Der Zustellschlüssel eines Recaps darf sich durch eine Korrektur nicht ändern. LA81–LA89 einschließlich Schlaf, Bildschirmzeit, Datenquellen, Diagrammen, zusätzlichen Widget-Optionen, Recaps, Terminierung und Teilen bleiben gemäß Spezifikation erhalten.

## Arbeitspaket B · vorgezogene lokale Umsetzung

[Ergebnisse und Systemgrenzen](docs/ARBEITSPAKET_B.md). LA81–LA83 lokal umgesetzt. LA84 enthält jetzt wiederverwendbare Einzelansichten. LA85 besitzt mehrere Tracker-Instanzen und Schnelleingaben. LA86 hat eine gemeinsame Wochenabfrage. Schema 9 trennt die Quellen im lokalen Adapter. T74 bleibt für geprüfte Altzuordnung, dauerhafte Offline-Aufträge, Revisionen, Konflikte, Berechtigungen und tatsächliche Gerätesynchronisierung offen.

Die reale Abnahme von T735 steht weiterhin aus. Vor der Cloud-Anbindung zusätzliche Tabellen und Beziehungen für Tracker, Zielversionen, Messwerte, Tageszuordnungen und alte Planstände entwerfen und isoliert testen. Keine Übernahme ohne freigegebene Migrationen und RLS-Abnahme. Als eigene Arbeitspakete erhalten bleiben die zentrale Life-Analytics-Seite mit Vergleichen, Weekly Recap und Archiv, Terminierung und Benachrichtigungen, Social Sharing sowie LA89. Keine automatische Veröffentlichung.

## Arbeitspaket C · vorgezogene lokale Umsetzung

[Life Analytics](docs/ARBEITSPAKET_C.md) ist lokal in LA84 integriert. LA85 ergänzt verknüpfte und unabhängige Analyse-Widgets. Schema 10 speichert ausschließlich die Konfiguration. Für LA86 liefert weekSummary Tageswerte, Vorwoche, ausgewählte Kennzahlen, Zielquoten und neue Tagesextreme.

Arbeitspaket D umfasst den vollständigen Weekly Recap mit Ansicht, Archiv und Korrekturen. LA87 Benachrichtigungen, LA88 Social Sharing und LA89 Gesamtabnahme bleiben vorgesehen. T735 und T74 einschließlich Rechteprüfung und Konflikten für Analysen bleiben vor der produktiven Cloud-Synchronisierung erforderlich. PWA, native App und physische Geräteabnahme bleiben offen. Persönliche Jahresziele und Unterziele sind zurückgestellt.
