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
- Später Capacitor für Android und iOS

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

Phase 7.1 umfasst die technische Stabilisierung und GitHub-Vorbereitung:

- React Error Boundary und verständliche Fehleranzeigen
- Sichtbare lokale Speicherfehler ohne automatische Datenüberschreibung
- Relative Vite-Asset-Pfade für statische Builds
- GitHub-Actions-Workflow für Build, Linter und Tests
- Vercel-Konfiguration und manuelle Einrichtungsschritte

Phase 7.2, Supabase, Geräte-Synchronisierung und Capacitor beginnen erst nach
Abschluss und Prüfung von Phase 7.1. Die weitere Reihenfolge ist in der
ROADMAP.md dokumentiert.
