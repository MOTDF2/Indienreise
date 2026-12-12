# Indienreise – private Offline-PWA

Reise-App für eine Indienreise: Zeitraum, Tagesplan, Flüge, Unterkünfte, Reisen (Transporte), Tagesausgaben, Kosten, Checkliste. Nur iPhone-Homescreen, Daten lokal (IndexedDB), kein Login.

- Hosting: GitHub Pages (öffentliches Repo, Gratis-Plan). URL: https://motdf2.github.io/Indienreise/ (Repo MOTDF2/indienreise)
- Gebaut nach Skill «app-handy-offline» (iOS-Layout nach Anhang A, sw.js nach Anhang B)

## Dateien
index.html (alles inline), manifest.json, sw.js, icon-192.png, icon-512.png, CLAUDE.md

## Pflichtschritte bei jeder Änderung
1. `CACHE_NAME` in sw.js hochzählen (`indienreise-vN`); die App zeigt die Version daraus an (Einstellungen unten)
2. Prüfskript laufen lassen, Browsertest 390×844
3. Diese Datei nachführen
4. Git: Branch → PR gegen main → selbst mergen (REST, kein `gh pr`)

## Datenmodell (IndexedDB `indienreise-db`, Store `kv`) – Namen nie ändern
- `settings`: {title, from, to (ISO-Datum), persons: [Namen], rates: {INR100 (CHF für 100 INR), EUR (CHF für 1 EUR)}, lastBackup (ISO)}
- `days`: {"YYYY-MM-DD": {place, notes}}
- `flights`: [{id, date, time, from, to, arrDate, arrTime, airline, flightNo, bookingNo, amount, currency, mode, paid, notes}]
- `stays`: [{id, name, place, checkIn, checkOut, address, phone, bookingNo, amount, currency, mode, paid, notes}]
- `transports`: [{id, type, from, to, date, time, bookingNo, amount, currency, mode, paid, notes}]
- `expenses`: [{id, date, category, desc, amount, currency, mode}] (gelten immer als bezahlt)
- `checklist`: [{id, group, text, done}] – beim ersten Start aus Vorlage CHECK_TEMPLATE

## Fachregeln
- Hauptwährung CHF; Erfassung in CHF/INR/EUR, Kurse manuell (offline, kein Kursabruf)
- `mode`: `total` = Betrag für alle, `pp` = pro Person (× Anzahl Reisende, min. 1)
- Beträge in Fremdwährung ohne Kurs werden nicht summiert und als «Kurs fehlt» markiert
- Plan-Tage werden aus from..to erzeugt; Buchungen erscheinen automatisch am Datum (Unterkünfte: Check-in, Übernachtung, Check-out)
- Formulare generisch aus `TYPES` (Felddefinitionen) – neue Felder dort ergänzen, immer optional

## Backup
JSON `{app:'indienreise', version:1, exported, data:{<alle Keys>}}`, Export übers Teilen-Menü, Import ersetzt nach Rückfrage. Erinnerung auf Übersicht, wenn letzte Sicherung > 14 Tage.

## Bewusst nicht enthalten
Sync zwischen Geräten, Push, Live-Wechselkurse (alle brauchen Server/Netz).

## Offene Punkte
- iOS-Standalone-Verhalten noch nicht auf echtem Gerät geprüft
