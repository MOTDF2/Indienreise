# Indienreise – private Offline-PWA

Reise-App für eine Indienreise: Zeitraum, Tagesplan, Flüge, Unterkünfte, Reisen (Transporte), Tagesausgaben, Kosten, Checkliste. Nur iPhone-Homescreen, Daten lokal (IndexedDB), kein Login.

- Hosting: GitHub Pages (öffentliches Repo, Gratis-Plan). URL: https://motdf2.github.io/Indienreise/ (Repo MOTDF2/indienreise)
- Gebaut nach Skill «app-handy-offline» (iOS-Layout nach Anhang A, sw.js nach Anhang B)

## Dateien
index.html (alles inline), manifest.json, sw.js, icon-192.png, icon-512.png, CLAUDE.md
- `lib/pdfjs/` (v8): pdf.js 6.5.438 legacy build (pdf.min.mjs, pdf.worker.min.mjs, standard_fonts/, wasm/), Apache-2.0, lokal eingebunden (kein CDN). Nur für den PDF-Betrachter, per `import()` erst beim Öffnen eines PDFs geladen. Eigener SW-Cache `indienreise-lib-pdfjs-<version>` (cache-first, bleibt bei App-Updates erhalten); bei pdf.js-Update Ordner ersetzen und LIB_CACHE-Namen in sw.js anpassen

## Pflichtschritte bei jeder Änderung
1. `CACHE_NAME` in sw.js hochzählen (`indienreise-vN`); die App zeigt die Version daraus an (Einstellungen unten)
2. Prüfskript laufen lassen, Browsertest 390×844
3. Diese Datei nachführen
4. Git: Branch → PR gegen main → selbst mergen (REST, kein `gh pr`)

## Datenmodell (IndexedDB `indienreise-db`, Store `kv`) – Namen nie ändern
- `settings`: {title, from, to (ISO-Datum, Gesamtreise), persons: [Namen], rates: {INR100 (CHF für 100 INR), EUR (CHF für 1 EUR)}, lastBackup (ISO),
  sameDates (bool, v2), personDates: {Name: {from, to}} (v2), expenseCats / transportTypes / checkGroups: [Namen] oder null = Standard (v2)}
- `days`: {"YYYY-MM-DD": {place, notes, split (bool, v3), parts: {am, pm, eve: {place, notes}} (v3)}}
- `flights`: [{id, date, time, from, to, arrDate, arrTime, airline, flightNo, bookingNo, amount, currency, mode, who, notes, docs}]
- `stays`: [{id, name, place, checkIn, checkOut, address, phone, bookingNo, amount, currency, mode, who, notes, docs}]
- `transports`: [{id, type, from, to, date, time, bookingNo, amount, currency, mode, who, notes, docs}]
- `docs` (v7, nur Buchungen): [{id, name, type, size}]; Inhalt im selben Store unter Key `doc:<id>` = {name, type, size, data: ArrayBuffer}. Fotos beim Anhängen auf 1600 px / JPEG 0.8 verkleinert. Beim Start werden nicht referenzierte `doc:`-Keys aufgeräumt
- `expenses`: [{id, date, category, desc, amount, currency, mode, who}] (gelten immer als bezahlt)
- `checklist`: [{id, group, text, done}] – beim ersten Start aus Vorlage CHECK_TEMPLATE

## Fachregeln
- Hauptwährung CHF; Erfassung in CHF/INR/EUR, Kurse manuell (offline, kein Kursabruf)
- «Betrag gilt für»: Häkchen pro Reisender, standardmässig alle (v4). Gespeichert: `mode:'total'` (alle) oder `mode:'sel'` + `who:[Namen]`; Betrag wird gleichmässig auf die Angehakten verteilt. Alt lesbar: `p:<Name>` (v2, = who [Name]), `pp` (v1, × Anzahl Reisende; beim Bearbeiten Hinweis, wird als Total gespeichert)
- Person umbenennen → `who`/`p:` werden nachgeführt; Person entfernen → nach Rückfrage aus `who` gestrichen, leer → `total`
- Reisedaten: für alle gleich oder pro Person (`sameDates=false`); beim Umschalten werden leere Personendaten mit from/to vorbelegt. Gesamtreise wird auf die Personendaten erweitert. Plan zeigt, wer an einem Tag unterwegs ist, wenn nicht alle
- Tagesausgaben: Datum nur innerhalb from..to (min/max am Feld + Prüfung beim Sichern)
- Kategorien, Reisearten, Checklisten-Gruppen sind bearbeitbar (Listen-Editor); Umbenennen zieht bestehende Einträge nach; gelöschte Kategorie/Art bleibt am Eintrag, gelöschte Gruppe löscht ihre Punkte (Rückfrage)
- Beträge in Fremdwährung ohne Kurs werden nicht summiert und als «Kurs fehlt» markiert
- Tag: ganztägig oder Vormittag/Nachmittag/Abend (`split`). Beim Wechsel auf Abschnitte werden alle drei mit Ort und Programm von «ganztägig» befüllt; zurück auf ganztägig bleiben die Abschnitte gespeichert
- Plan-Tage werden aus from..to erzeugt; Buchungen erscheinen automatisch am Datum (Unterkünfte: Check-in, Übernachtung, Check-out)
- Duplizieren (v6): Knopf im Formular bestehender Buchungen/Ausgaben legt die Kopie sofort an (direkt nach dem Original) und öffnet sie zum Anpassen (Titel «Kopie», grüner Hinweis). Nicht für Checklisten-Punkte
- «Betrag gilt für» als Chips nebeneinander (v6)
- Zahlen immer Schweizer Stil mit Punkt: 1'234.50 (eigene Funktion fmtCH, nicht toLocaleString); Eingabe akzeptiert Punkt und Komma (v7)
- Rechner INR ⇄ CHF (v7): Knopf 🧮 im Kopf, nutzt Kurs aus Einstellungen
- Betrachter (v8): Bilder und PDFs im Vollbild-Sheet, alle Seiten untereinander (pdf.js, nur sichtbare Seiten gerendert, max. 10 MP pro Seite), Zoom 100–500 % mit +/−, Zwei-Finger-Zoom (eigene Touch-Logik, da maximum-scale=1) und Doppeltipp; Seitenanzeige. iframe/Browser-PDF-Anzeige ist auf iOS unbrauchbar (nur 1. Seite, kein Zoom) – nicht zurückbauen
- Dokumente: im Formular anhängen/ansehen/entfernen; Entfernen wird erst beim Sichern endgültig, Abbrechen verwirft neu angehängte; Duplizieren kopiert Dokumente mit; Löschen eines Eintrags löscht seine Dokumente
- Export (v7): Plan als PDF oder PNG, Checkliste als PDF. Seiten werden auf Canvas gezeichnet (A4 1240×1754 px), PDF = JPEG-Seiten (eigener Mini-PDF-Writer), Ausgabe übers Teilen-Menü (synchron im Tipp-Handler), sonst Download. Bild max. ca. 12'900 px hoch (iOS-Canvas-Grenze), sonst Hinweis auf PDF
- Formulare generisch aus `TYPES` (Felddefinitionen) – neue Felder dort ergänzen, immer optional

## Backup
JSON `{app:'indienreise', version:4, exported, data:{<alle Keys>}, docs?:{id:{name,type,size,data(Base64)}}}` (v1–v4 importierbar). Zwei Knöpfe: ohne Dokumente (sofort bereit) und mit Dokumenten (wird beim Öffnen der Einstellungen vorbereitet). Export übers Teilen-Menü, Import ersetzt nach Rückfrage. Erinnerung auf Übersicht, wenn letzte Sicherung > 14 Tage.

## Bewusst nicht enthalten
Sync zwischen Geräten, Push, Live-Wechselkurse (alle brauchen Server/Netz). window.print() für PDF (in der Homescreen-App unzuverlässig).
- «bezahlt»-Checkbox und Bezahlt/Offen-Auswertung (v2 entfernt, auf Wunsch). Altes Feld `paid` kann in Daten noch vorkommen, wird ignoriert. Nicht wieder einbauen.
- «pro Person» als Auswahl bei Beträgen (ersetzt, seit v4 Häkchen pro Reisender).

## iOS-Erkenntnisse
- Mehrere Sheets übereinander: z-index beim Öffnen hochzählen (openSheet), sonst verdeckt ein früher im DOM stehendes Sheet das neue (v3-Fix: Listen aus Einstellungen, Formular aus Tag-Sheet)
- Reflow nach Tastatur (fixFixedLayoutAfterKeyboard) nicht bei offenem Sheet und erst nach 400 ms, sonst können Tipps verloren gehen
- Tippbare Nicht-Buttons brauchen cursor:pointer

## Offene Punkte
- iOS-Standalone-Verhalten noch nicht auf echtem Gerät geprüft
