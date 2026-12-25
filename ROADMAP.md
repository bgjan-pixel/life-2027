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

Status: technisch umgesetzt; echter RLS-Integrationstest mit zwei Testkonten offen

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
- **7.3.2 offen** – Fehlerort mit isolierter Anmeldung bestimmen. Die frühere
  Bereinigung konnte den Erstfehler verdecken. Beim lokalen Vergleich waren
  alle sechs Variablen eindeutig vorhanden, ohne erkennbare Parser- oder
  Prozessabweichung. Projektzuordnung und tatsächliche Testumgebung prüfen.
- **7.3.3 offen** – Reale Benutzerisolation belegen. Alle 20 Tabellen haben
  Basisprüfungen, gegenseitige Schreibproben betreffen bisher vor allem
  Profile und Habits. Weitere Bereiche und Fremdschlüssel abdecken.
  Statische SQL-Tests und die dokumentierte, separat ausgeführte PGlite-Prüfung
  ersetzen diesen Nachweis nicht. Reproduzierbarkeit der SQL-Tests verbessern.
- **7.3.4 offen** – Verbindungsstatus nach Auth-Ereignissen auf verbleibendes
  `checking` prüfen. Teilerfolge zwischen Auth-Metadaten und Profil behandeln.
  Callback-Routen (`auth-reset` gegenüber `#/auth/reset`, ebenso Bestätigung)
  bei Direktaufruf und Reload testen. Laufzeittests für Sitzungswechsel ergänzen.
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
  mobile Formulare ergänzen. Registrierungsfelder sind kaum sichtbar.
- Der persönliche Jahresziel-Tracker bleibt zurückgestellt.

## Phase 7.4 — Geräteübergreifende Synchronisierung

Status: offen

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

## Phase 8.1 — Mobile Optimierung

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
- Bekannter Fehler: Eingabefelder der Registrierungsseite sind optisch kaum
  sichtbar, obwohl sie bedienbar sind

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
