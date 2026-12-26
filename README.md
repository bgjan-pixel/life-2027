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
- `npm run test` führt ausschließlich lokale Tests aus.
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

- Zentrale Schema-Version `2` in 7.2, aktuell `3`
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
implementiert. Beide bestätigten synthetischen Konten sind vorhanden und
manuell nutzbar. Die realen Einzeltests für Auth, die bisherige RLS-Suite und
Passwortwechsel einschließlich Wiederherstellung wurden vom Betreiber als
erfolgreich bestätigt. Der frühere Fehler `Invalid login credentials` ist
nicht mehr reproduzierbar. Seine Ursache bleibt ungeklärt.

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
  Auth-Callbacks und bindet die Sitzungs- und Profilverwaltung aus
  `src/lib/auth/authState.ts` an React an. Der lokale Speicher wird nicht automatisch einem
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

## Tests ab Phase 7.3.1

| Befehl | Wirkung |
|---|---|
| `npm run test` | Feste Liste lokaler Tests mit simulierten Sitzungen, auch bei vollständiger Testkonfiguration |
| `npm run test:supabase-auth` | Reale Anmeldung A, dann B, Identitätsprüfung und lokale Abmeldung nur der Testsitzungen |
| `npm run test:supabase-rls` | Reale Abfragen aller 20 Tabellen, beidseitige Schreibtests einschließlich temporärem Profilersatz und Wiederherstellung |
| `npm run test:supabase-password` | Ändert das Passwort von A, prüft es in einer separaten Sitzung, stellt es einmal wieder her und prüft das Original |

Der Sammelbefehl ist entfernt. GitHub Actions verwendet ausschließlich die
lokale Suite. Der externe Einstieg verweigert CI und verlangt den passenden
npm-Befehl. Fehlende Konfiguration führt zum Fehler. Ein Fehler bei A bricht
vor B ab. Die Bereinigung läuft auch nach Fehlern für alle aufgebauten Sitzungen.
Bei einer defekten Policy können Schreibproben unerwartet erfolgreich sein.
Nur isolierte synthetische Konten ohne persönliche Daten verwenden.

### Lokale Konfiguration

Die externen Befehle lesen die vorhandene, ignorierte `.env.local` mit
`node:util.parseEnv` (aktuelle Node-22-Patchversion oder neuer).
Zusätzlich zur öffentlichen App-Konfiguration werden
`SUPABASE_TEST_EMAIL_A`, `SUPABASE_TEST_PASSWORD_A`,
`SUPABASE_TEST_EMAIL_B` und `SUPABASE_TEST_PASSWORD_B` erwartet.
Passwörter mit # oder äußeren Leerzeichen in Anführungszeichen setzen.
Gleichheitszeichen im Wert bleiben erhalten. Keine Variablenexpansion.
Die letzte Definition gewinnt, Prozessvariablen haben Vorrang, auch leere.
Doppelte Einträge vermeiden. Keine Testzugänge mit VITE-Präfix anlegen.

Für Schreibtests die UUID des ausdrücklich als synthetisch vorgesehenen
Benutzers unabhängig in der Auth-Benutzerliste prüfen. Nur diese ID als
`SUPABASE_SYNTHETIC_UID_A` lokal freigeben, für RLS zusätzlich
`SUPABASE_SYNTHETIC_UID_B`. Die UID muss zur bestätigten Sitzung passen.
Die Zuordnung ist eine bewusste Freigabe durch den Betreiber. Eine UUID
allein belegt nicht, dass ein Konto synthetisch ist. Keine persönlichen IDs
freigeben. Niemals einen Service-Role-Key verwenden.

### Wiederherstellung nach Abbruch

Die ursprüngliche Sitzung bleibt für die einmalige Rücksetzung offen.
Erst ein bestätigter Wechsel aktiviert die Rücksetzung. Prozessabbruch,
unklare Netzwerkantwort oder ungültige Sitzung können sie verhindern.
Bei unklarem Zustand keine weiteren Schreibtests starten. Konto A anhand
der freigegebenen ID prüfen, über „Passwort vergessen“ und das synthetische
Postfach ein bekanntes Passwort setzen und die lokale Konfiguration bei
Bedarf manuell angleichen. Anschließend beide Anmeldungen separat prüfen.
Keine Passwörter oder Reset-Links in Tickets oder Logs übernehmen.
Nach abgebrochenem RLS-Test beide Testkonten auf übrig gebliebene
synthetische Einträge prüfen. Fehler beim Aufräumen werden zusätzlich zum
ursprünglichen Prüfschritt gemeldet. Die vollständige Befundliste steht in ROADMAP.md.

Die Migrationen wurden zusätzlich in einer isolierten PGlite-PostgreSQL-
Umgebung ausgeführt. Dabei wurden Tabellen, RLS, Benutzerisolation und
Löschverhalten geprüft. Sämtliche PL/pgSQL-Funktionen und Trigger wurden
ebenfalls ausgeführt und auf ihre Fehlerfälle geprüft.

### Reale RLS-Matrix 7.3.3

Am 25.12.2026 bestanden 496 Prüfungen und 40 zusätzliche Endkontrollen.
Die Spalten gelten jeweils für **jede** genannte Operation. Anonym werden
SELECT, INSERT, UPDATE und DELETE einmal geprüft (80). Beide Konten prüfen
eigene Daten mit denselben vier Operationen (160), fremde mit SELECT,
UPDATE und DELETE (120), falsche Eigentümer beim INSERT und Wechsel beim
UPDATE (80). Jede der 14 Beziehungen wird in beiden Richtungen beim INSERT
und UPDATE geprüft (56). Das eigene DELETE zählt bei der Bereinigung.

| Tabelle | Anonym | Eigen | Fremd | Falsche ID | Wechsel | Fremde Referenz | Anzahl |
|---|---|---|---|---|---|---|---:|
| profiles | 42501 | 1 | 0 | 42501 | 42501 | – | 22 |
| habits | 42501 | 1 | 0 | 42501 | 42501 | – | 22 |
| habit_frequency_history | 42501 | 1 | 0 | 42501 | 42501 | habit_id | 26 |
| habit_entries | 42501 | 1 | 0 | 42501 | 42501 | habit_id | 26 |
| task_categories | 42501 | 1 | 0 | 42501 | 42501 | – | 22 |
| tasks | 42501 | 1 | 0 | 42501 | 42501 | category_id, subject_id | 30 |
| task_completion_history | 42501 | 1 | 0 | 42501 | 42501 | task_id | 26 |
| sport_categories | 42501 | 1 | 0 | 42501 | 42501 | – | 22 |
| sport_activities | 42501 | 1 | 0 | 42501 | 42501 | category_id | 26 |
| school_subjects | 42501 | 1 | 0 | 42501 | 42501 | – | 22 |
| school_grades | 42501 | 1 | 0 | Trigger | Trigger | subject_id*, exam_id | 30 |
| school_exams | 42501 | 1 | 0 | 42501 | 42501 | subject_id, linked_grade_id | 30 |
| school_learning_sessions | 42501 | 1 | 0 | 42501 | 42501 | subject_id | 26 |
| school_timetable_entries | 42501 | 1 | 0 | 42501 | 42501 | subject_id | 26 |
| school_holidays | 42501 | 1 | 0 | 42501 | 42501 | – | 22 |
| school_learning_timers | 42501 | 1 | 0 | 42501 | 42501 | subject_id | 26 |
| reading_books | 42501 | 1 | 0 | 42501 | 42501 | – | 22 |
| reading_progress_entries | 42501 | 1 | 0 | 42501 | 42501 | book_id | 26 |
| reading_goals | 42501 | 1 | 0 | 42501 | 42501 | – | 22 |
| user_settings | 42501 | 1 | 0 | 42501 | 42501 | – | 22 |

1 und 0 sind exakte Zeilenzahlen. 42501 bedeutet fehlende Berechtigung.
Ein Strich bedeutet, dass es außer der separat geprüften Konto-ID keinen
Fremdschlüssel gibt. Fremde Referenzen müssen 23503 liefern. Bei
`school_grades.subject_id` (Stern), falscher ID und Eigentümerwechsel
greift bereits der Notentrigger mit P0001 und der Meldung
„Unbekanntes Schulfach fuer Note.“. Das belegt die Ablehnung, lässt die
nachgelagerte Policy bzw. den Constraint in diesen Fällen aber ungeprüft.

Nur exklusiv genutzte synthetische Konten verwenden. Timer und Einstellungen
müssen leer und das Leseziel 2099 frei sein. Die Suite ersetzt die beiden
synthetischen Profile kurzzeitig, hält die Originale nur im Arbeitsspeicher
und vergleicht nach dem Wiedereinfügen alle Felder. Bei Prozessabbruch
kann ein Profil fehlen oder ein Testprofil zurückbleiben. Vor einem neuen
Lauf beide Profile prüfen und gegebenenfalls aus eigener Sicherung
wiederherstellen. Keine parallelen Änderungen vornehmen.

Die Bereinigung läuft in umgekehrter Reihenfolge mit Laufkennung in
`device_id`. Beide Konten prüften anschließend je Tabelle die Testschlüssel
einschließlich negativer Proben. In 38 Fällen waren die Ergebnisse leer,
in zwei Fällen entsprach das Profil dem Original. Die Prüfung umfasst die
Sicht beider Konten über die API. Sie schließt unsichtbare Restdaten oder
Seitenkanäle durch globale IDs nicht aus. Phase 7.3.5 bleibt offen.


## Phase 7.3.4 – Authentifizierung stabilisieren

**Für die lokale Entwicklung technisch abgeschlossen. Keine Freigabe zur
Veröffentlichung.** Die Browser-Abnahme ist teilweise bestätigt. Die
verbleibenden Prüfungen sind vor der Veröffentlichung gesammelt abzunehmen.

Beim Kontowechsel waren die lokalen Trackerdaten im selben Browserprofil
erneut gemeinsam sichtbar. Die Anmeldung trennt diese Daten derzeit nicht.
Die Trennung nach Konto und die sichere Zuordnung vorhandener Daten mit
ausdrücklicher Zustimmung sind Pflichtbestandteile von Phase 7.4.

### Befunde und Entscheidungen

- Beim alten Provider ergab ein simulierter Login nach dem Start ohne
  Sitzung dauerhaft `signed-in` mit `checking`. Der Ereignispfad startete
  keine abschließende Benutzerprüfung. Beim Lesen des Codes fielen außerdem
  ungeschützte Profilantworten, zwei getrennte Namensänderungen und
  unterschiedliche Hash-Routen auf. Diese Risiken wurden mit lokalen Tests
  geprüft. Es gab keinen neuen realen Fehlernachweis auf Supabase.
- `authState.ts` trennt Sitzungsstatus, Erreichbarkeit und Profilfehler.
  Ohne Sitzung bedeutet „Konfiguriert“ nur, dass die Konfiguration vorliegt.
  `getUser()` prüft die Sitzung. Eine explizite Ablehnung durch den Server
  kann bei erreichbarem Dienst zu „Sitzung nicht bestätigt“ führen.
  Bei Netzfehlern bleibt eine nicht abgelaufene lokale Sitzung erkennbar.
  Der Browser meldet Offline- und Onlinewechsel. Bei ausbleibendem Signal
  kann man die Prüfung in den Einstellungen wiederholen. Cloud-Synchronisierung
  bleibt deaktiviert. Lokale Tracker sind weiterhin browsergebunden.
- Der Listener plant SDK-Anfragen im nächsten Ereigniszyklus ein.
  Initialisierung, Tokenwechsel, Abmeldung und Kontowechsel entwerten ältere
  Antworten. Eine gleichartige Anmeldung mit bereits geprüftem Token
  benötigt keine neue Anfrage. Die Oberfläche wartet pro Anfrage höchstens
  15 Sekunden. Ein Timeout bricht eine laufende Serveroperation nicht sicher
  ab. Vor erneutem Speichern den aktuellen Stand prüfen.
- Der Registrierungstrigger übernimmt den ersten Namen aus den Auth-Metadaten.
  Danach ist ausschließlich `profiles.display_name` maßgeblich. Eine Änderung
  aktualisiert genau diese Zeile und prüft zurückgegebene ID und Namen.
  So entfällt ein zweiter Schreibvorgang mit möglichem Teilerfolg.
  Der Metadatenwert kann dauerhaft abweichen. Er ist kein Ersatz bei fehlendem
  Profil. Bei unklarer Antwort erscheint ein Fehler und die App liest erneut.
  Es gibt keine automatische Wiederholung des Schreibens.
- Interne Seiten `auth-confirm` und `auth-reset` akzeptieren auch
  `#/auth/confirm` und `#/auth/reset`. Die oben dokumentierten Redirects
  bleiben gleich. Die App bereinigt erkannte Callback-Parameter vor dem
  Austausch und verarbeitet denselben Versuch auch unter React StrictMode
  nur einmal. Die Referrer-Richtlinie ist `no-referrer`. Der erste HTTP-Aufruf
  kann weiterhin Query-Parameter enthalten. Keine vollständigen Callback-URLs,
  Netzwerkexporte oder Rohfehler teilen.
- Ein direkter Seitenaufruf beweist keine Bestätigung. Nach erfolgreichem
  PKCE-Austausch merkt sich der aktuelle Verlaufseintrag Modus, Konto-ID,
  Anmeldezeit und Ablaufzeit für maximal 15 Minuten. Dies steuert die Anzeige
  beim Reload. Die Berechtigung prüft Supabase über die Sitzung. Nach dem
  Reset wird der Vermerk entfernt. Bei Reload während des Austauschs,
  fehlendem PKCE-Verifier oder abgelaufenem Link ggf. eine neue Mail anfordern.
- `npm run test` umfasst 87 lokale Tests, davon 18 neue Verhaltenstests in
  `tests/auth.test.ts`. Diese verwenden simulierte SDK- und Adapterantworten
  für Sitzungen, Netzwerk, Profil, PKCE und Fehlerbehandlung. Sie prüfen
  keine echte Mailzustellung oder Browser-Navigation.

### Manuelle Browser-Abnahme 7.3.4

**Im Browser bestätigt** wurden App-Start und direkte Auth-Routen,
Registrierung und erstmalige E-Mail-Bestätigung, Anmeldung, Reload,
Abmeldung, Kontowechsel, Profiländerung, Offline-Fehlerbehandlung und
automatische Wiederherstellung der Verbindung.

**Ausstehend für die Sammelabnahme vor Veröffentlichung** sind alle
weiteren Teilprüfungen. Diese gelten ausdrücklich nicht als bestanden.

| Prüfbereich | Offener Nachweis |
|---|---|
| Erneute Bestätigungsmail | Versandlimit erreicht. Zustellung, neuer Link und einmalige Verarbeitung beim Reload noch offen. |
| Fehler und Wiederholung | Ungültige Formulareingaben, falsches Passwort, gezielt blockierte Profil- und Auth-Anfragen, Zeitüberschreitung und erneutes Lesen |
| Mehrere Tabs | Kontowechsel unter gedrosseltem Netzwerk und verspätete Antworten |
| Sitzungsdauer | Automatische Token-Erneuerung, Offline-Ablauf und anschließende Wiederherstellung |
| Passwort-Reset | Vollständiger Mail- und Browserablauf einschließlich Reload und Wiederherstellung |
| Fehlerlinks | Abgelaufene, ungültige und bereits verwendete Links |
| Regression | Zurück/Vorwärts, mobile und Desktop-Navigation sowie Erhalt der Trackerdaten |

Die folgende Anleitung dient als Referenz. Bestätigte Schritte nur bei
relevanten Änderungen wiederholen. Offene Fälle möglichst automatisieren
und Ergebnisse getrennt von manuellen Nachweisen dokumentieren. Manuelle
Benutzertests auf wesentliche Abläufe und nicht zuverlässig automatisierbare
Prüfungen beschränken.

Mit `npm.cmd run dev` starten und `http://localhost:5173/` in einem
isolierten Browserprofil öffnen. Nur synthetische Konten und ein dafür
vorgesehenes Testpostfach verwenden. Für Registrierung und Passwort-Reset
ein separates, ausdrücklich dafür freigegebenes Testkonto verwenden.
Keine persönlichen Daten oder Passwörter von A/B ändern. Links im selben
Browserprofil öffnen, in dem die Mail angefordert wurde. Pro Schritt nur
Browser, Ergebnis und ggf. bereinigte Fehlermeldung festhalten.

1. **Start und Direktaufrufe.** Abgemeldet Einstellungen öffnen. Erwartet
   werden „Nicht angemeldet“, „Konfiguriert“ und „Noch nicht aktiviert“.
   Jeweils `#/auth-confirm`, `#/auth/confirm`, `#/auth-reset` und
   `#/auth/reset` direkt öffnen und neu laden. Keine falsche Bestätigung,
   kein freigegebenes Reset-Formular. Auch angemeldet wiederholen.
2. **Registrierung.** Ungültige Eingaben prüfen, dann mit einer neuen
   Testadresse registrieren. Die Bestätigungsseite muss erscheinen.
   Adresse für den erneuten Versand eingeben. Auf die Versandbestätigung
   oder eine verständliche Wartezeitmeldung achten. Den neuesten Link öffnen.
   Bestätigung und richtige Sitzung prüfen. Nach Reload darf kein zweiter
   Codeaustausch erfolgen. In der Adresszeile dürfen keine Codes bleiben.
3. **Login und Reload.** Abmelden, einmal mit falschem und dann mit richtigem
   Passwort anmelden. Die Einstellungen müssen das richtige Konto und nach
   kurzer Prüfung „Verbindung geprüft“ zeigen. Seite neu laden und denselben
   Zustand prüfen. Bei Abmeldung müssen Profil und Eingaben verschwinden.
4. **Profil.** Ursprünglichen synthetischen Namen merken, ändern, neu laden
   und vergleichen. In den Browser-Entwicklertools nur Anfragen an
   `*/rest/v1/profiles*` blockieren. Speichern muss einen Fehler anzeigen.
   Blockade aufheben, „Verbindung und Profil erneut prüfen“ wählen, Namen
   vergleichen und Ausgangswert wiederherstellen. Kein automatischer
   zweiter Schreibversuch.
5. **Netzwerk.** Im Netzwerktab „Offline“ einschalten. Lokale Sitzung
   und Nichterreichbarkeit müssen getrennt erscheinen. Wieder online
   schalten. Die Prüfung muss selbstständig enden. Bei blockierten
   Auth-Anfragen spätestens nach der Frist eine Fehlermeldung oder
   Nichterreichbarkeit erwarten. Sperre entfernen und erneut prüfen.
6. **Kontowechsel.** In zwei Tabs desselben Browserprofils mit gedrosseltem
   Netzwerk Profil A laden, abmelden und B anmelden. Nach Rückkehr zur
   normalen Geschwindigkeit dürfen weder Name noch Formularentwürfe von A
   bei B erscheinen. Abmeldung in beiden Tabs prüfen.
7. **Token und Ablauf.** Tab im Vordergrund bis zur regulären automatischen
   Token-Erneuerung offen lassen. Die Verbindung muss die Prüfung wieder
   abschließen. Für einen zweiten Durchlauf vor der Erneuerung offline
   gehen und die Gültigkeitsdauer abwarten. Keine aktive abgelaufene Sitzung
   anzeigen. Wieder online gehen und Wiederherstellung oder erneute Anmeldung
   prüfen. Keine Token kopieren oder Laufzeiten im Dashboard ändern.
8. **Passwort vergessen und Reset.** Im separaten Testkonto Reset-Mail
   anfordern. Den gültigen Link öffnen und nach abgeschlossener Prüfung
   einmal neu laden. Abweichende Passwörter müssen abgewiesen werden.
   Nur am dafür freigegebenen Testkonto den Wechsel abschließen. Reload
   darf das Formular nicht erneut freigeben. Abmelden, neues Passwort
   prüfen und über die Kontoeinstellungen den Ausgangszustand wiederherstellen.
9. **Fehlerlinks.** Verwendete Bestätigungs- und Reset-Links erneut öffnen.
   Außerdem einen abgelaufenen Testlink und einen ungültigen Link prüfen,
   etwa `/?auth=reset&error=access_denied#/auth/reset`. Keine Erfolgsmeldung
   oder Rohdaten anzeigen. Erneute Mailanforderung muss möglich sein.
10. **Regression.** Browser-Zurück/Vorwärts, Navigation auf Handybreite und
    Desktop sowie unveränderte lokale Trackerdaten prüfen. Den visuellen
    Eingabefeldfehler für 8.1 getrennt erfassen.

Vor der Veröffentlichung die offenen Nachweise dokumentieren. Falls ein
Redirect abgewiesen wird, Befund ohne Link dokumentieren und vor Änderungen
am Supabase-Dashboard die Zustimmung einholen.

## Vorgezogene lokale Erweiterungen 8.1

Die Tracker verwenden den bisherigen Storage-Adapter. Sie bleiben im gleichen Browserprofil kontoübergreifend sichtbar. Bis 7.4 getrennte Browserprofile für unterschiedliche Personen verwenden. Keine automatische Übernahme in die Cloud.

- **Habits, Aufgaben und Schule** – Symbol über die Vorschau wählen. Kategorien direkt im Aufgabenformular erstellen und bearbeiten. Vorlagen werden bei Auswahl gespeichert, auch wenn das Formular anschließend geschlossen wird. Archivieren erhält Verknüpfungen. Löschen ist auf unbenutzte eigene Kategorien begrenzt. Fachvorlagen setzen Name, Kürzel, Icon und Farbe. Die Schulübersicht zeigt Fristen und getrennte Noten und Punkte. A/B manuell im Stundenplan wählen. Die Hauptkarte kennzeichnet ihren A-Wochen-Hinweis.
- **Lesen** – Genres im Formular kombinieren und über das Zahnrad am Genrefilter verwalten. Lokales Schema 2 wurde um optionale Felder ergänzt. Der Leser berücksichtigt das frühere Einzelgenre inklusive Kommas unverändert. Beim Bearbeiten wird es als Liste gespeichert. JSON-Import und Export berücksichtigen Katalog, Archiv, Präferenzen und Metadaten. Ältere App-Versionen können neue Felder ablehnen. Vor einem Downgrade Sicherung behalten.
- **Online suchen** – Im Buchformular die optionale Suche öffnen. Ab drei Zeichen sendet sie nach 550 ms den Suchbegriff an [Open Library](https://openlibrary.org/dev/docs/api/search). Die Ausgabe liefert verfügbare Seitenzahlen und Beschreibungen. Bis zu 50 Varianten pro Werk. Keine Zugangsdaten nötig. Suchantworten für fünf Minuten im Arbeitsspeicher, maximal 30 Einträge und mindestens 1,05 Sekunden zwischen API-Starts je Tab. Cover können auch beim späteren Anzeigen IP-Adresse und Buchinteresse offenlegen. Gespeicherte Texte sind lokal verfügbar, externe Bilder brauchen ggf. Internet.
- **Bücher entdecken** – Interessen oder Vorschläge auswählen und den angezeigten Begriff ausdrücklich abrufen. Bis zu 30 Kandidaten werden lokal nach Genre, Autor, Bewertung, Sprache, Wunschliste und Feedback gewichtet. Nur passende Reihen erscheinen. Ohne Übereinstimmung gibt es allgemeine Treffer. Keine Übertragung der gesamten Bibliothek. Der Dienst eignet sich für kleine interaktive Abfragen. [Nutzungsgrenzen](https://openlibrary.org/developers/api), Bild- und Textrechte, Datenschutz und Last vor Veröffentlichung erneut prüfen.
- **Statistiken** – Der Statistikbutton einer Fachseite öffnet die zugehörigen Details. Zentral gelten gemeinsame Zeiträume einschließlich freier Grenzen. Vergleich nur bei festen Perioden. Die Jahreszielanzeige nennt ihr Bezugsjahr. Lese-Seitenzahlen beziehen sich auf abgeschlossene Bücher. Die bisherigen Fachansichten behalten teils eigene Filter.

### Prüfstand und Grenzen

Lokal bestanden sind Lint, 101 Node-Tests, TypeScript und Vite-Build. Zusätzliche Prüfskripte sind außerhalb der CI und benötigen keine Produktionsabhängigkeiten. Bei Bedarf einmalig im Projekt mit `npm.cmd install --prefix .local-checks --ignore-scripts --no-save @electric-sql/pglite playwright-core` bereitstellen.

- `node .local-checks/verify.mjs` führt 001–005 in einem flüchtigen PGlite mit simulierter Auth-Umgebung aus. Prüft ein Altgenre mit Komma, eigenen Lesezugriff sowie fremdes Lesen und Ändern am Buch. Das ersetzt keine reale RLS-Matrix. **004 und 005 sind nicht auf Supabase angewendet.** Sie ergänzen bestehende Tabellen ohne Policy-Änderung. Vor realer Ausführung Freigabe einholen.
- `node .local-checks/browser.mjs` nach Build mit installiertem Edge. Separates Testprofil, 375 px hell und 1280 px dunkel, Registrierungsrahmen, Icon- und Vorlagenauswahl, Aufgabenformular, Statistikdetails und Buchformular. Verwendet die echte Tolkien-Suche und Ausgabendaten, speichert zwei Genres, lädt neu und betätigt die Wunschlistenaktion. Andere externe Anfragen einschließlich Cover und Supabase sind gesperrt.
- Offen bleiben vollständige Abnahme auf echten Geräten, visuelle Prüfung der Kontraste und Cover, seltene Ausgaben, vollständige Trend- und Serienauswertungen sowie die bisherigen offenen Auth-Fälle.

## Lokale Korrekturen und Tracker · Abschnitte 1 und 2

### Abschnitt 1 · Lesen und Aufgaben

- Der Filter benutzte bisher eine Mindestbewertung. Die Auswahl gruppiert jetzt nach ganzzahligem Anteil inklusive halber Sterne und kombiniert Status, Genre und Abschlussjahr. Ohne Bewertung ist separat wählbar.
- Leseseite und Dashboard waren fest auf 2027 eingestellt. Die Schnellaktion verwendete ein UTC-Datum vom Laden der Seite. Das konnte vom lokalen Abschlussdatum abweichen. Welcher Fall ein bestimmtes persönliches Buch betraf, wurde nicht anhand privater Daten überprüft. Beide Ansichten verwenden jetzt dasselbe Zieljahr. Die Auswahl wird lokal gespeichert. Ohne Auswahl gilt das lokale Kalenderjahr. Gespeicherte Zielwerte bleiben jahresbezogen. Nur gelesene Bücher mit bekanntem Abschlussdatum zählen pro ID einmal. Datum über Bearbeiten korrigieren. Historische undatierte Bücher bleiben undatiert.
- Genre-Chips umbrechen einzeln. Verwaltung über die Einstellungen am jeweiligen Filter. Empfehlungen verwenden gemeinsame Werk-, ISBN- und Titel/Autor-Prüfung über alle Reihen. Die bisher unabhängigen Filter lieferten Überschneidungen. Nur Sprachübereinstimmung reicht nicht für persönliche Vorschläge. Bei explizitem Abruf werden bekannte Autoren und Genres als entsprechende Suchfelder an Open Library geschickt, optional mit Sprachfilter. Unvollständige Metadaten begrenzen die Zuordnung.
- Zuvor wählte die Aufgabenkarte teils den ältesten offenen statt des angezeigten Termins und zeigte nur den letzten Abschluss. Aktive Listen zeigen jeweils das passende offene Vorkommen pro Aufgabe. Erledigt zeigt alle gespeicherten Abschlüsse, filtert nach lokalem Erledigungsdatum und erlaubt die Einzelrücknahme. Hausaufgaben verwenden dieselben Einträge und Schaltflächen für offen und erledigt.

### Abschnitt 2 · Sport und Lernzeit

- 43 optionale Sportvorlagen, gemeinsame Symbolauswahl und kontrastabhängige Symbolfarbe. Die Sportverwaltung hält Referenzen über die ID stabil. Archivierte Sportarten bleiben in der Historie. Direkte Löschung ist nur ohne verknüpfte Einheiten möglich. Lokal bestimmt die Listenposition die Reihenfolge, für Sync ist sort_order vorgesehen.
- Pomodoro, Deep Focus, individuelle Dauer und Stoppuhr unter Schule → Lernzeit. Für die Speicherung wird ein Fach benötigt. Zeitstempel und akkumulierte Sekunden überstehen Navigation und Neuladen. Nach einer Lernphase läuft die Pause automatisch. Der nächste Zyklus wird bewusst gestartet, damit im Hintergrund keine fiktiven weiteren Lernphasen entstehen. Erst beim Speichern entsteht ein Eintrag mit gerundeten Minuten und lokalem Speicherdatum. Keine Aufteilung über Mitternacht. Ton und Browserhinweis sind optional, nur in der geöffneten Timeransicht möglich und bei Gerätesperre nicht garantiert.
- Lokales Schema 3 nutzt den bisherigen zentralen Schlüssel. Vor dem Upgrade wird der validierte v2-Originaltext unter life-2027.migration-backup.v2. mit Zeitstempel gesichert. Bei fehlgeschlagener Sicherung bleibt die Quelle unverändert und der Adapter sperrt Schreibzugriffe. Bestehende Timer erhalten Stoppuhr als Modus. Alte Exporte bleiben importierbar. SQL 005 ergänzt Timer und Sportarten ohne neue Policies. Der isolierte Test prüft auch Altwerte und fremde Lese- und Änderungsversuche.
- Prüfungen nach Abschnitt 1 mit 97, nach Abschnitt 2 mit 101 lokalen Tests. Jeweils Lint, TypeScript, Build und Diff-Prüfung. `node .local-checks/workflows.mjs` prüft nach Build offline in Edge bei 375 und 1280 px den Jahreswechsel im Filter, Genre-Chips, Hausaufgaben, Wiederöffnung über Aufgaben, Timer-Neuladen und Sportarchiv. Echte Benachrichtigungsberechtigungen und physische Geräte sind nicht Teil dieser Tests.

### Nachprüfung des Jahresleseziels

Der Vorher-Test mit zwei regulären Abschlüssen für 2026 ergab bereits 0 → 1 → 2. Reproduzierbar scheiterte die zentrale Validierung bei einem synthetischen v2-Buch mit deutschem Datum. Ein fehlendes Datum schloss einzelne Bücher aus. Das gewählte Zieljahr ging beim Neuladen verloren. Der konkrete Inhalt persönlicher Bücher wurde nicht ausgelesen. Eindeutige deutsche Datumswerte und ISO-Zeitstempel werden nun vor der Validierung auf den angegebenen Kalendertag abgebildet. Vor einer Korrektur im zentralen Speicher bleibt der Originaltext gesichert. Unbekannte Abschlussdaten lassen sich über „Welche Bücher zählen?“ ergänzen. Unter „Lesen“ und auf dem Dashboard gilt dieselbe Berechnung. Der Test `node .local-checks/goal.mjs` prüft beide Breiten, Schnellaktion, Formular, Wechsel 2026/27, Neuladen, Dashboard, Altbestand und Nachtrag. Der Browser-Test mit Open Library prüft außerdem ein übernommenes Buch mit Abschlussdatum.

Zusätzlich enthielt das Dashboard eine statische zweite Lesekarte mit null Seiten und einem veralteten Hinweis zum Jahresziel. Diese Karte und der Ziele-Platzhalter sind entfernt. Der Bibliotheksfilter verändert die Jahreszählung nicht.

### Module und Schnellaktionen

Unter Einstellungen → Personalisierung → Meine Lebensbereiche lassen sich Bereiche ausblenden, favorisieren und innerhalb ihrer Gruppe mit Pfeilen oder Ziehen verschieben. Dashboard und Einstellungen bleiben verfügbar. Auf dem Handy enthält „Mehr“ die übrigen Seiten. Die ID ist zugleich die Hash-Route. Die Registrierung in `src/lib/modules.ts` steuert Navigation, Dashboard, Statistik und Schnellaktionen. Ausblenden ändert keine Tracker-Daten.

Das Plus öffnet Aufgabe, Training und Notiz. Bis zu vier Einträge sind wählbar. Ausgeblendete Aktionen behalten ihren Platz in der Auswahl. Ohne aktive Aktion entfällt das Plus. Die Formulare speichern im jeweiligen Tracker. Fehlt ein aktives Fach, beginnt die Schulaktion mit der Fachanlage.

### Notizen und lokale Profile

Text und Checkliste können in derselben Karte stehen. Kategorien entstehen durch Eingabe und sind anschließend wiederverwendbar. Listenpunkte bleiben unabhängig von Aufgaben. Löschen verschiebt die Karte in den lokalen Papierkorb. Der Editor speichert nach 350 ms Pause und beim Verlassen. Bei einem Fehler den Text vor einem erneuten Laden kopieren.

Schema 4 belässt Alttracker im gemeinsamen Browserbestand. Vor der Migration bleibt der Originaltext gesichert. Nur Navigation, Schnellaktionen und Notizen sind ab jetzt nach Gast bzw. Konto-ID getrennt. Export und Zurücksetzen betreffen die gemeinsamen Tracker und das aktuelle Profil. Der Import verweigert fremde Profilbereiche. Ein älteres Backup ohne Profilbereich lässt bestehende Notizen unangetastet. Diese Zuordnung schützt innerhalb der Anwendung. Personen mit Zugriff auf das Browserprofil können den lokalen Speicher lesen. Es gibt keine automatische Cloud-Übernahme.

SQL 006 ergänzt `user_settings.navigation` und `notes` mit Eigentümerprüfung, Revision und Löschzeitpunkt. Der JSON-Inhalt ist für die Notizfelder einschließlich Checkliste vorgesehen. Die Migration wurde ausschließlich in PGlite geprüft. Geräteübergreifende Konfliktauflösung und Trennung der älteren Tracker gehören zu 7.4.

### Lokale Abnahme

Nach `npm run build` verwendet `node .local-checks/personal.mjs` wie die weiteren Edge-Skripte ein isoliertes Browserprofil mit synthetischen Daten. Der Test umfasst Direktformulare, Profiloptionen, Schulaufgaben bei deaktivierter Aufgabenseite, Autosave, Archiv, Papierkorb und simulierte Schreibfehler bei 375 und 1280 Pixeln. `node .local-checks/verify.mjs` verwendet eine flüchtige PostgreSQL-Instanz mit simulierten Rollen für alle sechs Migrationen. Die Zusatzprüfungen benötigen separat installiertes playwright-core mit Edge bzw. @electric-sql/pglite.

## Abschnitt 5

Unter Dashboard bearbeiten lassen sich Karten hinzufügen, anheften, in ihrer Gruppe verschieben und skalieren. Die Tages-Serie zählt aufeinanderfolgende Kalendertage mit Eintrag. Neue Browser ohne Daten starten auf der Basis-URL mit einer überspringbaren Einrichtung. Direkte Seitenlinks bleiben direkt erreichbar. Die Auswahl wird laufend gespeichert. Unter Personalisierung → Design stehen sechs Paletten mit System-, Hell- oder Dunkelmodus bereit. Das Profil nutzt Schema 5 und später das vorhandene JSON-Feld in user_settings. Es gibt keine neue SQL-Migration. Der Edge-Test board.mjs deckt Einrichtung, Überspringen, Layout, Design und Modulwechsel ab.

## Abschnitt 6

Die lokale Suche öffnet sich per Strg/Cmd+K. Pfeile und Eingabetaste öffnen den Treffer im Originalformular. Der Kalender vereint Monats-, Wochen-, Tages- und Agendaansicht. Die Agenda umfasst 14 Tage. Die Wochenansicht speichert Wochenziele, freie Notizen und Reflexionen unter dem lokalen Montag. Die A-Woche hat einen veränderbaren Bezugsmontag (Vorgabe 05.01.2026). Ferien unterdrücken den Stundenplan. Flexible Habits ohne festen Tag erscheinen erst bei einem tatsächlichen Eintrag. Geplantes Training ist ein Kalendertermin. Ein Training wird separat im Sportbereich erfasst. Terminänderungen gelten für die ganze Serie. Der Rückblick zählt Abschlüsse, Trainings und Dauer, Lernzeit und Habit-Quote. Seitenzahlen werden mangels lückenloser täglicher Ausgangswerte nicht hochgerechnet. Schema 6 ergänzt optionale Profilfelder. SQL 007 mit RLS für calendar_events und weekly_plans in user_settings wurde isoliert getestet. Browserprüfung über .local-checks/planner.mjs.

## Abschnitt 7

Unter Einstellungen → Papierkorb kann man nach Titel bzw. angezeigtem Inhalt und Lebensbereich filtern. Die Auswahl gilt für sichtbare Treffer. „Papierkorb vollständig leeren“ bezieht sich nach ausdrücklicher Bestätigung auf das gesamte aktuelle Profil, auch bei aktivem Filter. Es gibt keine automatische endgültige Löschung. Bereits erstellte Sicherungen bleiben erhalten.

Notizen und Kalendertermine bleiben mit Löschzeitpunkt am Original gespeichert. Die bisher gemeinsamen lokalen Aufgaben, Hausaufgaben, Habits, Bücher und Sporteinträge wechseln beim Löschen mitsamt ihren Verlaufsdaten in den persönlichen Papierkorb. Der gemeinsame Speicheradapter schreibt aktive Daten und Profil zusammen. Auf diese Weise gelangen gelöschte Einträge weder in die aktiven Statistiken noch in den Export anderer Profile. Bei Wiederherstellung erscheinen diese Tracker wieder im gemeinsamen lokalen Bestand. Das Browserprofil bleibt eine gemeinsame Vertrauensgrenze bis 7.4.

Die Wiederherstellung prüft die ursprüngliche ID. Eine Kollision stoppt die gesamte Auswahl. Fehlende Kategorien und Schulfächer werden aus der gespeicherten Zuordnung ergänzt. Bestehende Zuordnungen einschließlich archivierter Kategorien bleiben erhalten. Für Serien gilt die Wiederherstellung einschließlich aller erledigten Termine. Das Entfernen einzelner Serienvorkommen ist nicht vorgesehen.

Die jüngste Rücknahme erscheint für maximal 15 Sekunden. Bis zu acht Aktionen bleiben innerhalb ihrer eigenen Frist verfügbar. Rücknahmen prüfen vor dem Schreiben den betreffenden Datensatz. Bei neuerer Bearbeitung bleibt dieser erhalten. Eine Rücknahme ist auch für Aufgabenstatus, Habit-Einträge, Buchstatus und die Archivierung von Notizen und Kategorien verfügbar. Der lokale Speicher prüft vor dem Schreiben auf abweichende Daten anderer Tabs. Eine gleichzeitig laufende geräteübergreifende Bearbeitung benötigt weiterhin die Konfliktlösung aus 7.4.

Die Migration 6 → 7 sichert die alte Quelle und erhält vorhandene Notiz- und Terminmarkierungen. Die ursprünglichen SQL-Tabellen enthalten bereits deleted_at. Es gibt keine zusätzliche Papierkorbtabelle. Die produktive Übertragung dieser Markierungen ist offen. Die isolierte Prüfung verify.mjs erprobt die Markierung und Rücknahme an Büchern, Notizen und Kalenderterminen. recovery.mjs prüft in Edge bei 375 und 1280 Pixeln die Rücknahme, Mehrfachauswahl, Löschbestätigung und Persistenz. Alle Browserprüfungen arbeiten mit getrennten Testprofilen.

### Prüfstand nach Abschnitt 7

113 lokale Tests einschließlich der ursprünglichen 105, Lint, TypeScript und Produktionsbuild bestanden. Die sieben Edge-Skripte board, planner, recovery, goal, workflows, personal und browser liefen auf dem Produktionsbuild mit 375 und 1280 Pixeln. Die Live-Suche bei Open Library wurde mit einem synthetischen Suchbegriff auf der mobilen Breite geprüft. Die isolierte Datenbankprüfung umfasst alle sieben SQL-Dateien. Reale Supabase-Konten und physische Geräte waren nicht beteiligt.

## Abschnitt 8

Aufgaben, Hausaufgaben, Prüfungen, Habits und Kalendertermine einschließlich geplanter Trainings haben eine aufklappbare Erinnerungsauswahl. Mehrere relative Zeiten und ein Einzelzeitpunkt sind kombinierbar. Ohne Terminzeit gilt die gewählte Ortszeit (Vorgabe 09 Uhr). Flexible Habits ohne feste Tage verwenden den Einzelzeitpunkt. Für Serien berechnet die App ab Einrichtung die fälligen Hinweise und eine Vorschau für die nächsten Wochen. Tage und Wochen werden im lokalen Kalender abgezogen, Minuten als Zeitspanne. Bei Zeitumstellung gilt die Auflösung des lokalen JavaScript-Datums. Einmalige Verschiebungen behalten ihren absoluten Zeitpunkt.

Die Glocke zeigt fällige, ungelesene und anstehende Hinweise. Gelesen, verschoben, entfernt und zugestellt sind je Profil und Vorkommen gespeichert. Abgeschlossene, gelöschte oder archivierte Quellen fallen aus der Berechnung. Die Prüfung läuft alle fünf Sekunden und beim Wiederöffnen. Web Locks koordinieren verfügbare Tabs, der Speicheradapter vergleicht den letzten Stand und gleicht reine Zustelländerungen ab. Bei abweichenden Tracker-Daten den älteren Tab nach Sicherung offener Eingaben neu laden. Ohne Web Locks gibt es keine harte Garantie für gleichzeitige Schreibzugriffe. Ruhezeiten unterdrücken externe Signale. Der Hinweis bleibt in der App.

Browserhinweise und Ton sind optional. Die [Notification API](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API) erfordert eine Freigabe und unterstützt direkte Benachrichtigungen je nach Browser unterschiedlich. Bei Drosselung, Gerätesperre und geschlossenem Browser gibt es keine zuverlässige pünktliche Zustellung. Ein Service Worker ist kein dauernder Timer. [Web Push](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) erfordert eine Push-Infrastruktur und einen aktiven Service Worker. Auf [iOS und iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) gelten zusätzliche Voraussetzungen für Home-Bildschirm-Webapps. Für eine spätere native App kommt die [lokale Zeitplanung von Capacitor](https://capacitorjs.com/docs/apis/local-notifications) infrage. Keine dieser Hintergrundlösungen ist aktiviert.

Fokus ist über Kopfzeile, Aufgaben, Hausaufgaben, Lernzeit, Widget oder konfigurierbares Plus erreichbar. Die vier Modi teilen sich timerState. Eine alte lokale Schulstoppuhr bleibt im Gastbestand bis zur bewussten Bedienung. Neue Sitzungen sind profilbezogen. Beenden friert die Zeit ein. Erst Sitzung speichern übernimmt Sekunden, automatische Pausenzeit, optionale Notiz und gegebenenfalls Aufgabenabschluss. Nur mit Fachzuordnung entstehen gerundete Lernminuten. Manuell angehaltene Zeit wird ausgeklammert.

Schema 8 liest alte Sicherungen, sichert vor Migration und ergänzt optionale Profilfelder. SQL 008 bereitet reminder_rules und focus_sessions mit erzwungener RLS sowie notification_settings vor. Nur PGlite wurde verwendet. Lokaler Prüfstand mit 120 Tests und zusätzlichem Edge-Ablauf alerts.mjs für Verschieben, Neuladen und Fokus mit deaktivierter Schule.

## Abschnitt 9

Die App zeigt lange Aufgaben- und Bücherlisten in Schritten von 40 Einträgen und Suchtreffer in Gruppen von 25 an. Buchcover laden bei Bedarf. Kalender und Statistik verwenden bereits berechnete Ergebnisse erneut. Lange Aufgabenserien überspringen frühere Zeiträume. Formulare und das mobile Menü nutzen native Dialoge mit Tastatursteuerung und Fokusrückgabe. Für niedrige Fenster, sichere Bildschirmränder und reduzierte Bewegung gelten gemeinsame Darstellungsregeln.

Beim Entfernen einer Note wird die Verknüpfung zur Prüfung gelöst. Verwendete Fächer sind vor endgültigem Löschen geschützt. Änderungen am Habit-Startdatum erhalten den Häufigkeitsverlauf. Für mehrere Änderungen am selben Tag gilt die letzte.

### Messung im Produktionsbuild

node .local-checks/performance.mjs misst in Edge bei 1280 × 850 Pixeln den Median von drei Durchläufen bis zum Zielelement plus zwei Animationsframes. Vergleich mit 85845fd auf demselben System. Nach dem leeren Start folgen 1.200 synthetische Aufgaben und 450 Bücher mit blockierten Coveranfragen, insgesamt 419.996 JSON-Zeichen. Die Suche beginnt mit der Eingabe. Die Werte für den JavaScript-Heap sind Momentaufnahmen und hängen von der Speicherbereinigung ab.

| Ansicht | Millisekunden vorher → nachher | DOM-Elemente | Heap in MiB |
|---|---:|---:|---:|
| Start | 34 → 19 | 272 → 272 | 7 → 7 |
| Aufgaben | 1034 → 908 | 30591 → 1594 | 50 → 25 |
| Lesen | 1095 → 900 | 14714 → 1597 | 60 → 30 |
| Kalender | 615 → 419 | 693 → 693 | 78 → 33 |
| Statistik | 928 → 910 | 315 → 315 | 81 → 13 |
| Suche | 240 → 40 | 23119 → 921 | 78 → 15 |

Das Einstiegsskript sank komprimiert von 154,19 auf 151,80 kB. Der geringe Zeitunterschied bei der Statistik lässt keine belastbare Aussage über eine Beschleunigung zu.

### Lokale Abnahme

Lint, TypeScript, Produktionsbuild, Git-Diff-Prüfung, alle 124 lokalen Tests und die isolierten SQL-Migrationen in PGlite bestanden. Die Tests umfassen unter anderem ältere Speicherstände, Export und Import, Aufgabenserien, Papierkorb und Häufigkeitsverläufe.

In Edge liefen alle zehn funktionalen Skripte unter .local-checks erfolgreich. Darunter waren das Leseziel mit zwei aufeinanderfolgenden Abschlüssen und Neuladen, die Buchsuche bei Open Library, die erneute Benotung nach Löschen einer Note, Rückgängig, Erinnerungen und Fokus. quality.mjs prüfte elf Seiten in je zwei Fensterformaten für 320, 375, 390, 430, 768, 1024, 1280 und 1920 Pixel. Alle 176 Ansichten bestanden die automatischen Prüfungen auf horizontalen Überlauf und erkennbare Namen sichtbarer Bedienelemente. Tastatur und Dialoge sowie Kontraststichproben in zwölf Designkombinationen bestanden. Diese Prüfungen ersetzen weder eine vollständige WCAG-Prüfung noch Tests mit Screenreadern und realen Mobilgeräten.

### Ergänzung zu Abschnitt 9 – Schule und Statistiken

Die Grundregeln für Filter, Karten und Diagramme lagen in einer Medienabfrage bis 620 Pixel. Sie gelten nun auf allen Bildschirmgrößen. Bis 510 Pixel steht eine Kennzahl pro Zeile, bis 1100 zwei und darüber drei. Die Pfeile verschieben feste Zeitabschnitte. Bei freier Auswahl und Gesamtzeitraum werden die Grenzen direkt angezeigt.

Die Hauptnavigation öffnet #/statistics mit allen aktiven Auswertungen und Vorperiodenvergleich für feste Zeiträume. Die Tracker öffnen #/statistics/tasks, #/statistics/school, #/statistics/sport, #/statistics/reading oder #/statistics/habits. Beide Statistikzugänge im Lesebereich verwenden dieselbe Seite. Ist die Gesamtübersicht deaktiviert, bleiben die Einzelrouten erreichbar. Inaktive Module führen beim Direktaufruf zum Dashboard.

Das Fachmittel gewichtet jedes aktive Fach mit einem Durchschnitt gleich und trennt Noten von Punkten. Trainingsplanung zählt Terminstarts im aktiven Kalender. Erfasste Sportaktivitäten bestimmen Dauer und absolvierte Einheiten. Die Leseauswertung ordnet Seiten den abgeschlossenen Büchern zu. Die zusätzliche Kalenderübersicht und das Jahresziel beziehen sich auf das Enddatum des Filters. Die bisherige Berechnung des Jahresleseziels bleibt unverändert.

In der Schulübersicht entfiel nur die untere Aktionsgruppe. Noten, Prüfungen, Hausaufgaben und Lernzeit bieten weiterhin die Formulare an. Der Timer ist unter Lernzeit verfügbar. Fach hinzufügen und Statistiken bleiben oben.

Bei einem Speicherfehler im Notizeditor darf der Hashwechsel die Eingaben nicht verwerfen. Die App liest die Adresse nach den Navigationsprüfungen des Editors erneut. Der Fehlerfall wurde bei 375 und 1280 Pixeln reproduziert und nach der Korrektur erfolgreich geprüft.

Nachprüfung mit 128 lokalen Tests, Lint, TypeScript, Produktionsbuild, Git-Diff-Prüfung, PGlite und elf funktionalen Edge-Skripten. Die Statistikprüfung umfasst alle fünf Bereiche, globale Navigation, sieben Filter, acht Breiten und zwölf Designkombinationen. Die bisherige Layoutprüfung mit 176 Ansichten bestand ebenfalls. Die erneute Einzelmessung nach obigem Verfahren ergab im Median 26 ms für den Start, 914 ms für Aufgaben, 926 ms für Lesen, 433 ms für den Kalender, 909 ms für Statistiken und 28 ms für die Suche. Die erweiterte Statistikansicht enthält 430 DOM-Elemente. Das Einstiegsskript umfasst 152,05 kB gzip.

### Nachprüfung von Abschnitt 8

Die Fokusstatistik ist in der Sitzungsliste und nach der ersten gespeicherten Sitzung in der globalen Statistik verfügbar. Sie zeigt Fokuszeit, automatische Pausen, Sitzungsanzahl, Durchschnitt, Zeit mit Aufgabenbezug und aktive Tage. Nur bestätigte Sitzungen dieses Profils zählen. Die Tageszuordnung folgt dem lokalen Abschlussdatum. Ab jetzt bleibt der Zeitpunkt des Beendens auch beim Bestätigen nach Mitternacht erhalten. Das optionale Feld endedAt der noch offenen Bestätigung ist eine additive Ergänzung von Schema 8. Ältere Sitzungen bleiben unverändert. Lernzeit und Fokuszeit können dieselbe Sitzung beschreiben und werden nicht addiert.

Hausaufgaben lassen sich über die Schulliste auch bei ausgeblendetem Aufgabenbereich bearbeiten. Individuelle Erinnerungen zu Serien verwenden das nächste Vorkommen ab dem ausgewählten Kalendertag, auch bei mehrjährigen Intervallen. Die Benachrichtigungsschnittstelle trennt lokale Auslieferung von der Berechnung. Ein künftiger nativer Zeitplan oder Push-Dienst benötigt eine separate Anbindung. Die bestehende Schnittstelle fordert nur auf ausdrückliche Eingabe eine Browserfreigabe an und übergibt für das externe Signal lediglich die Anzahl.

Der Edge-Test delivery.mjs verwendet zwei Tabs, eine simulierte Notification-API und eine kontrollierte Uhr. Ein Hinweis wurde bei bereits geladener App offline genau einmal signalisiert, die Verschiebung in die Ruhezeit nur intern angezeigt und der Lesestatus nach Neuladen geprüft. Bei fehlenden Web Locks bleibt das Risiko gleichzeitiger Zugriffe. Eine Signalgarantie bei geschlossenem Browser oder Gerätesperre besteht nicht. Physische Geräte und reale Systemsignale wurden nicht getestet.

### Gemeinsame Nachprüfung der Abschnitte 8 und 9

Grundlage sind die Anforderungsliste der Nachprüfung und die Projektunterlagen. Ein separater ursprünglicher Master-Prompt lag im Projekt nicht vor. Beide Abschnitte bleiben in der Abnahme.

**Abschnitt 8.** Bei unveränderten Daten verwendet die Glocke die berechneten Serientermine bis zum Wechsel des lokalen Tages weiter. Die Prüfung der Fälligkeit, der Ruhezeit und des Zustellstands bleibt zeitgenau im bisherigen Prüfintervall. alerts.mjs prüft Aufgabenbezug, Verschiebung, Neuladen, Sitzungsabschluss, Statistik und Fokus bei ausgeblendeter Schule. delivery.mjs prüft zwei Tabs mit simulierter Browserfreigabe. Echte Systemmeldungen, Ton bei gesperrtem Gerät und Wiederaufnahme nach Hintergrunddrosselung stehen aus. Die Schnittstelle bereitet spätere Plattformadapter vor.

**Abschnitt 9.** Einstellungen reagieren auf Änderungen des Speicherstatus. Bei erschöpfter Speicherquote zuerst offene Eingaben separat sichern. Unter Daten und Speicher über „Letzten Speicherstand herunterladen“ den gespeicherten Stand als JSON retten. Das liest und validiert das aktuelle Schema ohne weiteren Speicherversuch. Enthalten sind die gemeinsamen Tracker und nur der aktive Profilbereich. Bei beschädigten oder unbekannten Daten bleibt die Rettung gesperrt. Die Datei lässt sich nach Prüfung der Vorschau im passenden Profil importieren. backup.mjs simuliert das volle Profil und prüft unveränderte Originaldaten sowie den Import in ein frisches Browserprofil.

**Prüfergebnis.** 133 lokale Tests bestanden ohne Auslassungen, ebenso Lint, TypeScript, Produktionsbuild und PGlite mit 001 bis 008. Alle 14 funktionalen Edge-Skripte bestanden im Verlauf der Prüfung. Die zunächst fehlende Beschriftung der Buchsuche wurde ergänzt und fields.mjs anschließend erfolgreich wiederholt. Die 3.200 Kontrollen zählen wiederholte Prüfungen von Feldern und Absendeelementen in 21 Abläufen, acht Breiten und zwei Fensterformaten. Geprüft werden unter anderem Beschriftung, Breite und Erreichbarkeit der Mitte nach Scrollen. quality.mjs prüft zusätzlich 176 Ansichten, Tab und Umschalt+Tab in der Suche sowie Kontraststichproben einschließlich Feldrand und Platzhalter in zwölf Designkombinationen. Keine vollständige WCAG- oder Geräteabnahme.

**Einzelmessung.** performance.mjs ohne parallele Browserläufe ergab als Median über drei Durchläufe 19 ms für den leeren Start, 913 ms für Aufgaben, 909 ms für Lesen, 421 ms für Kalender, 908 ms für Statistik und 31 ms für Suche. Die Messung belegt keinen wesentlichen Geschwindigkeitsgewinn beim Laden großer Bestände. Langsame Hardware, echte Touch-Bedienung, Bildschirmtastatur, sichere Ränder, Screenreader und weitere dynamische Formularzustände bleiben zu prüfen.

## UI/UX-Überarbeitung nach Abschnitt 9

### Erscheinungsbild und Bedienung

src/ui.css enthält je eine helle und dunkle Palette für Pastell-Lila, Salbeigrün, Pastellblau, Rosé, Sand und Beige sowie Neutrales Grau. System folgt der Betriebssystemeinstellung. Die Variablen --paper, --surface, --soft, --muted und --ink bilden die fünf Grundfarben. --accent und --on-accent bilden ein stärker kontrastierendes Paar für Aktionen. --field, --hint, --grid, --axis, --chart und --heat steuern Eingaben und Auswertungen. Individuelle Farben werden beim Wechsel beibehalten. Neue Einträge können die aktuelle Akzentfarbe als Startwert verwenden.

Plus Jakarta Sans wird als variable WOFF2 mit lateinischem Zeichensatz lokal ausgeliefert. Quelle ist @fontsource-variable/plus-jakarta-sans mit SIL Open Font License 1.1. Die Oberfläche nutzt Systemschriften als Ersatz. --unit, --row, --gap, --pad und --section steuern Abstände. Kompakt, Standard und Großzügig ergeben bei 1280 Pixeln beispielsweise 14, 22 und 30 Pixel Karteninnenabstand.

PageHeader gruppiert Aktionen. MoreActions verwendet die native Popover-Funktion des Browsers mit Escape und Klick außerhalb. Die drei Punkte öffnen seltene Aktionen bei Aufgaben, Habits, Büchern und Sporteinträgen. „Öffnen“ bei Büchern führt zum vorhandenen Buchformular. EmptyState bietet kontextabhängige Hinweise und Aktionen. Reduzierte Bewegung wird über prefers-reduced-motion berücksichtigt.

Die Einstellungen enthalten Allgemein mit Kalenderstartansicht, Meine Lebensbereiche, Schnellaktionen, Erscheinungsbild, Dashboard, Benachrichtigungen, Mein Konto, Daten und Speicher sowie Papierkorb. Auf großen Bildschirmen gibt es eine Bereichsnavigation, auf kleinen eine Einzelansicht mit Rückkehr zur Übersicht. Board verwendet in den Einstellungen dieselbe Widget-Verwaltung wie im Dashboard. Der Plus-Button liegt mobil neben der unteren Navigation. Notizen und Editor werden bei Bedarf geladen.

### Kalender, Wochen und Kompatibilität

Monate enthalten vollständige Wochen ab Montag mit Tagen aus Nachbarmonaten. project leitet die Einträge weiterhin aus den Originaldaten ab. Tagesdetails und Kalender verwenden dieselbe gefilterte Auswahl. Auf kleinen Bildschirmen ersetzen Punkte die Titel. Die Tagesdetails öffnen die Einträge oder einen neuen Termin am gewählten Datum. Die automatische Startansicht ist unter 700 Pixeln die Agenda, sonst der Monat. Das Profil kann eine andere Ansicht festlegen.

Die ISO-Kalenderwoche verwendet den Donnerstag der jeweiligen Woche und die Woche des 4. Januar. Neue Ziele liegen als geordnete Liste von id, text und done im Wochenobjekt des lokalen Montags. Vorhandener Freitext bleibt unverändert im Feld goal. Es gibt keine automatische Aufteilung oder rückwirkende Erledigung. Notizen und Reflexionen bleiben erhalten. Die Kennzahlen stammen aus aktiven Bereichen.

Unter Schule → Stundenplan → Stundenplaneinstellungen gilt ohne explizite Modellwahl bei vorhandener Referenzwoche oder A/B-Zuordnungen der bisherige Wechsel. Sonst gilt der normale Wochenplan. Im normalen Modell erscheinen alle gespeicherten Stunden wöchentlich. Bei früher getrennten A- und B-Stunden können deshalb zwei Stunden zur gleichen Zeit sichtbar sein. Rückwechsel stellt die bisherige Auswahl dar. Die Zuordnungen bleiben gespeichert. Das Datum der Referenzwoche bestimmt den Montag von Woche A. Bei alten Beständen ohne Anker bleibt der 5. Januar 2026 die Referenz.

Schema 8 wurde ausschließlich um optionale Profilfelder erweitert. calendarView, density, collapsed, timetableMode und weeks[Montag].goals werden über die zentrale Validierung, den Profiladapter und das Dateiformat gespeichert. Alte Daten benötigen keine Umschreibung. Ältere App-Versionen können neue Profilfelder wegen der strikten Validierung ablehnen. Keine neue SQL-Migration und keine Änderungen an den vorhandenen Migrationen. Die bestehenden Grenzen für gemeinsame lokale Tracker gelten weiter.

### Statistiken und Prüfung

Die globale Statistik und die fünf Einzelrouten bleiben erhalten. Lange Radarnamen werden über eine nummerierte Liste mit Werten zugeordnet. Die fünf Ringe sind in einer separaten Skala beschrieben. Heatmap, Legende, Zukunftsmarkierungen, Serienkarten, Achsen und Tooltips nutzen die aktiven Farben. Die Berechnung des Habit-Fortschritts und des Jahresleseziels blieb erhalten.

135 lokale Tests, Lint, TypeScript, Build, Git-Diff-Prüfung und die isolierten PGlite-Prüfungen von 001 bis 008 bestanden. Im Verlauf bestanden 15 funktionale Edge-Skripte. Darunter sind 176 Seitenansichten, 3.184 wiederholte Feldkontrollen in 21 Abläufen, Kontraststichproben in zwölf Kombinationen sowie Kalender, Wochenliste, beide Stundenplanmodelle, Tastaturmenü und acht lange Habit-Namen. Das Feld für die Wochenzuordnung erscheint im normalen Stundenplan nicht mehr. Die Breiten waren 320, 375, 390, 430, 768, 1024, 1280 und 1920 Pixel. Nach dem Build erzeugt node .local-checks/polish.mjs lokale Screenshots in dist mit synthetischen Daten. Sichtprüfung unter anderem in Salbeigrün dunkel und Pastellblau hell. Keine vollständige WCAG-Abnahme. Reale Geräte, Tastaturen, Touch, Screenreader und reduzierte Leistung bleiben offen.

Zwei getrennte Messläufe von performance.mjs mit je drei Wiederholungen ergaben folgende Mediane in Millisekunden. Der große Bestand enthält 1.200 Aufgaben und 450 Bücher.

| Ansicht | Stand vor UI-Arbeiten | Lauf 1 | Lauf 2 |
|---|---:|---:|---:|
| Leerer Start | 19 | 74 | 78 |
| Aufgaben | 913 | 903 | 907 |
| Lesen | 909 | 933 | 894 |
| Kalender | 421 | 442 | 420 |
| Statistiken | 908 | 901 | 899 |
| Suche | 31 | 31 | 31 |

Der leere Start war langsamer. Eine eindeutige Ursache wurde nicht isoliert. Der Kalender wartet jetzt auf den ersten Eintrag im Monatsraster. Die früheren Messungen warteten auf eine Agendazeile. Das Einstiegsskript umfasst laut Vite 151,30 kB gzip gegenüber 151,25 kB zuvor. Die lokale Schrift hatte 26.400 Byte und im isolierten Test 9 ms Ressourcenlaufzeit. Drei Theme-Wechsel benötigten bis zum zweiten Animationsframe 46, 36 und 36 ms. Das misst keine vollständige Übergangsdauer und keine reale Netzwerklatenz.

## Phase 7.3.5 – lokales Zielmodell

[Modellabgleich, Migrationsmatrix, Backup und SQL-Editor-Anleitung](supabase/PHASE_735.md) · [Inventarabfrage](supabase/audit_735.sql)

Ausgehend von 75bb95d bleibt das lokale Schema 8 erhalten. 009–011 ergänzen kontobezogene Schlüssel, Verweise, Einstellungen, Papierkorb und private Cover-Policies. Die Vorschau arbeitet ausschließlich mit übergebenen Daten. Es gibt keine automatische Übernahme. Der ältere reale Bericht mit 496 Prüfungen betrifft nur 001–003. Der erweiterte RLS-Test setzt 010 voraus und wurde nicht real ausgeführt.

138/138 lokale Tests einschließlich drei neuer Modelltests, Linter, TypeScript, Build und beide PGlite-Läufe erfolgreich. Neuaufbau und Upgrade bis 011 mit 25 Tabellen und 20 Fachbeziehungen geprüft. Edge hat backup.mjs und recovery.mjs bei 375 und 1280 CSS-Pixeln bestanden. Keine physischen Geräte. Realstatus 004–008 unbekannt, 009–011 ausstehend. Lokale Alttracker bleiben im Browserprofil kontenübergreifend sichtbar.

## Dashboard, Navigation, Habit-Tage und Leseziel

„Dashboard bearbeiten“ öffnet einen lokalen Entwurf. Der Griff oben links verschiebt Karten, die Ecke unten rechts ändert ihre Größe. Beide unterstützen Pfeiltasten. Das Zahnrad öffnet Titel, Größenstufen, Anheften und Ausblenden. Rückgängig wirkt im Entwurf. Erst Speichern schreibt die Änderungen in den aktiven Profilbereich. Einstellungen und Dashboard verwenden Board. Schmale Karten verdichten die Anzeige, längere Inhalte bleiben innerhalb der Karte scrollbar.

Die verfügbare Breite entscheidet über 4, 6 oder 12 Spalten. src/lib/grid.ts reserviert das aktive Rechteck und sucht für verdrängte Karten freie Plätze. Alte Layouts behalten ihre IDs, Größenstufen und Pins, auch ein bewusst leeres Layout bleibt leer. Die optionalen Felder instance, visible, settings und grid ergänzen Schema 8 beim Speichern. Position und Größe gelten pro Bildschirmklasse. Titel und Sichtbarkeit gelten im ganzen Profil. [React Grid Layout](https://github.com/react-grid-layout/react-grid-layout) wurde geprüft. Die bestehende Board-Komponente verwendet CSS Grid, Pointer Capture und ResizeObserver ohne zusätzliche Laufzeitabhängigkeit.

Unter Einstellungen → Meine Lebensbereiche können Module verschoben, favorisiert, ausgeblendet und wiederhergestellt werden. Die frühere unveränderte Standardreihenfolge erscheint gruppiert. Eine eigene abweichende Reihenfolge bleibt erhalten. Der Lesetracker verwendet weiterhin die bisherige Jahresberechnung. „Ziel bearbeiten“ öffnet Bücher- und optionales Seitenziel.

Unter Habits → Einträge über das Datum zu einer beliebigen gültigen Woche wechseln. Wochentage direkt umschalten. Für Wochen- und Monatsmengen die Anzahl am ausgewählten Tag speichern. Ein lokaler Tagesstand je Habit-ID, ursprünglichem Erstellungszeitpunkt und Datum überschreibt im aktuellen Profil die geerbte Belegung. Null bedeutet Rücknahme. changedAt erfasst den Änderungszeitpunkt. Der Starttag ist die fachliche Gültigkeitsgrenze. Das Archiv bleibt zugänglich und lässt sich in die Habit-Statistik einschließen. Historische Archivierungsintervalle sind im Altbestand nicht lückenlos belegt.

Ältere Tracker bleiben browserweit gemeinsam. Die Korrekturen in Space.habitDays sind profilspezifisch und im Export enthalten. Die Cloud-Vorschau bricht bei noch nicht abbildbaren Korrekturen explizit ab. Ein Lesegerät mit altem, strengem Schema kann neue optionale Felder ablehnen. Beim Import die aktuelle Version verwenden. Keine automatische Cloud-Übertragung.

Prüfstand mit 143 lokalen Tests, TypeScript, Linter und Produktionsbuild. Edge-Skripte unter .local-checks mit node ausführen. spatial.mjs prüft Altlayout, Maus, emulierte Touch-Eingaben, Neuanordnung, Kollisionen, Entwurfsaktionen, Navigation, Offline-Nachtrag und Zielbearbeitung bei 375, 768 und 1280 CSS-Pixeln. board.mjs, goal.mjs, journeys.mjs, statistics.mjs, fields.mjs, backup.mjs und recovery.mjs ergänzen die Regression. Keine physischen Geräte oder reale Cloud-Synchronisierung geprüft.

## Arbeitspaket B · Daily Score und Tracker

**Aktueller Stand mit Schema 9.** Der bislang gemeinsame Modulbestand bleibt im Gastbereich. Lokale Konten erhalten getrennte Quellen. Bestehende persönliche Profiloptionen bleiben erhalten. Frühere Aussagen zum gemeinsamen Bestand beziehen sich auf ältere Versionen. Vor einem Gerätewechsel die Sicherung des richtigen Profils exportieren. Es gibt noch keine Cloud-Synchronisierung.

Über Tracker → Tracker hinzufügen lassen sich 13 Vorlagen auswählen. Der Klick auf eine Kachel öffnet Verlauf, Kalender und Kennzahlen. Im Dashboard können mehrere Karten desselben Trackers unterschiedliche Zeiträume, Diagramme und Schnelleingaben verwenden. Über Habits → Einträge lassen sich flexible Habits einem Tag zuweisen.

[Bedienung, Berechnungsregeln, Kontotrennung und Grenzen](docs/ARBEITSPAKET_B.md). 156 lokale Tests bestanden, TypeScript, Linter und Produktionsbuild erfolgreich. Die lokale Edge-Abnahme umfasst Tracker bei 375, 768 und 1280 CSS-Pixeln, eine zusätzliche Prüfung von 192 Ansichten und 3184 Feldprüfungen. Keine physische Geräteabnahme. Die isolierten SQL-Proben 001–011 betreffen das bisherige Cloud-Modell.

## Arbeitspaket C · Life Analytics

Über **Life Analytics → Karten auswählen** die Übersicht pro Profil zusammenstellen. Die bisherigen Kennzahlen sind über „Weitere Bereichskennzahlen“ verfügbar. Die Statistikschaltflächen der einzelnen Module öffnen weiterhin ihre vertrauten Detailauswertungen.

Unter **Vergleiche** lassen sich bis zu fünf Reihen kombinieren. Die Zeitraumwahl oben steuert die Auswertung. Für eine zweite Zeitspanne „Eigener Vergleichszeitraum“ aktivieren. Eine benannte Analyse speichern und als verknüpftes Widget oder unabhängige Kopie ins Dashboard aufnehmen. Beide Varianten verwenden dieselben aktuellen Messwerte.

Schema 10 sichert bestehende lokale Daten vor der Migration. Analysen und Konfigurationen bleiben im jeweiligen Profil. [Bedienung, Rechenregeln und Prüfnachweise](docs/ARBEITSPAKET_C.md).
