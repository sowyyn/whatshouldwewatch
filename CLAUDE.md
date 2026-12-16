# Arbeitsregeln für dieses Projekt

Diese Datei lädt Claude Code automatisch. Sie hält fest, wie hier gearbeitet wird und welche Fallen es gibt.
Den aktuellen Stand und offene Aufgaben enthält **[docs/UEBERGABE.md](docs/UEBERGABE.md)**, also bitte zuerst lesen.
Was die App kann, steht in [docs/spec.md](docs/spec.md), die Versionen stehen in [CHANGELOG.md](CHANGELOG.md).

## Mit dem Nutzer

- Antworten auf **Deutsch**, locker und klar. Die Commit-Nachrichten schreibst du auf Englisch.
- Der Nutzer testet am Handy und schickt Screenshots. Nach jeder Änderung sagst du ehrlich, was du geprüft hast
  und was nicht, zum Beispiel „auf dem Handy nicht gesehen“.
- **Nur im Projektordner arbeiten.** Keine Dateien außerhalb anlegen oder löschen; temporäre Dateien gehören ins Scratchpad.
- Das Repo ist **öffentlich**. Server-IP, SSH-Benutzer, Domain, Backup-Repo-Name und persönliche Namen gehören
  niemals in versionierte Dateien. Private Betriebsdaten liegen in `*.local.md` und `scripts/deploy.env`;
  beide sind gitignored.
- Commits und Pushes gehen direkt auf `main`, das hat der Nutzer so gewollt. Am Ende jeder Commit-Nachricht steht
  die Co-Authored-By-Zeile.

## Versionierung (bei jeder ausgelieferten Änderung)

Die Version steht in `web/package.json`, die App zeigt sie auf der Über-Seite. Jede Änderung, die live geht, bekommt
einen Eintrag in `CHANGELOG.md` (auf Deutsch, mit Datum):

- große Änderung: `2.x.x` → `3.0.0`
- neue Funktion oder sichtbare Verbesserung: `2.3.x` → `2.4.0`
- kleine Korrektur: `2.3.1` → `2.3.2`

Hochzählen geht mit `cd web && npm version 2.4.0 --no-git-tag-version`.

## Ablauf einer Änderung

1. Code ändern, dann `cd web && npm run check` (muss 0 Fehler und 0 Warnungen ergeben).
2. Version und CHANGELOG anpassen, bei neuen Funktionen auch `docs/spec.md`.
3. Einspielen: `bash scripts/deploy.sh` (alles) oder `bash scripts/deploy.sh --web` (nur die App).
   Das Skript prüft danach Server, App, Unterseiten und API.
4. **Bei Änderungen an Server-Hooks einen echten Schreibvorgang testen.** Die Prüfungen von deploy.sh decken
   Speichern nicht ab. Am 15.12. hat ein Fehler deshalb vier Stunden lang jedes Speichern verhindert.
   Geht ein Test nicht anders, dann mit einer kurzen temporären Konsolen-Datei und einem Speichervorgang, der
   per `runInTransaction` wieder zurückgenommen wird; die Datei danach wieder entfernen.
5. Committen und pushen.

## Fallen (alle schon einmal passiert)

- **PocketBase-JSVM (`pocketbase/pb_hooks/*.pb.js`):** Ein Hook, eine Route oder ein Cron sieht **keine Konstanten
  und Funktionen von oben in derselben Datei**. Alles muss im Callback stehen oder per
  `require(\`${__hooks}/datei.js\`)` geladen werden. Sonst gibt es einen ReferenceError, und der Nutzer sieht nur
  „Failed to create record“ bzw. HTTP 400.
- **PocketBase akzeptiert Collections auch über ihre ID** (`pbc_…`) und in **jeder Groß-/Kleinschreibung**.
  Eine Sperre per Pfad muss die Collection deshalb auflösen (siehe `wsww_security.pb.js`).
- **Ändern sich die Einstellungen in der laufenden DB** (etwa über einen Konsolenbefehl), merkt der laufende
  Server das erst nach `docker restart whatshouldwewatch`.
- **Windows-Rechner (Git Bash):** `curl -o datei` und `curl -w` schlagen in dieser Umgebung fehl. Stattdessen `curl -s -i`
  nutzen und die Statuszeile auswerten. Vor `docker exec … sqlite3` muss `MSYS_NO_PATHCONV=1` stehen.
- **Dateien bearbeiten per Python:** Viele Dateien haben CRLF-Zeilenenden. Beim Lesen `\r\n` in `\n` umwandeln, beim Ersetzen
  per `assert` sicherstellen, dass die Stelle genau einmal vorkommt, und mit `newline='\n'` schreiben.
- **Svelte 5 (Runes):** Mit `npm run check` prüfen. Eine Warnung „state_referenced_locally“ wird mit `untrack()` oder
  durch direktes Lesen aus der URL behoben.
- **Einladungen und Anmeldeschlüssel** nie in URLs an den Server schicken (Protokoll!). Sie gehören in den POST-Body,
  in Links stehen sie nur im Fragment `#`.
- **Farben nie fest eintragen.** Akzent- und Saal-Töne immer über die Variablen (`--amber`, `--amber-rgb`,
  `--ground`, `--ground-rgb`, `--velvet`, `--velvet-line`, `--screen`, `--mute`, `--faint`, `--stage-*`), sonst passt
  die Stelle nicht zur gewählten Akzentfarbe. Feste Farben gibt es nur für eigene Bedeutungen (Fehler-Rot,
  Stempel, Abstimmungsfarben).
- **Startbild und Farben leben auch in `web/src/app.html`** (Frühskript vor dem App-Code). Wer `lib/accent.ts`
  ändert, muss die Tabelle dort mitziehen.
- **Die Version auf dem Handy prüfen lassen** (Über-Seite), bevor einem „geht immer noch nicht“ nachgegangen wird.
  Alte zwischengespeicherte Fassungen haben schon einmal in die Irre geführt.
- **Neue Collections** bekommen API-Regeln mit `@request.auth.id != '' && (…)`; Collections, die nur der Server
  benutzt, bekommen die Regel `null`.

## Werkzeuge, die der Nutzer gern sieht

- Bei Design-Arbeit das **impeccable**-Plugin einsetzen; bei Diagrammen oder Statistiken den **dataviz**-Skill.
- Bei großen Prüfungen, etwa Sicherheit, ruhig **mehrere Subagents parallel** laufen lassen; der Nutzer mag das.
