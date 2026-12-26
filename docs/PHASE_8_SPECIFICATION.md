# Life Analytics · Technische Spezifikation für Phase 8

**Arbeitspaket B.** Daily Score, Tracker, einzelne Statistikansichten und Widget-Instanzen sind lokal umgesetzt. [Bedienung, Migration und Grenzen](ARBEITSPAKET_B.md). Der folgende Plan dokumentiert den ursprünglichen Gesamtumfang.

**Nachtrag zur lokalen UI-Freigabe.** LA80 und das räumliche Raster von LA85 sowie Navigation und Habit-Korrekturen wurden lokal vorgezogen. Der ursprüngliche Plan unten bleibt als Zielbild erhalten. Der aktuelle Stand und die Grenzen von 7.4 stehen in der [Roadmap](../ROADMAP.md).

**Planungsstand am 26.12.2026** · Entwurf zur späteren Freigabe. Basis 1daefba. [Reihenfolge](../ROADMAP.md) · [Arbeitspakete](../BACKLOG.md) · [7.3.5](../supabase/PHASE_735.md). Der Anforderungskatalog am Ende ist verbindlicher Bestandteil. Die vorgeschlagenen technischen Details werden vor jeder Phase am dann aktuellen Schema überprüft. Keine Tabellen, Migrationen oder Laufzeitfunktionen wurden hierfür erstellt.

## Iststand und Abhängigkeiten

Schema 8, 138 bestandene lokale Tests, elf Migrationsdateien und 25 Tabellen im Zielmodell. Der aktuelle Stand bestätigt den letzten lokalen Bericht. Das reale Schema bleibt ungeprüft. 001–003 sind historisch bestätigt, 004–008 unbekannt, 009–011 ausstehend. Die Typen in src/types/database.ts und previewCloudModel in src/lib/supabase/model.ts beschreiben das Ziel. Das Mapping ist keine Synchronisierung. AuthContext wechselt Sitzungen, doch gemeinsame Alttracker sind noch keine isolierten Kontodaten. Darauf aufbauende Statistiken könnten sonst Informationen aus einem anderen Konto anzeigen.

| Bestand unter src/ | Wiederverwenden | Fehlende Funktion oder Grenze |
|---|---|---|
| lib/storage.ts, lib/storage/schema.ts, lib/storage/repository.ts, hooks/useSpace.ts | Zod, Backup, LocalStorageRepository, usePersonalSpace und bestehende Übergänge | Kontentrennung, dauerhafte Queue, transaktionale Mehrgeräteänderungen |
| lib/modules.ts, lib/personal.ts, components/Board.tsx, pages/Dashboard.tsx | Sichtbarkeit, Favoriten, Reihenfolge, Größen, Pins und gemeinsame Verwaltung in Einstellungen und Dashboard | Card.id ist ein eindeutiger Widget-Typ. Mehrfachinstanzen scheitern heute an der Layoutvalidierung |
| pages/ReadingPage.tsx, lib/readingCalculations.ts | Jahresauswahl, calculateReadingGoal, Abschlussdatum, Ziele und Fortschrittshistorie | Zieljahr, Erklärung, Detailauskunft und Formular heute sichtbar. Ein Seitenstand belegt keinen Tageszuwachs |
| lib/habitCalculations.ts, lib/taskSelectors.ts | Frequenzhistorie, Habit-Einträge, taskRows und occurrenceDate | Veränderungen an Plan, Termin oder Archiv lassen sich aus dem heutigen Objekt nicht vollständig rekonstruieren |
| lib/planner.ts | calendarWeek, project und review für gemeinsame Kalenderdaten und Wochenbezug | Wochenreflexion ist kein versioniertes Recap. Sichtbarkeitsfilter dürfen den Score nicht rückwirkend ändern |
| lib/statistics.ts, pages/StatisticsPage.tsx | getPeriodRange, shiftPeriod, Fachauswertungen, globale und fünf Bereichsansichten, Recharts | Flexible Messreihen, Datenabdeckung und einheitenbewusste Vergleiche ergänzen |
| lib/focusTimer.ts, lib/personal.ts | Fokuszeit und gespeicherte Sitzungen, Lerntimer als gemeinsame Zeitbasis | Ein Fokus mit Fach kann Lernminuten erzeugen. Herkunft absichern |
| lib/alerts.ts, components/Alerts.tsx, lib/notificationChannel.ts | schedule, quiet, pending, mark, Zentrale und Browserkanal | Recap-Fälligkeit, geräteübergreifende Deduplizierung und verlässliche Hintergrundzustellung fehlen |

### Übergang 7.3.5 → 7.4 → 8

1. Reales Inventar mit audit_735.sql abgleichen. Nur freigegebene fehlende Migrationen nach geprüfter Sicherung ausführen. Storage und RLS separat mit synthetischen Konten abnehmen. Bestehende 001–011 unangetastet lassen.
2. In 7.4 Gast und jedes Konto einzeln adressieren. Altbestand gesichert und bis zur ausdrücklichen Zuordnung separat halten. Bei Logout oder Wechsel ausstehende Antworten entwerten, Timer, Queue, Cache, Export und Benachrichtigungen an den aktiven Eigentümer binden. Keine fremden Daten kurz einblenden.
3. Über AppRepository lokale Änderung und Auftrag gemeinsam dauerhaft speichern. Offline-IDs, eindeutige Vorgangs-ID, Basisrevision und Löschmarkierung vorsehen. Nach Timeout lesen und deduplizieren. Bei konkurrierenden Änderungen an derselben fachlichen Ausführung Konflikt zeigen. Zeitstempel allein reichen für verlustfreien Pull nicht aus. Löschungen erst nach bestätigtem Abgleich endgültig entfernen.
4. Abnahme mit zwei Konten, Gast, zwei Geräten, Offline-Neustart, Konflikt, Wiederholung, Export und Rücksicherung. Erst bei vollständiger Abnahme 8.0 zur Freigabe vorlegen. Keine vorgezogene UI-Änderung.

## Technische Entscheidungen je Arbeitspaket

### LA80 · Jahresleseziel

Keine fachliche Migration vorgesehen. Jahresauswahl mit zugänglichem Namen, Stiftaktion und ModalLayer mit Entwurf pro Jahr. Abbrechen verwirft Änderungen und stellt Fokus wieder her. Speichern aktualisiert genau das gewählte Jahr über den bestehenden Übergang. Bestehende Zieltests und .local-checks/goal.mjs auf getrennte Darstellung und unveränderte Berechnung prüfen. Bei fehlendem Seitenziel keine leere Fortschrittsanzeige.

### LA81 · Tagesplan und Historie

Vorgeschlagen ist eine versionierte Planhistorie. Vor Änderung von Frequenz, Wiederholung, Archiv oder Löschung den bisherigen Gültigkeitsbereich abschließen. Für Tage ohne App-Start aus den gültigen Regeln rekonstruieren. Jede Ausführung hat eine vom Abschlusszeitpunkt unabhängige Identität aus Konto, Quelltyp, Quell-ID und ursprünglichem Serientermin. Verschieben erhält die Identität und ersetzt die geplante Zuordnung über eine datierte Ausnahme. Hausaufgaben verwenden die Aufgaben-ID. Flexible Wochen- und Monatsziele benötigen eine explizite Tagesbindung.

Je Konto und lokalem Datum höchstens ein Tagesstand mit Zeitzone, Regelversion, geplanten Ausführungen und ihrem Erledigungsstatus. Nur erforderliche historische Fakten speichern. Tageswerte daraus berechnen. Korrekturen führen vorherige Revision, Änderungszeit, betroffene Ausführung und Änderungsart mit. Spätes Abhaken und Wiederöffnen ändern genau den zugehörigen Plantag. Reguläres Archivieren ändert abgeschlossene Pläne nicht. Unbelegte Altzeiträume als unbekannt kennzeichnen. Keine historischen Werte erfinden. Datenschutzlöschung muss auch historische Identifikatoren berücksichtigen.

Bei null geplanten Ausführungen oder Zukunft fehlt der Wert. Sonst 100 × erledigt / geplant aus eindeutigen geplanten Schlüsseln, heute vorläufig. Zunächst Gewicht 1. Keine Rundung vor der Anzeige. Detailansicht und Ring nutzen dieselbe Projektion. Den Verlauf zunächst mit bestehenden Diagrammen darstellen und in LA84 übernehmen.

### LA82 · Tracker und Messwerte

Vorgeschlagene logische Entitäten, unabhängig von späteren Tabellennamen:

| Objekt | Schlüssel und fachliche Invarianten |
|---|---|
| Trackerdefinition | Konto und stabile ID, Typ, Einheit, Genauigkeit, Skala, Quelle, Aggregation und Darstellungsoptionen. Vorlagen bei Auswahl instanziieren |
| Zielversion | Konto, Tracker, gültig ab lokalem Datum. Nicht überlappende Intervalle und gültige Bereichsgrenzen. Änderungen standardmäßig ab nächster Zielperiode |
| Manuelle Messung | Konto und Offline-ID, Tracker-FK mit Konto, lokaler Tag, Messzeit, Zone, typisierter Wert, optionale Notiz und Zusatzfelder. Einzelwert je Tag nur einmal aktiv |
| Einstellungen | Vorhandenes Profil für Auswahl, Reihenfolge, Dashboard und Recap-Präferenzen erweitern. Gerätespezifische Details lokal |
| Historie | Planstände und veröffentlichte Recap-Versionen getrennt von Rohwerten. Kein dauerhaftes Duplikat berechenbarer Diagrammserien |

Dauer in ganzen Sekunden, Anzeige in Stunden und Minuten. Dezimalstellen je Einheit festlegen. Boolesche Werte getrennt behandeln. Keine Addition inkompatibler Einheiten. Unvereinbare Typänderung bei vorhandenen Messungen nur über explizite Konvertierung mit Vorschau oder neue Definition. Letzten Wert nach Messzeit und stabiler ID bestimmen. Bei Schlaf mit Zeitangaben beide lokalen Zeitpunkte samt Zone in eindeutige Zeitpunkte umwandeln, reale Differenz dem Aufwachdatum zuordnen. Mehrdeutige Zeiten auflösen lassen. Dauer ohne Uhrzeiten direkt akzeptieren. Bildschirmzeit als Tagesgesamtwert ersetzen, Kategorien nie zusätzlich zum Gesamtwert summieren.

### LA83 · Quellenvertrag

Eine gemeinsame Abfrage erhält Quelle, Zeitraum, Zeitzone und optionale Filter im aktiven Kontokontext. Ergebnis je Tag mit Datum, Wert oder null, Einheit, Abdeckung (vollständig, teilweise, unbekannt), Herkunft und Revision. Fähigkeiten der Quelle entscheiden über zulässige Darstellung und Eingabe. Schreibzugriff bei abgeleiteten Quellen nur über das Ursprungsmodul. Externe Geräteschnittstellen bleiben inaktiv.

Sport nur aus abgeschlossenen Aktivitäten. Fachgebundene Lerneinheit mit stabiler Fokus-Herkunft verknüpfen. Gemeinsame Summen nach Herkunft deduplizieren, Altwerte ohne sichere Zuordnung getrennt zeigen. Leseseiten nur bei belegtem Zuwachs mit Tagesbezug. Korrekturen, fehlende Startstände und mehrtägige Lücken getrennt behandeln. Bei Bedarf künftig datierte Lesevorgänge migrationssicher ergänzen. Keine Ableitung der Lesezeit aus Seiten. Aufgaben, Habits und Score aus derselben Ausführungsmenge.

### LA84 · Auswertung

Kalendertage in der Kontozone, Bereich vom ersten Tag einschließlich bis zum Folgetag des Endes ausschließlich. Kalenderarithmetik statt fester 24-Stunden-Schritte. Rollierende Zeiträume einschließlich heute. Kalendervergleiche auf gleiche abgelaufene Abschnitte begrenzen und Grenzen ausweisen. Tagesaggregation vor Mittelwertbildung. Fehlend bleibt null, absichtlich erfasste Null zählt. Bei vollständigen automatischen Quellen dürfen abgeschlossene ereignislose Tage als null Minuten eingehen. Bei unvollständiger Abdeckung nur erfasste Tage mitteln und Nenner nennen. Bei Vorwert null keine prozentuale Änderung. 180, 240 und 150 Minuten ergeben 190 Minuten Tagesmittel. Zielquoten gegen damals gültige Ziele und nur auswertbare Perioden berechnen.

Recharts mit offenen Lücken, Einheiten, Tastaturzugriff und textlicher Datenalternative. Aggregationen pro Konto, Quelle, Revision, Zone, Zeitraum und Filter wiederverwenden. Bei Änderungen betroffene Perioden invalidieren. Keine eigene Netzwerkanfrage je Widget. Mehrjahresdaten nach sichtbarer Auflösung gruppieren, Detaildaten beim Öffnen nachladen.

### LA85 · Instanzen

Card.id fachlich in Widget-Typ und eigene stabile Instanz-ID aufteilen. Bestehende Karten einmalig mit reproduzierbarer Zuordnung migrieren, Reihenfolge, Pins, Größe und bewusst leere Layouts erhalten. Neue Instanzen erhalten unabhängige IDs und validierte, typspezifische Optionen. Quellen referenzieren statt Messwerte einzubetten. Ausblenden erhält Konfiguration, Entfernen löscht nur die Instanz. Archivierte Quellen pausieren. Widget-Einstellungen pro Instanz und Reihenfolge separat auf Konflikte prüfen. Keine doppelte Verwaltung in Dashboard und Einstellungen. Recap-Karte erst mit LA86 verfügbar machen.

### LA86 · Archiv

Eindeutiger Schlüssel aus Konto und lokalem Wochenmontag. Montag bis Sonntag in der gespeicherten Zeitzone. Weekly Score als Mittel der ungerundeten gültigen Tageswerte einschließlich echter Nullwerte. Bei leerer Woche kein Score. Vollständige Tage über erledigte und geplante Anzahl ermitteln. Vergleich nur bei belastbarer Vorwoche. Archiv trägt Zeitraum, Zone, Berechnungsversion, Quellrevisionen, freigegebene Kennzahlen und Lesestatus. Historische Anzeige bleibt stabil. Korrekturen markieren betroffene Wochen zur Prüfung. Bewusstes Neuberechnen erzeugt eine nachvollziehbare Version unter demselben Wochenschlüssel, keine neue Benachrichtigung. Erneuter Export nutzt die gewählte Version. Sichtbarkeit und Löschpflichten auch im Archiv prüfen.

### LA87 · Terminierung

Am gewählten Wochentag die letzte vollständig abgeschlossene Woche bestimmen. Lokale Fälligkeit in IANA-Zeitzone berechnen. Vorschlag bei Zeitumstellung ist der nächste gültige Zeitpunkt bei einer Lücke und das erste Auftreten bei doppelter Stunde. Beim Öffnen und Wiederverbinden fällige Wochen idempotent nachholen. Ruhezeit verschiebt den Hinweis, nicht die Verfügbarkeit. Bei mehreren verpassten Wochen nur einen Sammelhinweis anbieten.

Archiv, Öffnungsstatus und Zustellversuch getrennt behandeln. Konto, Woche und Kanal bilden den Zustellschlüssel. Für geräteübergreifende Einmalzustellung atomare Reservierung und protokolliertes Ergebnis vorsehen. Offline keine unbestätigte externe Doppelzustellung. Für geschlossene Apps wären ein verlässlicher serverseitiger Zeitgeber, authentifizierte Abonnements, Widerruf, Warteschlange und Push-Empfänger nötig. Keine Zusage für Hintergrundzustellung, keine Anbieteraktivierung. E-Mail und native Dienste separat entscheiden.

### LA88 · Exportgrenze

Aus explizit ausgewählten Feldern ein eigenes minimales Darstellungsmodell erstellen. Keine vollständigen Bildschirmfotos oder Übernahme von verstecktem DOM. Vorschau und PNG aus derselben Auswahl erzeugen. Änderungen machen frühere Vorschauen ungültig. Name, private Inhalte und sensible Messwerte standardmäßig aus. Lokale Bilderzeugung, Datei nur auf Benutzeraktion weitergeben, Abbruch respektieren und temporäre Ressourcen verwerfen. Kein öffentlicher Link. Export aus dem Archiv erneut auf Berechtigung und aktuelle Sichtbarkeit prüfen.

### LA89 · Abnahme und Migrationen

Tracker über die Modulregistrierung ergänzen. Life Analytics als Weiterentwicklung der Statistiknavigation mit bestehenden Bereichsrouten und alten Links. Vor jeder Datenänderung dann gültige Schemaversion ermitteln, gesicherten Migrationspfad, Zod, Import, Export, Papierkorb, Types und RLS gemeinsam aktualisieren. Keine feste nächste Versionsnummer vor 7.4. Neue Entitäten mit Eigentümer, stabiler ID, Erstellungs-, Änderungs- und Löschzeit sowie Revision. Fremdschlüssel mit Eigentümer. Lesende und schreibende Policies einschließlich anonymer Negativtests. Live-Änderungen separat freigeben.

Vor und nach jeder relevanten Änderung denselben synthetischen Mehrjahresbestand und identische Geräteprofile verwenden. Kaltstart, Interaktionsdauer, Aggregationszeit, Speicher, Bundlegröße und Anfragen bei einem und vielen Widgets messen. Wiederholungen und Streuung dokumentieren. Grenzen vor Freigabe anhand der Basiswerte festlegen. Batch, Lazy Loading und Memoisierung nach Messung einsetzen. Browserautomation und echte Geräte getrennt ausweisen.

## Entscheidungen vor der jeweiligen Freigabe

| Zeitpunkt | Offene Frage und Risiko | Vorschlag |
|---|---|---|
| 7.4 | Gemeinsamer Altbestand und unklare Eigentümerschaft | Nur ausdrücklich ausgewählte Bestände einem Konto zuweisen, Original sichern |
| 8.1 | Rückwirkendes Verschieben und Reisen verändern Tagesgrenzen | Historische Zone fixieren, abgeschlossene Pläne nur durch sichtbare Korrektur ändern |
| 8.2 | Wechsel von Einheit, Ziel oder Skala innerhalb einer Periode | Gültigkeitsgrenzen und Umrechnungsregeln vor Migration festlegen |
| 8.3 | Lesefortschritt und alte Fokusverweise sind möglicherweise unvollständig | Abdeckung anzeigen und nur belegte Daten verwenden |
| 8.5 | Bestehendes persönliches Layout und neuer Score als Standard | Bestehende Anpassungen erhalten, Score bei Standardlayout vorsehen |
| 8.6 | Aufbewahrung, Löschung und erneute Berechnung historischer Inhalte | Minimale Momentaufnahme und explizite Korrektur, Frist vor Speicherung klären |
| 8.7 | Zustellung pro Konto oder pro Gerät und Verhalten nach Offline-Zeit | Standard einmal je Konto und Kanal, keine externen Dienste ohne Freigabe |
| 8.8–8.9 | Optionale Formate, Story-Modus, Leistungsgrenzen und reale Testgeräte | Pflichtumfang zuerst abnehmen, zusätzliche Optionen einzeln bestätigen |

## Freigabe und Nachweise

Je Paket zuerst aktuellen Code, Abhängigkeiten, Risiken, Datenmodell und Migrationen erneut prüfen. Konkreten Änderungs- und Testplan vorlegen und Freigabe abwarten. Danach vollständige lokale Suite, TypeScript, Linter, Build, Browser- und Fachtests, Integritäts- und Sicherheitsprüfung. Geänderte Dateien, Datenmodelle, Migrationen, ausgeführte und ausgelassene Prüfungen, Risiken, Entscheidungen, Git-Stand und nächsten Schritt dokumentieren. Kein automatischer Start des Folgepakets. Keine realen Änderungen, Datenübertragungen, Deployments oder kostenpflichtigen Dienste ohne gesonderte Zustimmung. Keine Werbung, Bezahlschranken, Abonnements oder Monetarisierung.

## Anforderungskatalog

Die folgenden Anforderungen sind nach Arbeitspaket geordnet. Beispiele dienen als Testfälle. Optionale Funktionen bleiben als solche gekennzeichnet. Die Formulierungen beschreiben den künftigen Sollzustand.

### LA80 · Jahresleseziel optimieren

Der Bereich Jahresleseziel im Lesetracker ist aktuell zu überladen.

#### Gewünschte Hauptansicht

- Überschrift „Jahresleseziel“.
- Kompakte Jahresauswahl ohne zusätzliche Beschriftung „Zieljahr“.
- Große, gut lesbare Fortschrittsanzeige, beispielsweise „2 von 12 Büchern“.
- Fortschrittsbalken in Pastell-Lila.
- Prozentuale Zielerreichung.
- Dezenter Button „Ziel bearbeiten“ mit Stift-Icon.

#### Aus der Hauptansicht entfernen

- Erklärungstext zum Abschlussdatum.
- „Welche Bücher zählen?“
- Anzahl der verbleibenden Bücher.
- Dauerhaft sichtbare Eingabefelder für Bücherziel und Seitenziel.
- Dauerhaft sichtbaren Speichern-Button.
- Unnötige kleine Beschriftungen.

Beim Klick auf „Ziel bearbeiten“ öffnet sich ein kompakter Dialog mit Bücherziel, optionalem Seitenziel sowie Speichern und Abbrechen.

Ein vorhandenes Seitenziel soll weiterhin mit eigenem Fortschritt angezeigt werden können. Ist kein Seitenziel definiert, erscheint es nicht.

Die bestehende Berechnungslogik, historische Jahresziele und gespeicherte Daten müssen erhalten bleiben.

---

### LA81 · Daily Score

#### Grundkonzept

Jeder Nutzer erhält für jeden Kalendertag einen persönlichen Daily Score zwischen 0 und 100.

Der Score basiert auf allen für diesen Tag geplanten Aufgaben und Habits.

Formel:

Daily Score = erledigte geplante Aktivitäten / alle geplanten Aktivitäten × 100

Beispiel:

- 6 geplante Habits.
- 4 geplante Aufgaben.
- 5 erledigte Habits.
- 3 erledigte Aufgaben.
- Daily Score: 80/100.

#### Berechnungsregeln

- Aufgaben und Habits werden zunächst gleich gewichtet.
- Jeder Tag kann unabhängig von der Anzahl geplanter Aktivitäten maximal 100 Punkte erreichen.
- Der Score aktualisiert sich unmittelbar beim Abhaken oder erneuten Öffnen einer Aktivität.
- Nur tatsächlich für den jeweiligen Tag geplante Aktivitäten zählen.
- Wiederkehrende Aufgaben werden anhand ihrer konkreten Ausführung berücksichtigt.
- Jede geplante Ausführung darf nur einmal gezählt werden.
- Schulaufgaben werden berücksichtigt, sofern sie Teil des bestehenden Aufgabensystems sind. Doppelzählungen verhindern.
- Tage ohne geplante Aktivitäten erhalten keinen Score, nicht automatisch 0 oder 100.
- Zukünftige Tage erhalten keinen abgeschlossenen Score.
- Habits mit Wochen- oder Monatsfrequenz zählen nur dann zum Daily Score, wenn ihnen eine konkrete Tagesausführung zugeordnet wurde.
- Nachträgliche Erledigungen werden dem ursprünglichen geplanten Tag zugeordnet.
- Nicht geplante zusätzliche Aktivitäten erhöhen den Score nicht über 100.
- Rundungsfehler vermeiden. Intern mit ausreichender Genauigkeit rechnen und erst bei der Anzeige runden.
- Zeitzonen und lokale Kalenderdaten korrekt behandeln.

#### Historische Scores

Vergangene Tageswerte müssen zuverlässig rekonstruierbar bleiben.

Spätere Änderungen an Habit-Frequenzen, Aufgabenwiederholungen, Archivierungen oder Löschungen dürfen historische Scores nicht unbeabsichtigt verändern.

Entwickle hierfür eine geeignete Historien- beziehungsweise Snapshot-Strategie, die mit der bestehenden Datenarchitektur kompatibel ist.

Berücksichtige:

- Nachträgliche Korrekturen.
- Gelöschte oder archivierte Aktivitäten.
- Änderungen an Wiederholungsregeln.
- Verschobene Aufgaben.
- Offline-Änderungen.
- Synchronisierung mehrerer Geräte.
- Vermeidung doppelter Tagesdatensätze.

Historische Korrekturen sollen möglich sein, aber nachvollziehbar und konsistent bleiben.

#### Darstellung

Der Daily Score erscheint als Widget auf dem Dashboard.

Design:

- Kreisförmige Fortschrittsanzeige.
- Große Zahl zwischen 0 und 100.
- Pastell-lilafarbener Fortschrittsring.
- Erledigte Habits im Verhältnis zu geplanten Habits.
- Erledigte Aufgaben im Verhältnis zu geplanten Aufgaben.
- Kompakte, übersichtliche Darstellung.

Durch Anklicken öffnet sich eine Detailansicht mit den geplanten, erledigten und noch offenen Aktivitäten.

Zusätzlich soll der Daily Score in historischen Statistiken als Liniendiagramm dargestellt werden können.

Zeiträume:

- Woche.
- Monat.
- Jahr.
- Benutzerdefinierter Zeitraum.

Die Architektur soll spätere individuelle Gewichtungen ermöglichen, ohne diese bereits jetzt zwingend einzuführen.

---

### LA82 · Universelles Tracker-System

#### Grundkonzept

Implementiere ein universelles, individuell konfigurierbares Tracker-System.

Nutzer sollen nicht auf fest programmierte Tracker beschränkt sein, sondern eigene Tracker für beliebige Lebensbereiche erstellen können.

Alle Tracker sind optional.

Der Nutzer entscheidet selbst, welche Tracker er verwenden möchte.

#### Vorgefertigte Tracker-Vorlagen

Stelle unter anderem folgende Vorlagen bereit:

- Schlafdauer.
- Bildschirmzeit.
- Sportzeit.
- Lernzeit.
- Schritte.
- Wasserverbrauch.
- Gelesene Seiten.
- Lesezeit.
- Meditation.
- Stimmung.
- Energielevel.
- Fokuszeit.
- Eigener Tracker.

Bereits bestehende Sport-, Schul-, Lese- und Fokusmodule sollen als Datenquellen genutzt werden, anstatt doppelte Systeme zu erstellen.

#### Tracker-Konfiguration

Jeder Tracker soll individuell konfigurierbar sein:

- Name.
- Beschreibung, optional.
- Icon.
- Farbe.
- Einheit.
- Datentyp.
- Erfassungsfrequenz.
- Zieltyp.
- Zielwert.
- Datenquelle.
- Aggregationsmethode.
- Reihenfolge.
- Sichtbarkeit.
- Anzeige im Weekly Recap.
- Verfügbarkeit als Dashboard-Widget.

Unterstützte Datentypen:

- Ganzzahl.
- Dezimalzahl.
- Zeitdauer in Stunden und Minuten.
- Bewertungsskala mit konfigurierbarem Minimum und Maximum.
- Ja/Nein.
- Benutzerdefinierte numerische Einheit.

Mögliche Einheiten:

- Stunden.
- Minuten.
- Schritte.
- Liter.
- Milliliter.
- Seiten.
- Kilometer.
- Kilogramm.
- Anzahl.
- Prozent.
- Benutzerdefinierte Einheit.

Zeitwerte intern in einer konsistenten Einheit speichern, beispielsweise Minuten oder Sekunden, und benutzerfreundlich als Stunden und Minuten darstellen.

#### Zieltypen

- Mindestwert erreichen.
- Maximalwert nicht überschreiten.
- Exakten Zielwert erreichen.
- Innerhalb eines Zielbereichs bleiben.
- Kein Ziel.

Ziele sollen täglich, wöchentlich oder monatlich definiert werden können, sofern dies für den jeweiligen Tracker sinnvoll ist.

Zieländerungen dürfen historische Zielauswertungen nicht unbeabsichtigt verfälschen.

#### Aggregation

Falls mehrere Werte an einem Tag eingetragen werden, muss die Berechnung individuell festgelegt werden können:

- Summe.
- Durchschnitt.
- Letzter Wert.
- Minimum.
- Maximum.

Beispiele:

- Sportzeit: Summe.
- Wasser: Summe.
- Bildschirmzeit: standardmäßig letzter eingetragener Tagesgesamtwert.
- Schlafdauer: standardmäßig ein Tageswert.
- Stimmung: letzter Wert oder Durchschnitt.

#### Datenerfassung

Nutzer sollen:

- Heutige Werte schnell eintragen können.
- Vergangene Werte nachtragen können.
- Einträge bearbeiten und löschen können.
- Mehrere Einträge pro Tag erstellen können, sofern der Tracker dies unterstützt.
- Optional eine Notiz ergänzen können.
- Eine übersichtliche Eintragshistorie aufrufen können.
- Tracker bearbeiten, umsortieren, archivieren, wiederherstellen und löschen können.

Ein fehlender Eintrag muss klar von einem bewusst eingetragenen Nullwert unterschieden werden.

Beispiel: Keine erfasste Bildschirmzeit bedeutet nicht automatisch null Minuten Bildschirmzeit.

#### Schlaftracker

Mindestens folgende Funktionen:

- Schlafdauer manuell erfassen.
- Optional Einschlaf- und Aufwachzeit eingeben.
- Schlafdauer über Mitternacht korrekt berechnen.
- Schlaf dem Aufwachdatum zuordnen.
- Optional Schlafqualität erfassen.
- Durchschnittliche Schlafdauer anzeigen.
- Persönliches Schlafziel definieren.
- Schlafentwicklung im Liniendiagramm anzeigen.

Die Eingabe von Einschlaf- und Aufwachzeit soll optional sein. Nutzer müssen auch einfach „8 Stunden 15 Minuten“ eintragen können.

#### Bildschirmzeittracker

Mindestens folgende Funktionen:

- Tägliche Bildschirmzeit in Stunden und Minuten manuell erfassen.
- Einträge nachträglich bearbeiten.
- Optional maximales Tagesziel definieren.
- Täglichen Durchschnitt berechnen.
- Wochen-, Monats- und Jahresentwicklung darstellen.
- Zielüberschreitungen nachvollziehbar anzeigen.
- Optional einzelne Gerätekategorien oder Bildschirmzeitkategorien ermöglichen.

Keine automatische Betriebssystemintegration vortäuschen.

Die normale Webapp kann nicht ohne Weiteres auf die systemweite Bildschirmzeit oder sämtliche Apple-Health- beziehungsweise Android-Health-Connect-Daten zugreifen.

Bereite geeignete Schnittstellen für eine mögliche spätere native Integration vor, ohne diese aktuell zu implementieren.

---

### LA83 · Integration bestehender Datenquellen

Das universelle Tracker-System soll vorhandene Daten automatisch übernehmen.

#### Sport

Übernahme aus dem bestehenden Sporttracker:

- Tägliche Trainingszeit.
- Anzahl der Trainingseinheiten.
- Sportarten.
- Wochen-, Monats- und Jahreswerte.
- Optional einzelne Sportarten als separate Statistik.

#### Schule und Lernen

Übernahme aus dem bestehenden Schultracker:

- Tägliche Lernzeit.
- Lernzeit pro Fach.
- Anzahl der Lerneinheiten.
- Wochen-, Monats- und Jahreswerte.
- Optional Fokuszeit aus dem bestehenden Fokusmodul.

Überschneidungen zwischen Fokus-Sitzungen und Lernzeit dürfen nicht zu Doppelzählungen führen.

#### Lesen

Übernahme aus dem bestehenden Lesetracker:

- Abgeschlossene Bücher.
- Gelesene Seiten, sofern eine zeitlich zuordenbare Fortschrittshistorie existiert.
- Lesezeit, sofern erfasst.
- Jahresleseziel.
- Wochen-, Monats- und Jahreswerte.

Falls die bisherige Datenstruktur keine zuverlässige tägliche Seitenhistorie ermöglicht, erweitere sie migrationssicher.

Erfinde keine historischen Tageswerte aus einem bloßen aktuellen Buchfortschritt.

#### Aufgaben und Habits

Übernahme von:

- Geplanten Aufgaben.
- Erledigten Aufgaben.
- Geplanten Habits.
- Erledigten Habits.
- Habit-Erfüllungsquote.
- Daily Score.

#### Architektur

Entwickle eine einheitliche Datenquellen-Schnittstelle.

Unterscheide zwischen:

- Manuell erfassten Trackern.
- Automatisch aus bestehenden Modulen abgeleiteten Trackern.

Automatisch abgeleitete Werte dürfen nicht versehentlich als zweite unabhängige Datenkopie gespeichert oder doppelt gezählt werden.

Die ursprünglichen Module bleiben die maßgebliche Datenquelle.

---

### LA84 · Life Analytics

Erstelle einen zentralen Bereich „Life Analytics“, in dem alle persönlichen Statistiken zusammengeführt werden.

#### Zeitraumfilter

Unterstütze:

- Heute.
- Diese Woche.
- Dieser Monat.
- Dieses Jahr.
- Letzte 7 Tage.
- Letzte 30 Tage.
- Letzte 90 Tage.
- Benutzerdefinierter Zeitraum.

Ermögliche zusätzlich die Navigation zwischen vergangenen Wochen, Monaten und Jahren.

#### Liniendiagramme

Jeder numerische oder zeitbasierte Tracker soll ein eigenes Liniendiagramm erhalten.

Gewünschtes Design:

- Horizontale X-Achse mit Kalendertagen beziehungsweise Zeiträumen.
- Vertikale Y-Achse mit passender Einheit.
- Klar erkennbare einzelne Datenpunkte.
- Verbindung der Datenpunkte durch Linien.
- Dezente horizontale Hilfslinien.
- Gut lesbare Beschriftungen.
- Pastellfarben.
- Optional sichtbare Werte an Datenpunkten.
- Interaktive Tooltips.
- Optional einblendbare Durchschnittslinie.
- Optional einblendbare Ziellinie.
- Responsive Darstellung.
- Touch-Bedienung auf Smartphones.

Beispiel Bildschirmzeit:

Der Nutzer trägt am 1. Januar 3 Stunden, am 2. Januar 4 Stunden und am 3. Januar 2 Stunden 30 Minuten ein.

Jeder dieser Werte erscheint als eigener Datenpunkt im Monatsdiagramm. Der tägliche Durchschnitt wird automatisch berechnet und oberhalb des Diagramms angezeigt.

Die gleiche Darstellung soll für Schlaf, Sport, Lernzeit und individuelle Tracker möglich sein.

Fehlende Einträge dürfen nicht als Null dargestellt werden. Standardmäßig sollen fehlende Daten als Lücken erkennbar bleiben.

Zukünftige Tage dürfen nicht in Durchschnittswerte einfließen.

#### Weitere Diagrammtypen

Abhängig vom Tracker:

- Liniendiagramm.
- Balkendiagramm.
- Einzelwert.
- Fortschrittsbalken.
- Kreisförmige Fortschrittsanzeige.
- Kalender-Heatmap, sofern sinnvoll.

Nutze bestehende Diagrammbibliotheken, insbesondere Recharts, sofern weiterhin vorhanden.

Vermeide unnötige zusätzliche Abhängigkeiten.

#### Statistische Kennzahlen

Für jeden Tracker sollen fachlich passende Kennzahlen verfügbar sein:

- Aktueller Wert.
- Tageswert.
- Durchschnitt pro Tag.
- Durchschnitt pro erfasstem Tag.
- Gesamtwert.
- Minimum.
- Maximum.
- Anzahl erfasster Tage.
- Zielerreichungsquote.
- Vergleich zum vorherigen Zeitraum.
- Veränderung in absoluten Werten und Prozent, sofern mathematisch sinnvoll.

Bei manuellen Trackern werden fehlende Tage aus dem Durchschnitt ausgeschlossen.

Bei automatisch erfassten Aktivitäten wie Sport kann ein vergangener Tag ohne Training als null Minuten zählen, sofern die Datenquelle vollständig und zuverlässig ist.

Die verwendete Berechnungsgrundlage muss nachvollziehbar sein, ohne die Oberfläche mit Erklärungstexten zu überladen.

#### Vergleich mehrerer Tracker

Ermögliche die Auswahl mehrerer Tracker für ein gemeinsames Diagramm.

Beispielsweise:

- Schlaf und Bildschirmzeit.
- Lernzeit und Bildschirmzeit.
- Sport und Lernzeit.
- Schlaf und Sport.
- Daily Score und Lernzeit.

Tracker mit kompatiblen Einheiten sollen gemeinsam dargestellt werden können.

Unterschiedliche Einheiten dürfen nicht irreführend auf derselben Skala dargestellt werden. Verwende bei Bedarf getrennte Diagramme oder eine klar gekennzeichnete geeignete Achsenlösung.

Ermögliche:

- Auswahl der dargestellten Tracker.
- Individuelle Farben.
- Ein- und Ausblenden einzelner Linien.
- Gemeinsamen Zeitraumfilter.
- Vergleich von Zeiträumen.

Stelle Korrelationen nicht als nachgewiesene kausale Zusammenhänge dar.

---

### LA85 · Personalisierbares Widget-Dashboard

#### Grundkonzept

Das bestehende Dashboard soll vollständig individuell anpassbar werden.

Prüfe zuerst die bereits vorhandene Widget- und Personalisierungsarchitektur.

Erweitere diese, statt ein zweites unabhängiges Dashboard-System zu erstellen.

Jeder Nutzer soll selbst entscheiden können, welche Informationen, Tracker und Statistiken auf seinem Dashboard angezeigt werden.

#### Widget-Bibliothek

Unter anderem sollen folgende Widgets verfügbar sein:

- Daily Score.
- Habit-Übersicht.
- Habit-Radar beziehungsweise bestehendes Octagon.
- Heutige Aufgaben.
- Kommende Aufgaben.
- Kalender.
- Sportzeit.
- Sportstatistiken.
- Lernzeit.
- Lernstatistiken.
- Notenentwicklung.
- Lesefortschritt.
- Jahresleseziel.
- Schlaf.
- Bildschirmzeit.
- Schritte.
- Wasser.
- Stimmung.
- Fokuszeit.
- Weekly Recap.
- Individuelle Tracker.
- Weitere bereits vorhandene Dashboard-Module.

Jeder neu erstellte individuelle Tracker muss automatisch als auswählbares Dashboard-Widget verfügbar sein.

#### Dashboard-Bearbeitungsmodus

Implementiere einen Button „Dashboard anpassen“.

Im Bearbeitungsmodus sollen Nutzer:

- Widgets hinzufügen.
- Widgets entfernen.
- Widgets ein- und ausblenden.
- Widgets per Drag & Drop umsortieren.
- Widget-Größen verändern.
- Widget-Einstellungen bearbeiten.
- Standardlayout wiederherstellen.

Die normale Dashboard-Ansicht bleibt frei von dauerhaft sichtbaren Bearbeitungselementen.

Biete zusätzlich eine zugängliche Alternative zu Drag & Drop an, beispielsweise Verschieben nach oben und unten.

#### Widget-Größen

Mindestens drei sinnvolle Größen:

- Klein.
- Mittel.
- Groß.

Die Größen müssen sich an das responsive Layout anpassen.

Auf Smartphones sollen Widgets sinnvoll untereinander beziehungsweise in einem passenden Raster dargestellt werden.

Keine horizontalen Überläufe oder abgeschnittenen Inhalte.

#### Individuelle Widget-Einstellungen

Jedes Statistik-Widget soll unabhängig konfigurierbar sein.

Mögliche Einstellungen:

- Titel.
- Datenquelle.
- Farbe, sofern sinnvoll.
- Größe.
- Zeitraum.
- Darstellungsform.
- Durchschnitt anzeigen.
- Gesamtwert anzeigen.
- Tageswert anzeigen.
- Ziellinie anzeigen.
- Vergleich zum vorherigen Zeitraum anzeigen.
- Schnelleingabe aktivieren.

Unterstützte Darstellungsformen:

- Einzelwert.
- Liniendiagramm.
- Balkendiagramm.
- Fortschrittsbalken.
- Fortschrittsring.
- Kompakte Statistikübersicht.

Zeige nur Einstellungen an, die zum jeweiligen Widget passen.

#### Beispiel Bildschirmzeit-Widget

Ein Nutzer möchte auf seinem Dashboard seine Bildschirmzeit sehen.

Er kann:

1. „Dashboard anpassen“ öffnen.
2. „Widget hinzufügen“ auswählen.
3. Bildschirmzeit auswählen.
4. Die Größe „Mittel“ festlegen.
5. Als Darstellungsform „Liniendiagramm“ auswählen.
6. Den Zeitraum „Dieser Monat“ festlegen.
7. Den täglichen Durchschnitt aktivieren.
8. Optional eine Ziellinie aktivieren.
9. Optional eine Schnelleingabe aktivieren.

Anschließend erscheint das Widget mit dem Monatsdiagramm und dem durchschnittlichen Tageswert direkt auf dem Dashboard.

#### Mehrere Widget-Instanzen

Ermögliche, denselben Tracker mehrfach mit unterschiedlichen Einstellungen anzuzeigen.

Beispiel:

- Bildschirmzeit heute als kleines Einzelwert-Widget.
- Bildschirmzeit diesen Monat als großes Liniendiagramm.

Jede Widget-Instanz benötigt eine stabile eigene ID und eigene Einstellungen.

#### Schnelleingabe

Bei manuell erfassten Trackern soll optional direkt über das Dashboard ein Wert eingetragen werden können.

Beispiele:

- Schlafdauer eintragen.
- Bildschirmzeit eintragen.
- Wasser hinzufügen.
- Stimmung erfassen.

Die Eingabe soll über einen kompakten Dialog erfolgen.

Nach dem Speichern aktualisieren sich alle zugehörigen Widgets und Statistiken automatisch.

#### Speicherung

Das Dashboard-Layout, die Widget-Auswahl, Reihenfolge, Größen und Einstellungen müssen:

- Kontobezogen gespeichert werden.
- Geräteübergreifend synchronisiert werden.
- Offline verfügbar sein.
- Nach erneutem Login wiederhergestellt werden.
- In Datensicherungen und Exporten berücksichtigt werden.

Gerätespezifische Darstellungsdetails dürfen separat gespeichert werden, sofern dies für responsive Layouts erforderlich ist.

---

### LA86 · Weekly Recap

#### Grundkonzept

Implementiere einen visuell ansprechenden, personalisierten Wochenrückblick.

Der Weekly Recap soll sich gestalterisch an modernen Jahres- und Wochenrückblicken orientieren, beispielsweise an Spotify Wrapped, ohne dessen Design zu kopieren.

Er soll motivierend, informativ und übersichtlich sein.

#### Standardzeitraum

Standardmäßig wird jeden Montag ein Recap für die vergangene Kalenderwoche von Montag bis Sonntag erstellt.

Der Nutzer soll später den Zustelltag und die Uhrzeit individuell festlegen können.

Der Zustelltag ist von der ausgewerteten Kalenderwoche zu unterscheiden.

#### Inhalte

Abhängig von aktivierten Modulen und persönlichen Einstellungen:

- Durchschnittlicher Daily Score.
- Daily Score für jeden Wochentag.
- Veränderung zur Vorwoche.
- Tag mit dem höchsten Daily Score.
- Erledigte Aufgaben im Verhältnis zu geplanten Aufgaben.
- Erledigte Habits im Verhältnis zu geplanten Habits.
- Habit-Erfüllungsquote.
- Anzahl vollständig abgeschlossener Tage.
- Gesamttrainingszeit.
- Anzahl Trainingseinheiten.
- Sportarten.
- Gesamte Lernzeit.
- Lernzeit pro Fach.
- Durchschnittliche tägliche Lernzeit.
- Gelesene Seiten, sofern zuverlässig erfassbar.
- Abgeschlossene Bücher.
- Durchschnittliche Schlafdauer.
- Durchschnittliche Bildschirmzeit.
- Fokuszeit.
- Individuelle Tracker.
- Zielerreichung.
- Persönliche Rekorde, sofern zuverlässig bestimmbar.

Der Nutzer entscheidet selbst, welche Bereiche angezeigt werden.

Nicht aktivierte Tracker oder nicht verfügbare Daten sollen ausgeblendet werden.

#### Weekly Score

Der Weekly Score ist der arithmetische Durchschnitt aller gültigen Daily Scores innerhalb der ausgewerteten Woche.

Tage ohne geplante Aktivitäten werden ausgeschlossen.

Nicht erledigte Aktivitäten an einem tatsächlich geplanten Tag müssen berücksichtigt werden.

Beispiel:

- Montag: 90.
- Dienstag: 75.
- Mittwoch: 100.
- Donnerstag: 65.
- Freitag: 85.
- Samstag: 80.
- Sonntag: 95.

Weekly Score: 84/100, gerundet.

#### Darstellung

Der Weekly Recap soll enthalten:

- Visuell ansprechende Titelseite.
- Datumsbereich.
- Große Anzeige des Weekly Scores.
- Kompaktes Diagramm der täglichen Scores.
- Statistik-Karten für ausgewählte Lebensbereiche.
- Vergleich zur Vorwoche.
- Optionale Highlights.
- Optionale Zielerreichungsanzeigen.

Optional soll später zwischen einer kompakten Gesamtübersicht und einer Story-ähnlichen Darstellung gewechselt werden können.

Vermeide lange Erklärungstexte und unnötig kleine Schrift.

Verwende neutrale, konstruktive Formulierungen. Keine beschämenden oder abwertenden Bewertungen bei niedrigen Scores.

#### Recap-Archiv

Erstelle ein Archiv aller vergangenen Wochenrückblicke.

Nutzer sollen:

- Vergangene Wochen auswählen können.
- Historische Recaps öffnen können.
- Wochen miteinander vergleichen können.
- Recaps erneut exportieren können.
- Einen Recap als gelesen markieren können.

Definiere eine klare Strategie für nachträgliche Datenkorrekturen.

Recaps dürfen nicht doppelt erstellt werden. Historische Aktualisierungen müssen kontrolliert und nachvollziehbar erfolgen.

---

### LA87 · Individuelle Recap-Termine und Benachrichtigungen

Erweitere die bestehenden Benachrichtigungs- und Erinnerungseinstellungen.

#### Einstellungen

Nutzer sollen konfigurieren können:

- Weekly Recap aktivieren oder deaktivieren.
- Wochentag auswählen.
- Uhrzeit auswählen.
- Persönliche Zeitzone.
- Angezeigte Statistiken auswählen.
- Benachrichtigung aktivieren oder deaktivieren.
- Recap beim Öffnen der App anzeigen.
- Optional Ruhezeiten berücksichtigen.

Standard:

- Montag.
- 08:00 Uhr in der lokalen Zeitzone.
- Rückblick auf die letzte vollständig abgeschlossene Kalenderwoche.

Falls der Nutzer einen anderen Wochentag auswählt, darf keine unvollständige Kalenderwoche als abgeschlossen ausgewertet werden.

#### Technische Anforderungen

Unterscheide zwischen:

1. Recap ist ab dem vorgesehenen Zeitpunkt innerhalb der App verfügbar.
2. Recap wird beim nächsten Öffnen der App angezeigt.
3. Tatsächliche Push-Benachrichtigung bei geschlossener App.
4. Optionale spätere E-Mail-Benachrichtigung.

Eine geschlossene Webapp kann nicht zuverlässig allein über lokale JavaScript-Timer zeitgesteuerte Benachrichtigungen auslösen.

Nutze zunächst die bestehende Erinnerungsarchitektur und prüfe, welche serverseitige Infrastruktur für zuverlässige Benachrichtigungen notwendig ist.

Berücksichtige:

- Zeitzonen.
- Sommer- und Winterzeit.
- Offline-Nutzung.
- Verpasste Benachrichtigungen.
- Mehrere Geräte.
- Vermeidung doppelter Zustellungen.
- Berechtigungen.
- PWA-Kompatibilität.
- Spätere native App-Kompatibilität.

Keine kostenpflichtigen Dienste oder externen Benachrichtigungsanbieter ohne ausdrückliche Freigabe aktivieren.

---

### LA88 · Teilbare Statistiken und Recaps

Diese Funktion ist auch für das spätere organische Marketing der Webapp wichtig.

Nutzer sollen ausgewählte Statistiken und Weekly Recaps als ästhetische Bilder exportieren und auf Social Media teilen können.

#### Exportformate

- Instagram Story: 9:16.
- Instagram Post: 1:1.
- Optional Hochformat: 4:5.
- Optional Querformat.
- PNG-Bildexport.

#### Teilbare Inhalte

- Weekly Recap.
- Daily Score.
- Habit-Fortschritt.
- Habit-Streaks.
- Sportstatistiken.
- Lernstatistiken.
- Lesefortschritt.
- Schlafstatistiken.
- Bildschirmzeit.
- Individuelle Tracker.
- Ausgewählte Diagramme.

#### Personalisierung

- Auswahl der sichtbaren Statistiken.
- Auswahl eines passenden Designs.
- Light und Dark Mode.
- Pastellfarbene Gestaltung.
- Optional Name oder Benutzername.
- Dezentes Life-2027-Branding.

#### Datenschutz

Vor dem Export muss eine Vorschau angezeigt werden.

Nutzer entscheiden ausdrücklich, welche persönlichen Daten sichtbar sind.

Keine automatische Veröffentlichung.

Keine öffentliche Freigabe persönlicher Tracker-Daten ohne Zustimmung.

Keine sensiblen Inhalte wie private Aufgaben, Schulnoten, Notizen oder Gesundheitsdaten ungefragt in teilbare Bilder übernehmen.

Nutze die Web Share API, sofern unterstützt, und stelle einen normalen Bildexport als Fallback bereit.

---

### LA89 · Gesamtintegration und Qualitätssicherung

#### Navigation

Ergänze die bestehende Navigation sinnvoll.

Vorgesehene neue Hauptbereiche:

- Tracker.
- Life Analytics.

Der Daily Score erscheint auf dem Dashboard.

Weekly Recaps sind über Life Analytics und optional über das Dashboard erreichbar.

Nutze die bereits vorhandene personalisierbare Navigation.

Vermeide unnötig viele neue Menüpunkte.

#### Designprinzipien

Für sämtliche neuen und bestehenden Oberflächen gelten:

- Modern.
- Minimalistisch.
- Ästhetisch.
- Pastell-Lila als primäre Designrichtung.
- Bestehende Design-Tokens und Komponenten verwenden.
- Einheitliche Schriftgrößen.
- Gut lesbare Typografie.
- Keine unnötigen Erklärungstexte.
- Keine winzigen Beschriftungen.
- Keine dauerhaft sichtbaren komplexen Konfigurationsformulare.
- Einstellungen in Dialogen, Popovers oder separaten Einstellungsansichten.
- Klare visuelle Hierarchie.
- Harmonische Abstände.
- Dezente Animationen.
- Responsive Darstellung.
- Vollständiger Light und Dark Mode.
- Zugängliche Bedienung.
- Ausreichender Kontrast.
- Touch-freundliche Bedienelemente.

Das Dashboard soll standardmäßig übersichtlich bleiben. Nicht alle verfügbaren Widgets automatisch aktivieren.

#### Datenarchitektur

Erweitere das bestehende Datenmodell migrationssicher.

Berücksichtige insbesondere:

- Benutzerbezogene Datensatzschlüssel.
- Stabile IDs.
- Row Level Security.
- Kontobezogene lokale Speicherung.
- Offline-Warteschlange.
- Konfliktbehandlung.
- Revisionsnummern.
- Erstellungs- und Änderungszeitpunkte.
- Soft Delete.
- Archivierung.
- Wiederherstellung.
- Schema-Versionierung.
- Zod-Validierung.
- Import und Export.
- Datenmigrationen.
- Geräteübergreifende Synchronisierung.
- Historische Datenintegrität.

Unterscheide klar zwischen gespeicherten Rohdaten, Einstellungen, historischen Snapshots und abgeleiteten Statistiken.

Speichere berechenbare Statistiken nicht unnötig redundant.

Nutze die bestehende asynchrone Repository-Schnittstelle.

Keine unkontrollierten direkten Supabase-Zugriffe aus UI-Komponenten.

Neue Tabellen und Storage-Bereiche müssen von Beginn an sicher benutzerbezogen isoliert sein.

#### Performance

Berücksichtige:

- Große Datenmengen über mehrere Jahre.
- Viele individuelle Tracker.
- Viele Dashboard-Widgets.
- Effiziente Datenaggregation.
- Vermeidung unnötiger Neuberechnungen.
- Sinnvolle Memoisierung.
- Lazy Loading, sofern sinnvoll.
- Effiziente Datenbankabfragen.
- Offline-Verhalten.
- Schnelle Ladezeiten auf Smartphones.

Keine unnötigen Netzwerkabfragen bei jeder einzelnen Widget-Aktualisierung.

#### Automatisierte Tests

Ergänze Tests insbesondere für:

- Daily-Score-Berechnung.
- Tage ohne geplante Aktivitäten.
- Wiederkehrende Aufgaben.
- Habit-Frequenzen.
- Nachträgliche Erledigungen.
- Historische Score-Stabilität.
- Archivierte und gelöschte Aktivitäten.
- Doppelte Einträge.
- Tracker-Aggregation.
- Fehlende Werte gegenüber Nullwerten.
- Zeitumrechnung.
- Schlaf über Mitternacht.
- Durchschnittsberechnungen.
- Zieländerungen.
- Monatswechsel.
- Jahreswechsel.
- Schaltjahre.
- Zeitzonen.
- Sommer- und Winterzeit.
- Wochenberechnung.
- Weekly-Score-Berechnung.
- Recap-Terminierung.
- Vermeidung doppelter Recaps.
- Widget-Konfiguration.
- Mehrere Instanzen desselben Widgets.
- Dashboard-Persistenz.
- Cloud-Synchronisierung.
- Offline-Konflikte.
- Benutzerisolation.
- Import und Export.
- Migration älterer Datenstände.

Alle bestehenden Tests müssen weiterhin erfolgreich sein.

#### Browser- und UI-Tests

Prüfe mindestens:

- Smartphone mit 375 CSS-Pixeln.
- Tablet.
- Desktop mit 1280 CSS-Pixeln.
- Größere Desktop-Auflösung.
- Light Mode.
- Dark Mode.
- Leere Zustände.
- Umfangreiche Beispieldaten.
- Lange Tracker-Namen.
- Viele Widgets.
- Fehlende Daten.
- Ladezustände.
- Fehlerzustände.
- Offline-Zustände.
- Tastaturbedienung.
- Touch-Bedienung.

Prüfe außerdem den bereits bekannten Darstellungsfehler der Auth-Eingabefelder, sofern dieser noch besteht, und halte ihn gegebenenfalls im Backlog fest.

## Umsetzungsnachweis C

[Lokale Life-Analytics-Umsetzung](ARBEITSPAKET_C.md) für LA84, Analyse-Widgets in LA85 und gemeinsame Rechenfunktionen für LA86. Die Cloud- und Geräteabnahmen sowie die nachfolgenden Arbeitspakete bleiben separat.
