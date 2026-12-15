# Übergabe: Stand und offene Aufgaben

Stand: **16. Dezember 2026, Version 2.3.1** (live). Diese Datei ist der Einstieg, um an einem anderen Rechner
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

### A) Akzentfarbe im Profil wählbar (gewünscht, angefangen)

**Wunsch:** In den Profil-Einstellungen soll man die Akzentfarbe ändern können, also vom Bernstein-Orange
zum Beispiel zu Lila.

**Bisher gemacht:**
- `web/src/lib/accent.ts` liegt bereit, ist aber noch **nirgends eingebunden** und wirkt deshalb noch nicht.
- Darin stehen sechs Farben mit Hover- und Tintenfarbe: Bernstein, Lila, Rosé, Türkis, Grün, Blau.
  Alle Kontraste sind geprüft (Farbe auf Hintergrund ≥ 7,6:1, Tinte auf Farbe ≥ 7,8:1).
  Rot ist bewusst nicht dabei, weil DESIGN.md Rot verbietet (keine Netflix-Optik).
- `applyAccent(key)` setzt die CSS-Variablen `--amber`, `--amber-hover`, `--amber-ink`, `--amber-rgb` am `<html>`
  und merkt die Wahl in `localStorage` unter `wsww.accent`.

**Noch zu tun:**
1. In `web/src/lib/styles/global.css` `--amber-rgb: 240 166 74;` ergänzen und alle festen
   `rgba(240, 166, 74, X)` durch `rgb(var(--amber-rgb) / X)` ersetzen. Betroffen sind `ServicePicker.svelte`,
   `Welcome.svelte`, `routes/+page.svelte`, `abstimmung/[id]`, `nachtragen`, `person/[id]` und `titel/[type]/[id]`
   (finden mit `grep -rn "240, 166, 74" web/src`).
2. **Konto-Feld:** Eine Migration für `users.accent` anlegen (Textfeld, max. 20 Zeichen). Die updateRule erlaubt es schon,
   weil nur admin, E-Mail, Passwort und Schlüssel gesperrt sind.
3. In `web/src/lib/auth.svelte.ts` `accent` zum User-Typ und zu `updateProfile` hinzufügen, und in
   `pb.authStore.onChange` `applyAccent(record.accent)` aufrufen, wenn gesetzt. Dann gilt die Farbe auch auf allen
   anderen Geräten des Kontos.
4. **Startbild:** In `web/src/app.html` vor dem `<style>` ein kleines Skript einfügen, das `localStorage['wsww.accent']`
   liest und dieselben CSS-Variablen setzt. Die Farbtabelle dafür doppelt hinterlegen. Im Startbild-CSS
   `#f0a64a` durch `var(--amber, #f0a64a)` und den Lichtwurf durch `rgb(var(--amber-rgb, 240 166 74) / .22)` ersetzen.
5. **Profil-UI** (`web/src/routes/profil/+page.svelte`): neuer Abschnitt „Akzentfarbe“ nach „Sprache“, mit runden
   Farbtupfern als `role="radiogroup"`, je ≥ 44px Tippfläche, Name als `aria-label`, Haken auf der gewählten Farbe.
   Ein Klick ruft `applyAccent` auf (wirkt sofort) und `auth.updateProfile({ accent })`.
6. i18n-Texte in `de.ts`/`en.ts` (`profile.accentTitle`, `accent.bernstein` …).
7. In DESIGN.md festhalten, dass Bernstein der Standard ist, die Person aber eine andere Akzentfarbe wählen kann.
   Die Regel „genau eine Akzentfarbe“ bleibt.
8. Version **2.4.0**, CHANGELOG, spec.md (Abschnitt 3.1 Profil). Das Ergebnis im Browser bei allen Farben ansehen.

### B) Kurzes Aufblitzen nach dem Start (gemeldet, Ursache noch unklar)

**Meldung des Nutzers** (zu Version 2.3.1): Die Startanimation ist besser, aber nachdem die Seite geladen ist, blitzt
„für einen Frame“ der Schriftzug „What Should We Watch“ noch einmal auf.

**Stand:** Das Video vom Handy (Firefox auf Android) konnte nicht angesehen werden. Es ist noch offen, **welcher**
Schriftzug aufblitzt: das große Logo aus der Animation oder der kleine im Kopf der App. Das bitte zuerst den Nutzer
fragen.

**Vermutungen und Ideen:**
- Kleiner Schriftzug im Kopf: Vermutlich wird die Schrift Big Shoulders Display erst kurz nach dem Startbild fertig
  geladen, der Text blitzt in der Ersatzschrift auf und springt dann um. Gegenmittel: In `window.wsswHideSplash`
  (in `app.html`) vor dem Ausblenden auf `document.fonts.ready` warten, mit Obergrenze. Oder in `global.css`
  `font-display: block` für die Logo-Schrift setzen.
- Großes Logo: Firefox malt beim Ausblenden (`#splash.out`, Deckkraft-Übergang 0,55 s) die laufenden
  clip-path- und filter-Animationen der `.mark` eventuell kurz neu. Gegenmittel: Beim Ausblenden die Animationen der
  `.mark` auf den Endzustand festsetzen (`animation: none; clip-path: none; filter: none`) und die Deckkraft an einem
  eigenen Wrapper mit `will-change: opacity` ändern.
- Das Startbild lebt in `web/src/app.html` (CSS und Skript dort). Die Startseite meldet sich in
  `web/src/routes/+page.svelte` über `homeReady`; das Sicherheitsnetz sitzt im Layout und greift nach 3 s.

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
