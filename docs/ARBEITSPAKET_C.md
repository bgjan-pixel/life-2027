# Life Analytics · Arbeitspaket C

## Bedienung

Der Menüeintrag Life Analytics öffnet die bestehende Route statistics. Übersicht, Daily Score, Habits und Aufgaben, Tracker, Sport, Schule und Lernen, Lesen und Vergleiche teilen den Zeitraum. Ausgeschaltete Module entfallen aus der Auswahl. Die fünf Statistikrouten innerhalb der Module bleiben erhalten. „Weitere Bereichskennzahlen“ zeigt in der Zentrale die früheren Kennzahlen. Die Fachberichte behalten ihre eigene fachliche Bedeutung. Beispielsweise zählt der Lesefachbericht den Umfang abgeschlossener Bücher. Die Kartenquelle für gelesene Seiten berücksichtigt nur belegbare Fortschritte zwischen aufeinanderfolgenden Tagen.

Unter „Karten auswählen“ die gewünschten Quellen markieren. Archivierte Tracker können gezielt in Vergleichen verwendet werden. Die Schaltfläche „Analysieren“ übernimmt Quelle und Zeitraum. Unter „Vergleiche“ bis zu fünf unterschiedliche Reihen wählen, anordnen, ein- und ausblenden und einfärben. Einheitliche Einheiten teilen sich eine Skala. Reihen mit unterschiedlichen Einheiten erhalten jeweils ein eigenes Diagramm. Gemeinsame Verläufe belegen keine Ursache.

Über die Zeitraumwahl lassen sich aktuelle und vorherige Kalenderperioden, heute, gestern, Quartal und rollierende Fenster von 7, 30 oder 90 Tagen einstellen. Die Pfeile wechseln den Zeitraum. Eine explizite Datums-, Monats- oder Jahresauswahl wird mit festen Grenzen gespeichert. Dynamische Regeln folgen beim erneuten Aufruf dem lokalen Datum. Für eine unabhängige Vergleichsperiode „Eigener Vergleichszeitraum“ aktivieren. Zeitraum B ist der Ausgangswert. Bei laufenden dynamischen Kalenderperioden reicht der automatische Vergleich höchstens bis zum entsprechenden abgelaufenen Tag der Vorperiode.

## Interpretation

- Die neuen Ansichten verwenden die Tagesreihen aus metrics, den historischen Daily Score und die vorhandenen Zielversionen. Sie berechnen den aktuellen Stand nach Korrekturen und Löschungen neu. Fehlende Historie wird nicht rekonstruiert.
- Tageswerte entstehen vor der Auswertung des Zeitraums. Bei additiven Quellen zeigt die Automatik die Summe und den Mittelwert erfasster Tage. Für andere Quellen zeigt sie das Tagesmittel. Ein erfasster Nullwert zählt mit. Ein Tag ohne Messung hat keinen Messwert. Bei Aufgaben- und Habit-Anzahlen kann die Planung eine echte Null ergeben.
- Bei ungleich langen beobachtbaren Zeiträumen beziehen sich die Differenzen additiver Kennzahlen im Automatikmodus auf die Tagesmittel. Die relative Änderung ist die Differenz geteilt durch den Betrag des Ausgangswerts. Ohne Ausgangswert oder bei null entfällt die relative Änderung. Die Anzeige nennt zusätzlich beide Summen. Laufende Perioden und Zielquoten sind vorläufig.
- Die Zielquote folgt den damaligen Zielversionen und auswertbaren Perioden. Im Tagesdiagramm sind nur Tagesziele als Linien sinnvoll. Wochen- und Monatsziele fließen in die Quote ein. Die Fortschrittsdarstellungen stehen bei Prozent- oder Zielwerten zur Auswahl.
- In der Heatmap sind Tage ohne Daten gestrichelt, Nullwerte umrandet und zukünftige Tage eckig und durchgestrichen. Negative Werte erhalten einen abweichenden Farbton. Die Intensität folgt dem Betrag im gewählten Zeitraum. Eine Tagesschaltfläche öffnet Details. Die Tageswertliste bietet eine Textalternative zu den Kurven.
- Höchstens 3660 Kalendertage pro benutzerdefiniertem Intervall. Bis 366 Tage zeigt Trends alle Datenpunkte, einschließlich des gesamten ausgewählten Monats. Bei größeren Fenstern werden die erfassten Werte je Block gemittelt. Die Textliste behält die Tageswerte. Die Monatsblöcke der Heatmap, Karten, Tageslisten und gespeicherten Analysen werden schrittweise eingeblendet. Berechnungen werden im Arbeitsspeicher je Profilobjekt, Quellenstand, Zeitfenster, Tag und Zeitzone wiederverwendet.

## Analysen und Dashboard

Speichern übernimmt Name, stabile ID, Datenquellen in Reihenfolge, Farben, Sichtbarkeit, Kennzahl, Diagrammtyp, Anzeigeoptionen und Zeiträume. Duplizieren erzeugt eine eigene ID. Änderungen wirken erst nach dem Speichern auf verknüpfte Widgets. Beim Löschen der Vorlage werden nach Bestätigung ihre verknüpften Instanzen entfernt. Eine unabhängige Instanz enthält eine Konfigurationskopie. Beide Varianten beziehen die jeweils aktuellen Messwerte.

Über „Dashboard bearbeiten“ ist das vorhandene Raster mit Drag & Drop, Größe, Position, Ausblenden und Wiederanzeigen verfügbar. Im Zahnrad einer verknüpften Instanz kann die Verknüpfung gelöst werden. Unabhängige Instanzen lassen sich dort konfigurieren. Ein Widget zu löschen entfernt keine Messungen. Erst das Speichern des Dashboard-Entwurfs übernimmt die Änderungen.

## Speicherung und Grenzen

Schema 10 ergänzt optionale, strikt validierte Profilfelder. Die Migration 9 → 10 nutzt die vorhandene Sicherung und benötigt keine Zuordnung von Gastdaten. Analyse und Layout gehören in denselben Profilbereich wie die Tracker. Import, normaler Export, Notfallexport und Wiederherstellung verwenden die Profilgrenze. Konfigurationen enthalten keine Kopien der Messreihen. Die Daten bleiben im lokalen, unverschlüsselten Browserprofil. Bei geladenem Anwendungsteil funktioniert lokales Speichern auch ohne Netzwerk. Ein Offline-Kaltstart ist Teil der späteren PWA.

Die Cloud-Vorschau verweigert nicht abbildbare Konfigurationen. Keine produktiven Migrationen, keine automatische Übertragung. Die isolierten SQL-Proben 001–011 betreffen nur das bisherige Modell. Rechte, Löschregeln, Synchronisation und Konflikte für Analyseverweise bleiben T74-C.

## Vorbereitung für Arbeitspaket D

weekSummary liefert Tagesverlauf, mittleren Score, Mittel der Vorwoche, erledigte Aufgaben und Habits, Tracker- und ausgewählte Kartenstatistiken einschließlich Vorperiode, Summen, Mittelwerten und Zielquoten. Rekorde vergleichen Tagesextreme mit den vor Wochenbeginn belegten Werten. Ohne früheren Vergleichswert gibt es keinen neuen Rekord. Rückblickansicht, Archiv, Versionierung, Terminierung, Benachrichtigungen und Teilen sind eigene Arbeitspakete.

## Lokale Prüfung

164 Tests über npm run test einschließlich der bisherigen 156. Zusätzliche strikte Typprüfung für analytics, metrics, storage und supabaseSafety. Lint und Produktionsbuild bestanden. Der Mehrjahrestest umfasst 48 Tracker, 150 gespeicherte Analysen und ein Intervall über zehn Kalenderjahre. Migrationstests umfassen Versionen 2 bis 10 und eine separate Rücksicherung für Analysekonfigurationen in einem synthetischen Kontoprofil.

Automatisiertes Edge mit lokalen Testdaten, darunter Ansichten mit 375, 768 und 1280 CSS-Pixeln, Hell- und Dunkelmodus sowie simulierte Touch-Eingabe. Prüfung von 192 Layouts, zwölf Designkombinationen und 3184 Feldgeometrien. Die browsergestützte Abnahme ersetzt keine Prüfung auf physischen Geräten, mit realen Konten oder mit Screenreadern.

Nach npm run build die Abläufe mit node .local-checks/analytics.mjs prüfen. Für Leistungstests node .local-checks/performance.mjs und node .local-checks/analytics-load.mjs einzeln ausführen. Die Messwerte hängen von Browser, Testrechner und Auslastung ab.

### Leistungsmessungen

Einzelmessungen mit performance.mjs, je drei Wiederholungen, Median in Millisekunden. Synthetischer Bestand mit 419996 Zeichen, 1200 Aufgaben und 450 Büchern. Für den Vergleich wurde der damalige Quellstand 217ffee in einem separaten Projektunterordner ohne lokale Umgebungsdateien gebaut. Der Selektor wartet bei B auf die alte Kennzahl, bei C auf die erste personalisierbare Karte. Die Zeiten umfassen Navigation, Warten auf das Element und zwei Animationsframes.

| Bereich | B erneut | C erster Lauf | C Schlusslauf |
|---|---:|---:|---:|
| Aufgaben | 2428 | 2937 | 2942 |
| Lesen | 2458 | 2923 | 2906 |
| Kalender | 2421 | 2456 | 2442 |
| Zentrale Auswertung | 2429 | 2916 | 2909 |
| Suche | 32 | 32 | 33 |

Die Zentrale benötigte im Schlusslauf 480 ms mehr als die separat gebaute Vergleichsversion. Der DOM-Umfang der Zentrale stieg von 565 auf 1168 Elemente, der gemessene JS-Heap lag bei 23 statt 30 MiB. Das Einstiegsskript stieg von 150,28 auf 153,06 kB gzip. Die früher berichteten rund 900 ms waren auch für den alten Stand in dieser Umgebung nicht reproduzierbar. Die getrennten Build-Konfigurationen und die Abfrageintervalle der Browserautomation erlauben keine eindeutige Ursachenzuordnung. Keine Lockerung von Grenzwerten. Mobile Hardware und reproduzierbare Freigabewerte bleiben Gegenstand von LA89.

Der separate Lasttest verwendet 36 Tracker mit 4320 Messungen, 120 gespeicherte Analysen, eine Auswahl über zehn Kalenderjahre und vier verknüpfte Widgets mit je fünf Kurven. Die Prüfung umfasst die ersten zwölf Übersichtskarten, das Öffnen des Vergleichs und das Scrollen zu allen vier Widgets.

| Breite in CSS-Pixeln | Übersicht und Vergleich in ms | Vier Widgets in ms |
|---|---:|---:|
| 375 | 1368 | 1130 |
| 1280 | 1708 | 1458 |

Einzelwerte einschließlich automatisierter Bedienung, keine garantierten Ladezeiten. Alle 20 sichtbaren Kurven und die horizontale Seitengröße wurden kontrolliert. Bei der unabhängigen Kopie wurden nach dem Löschen der Vorlage Titel, fester Zeitraum und Balkendarstellung geändert, erneut geladen und der erhaltene Schlafwert geprüft.
