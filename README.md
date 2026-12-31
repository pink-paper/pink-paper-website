# pink-paper.de – Website-Quellen

Quellen der Website https://pink-paper.de/ (Entwicklerseite pink-paper und Tracks), gehostet als statischer Webspace bei netcup. Stand dieser Quelle: 25. Dezember 2026.

Dieses Repository (`pink-paper/pink-paper-website`, bis 31.12.2026 `tracks-website`) ist die Quelle. Ausgeliefert wird nur die erzeugte Uploadfassung, veröffentlicht mit `tools/deploy.sh` (siehe unten). GitHub Pages veröffentlicht **nicht** `main`, sondern den Branch `gh-pages` mit Weiterleitungen auf pink-paper.de/tracks/; seit der Umbenennung liegt er unter pink-paper.github.io/pink-paper-website, die alte Adresse pink-paper.github.io/tracks-website gibt es nicht mehr.

## Seiten

| Zweck | Einstieg | Deutsch | Englisch |
| --- | --- | --- | --- |
| Entwicklerseite | `/` | `/de/` | `/en/` |
| Tracks | `/tracks/` | `/tracks/de/` | `/tracks/en/` |
| Impressum | | `/de/legal/` | `/en/legal/` |
| Datenschutz | | `/de/privacy/` | `/en/privacy/` |

Die Datenschutz-URLs sind in Google Play hinterlegt und müssen stabil bleiben.

Die Einstiegsseiten enthalten vollständige englische Inhalte. `language.js` leitet nach der Browsersprache auf DE oder EN um, sonst EN. Query und Fragment bleiben erhalten. Es gibt keine Cookies, kein localStorage und keine gespeicherte Sprachwahl.

## Uploadfassung erzeugen

```
python3 tools/prepare_upload.py --output /pfad/zu/neuem/leerem/ordner
python3 tools/check_site.py /pfad/zu/neuem/leerem/ordner
```

`site-settings.json` enthält die öffentlich angezeigten Anbieterangaben (c/o-Anschrift, Kontakt, Stand-Datum, Hostingstandort DE/EN). Keine Wohnanschrift, Zugangsdaten oder Kundennummern eintragen. Rechtstexte stehen direkt in den HTML-Quellen unter `de/` und `en/`; Platzhalter `@@…@@` werden vom Generator ersetzt.

Der Generator ergänzt die gültige `.htaccess`, `robots.txt` und `sitemap.xml`. Die `.htaccess` und `robots.txt` im Repository sperren absichtlich eine versehentliche Auslieferung der Quellen.

Bei einer Änderung der Rechtstexte das Datum `effective_date` neu setzen.

## Veröffentlichen (ein Befehl)

`main` ist der freigegebene Stand. Veröffentlicht wird von Henrys Rechner aus:

```
git checkout main && git pull
tools/deploy.sh --dry-run   # zeigt nur, was sich ändern würde
tools/deploy.sh             # sichert httpdocs nach ~/pink-paper-backups und ersetzt es nach Rückfrage
```

Das Skript baut die Seite mit `tools/prepare_upload.py`, prüft sie mit `tools/check_site.py` und vergleicht per Prüfsumme mit dem Server. Nach einem „ja“ sichert es `httpdocs` vollständig auf den eigenen Rechner und tauscht den Inhalt aus: veraltete Dateien werden entfernt, `.well-known/` (Let's Encrypt) und `cgi-bin/` bleiben unberührt. Zum Schluss kontrolliert es den Server noch einmal.

Einmalige Einrichtung: SSH-Zugang in Plesk aktivieren, SSH-Schlüssel hinterlegen, `tools/deploy.local.example` nach `tools/deploy.local` kopieren und ausfüllen. `tools/deploy.local` wird nicht committet. Es braucht nur `ssh`, `tar`, `sha256sum` und lokal `python3`.

Rückgängig machen: die letzte Sicherung aus `~/pink-paper-backups/` in Plesk nach `httpdocs` entpacken.

Die App-Subdomains (schnitzel, ropert-demo, denkste) haben eigene Ordner neben `httpdocs` und werden vom Skript nicht berührt.

## Weitere Dateien

- `.github/ISSUE_TEMPLATE/` – Feedbackvorlagen, auf die die Seiten verlinken (`bug_report.yml`, `idea.yml`).
- `NETCUP-ANLEITUNG.md`, `QUELLEN-UND-PRUEFUNG.md` – historische Einrichtungs- und Prüfdokumentation vom 23.11.2026, vor der Veröffentlichung.

## Herkunft

Basis `29e0de6`. Darauf aufgebaut: WEB01/WEB02, gemeinsame Entwicklerseite, Rechtstexte und netcup-Vorbereitung (Quellpaket vom 23.11.2026). Am 25.11.2026 auf netcup veröffentlicht. Am 28.11.2026 wurde die veröffentlichte Fassung in die Quellen zurückgeführt; der Generator erzeugt sie reproduzierbar. Einzige inhaltliche Änderung gegenüber der Live-Fassung vom 25.11.: Der englische Datenschutztext nennt den Serverstandort „Germany“ statt „Deutschland“.
