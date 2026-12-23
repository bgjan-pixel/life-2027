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

- Pastell-Lila-Palette:
  - Pearl `#F8F6FB`
  - Soft Lilac `#EBE5F3`
  - Lavender `#D4C5E2`
  - Dusty Purple `#AA96C1`
  - Muted Plum `#78668E`
  - Dunkle Schrift `#51435F`
  - Kartenhintergrund `#FFFFFF`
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
- Synthetischer Supabase-Integrationstest für RLS und Benutzerisolation
- Kein Service-Role-Key in Integrationstests
- Echter Supabase-Integrationstest bleibt bis zur Bereitstellung zweier
  synthetischer Testkonten offen
- Keine Geräte-Synchronisierung

Die manuellen Authentifizierungstests wurden erfolgreich durchgeführt.
Der echte RLS-Integrationstest bleibt bis zur Bereitstellung zweier
synthetischer Testkonten offen. Phase 7.4, Geräte-Synchronisierung, Capacitor
und öffentliche Veröffentlichung beginnen erst danach.
