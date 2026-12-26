# Phase 7.3.5 · Prüfstand und Betriebsanleitung

Basis 75bb95d, lokales Schema 8, 135 Tests. 001–008 bleiben unverändert. „Real“ beruht ausschließlich auf Betreiberangaben und historischen Prüfprotokollen. Es gab in dieser Phase keine Verbindung zum Projekt. Pfade relativ zu supabase/migrations/.

| Migration | Zweck | Abhängigkeiten | Isoliert getestet | Real ausgeführt | Noch erforderlich |
|---|---|---|---|---|---|
| 202612230001_phase7_3_profiles.sql | Profil und Zeitstempel | Auth | ja | ja | Bestand vergleichen |
| 202612230002_phase7_3_tracker_tables.sql | Tracker, Einstellungen, Beziehungen | 001 | ja | ja | vergleichen |
| 202612230003_phase7_3_rls.sql | Rechte und Isolation | 002 | ja | ja | vergleichen |
| 202612250004_catalogs.sql | Kataloge und Genres | 003 | ja | unbekannt | falls fehlend |
| 202612250005_sports_timer.sql | Sport und Timer | 004 | ja | unbekannt | falls fehlend |
| 202612250006_personal.sql | Notizen und Profiloptionen | 005 | ja | unbekannt | falls fehlend |
| 202612250007_planner.sql | Kalender und Wochen | 006 | ja | unbekannt | falls fehlend |
| 202612250008_alerts_focus.sql | Regeln und Fokus | 007 | ja | unbekannt | falls fehlend |
| 202612260009_owner_keys.sql | 17 Primärschlüssel | 008 | ja | nein | nach Freigabe |
| 202612260010_sync_model.sql | Verweise, Papierkorb, Einstellungen, Cover, Revisionen | 009 | ja | nein | nach 009 |
| 202612260011_cover_policies.sql | private Objekte | 010 und privater Bucket | ja, Nachbildung | nein | separat freigeben |

## Datenvertrag

Feldgenaue Projektion in [model.ts](../src/lib/supabase/model.ts), Spalten, Insert-Pflichtfelder und FK-Paare in [database.ts](../src/types/database.ts). Die Vorschau validiert Schema und genau ein passendes UUID-Profil. Sie hat keinen Speicher- oder Netzwerkzugriff. Auch ein passender Profilschlüssel beweist keine Eigentümerschaft an gemeinsamen Alttrackern. Die Funktion darf erst nach eindeutiger Zuordnung mit echten Daten verwendet werden. Keine Zuordnung beim Login, kein automatischer Gastimport.

| Geräteübergreifende Quelle | SQL-Ziel und Abgrenzung |
|---|---|
| Auth und Anzeigename | auth.users und profiles.id, bestehender Auth-Adapter. Keine Session in Trackern |
| Habits | habits mit Start, Main, Archiv, Beispiel, Farbe und Icon. habit_frequency_history ab Datum mit Typ, Menge und Wochentagen. habit_entries pro Tag |
| Aufgaben und Hausaufgaben | tasks mit Quelle, Fach, Priorität, Termin und Wiederholungsregel, task_categories, task_completion_history mit Vorkommen und tatsächlichem Abschluss. Offene Serienvorkommen berechnen |
| Sport | sport_categories auch für eigene Sportarten mit Farbe, Icon, Archiv und Reihenfolge, sport_activities für absolvierte Dauer und Notizen. Planung über calendar_events |
| Schule | school_subjects mit Notensystem, Gruppen, Gewichtung, Ziel und Zeitraum, school_grades und school_exams mit wechselseitigem Verweis, school_learning_sessions, school_learning_timers mit Zeitbasis, Pausen- und Fokusparametern, school_timetable_entries und school_holidays. timetable_mode und week_anchor in user_settings für normal und A/B |
| Lesen | reading_books mit Metadaten, Status, Genres, Seitenstand, Start, Abschluss, Bewertung, Rezension, Notizen, Erkenntnissen, Zitaten und Coververweis. reading_progress_entries für Historie, reading_goals je Jahr. Eigene und ausgeblendete Genres, Empfehlungsoptionen und Zieljahr in user_settings |
| Notizen | notes mit Zeitstempeln und content für Text, Checklisten, Kategorie, Farbe, Icon, Favorit, Pin und Archiv |
| Kalender | calendar_events mit eigenem Inhalt einschließlich Serie und Zeitspanne. weekly_plans für strukturierte und alte Textziele sowie Reflexionen. Kalenderansicht in appearance. Keine Terminkopien aus anderen Modulen |
| Erinnerungen | reminder_rules mit genau einer Quelle und Konfiguration einschließlich Wiederholung. notification_settings für Sperren und Ruhezeiten, notice_states für Verschiebung und Zustellhistorie. Vor Sync Aufbewahrung und Zusammenführung pro Vorkommen festlegen |
| Fokus | focus_sessions mit tatsächlicher Zeit im Inhalt, Aufgabe und optionalem Fach. Laufender Fokus bleibt lokal. Timerzustand ist als Checkpoint geeignet, kein automatischer Neustart auf anderen Geräten |
| Personalisierung | user_settings.navigation für Module, Reihenfolge, Favoriten, Markierungen und Schnellaktionen, dashboard für Widgets, Größe, Pin und Position, appearance für Theme, hell/dunkel/System und Dichte, onboarded für Einführung. Unbekannte Bestandsoptionen bei Teilupdates erhalten |
| Papierkorb | deleted_at an der Quelle, trash_items.content für entfernte lokale Objekte inkl. Beziehungs-IDs, removed_at für Entnahmezeit und eigenes deleted_at beim Ausräumen. JSON ist ein historischer Schnappschuss ohne aktive FK-Rechte. Wiederherstellung nur im selben Konto nach Prüfung der Eltern und möglicher ID-Konflikte |

**Gerät** behält Sidebar-Zustand, Ton, Browserberechtigung, lokale Sicherungen, Sitzung und aktive Zeitmessung. **Temporär** bleiben Dialoge, Suchtext, Entwürfe und Ladezustand. **Abgeleitet** sind Diagramme, Quoten, Notenschnitte, Zielstände, Summen, Suchindex und Kalenderprojektionen. **Externe Daten** wie Suchtreffer, Empfehlungen, Bildcache und kurzlebige Downloadlinks bleiben lokal. Bewusst übernommene Buchmetadaten gehören zum Buch.

## Integrität und Grenzen

25 öffentliche Anwendungstabellen mit Eigentümer-FK auf auth.users und Löschkaskade. profiles verwendet id, user_settings und school_learning_timers je einmal user_id. Die übrigen 22 verwenden (user_id,id), davon vier bestehende UUID-Tabellen, 17 umgestellte Textschlüssel und der neue Papierkorb. Bestehende UNIQUE(id,user_id) bleiben als FK-Ziele erhalten. 009 bricht bei unerwarteten globalen eindeutigen Indizes ab. Alle Fach-FKs prüfen den Eigentümer mit. RLS und Rechte für Lesen, Anlegen, Ändern und Löschen getrennt prüfen, inklusive WITH CHECK und anonymem Zugriff. Privilegierte DB-Rollen sind kein Ersatz für Tests als Benutzer.

Bei endgültigem Löschen folgen Habit-Historien und Einträge, Aufgabenabschlüsse, Buchfortschritte, Fachnoten, Prüfungen, Lernzeiten, Stundenplaneinträge und Quellregeln ihrem Elternobjekt. Aufgaben verlieren gelöschte Kategorien, Noten und Prüfungen lösen die gegenseitige Bindung, Fokus behält seine Zeit ohne gelöschte Aufgabe oder Fach. Belegte Sportkategorien sowie Fachverweise aus Aufgaben und Timer blockieren das Löschen. Vor späterer Kontolöschung restriktive Kinder geordnet entfernen und Auth-Kaskade separat testen. Keine Kontolöschfunktion. Soft Delete löst keine FK-Aktion aus. Abhängige Zustände gemeinsam ändern, gelöschte Quellen aus der aktiven Ansicht ausschließen und keine automatische Bereinigung.

010 überführt JSON-Verweise aus 008 in typisierte Spalten. Fehlende Ziele, ungültige UUIDs oder mehrere aktive Regeln derselben Quelle stoppen die Transaktion. Bei verwaisten lokalen Verweisen vor jedem späteren Import Zuordnung klären. JSON-Strukturchecks sichern keine fachliche Konsistenz innerhalb von Dokumenten. Eingänge auch beim späteren Lesen validieren. Notenprüfung und bestehende Update-Trigger bleiben erhalten. Die 24 Tabellen außerhalb von profiles erhalten zusätzlich Schutz für ID, Erstellungszeit und initiale Revision. Profil bleibt im bisherigen Auth-Ablauf.

Für 7.4 lokale IDs offline behalten, für Einträge ohne ID stabile Tupel aus Quell-ID und Datum bzw. Zieljahr oder Papierkorbtyp und ID verwenden. Bestehende natürliche Schlüssel zuerst auflösen, insbesondere bei alten IDs und serverseitig erzeugten Regel-UUIDs. Pro Quelle höchstens eine aktive Regel. Prüfung zuerst ohne Notenlink, dann Note, dann Rückverweis in einer Transaktion. Updates mit Eigentümer, Schlüssel und erwarteter revision filtern. Bei null Treffern oder Timeout neu lesen, Konflikt anzeigen, nie blind wiederholen. JSON-Einstellungen feldweise zusammenführen. Offline-Auftragskennung und atomare Wiederholung bleiben offen.

Änderungen inklusive Löschmarkierungen über (user_id,updated_at,id) lesen, Einzeldatensätze direkt per Eigentümer. Überlappend lesen und nach Schlüssel und Revision deduplizieren. Zeitstempel garantieren keine Commit-Reihenfolge. Für Verlustfreiheit später vollständigen Abgleich oder verlässliches Änderungsprotokoll und Löschbestätigungen aller Geräte vor endgültiger Entfernung vorsehen. Keine Sync-Engine aktiv.

## Dateien und Plattformen

BookForm nutzt lokal FileReader und Data-URLs bis 1.500.000 Byte. Altbestand bleibt unverändert. 010 sperrt neue Inline-Cover in cover_url. Der Check ist NOT VALID, er greift auch bei Änderungen alter Zeilen. Vor solchen Änderungen vorhandene Inline-Dateien separat sichern, nach Freigabe dekodieren, Signatur, Größe und Bildformat prüfen, hochladen und verifizieren, erst dann URL gegen cover_path tauschen und Constraint nachkontrollieren. Vorschau lehnt Inline-Cover auch im Buch-Papierkorb ab. Externe HTTPS-URLs ohne Zugangsdaten gesondert behandeln, keine automatische Übernahme signierter Links oder Abrufe.

Privater Bucket life-covers, exakt image/jpeg, image/png, image/webp, maximal 1500000 Byte, Pfad <Konto-UUID>/<Objekt-UUID>.jpg, .png oder .webp. Nur eigene Pfade lesen, anlegen und löschen. Kein Überschreiben. Für andere Geräte authentifiziert laden oder kurzlebige Links erzeugen. Austausch mit neuem Pfad, danach alte und verwaiste Dateien erst nach Referenzprüfung einschließlich Papierkorb und Sicherungsfristen über Storage-API entfernen. Vor Kontolöschung Objekte bereinigen. Datenbank und Objektoperationen sind nicht atomar. Reale Uploads, Validierung und Bereinigung bleiben offen. [Storage-Zugriff](https://supabase.com/docs/guides/storage/security/access-control) und [Bucket-Konfiguration](https://supabase.com/docs/guides/storage/buckets/creating-buckets).

Die asynchrone Repository-Grenze und das lokale Schema bleiben bestehen. Auth verarbeitet Web-Callbacks getrennt von Trackern. Browser-Sitzung und Hash/PKCE-Rückkehr später durch sichere native Session-Ablage und geprüfte Deep Links ergänzen. Für PWA und Capacitor Speicher, Datei- und Benachrichtigungszugriff, Netzwerkstatus und Lebenszyklus hinter Plattformadaptern kapseln. Offline-Queue je Konto isolieren, nach Wiederaufnahme Session und Timer prüfen. Keine Installation oder Hintergrundübertragung.

## Kontrollierte Durchführung erst nach gemeinsamer Prüfung und ausdrücklicher Freigabe

1. Im Dashboard Projektkennung, PostgreSQL-Version (mindestens 15 für spaltenbezogenes SET NULL), Rolle und Wartungsfenster prüfen. Schreibzugriffe pausieren. SQL Editor öffnen, neue Abfrage mit [audit_735.sql](audit_735.sql) ausführen. Nur Metadaten vergleichen. Bei Bedarf SELECT einzeln anzeigen. Migrationshistorie, manuelle Protokolle und tatsächliche Spalten, Schlüssel, Checks, Trigger, Indizes, Grants und Policies vergleichen. Unklare oder teilweise Anwendung zuerst klären. 001–003 nicht erneut einspielen.
2. Vor dem ersten Schreibzugriff konsistente, verschlüsselte Sicherung von Schema, Daten, Auth-Zuordnungen und Rechten mit verfügbarem, freigegebenem Verfahren erstellen. Zeitpunkt, Prüfsummen und aggregierte Zeilenzahlen sichern. Objekte und Bucket-Einstellungen separat sichern, da [Datenbankbackups](https://supabase.com/docs/guides/platform/backups) keine Objektinhalte enthalten. Wiederherstellung in getrennter geschützter Umgebung proben. Ohne geprüften Rückweg stoppen.
3. Je fehlender Datei in Tabellenreihenfolge eine neue Abfrage öffnen, vollständigen geprüften Inhalt einfügen, Ziel erneut prüfen und einmal Run ausführen. 004, 005 und 009–011 enthalten eigene Transaktionen. 006–008 jeweils einzeln mit BEGIN und COMMIT umschließen. Nach jeder Datei Ergebnis, Inventar, Zeilenzahlen, Fremdschlüssel und RLS kontrollieren und Version protokollieren. Vor 009 Sperrfenster und Platz für Indexaufbau einplanen, vor 010 Regelquellen, Fokusreferenzen und Altcover prüfen. 009 und 010 haben fünf Sekunden Sperrwartezeit.
4. Vor 011 bestehende Storage-Policies auf breite Zugriffe prüfen. Nur separat freigegebenen privaten Bucket über Storage einrichten und Limits exakt kontrollieren. Bis zur Policy-Abnahme keine Dateien hochladen. 011 separat ausführen und Rechte erneut prüfen.
5. Bei Fehler sofort stoppen, offene Transaktion mit ROLLBACK beenden, bei unklarem Commit Inventar erneut lesen. Bereits bestätigte Schritte bleiben bestehen. Keine Tabellen löschen oder globale Schlüssel nach mehrfach verwendeten IDs zurückbauen. Geprüfte Korrekturmigration oder kontrollierte Rücksicherung auf den gesicherten Stand verwenden. Dateien, Zuordnungen, Zählwerte und Zugriffsschutz vor Wiederöffnung abgleichen.
6. Erst nach weiterer Freigabe mit zwei unabhängigen synthetischen Konten die README-Sicherheitsprozedur für test:supabase-rls durchführen. Profile vorher sichern und danach verifizieren. Separat Storage-API mit eigenen und fremden Dateien, anonymem Zugriff, Limits, Löschung und Aufräumen testen. Keine Freigabe bei Abweichungen.

## Reproduzierbarkeit

npm run test, npm run lint, npm run build und strikte TypeScript-Prüfung des Test-Harness. Mit vorhandenen lokalen Prüfabhängigkeiten zusätzlich node .local-checks/verify.mjs und node .local-checks/phase735.mjs. Letzteres vergleicht den isolierten Katalog mit den Typen, --write-types regeneriert sie bewusst. PGlite prüft Neuaufbau und Upgrade ab befüllter 003, Bestandswerte, 008-Verweise, synthetische Projektion, Schlüssel, 20 Fremdverweise, Rollen, Soft Delete, Wiederherstellung, Revisionen, Rollback und Storage-Policies. Simulierte Auth- und Storage-Tabellen decken weder echte JWTs und PostgREST noch Dateitransport, produktive Grants, Last, konkurrierende Geräte oder reale Rücksicherung ab.
