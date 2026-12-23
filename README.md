# life.2027

Persönliche deutsche Webapp zum Tracken des Jahres 2027. Enthalten sind das
Dashboard, ein lokales Habit-System, das Radar-Diagramm, Aufgabenverwaltung,
Sport- und Aktivitätstracker, Schultracker, Lesetracker sowie responsive
Navigation.

## Voraussetzungen

- Node.js
- npm
- Git

## Projekt starten

1. Terminal im Projektordner öffnen:

   ```text
   D:\App\life-2027
   ```

2. Abhängigkeiten installieren:

   ```text
   npm install
   ```

3. Entwicklungsserver starten:

   ```text
   npm run dev
   ```

4. Die im Terminal angezeigte Adresse im Browser öffnen. Normalerweise ist das:

   ```text
   http://localhost:5173
   ```

Wenn der Port bereits belegt ist, zeigt Vite automatisch eine andere Adresse an.

## Verfügbare Befehle

- `npm run dev`: Entwicklungsserver starten
- `npm run build`: TypeScript prüfen und Produktionsversion erstellen
- `npm run lint`: Quellcode mit oxlint prüfen
- `npm run test`: Aufgaben-, Sport-, Schul-, Lese- und Statistikberechnungen testen
- `npm run preview`: Produktionsversion lokal anzeigen

## Entwicklungsstand: Phase 7.1

Die technische Stabilisierung ist wieder vollständig integriert:

- React Error Boundary mit verständlicher Fehlerseite
- Speicherfehleranzeige auf Basis der Phase-7.2-Status-API
- GitHub Actions für Build, Linter und Tests
- Vercel-Konfiguration für Vite und `dist`
- Relative Vite-Asset-Pfade für statische Builds
- Deutsche HTML-Metadaten und `viewport-fit=cover`

## Entwicklungsstand: Phase 7.2

Die robuste lokale Datenspeicherung ist umgesetzt:

- Zentrale Schema-Version `2`
- Zod-Validierung aller Trackerdaten und verschachtelten Historien
- Zentrale Migration-Registry für bisherige LocalStorage-Daten
- Sicherung vor Migration, Import und Zurücksetzen
- Idempotente Migration und Deduplizierung bekannter Eintrags-IDs
- Vollständiger JSON-Export mit Schema-Version und Exportzeitpunkt
- Import-Vorschau und ausdrückliche Bestätigung
- Einstellungsbereich „Daten und Speicher“
- Anzeige von Schema-Version, Speicherstatus, Verbrauch und letzter Sicherung
- Bewusst leere Daten werden nicht durch Beispiele ersetzt
- Beschädigte oder unbekannte Daten werden nicht automatisch repariert
- Speicherfehler werden über den aktuellen Speicherstatus sichtbar angezeigt

Supabase, Benutzerkonten, Geräte-Synchronisierung und Capacitor sind in dieser
Phase noch nicht integriert.

## Entwicklungsstand: Phase 7.3

Die Supabase-Authentifizierung und Datenbankvorbereitung sind technisch
implementiert. Die folgenden Punkte bleiben manuell zu prüfen:

- Zwei synthetische Testkonten bereitstellen
- RLS-Integrationstest mit echten Supabase-Sitzungen ausführen

Die SQL-Migrationen, Auth-Redirects, Registrierung, E-Mail-Bestätigung,
Anmeldung, Sitzungswiederherstellung, Anzeigenamenänderung, Abmelden und
Passwort-Reset wurden bereits manuell erfolgreich geprüft.

Die Anwendung enthält:

- einen zentralen, typisierten Supabase-Client
- validierte `VITE_SUPABASE_URL`- und
  `VITE_SUPABASE_PUBLISHABLE_KEY`-Konfiguration
- Login, Registrierung, E-Mail-Bestätigung, Passwort vergessen und
  Passwort zurücksetzen
- persistente Supabase-Sitzungen und automatische Session-Aktualisierung
- Anzeige von Anzeigename, E-Mail, Verifizierungsstatus und
  Supabase-Verbindungsstatus
- Anzeigenamen bearbeiten, Passwort ändern und Abmelden
- versionierte SQL-Migrationen für Profile, Trackerdaten und RLS
- eine klare Trennung zwischen lokaler Speicherung und Benutzerkonto

Noch nicht umgesetzt sind:

- automatische Übernahme lokaler Trackerdaten in ein Konto
- Geräteübergreifende Synchronisierung
- Cloud-Synchronisationsstatus für Trackerdaten
- Account-Löschung

Die lokale Speicherung bleibt vollständig unabhängig vom Benutzerkonto.

## Daten

Die App speichert Habits, Aufgaben, Kategorien, Sportdaten, Schul-Daten und
Lesedaten im lokalen Browser-Speicher (`localStorage`). Die Daten bleiben nach
einem Neustart erhalten, sind aber zunächst nur in diesem Browser und auf
diesem Gerät verfügbar.

Beim ersten Start werden drei klar gekennzeichnete Beispieldaten angelegt.
Bestehende gespeicherte Daten werden nicht automatisch überschrieben.

Wenn ein bisheriges LocalStorage-Format erkannt wird, erstellt die App vor der
Migration automatisch eine Sicherung. Die bisherigen v1-Daten bleiben erhalten.
Bei beschädigten Daten oder einer unbekannten Schema-Version werden keine
Schreibvorgänge vorgenommen.

## Technische Entscheidungen

- **React + TypeScript + Vite:** Moderne, schnelle Grundlage für eine
  komponentenbasierte Webapp.
- **Tailwind CSS:** Design-System und CSS-Basis. Individuelle Komponentenstile
  liegen in `src/index.css`.
- **Recharts:** Responsives Radar-Diagramm.
- **Lucide:** Einheitliche, schlanke Icons.
- **Storage-Adapter:** `src/lib/storage.ts` trennt Speicherung und Oberfläche.
  Dadurch kann später ein Supabase-Adapter eingebunden werden.
- **Speicherstatus:** `StorageErrorNotice` verwendet `getStatus()`,
  `isBlocked()` und `StorageStatus.issue`. Änderungen werden über eine
  Subscription zuverlässig an die Oberfläche weitergegeben.
- **Schema und Migration:** `src/lib/storage/schema.ts` validiert alle
  Datentypen mit Zod. `src/lib/storage/migrations.ts` enthält die zentrale
  Migration-Registry.
- **Persistierung:** `src/lib/storage/persistence.ts` kapselt LocalStorage-
  Zugriffe, Sicherungen und Wiederherstellung.
- **Backup:** `src/lib/storage/backup.ts` erstellt und validiert vollständige
  JSON-Backups.
- **Repository-Vorbereitung:** `src/lib/storage/repository.ts` beschreibt eine
  spätere asynchrone Repository-Schnittstelle für Supabase.
- **Supabase-Client:** `src/lib/supabase/client.ts` erstellt den zentralen,
  typisierten Client. `src/lib/supabase/config.ts` validiert ausschließlich
  öffentliche Frontend-Konfiguration.
- **Authentifizierung:** `src/lib/auth/AuthContext.tsx` verwaltet Sitzungen,
  Profile und Auth-Callbacks. Der lokale Speicher wird nicht automatisch einem
  Benutzerkonto zugeordnet.
- **Aufgaben-Wiederholungen:** `src/lib/taskRecurrence.ts` berechnet Termine
  immer vom ursprünglichen Fälligkeitsdatum aus. Monatsenden werden auf den
  letzten Tag des Zielmonats begrenzt. Jede erledigte Wiederholung erhält einen
  eigenen, eindeutigen Historieneintrag.
- **Sportstatistiken:** `src/lib/sportStats.ts` filtert Einheiten nach
  Zeitraum und berechnet Anzahl sowie Dauer. Einheiten ohne Dauer zählen nur
  zur Anzahl.
- **Schulberechnungen:** `src/lib/schoolCalculations.ts` trennt Schulnoten und
  Oberstufenpunkte, berechnet Gewichtungen und filtert Schuljahre, Halbjahre,
  Lernzeit, Stundenplan und Ferien.
- **Leseberechnungen:** `src/lib/readingCalculations.ts` berechnet
  Lesefortschritt, Jahresziele und Statistiken. Fortschrittskorrekturen
  überschreiben denselben Tageswert und erzeugen keine Doppelzählung.
- **Zentrale Statistik:** `src/lib/statistics.ts` leitet alle Kennzahlen aus
  bestehenden Datenquellen ab. Es werden keine Statistikdaten doppelt
  gespeichert.
- **Code-Splitting:** Recharts-Seiten werden per Lazy Loading geladen. Dadurch
  ist das Haupt-Bundle deutlich kleiner als bei der ursprünglichen Phase.
- **Hash-Navigation:** Ohne zusätzliche Router-Abhängigkeit funktionieren
  Navigation und direkte Browser-URLs bereits.

## Ordnerstruktur

```text
src/
  components/    Wiederverwendbare Oberfläche
  data/          Kennzeichnende Beispieldaten
  hooks/         React-Hooks für Datenzugriff
  lib/           Berechnungen und Storage-Adapter
  pages/         Dashboard und Bereichsseiten
  types/         Gemeinsame TypeScript-Typen
```

## Manuelle Schritte für Phase 7.2

Für die lokale Nutzung sind keine externen Dienste erforderlich:

1. Die App öffnen und unter „Einstellungen“ den Abschnitt „Daten und Speicher“
   prüfen.
2. Vor einem Zurücksetzen über „Daten exportieren“ eine JSON-Sicherung erstellen.
3. Für einen Import eine zuvor exportierte Datei auswählen und die Vorschau
   prüfen.
4. Den Import erst nach der ausdrücklichen Bestätigung durchführen.
5. Bei einer ungültigen oder unbekannten Datei keine Daten ändern lassen.

Die erste lokale Migration erstellt automatisch eine Sicherung der bisherigen
LocalStorage-Daten. Die ursprünglichen v1-Keys bleiben erhalten.

## Manuelle Supabase-Einrichtung für Phase 7.3

Die SQL-Migrationen müssen in dieser Reihenfolge im Supabase SQL Editor
ausgeführt werden:

1. `supabase/migrations/202612230001_phase7_3_profiles.sql`
2. `supabase/migrations/202612230002_phase7_3_tracker_tables.sql`
3. `supabase/migrations/202612230003_phase7_3_rls.sql`

Migration 2 speichert bestehende lokale IDs als Text. Optionaler Kategorien-
und Prüfungsbezug wird spaltenspezifisch auf NULL gesetzt. Schulfach-Bezüge
bleiben restriktiv, damit Schulaufgaben kein Fach ohne Benutzerzuordnung haben.
Die Tabelle `school_learning_timers` ergänzt den bisher lokal gespeicherten
Lerntimer. Migration 2 aktiviert RLS bereits vor Migration 3.

Danach sind im Supabase Dashboard folgende Auth-Einstellungen zu prüfen:

- Site URL: `http://localhost:5173/`
- Redirect URL für E-Mail-Bestätigung:
  `http://localhost:5173/?auth=confirm#/auth/confirm`
- Redirect URL für Passwort-Reset:
  `http://localhost:5173/?auth=reset#/auth/reset`
- E-Mail-Bestätigung für neue Benutzer aktivieren
- Passwort-Reset-E-Mail und Template prüfen
- Lokale Entwicklungsumgebung mit `.env.local` verwenden

Die lokalen Variablen müssen heißen:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

`.env.local` bleibt ignoriert. Nur `.env.example` darf eingecheckt werden.

Nach der SQL-Einrichtung sind real zu testen:

1. Registrierung mit einer eigenen Test-E-Mail
2. E-Mail-Bestätigung
3. Anmeldung und Seitenreload
4. Passwort vergessen und Passwort zurücksetzen
5. Anzeigenamen ändern
6. Passwort ändern
7. Abmelden
8. Bestehende lokale Trackerdaten bleiben unverändert

Für den sicheren Supabase-Integrationstest sind zwei bereits bestätigte,
synthetische Testkonten erforderlich. Diese Konten dürfen keine persönlichen
oder echten Tracker-Daten enthalten.

Die Testzugänge werden ausschließlich lokal in `.env.local` hinterlegt:

```text
SUPABASE_TEST_EMAIL_A=test-a@example.invalid
SUPABASE_TEST_PASSWORD_A=...
SUPABASE_TEST_EMAIL_B=test-b@example.invalid
SUPABASE_TEST_PASSWORD_B=...
```

Danach ausführen:

```text
npm run test:supabase-integration
```

Der Test verwendet ausschließlich den öffentlichen Publishable Key und keinen
Service-Role-Key. Er prüft:

- anonyme Abfragen auf sämtlichen benutzerbezogenen Tabellen
- Benutzerisolation zwischen Konto A und Konto B
- manipulierte `user_id`-Werte
- Fremdschlüssel zwischen Benutzern
- Profile und automatische Profilerstellung
- Passwortänderung und anschließende Wiederherstellung
- synthetische Daten werden nach dem Test gelöscht

Der Test ist in der normalen Testsuite enthalten. Ohne Testkonten wird er
verständlich übersprungen. Ein tatsächlicher Supabase-Integrationstest wurde
noch nicht ausgeführt, weil hierfür die synthetischen Testkonten und deren
Passwörter manuell bereitgestellt werden müssen.

Die Migrationen wurden zusätzlich in einer isolierten PGlite-PostgreSQL-
Umgebung ausgeführt. Dabei wurden Tabellen, RLS, Benutzerisolation und
Löschverhalten geprüft. Sämtliche PL/pgSQL-Funktionen und Trigger wurden
ebenfalls ausgeführt und auf ihre Fehlerfälle geprüft. Die reale
Supabase-Ausführung bleibt dennoch erforderlich.

Bis diese manuellen Tests erfolgreich sind, gilt Phase 7.3 als technisch
umgesetzt, aber nicht vollständig abgeschlossen.
