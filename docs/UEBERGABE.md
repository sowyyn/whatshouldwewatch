# Übergabe: Stand und offene Aufgaben

Stand: **16. Dezember 2026, Version 2.6.0** (live). Diese Datei ist der Einstieg, um an einem anderen Rechner
oder in einer neuen Claude-Sitzung weiterzuarbeiten. Arbeitsregeln und Fallen stehen in [../CLAUDE.md](../CLAUDE.md).

## 1. Wo was ist

| Was | Wo |
|---|---|
| Code | dieses Repo (öffentlich auf GitHub, `main`) |
| Was die App kann | [spec.md](spec.md) – beschreibt den gebauten Stand, Abschnitt 4.5 Sicherheit |
| Versionen und Änderungen | [../CHANGELOG.md](../CHANGELOG.md) |
| Zielgruppe, Prinzipien | [../PRODUCT.md](../PRODUCT.md) |
| Gestaltung („Der Saal beim Licht-aus“) | [../DESIGN.md](../DESIGN.md), Tokens in `.impeccable/design.json` |
| Server | der Linux-Laptop im Heimnetz, Docker-Container `whatshouldwewatch`, Ordner `/srv/docker/whatshouldwewatch` |
| **Private Betriebsdaten** (IP, SSH, Domain, Backup) | **auf dem Server:** `/srv/docker/whatshouldwewatch/BETRIEB.local.md` (nur für den Besitzer lesbar, nicht im Repo) |
| Geheimnisse (TMDB-, OMDb-Schlüssel) | auf dem Server in `/srv/docker/whatshouldwewatch/.env` |
| Backup-Einstellungen | auf dem Server in `/srv/docker/whatshouldwewatch/backup.env` |
| Datenbank | auf dem Server in `/srv/appdata/whatshouldwewatch` (PocketBase `pb_data`) |

## 2. Weiterarbeiten vom Laptop aus

Der PC, an dem bisher gearbeitet wurde, ist nicht erreichbar. Auf ihm lagen `scripts/deploy.env` (SSH-Zugang),
`BETRIEB.local.md` und die Analyse-Daten in `.analysis/`. Nichts davon wird gebraucht:

1. **Repo holen** (einmalig): `git clone https://github.com/sowyyn/whatshouldwewatch.git` und anschließend `gh auth login`,
   damit Pushen möglich ist.
2. **Node 22+** installieren, falls es fehlt, dann `cd web && npm install`.
   Stand 16.12. auf dem Server-Laptop: Git ist da, und das Konto darf Docker benutzen. **Node und die GitHub CLI
   (`gh`) fehlen noch**. Für Ubuntu/Debian z. B. Node 22 über NodeSource oder `nvm` und `sudo apt install gh`.
   Das muss der Nutzer installieren, weil es `sudo` braucht.
3. **Einspielen konfigurieren:** `cp scripts/deploy.env.example scripts/deploy.env`, dann
   - **auf dem Server-Laptop selbst:** `WSWW_HOST=local` eintragen; einen SSH-Schlüssel braucht es dann nicht;
   - **von einem anderen Rechner:** `WSWW_HOST=user@server` und `WSWW_KEY=<pfad zum ssh-schlüssel>`
     (die echten Werte stehen in der privaten `BETRIEB.local.md` auf dem Server).
4. `bash scripts/deploy.sh --web` einmal laufen lassen; alle vier Prüfungen müssen „ok“ melden.
5. Die Server-Befehle (`docker exec whatshouldwewatch /pb/pocketbase …`) sind im [README](../README.md) erklärt.
   Auf dem Server-Laptop laufen sie direkt, ohne SSH.

Wenn Claude auf dem Laptop zum ersten Mal startet: CLAUDE.md wird automatisch geladen, dazu diese Datei lesen.
Erinnerungen aus der alten Sitzung gibt es nicht; alles Nötige steht hier und in CLAUDE.md.

## 3. Offene Aufgaben

Zurzeit gibt es **keine offene Hauptaufgabe**. Was zuletzt erledigt wurde, steht unten. Kleinere Punkte stehen in C).

### Erledigt seit der ersten Fassung dieser Datei

- **Akzentfarbe** (2.4.0): Profil → Akzentfarbe, sechs Farben, gespeichert in `users.accent` und auf dem Gerät.
  Seit 2.5.3 färbt sie auch die Leinwand oben (`--stage-*`). Seit 2.6.0 bringt jede Farbe ihre eigene
  **Saal-Familie** mit (Hintergrund, Flächen, Linien, Grautöne), siehe `web/src/lib/accent.ts`. **Regel:** Saal-Töne
  nie fest eintragen, sondern immer `var(--ground)`, `rgb(var(--ground-rgb) / x)`, `var(--velvet)` usw. verwenden.
  Die Werte stehen doppelt: in `accent.ts` und im Frühskript von `app.html`. Beide müssen gleich bleiben.
- **App-Symbol „Samt-W“** (2.6.0): `web/static/icon.svg`, `icon-maskable.svg`, PNGs (192/512, maskable,
  `apple-touch-icon.png`). Die PNGs wurden mit Python/PIL aus derselben Geometrie gezeichnet; bei Änderungen am SVG
  bitte neu erzeugen. Dasselbe Symbol steht klein in `AppHeader.svelte`, dort in Akzentfarbe.
- **Zwischenspeichern** (2.5.1): `Cache-Control: no-cache` für die Startdatei, `immutable` für `/_app/immutable/`
  (`wsww_security.pb.js`). Vorher zeigte Firefox am Handy noch tagelang Version 2.3.1.
- **Startbild länger** (2.5.2): Es bleibt je nach Variante 1,5–1,9 s stehen und blendet über 0,8 s aus.
- **Aufblitzen nach dem Start** (2.5.0): In einem Handy-Video (Firefox, Android) war es Bild für Bild zu sehen.
  Das Startbild erschien am Ende des Ausblendens noch einmal kurz voll. Behoben: Das Ausblenden steuert jetzt das
  Skript per `requestAnimationFrame` statt per CSS-Übergang. Ob es auf dem Handy wirklich weg ist, muss der Nutzer
  bestätigen.
- **Fünf zufällige Startanimationen** (2.5.0), siehe spec.md 3.11b.
- **Tipp zum Ansehen von Handy-Videos** (es gibt hier weder ffmpeg noch OpenCV): Eine kleine HTML-Seite mit `<video>` ins
  Scratchpad legen, das Video daneben kopieren und mit `python -m http.server --bind 127.0.0.1` ausliefern. Die Seite
  spielt das Video mit `playbackRate = 0.25` ab und zeichnet per `requestVideoFrameCallback` jedes Bild auf ein
  Canvas; das Ergebnis im Browser-Fenster per Screenshot ansehen. Springen im Video geht nicht, weil der einfache
  Server keine Range-Anfragen kann. Danach Server stoppen und Ordner löschen.

### B2) Startbild-Flackern in Firefox auf Android: geklärt

- Die Firefox-App auf dem Handy zeigte noch **Version 2.3.1**, sie hatte also eine alte, zwischengespeicherte Fassung,
  in der das Flackern noch nicht behoben war. Ab 2.5.1 sendet der Server `Cache-Control: no-cache` für die Startdatei,
  damit sollte so etwas nicht mehr vorkommen. In Firefox am PC und in Chrome am Handy (der Nutzer nutzt jetzt die
  Chrome-App) flackert nichts mehr.

### C) Kleinere offene Punkte

- **Abstimmungen:** Laut Spezifikation 5–10 Titel, gebaut sind mindestens 2 (Empfehlung war: bei 2 bleiben). Der
  Nutzer hat dazu noch nicht entschieden.
- **18 alte Feature-Branches** auf GitHub sind komplett in `main` enthalten. Löschen darf nur der Nutzer, das
  automatische Löschen wurde blockiert.
- **MFA für den Superuser** geht erst, wenn der Server Mails verschicken kann (SMTP fehlt). Bis dahin reicht ein
  starkes Passwort, das der Nutzer gesetzt hat.
- **SSH-Schlüssel ohne Passwort** auf dem alten PC (für deploy): Das ist bewusst so gelassen, als Option für später.

## 4. Was bisher gebaut wurde (Überblick)

Alle Details mit Datum stehen in der [CHANGELOG](../CHANGELOG.md). Eine grobe Reihenfolge:

1. **Version 1** (8.12.): Einladungen, Anmeldelink, Suche, Bibliothek, Wischen, Empfehlungen, Gruppen, Vorschläge,
   Abstimmung, „Haben wir geschaut“, Streamingdienste, Über-Seite, Personen, Betrieb mit Backups.
2. **Ausbau** bis 2.0.0 (15.12.):
   - Top 10
   - IMDb/RT/Metacritic
   - Admin-Bereich
   - Staffeln
   - Genres in drei Stufen
   - Empfehlungen neu gebaut: eigener Bewertungsmaßstab, Qualität, Filmreihen gebündelt
   - Trash-Abend
   - Profilvergleich „Gemeinsam“
   - Listen zum Stöbern, mit Jahrzehnten
   - umdrehbare Wischkarten
   - Gesehen-Knopf auf Postern
   - Zurück-Taste mit Scrollposition
   - Filter für Gruppen-Vorschläge
3. **Öffentliches Repo** (15.12.):
   - **Audit:** Sicherheitsprüfung mit drei Agents.
   - **Historie bereinigt:** private Mail-Adresse und alle Infrastruktur-Angaben aus allen Commits entfernt.
     Die Sicherungen der alten Historie liegen nur auf dem alten PC.
   - **Lizenz:** „alle Rechte vorbehalten“; der Code ist nur zum Ansehen gedacht.
4. **2.1–2.2:**
   - Filme/Serien- und Genre-Filter für Empfehlungen
   - „Für heute Abend“
   - Versionsanzeige
   - anonyme Nutzungsstatistik im Admin-Bereich, mit Tageszahlen in `usage_daily`
   - Suchbegriffe raus aus dem Protokoll
5. **2.2.1:** Fehler behoben, durch den jedes Speichern scheiterte (Konstante außerhalb des Hook-Scopes).
6. **2.2.2:**
   - **Sicherheitslücke geschlossen:** Superuser-Anmeldung war über die Collection-ID von außen erreichbar.
   - **Rate-Limits** und `superuserIPs` gesetzt.
   - **Insider-Test:** mit zwei Testkonten, alle 60 Angriffe abgewehrt; die Testkonten sind wieder gelöscht.
7. **2.3.0–2.3.1:** Startbild „Licht aus, Leinwand an“, danach ruhiger Übergang in die Startseite.
8. **2.4.0–2.6.0:**
   - wählbare Akzentfarbe
   - fünf zufällige Startanimationen
   - Flackern behoben
   - Cache-Header
   - Saal-Familien je Farbe
   - App-Symbol „Samt-W“

## 5. Sicherheitsstand (16.12.)

- **Von außen:**
  - Ohne Einladung kommt niemand hinein.
  - Konten lassen sich nicht per API anlegen.
  - Passwort-, OTP- und OAuth-Anmeldung für Nutzer sind abgeschaltet.
  - Der Adminbereich `/_/` antwortet von außen mit 404, egal unter welchem Namen, welcher ID oder welcher Schreibweise.
  - Tailscale Funnel gibt nur diese App frei.
  - PocketBase 0.40.6 ist die neueste Version, ohne bekannte Lücken.
- **Von innen:** Nutzer sehen und ändern nur ihre eigenen Daten und die ihrer Gruppen. Admin-Rechte kann man sich nicht
  selbst geben. Alle Grenzen sind getestet: 20 Einladungen, 6000 Einträge, Feldgrößen.
- **Bewusst so:**
  - Jedes Mitglied darf Einladungen erstellen; der Nutzer hat entschieden, dass das so bleibt.
  - Gruppenbesitzer dürfen Mitglieder entfernen.
  - „Haben wir geschaut“ trägt Anwesende als gesehen ein.
- **Superuser:** nur aus dem Heimnetz bzw. Tailnet, mit starkem Passwort (vom Nutzer gesetzt). `secure-admin` setzt
  `superuserIPs` und die Rate-Limits erneut, falls nötig.
- **Hinweis an den Nutzer** (nicht prüfbar): In der FritzBox gibt es keine IPv6-Freigaben für den Laptop (geprüft).
  Weiter offen: WireGuard läuft in der FritzBox; Geräteliste und Konfigurationen sollte der Nutzer pflegen.
