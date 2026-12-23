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

Die technische Stabilisierung für den öffentlichen Web- und späteren
Native-Deploy ist vorbereitet:

- React Error Boundary mit verständlicher Fehleranzeige
- Sichtbare Hinweise bei Lesefehlern oder Schreibfehlern des lokalen Speichers
- Keine automatische Überschreibung beschädigter lokaler Daten
- Relativer Vite-Base-Pfad für Vercel und spätere Capacitor-Builds
- Deutsche HTML-Sprache, App-Titel und native-taugliche Viewport-Metadaten
- GitHub-Actions-Workflow für Build, Linter und Tests
- Vercel-Konfiguration für `npm run build` und `dist`

In Phase 7.1 werden noch keine Supabase-, Capacitor-, PWA- oder
Store-Funktionen ergänzt.

## Daten

Die App speichert Habits, Aufgaben, Kategorien, Sportdaten, Schul-Daten und
Lesedaten im lokalen Browser-Speicher (`localStorage`). Die Daten bleiben nach
einem Neustart erhalten, sind aber zunächst nur in diesem Browser und auf
diesem Gerät verfügbar.

Beim ersten Start werden drei klar gekennzeichnete Beispieldaten angelegt.
Bestehende gespeicherte Daten werden nicht automatisch überschrieben.

Wenn lokale Daten nicht gelesen oder geschrieben werden können, zeigt die App
einen sichtbaren Hinweis. Schreibvorgänge werden in diesem Fall gestoppt,
damit beschädigte oder nicht lesbare Daten nicht automatisch ersetzt werden.

## Technische Entscheidungen

- **React + TypeScript + Vite:** Moderne, schnelle Grundlage für eine
  komponentenbasierte Webapp.
- **Tailwind CSS:** Design-System und CSS-Basis. Individuelle Komponentenstile
  liegen in `src/index.css`.
- **Recharts:** Responsives Radar-Diagramm.
- **Lucide:** Einheitliche, schlanke Icons.
- **Storage-Adapter:** `src/lib/storage.ts` trennt Speicherung und Oberfläche.
  Dadurch kann später ein Supabase-Adapter eingebunden werden.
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

## GitHub und Vercel manuell einrichten

Die folgenden Schritte werden bewusst nicht automatisch ausgeführt:

### Privates GitHub-Repository

1. Auf GitHub ein neues privates Repository erstellen.
2. Dieses Projekt als Remote hinzufügen:

   ```text
   git remote add origin <REPOSITORY-URL>
   ```

3. Den lokalen `main`-Branch veröffentlichen:

   ```text
   git push -u origin main
   ```

4. In den GitHub-Einstellungen Branch Protection für `main` aktivieren.
5. Den CI-Workflow `CI` als erforderlichen Statuscheck auswählen.

### Vercel

1. Das private GitHub-Repository in Vercel importieren.
2. Das Framework auf Vite setzen.
3. Build-Befehl `npm run build` und Ausgabeordner `dist` verwenden.
4. `main` als Production Branch auswählen.
5. Keine Environment-Variablen oder kostenpflichtigen Dienste hinzufügen.
6. Erst nach ausdrücklicher Zustimmung veröffentlichen oder eine Domain verbinden.

Der Workflow läuft bei Pushes auf `main` und bei Pull Requests gegen `main`.
Er führt Linter, Tests und Produktionsbuild aus.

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

## Nächste Entwicklungsschritte

Die weitere Reihenfolge ist in [ROADMAP.md](ROADMAP.md) dokumentiert. Phase 7.2
beginnt erst nach Abschluss und Prüfung von Phase 7.1.
