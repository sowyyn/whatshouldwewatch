# What Should We Watch?

Private Web-App für den Freundeskreis: eigene Film- und Serien-Bibliothek mit Bewertungen,
Empfehlungen und Gruppen, in denen ihr gemeinsam entscheidet, was ihr als Nächstes schaut.

- Spezifikation: [docs/spec.md](docs/spec.md)
- Produkt und Zielgruppe: [PRODUCT.md](PRODUCT.md)
- Design („Saal wird dunkel“): [DESIGN.md](DESIGN.md), Prototyp in [prototype/home.html](prototype/home.html)

**Was die App kann:** Bibliothek (gesehen mit Bewertung und Staffeln, Watchlist, kein Interesse) mit
Genre-Filter, Schnell-Nachtragen per Wischen (Karten zum Umdrehen), Top 10, persönliche Empfehlungen
mit Trash-Abend, Listen zum Stöbern (Top 100 je Genre, Studios, Filmreihen, Themen, Jahrzehnte),
Gruppen mit gefilterten Vorschlägen, Abstimmungen und „Haben wir geschaut“, Profilvergleich „Gemeinsam“,
Streaming-Angaben für Deutschland, IMDb-/Rotten-Tomatoes-Werte, Deutsch/Englisch, Anmeldung nur per
Einladung, Admin-Bereich. Details: [docs/spec.md](docs/spec.md).

## Aufbau

| Ordner | Inhalt |
|---|---|
| `web/` | Oberfläche: SvelteKit + TypeScript, statische PWA (wird von PocketBase ausgeliefert) |
| `pocketbase/` | Backend: PocketBase (Docker), Migrationen in `pb_migrations/`, eigene Hooks in `pb_hooks/` |
| `docs/` | Spezifikation |
| `scripts/` | `deploy.sh` zum Einspielen auf den Heimserver |
| `prototype/` | Design-Prototyp der Startseite |

## Lokal starten

Voraussetzungen: Node.js 22+ und Docker.

```sh
# 1. Schlüssel eintragen (TMDB_API_TOKEN, OMDB_API_KEY, WSWW_APP_URL)
cp pocketbase/.env.example pocketbase/.env

# 2. Backend starten (PocketBase auf http://127.0.0.1:8090)
docker compose up -d

# 3. Beim ersten Start einen Admin-Zugang anlegen: Link aus dem Log öffnen
docker compose logs pocketbase

# 4. Oberfläche starten (http://localhost:5173)
cd web
cp .env.example .env
npm install
npm run dev
```

Ein erstes Konto entsteht über eine Einladung:
`docker compose exec pocketbase /pb/pocketbase invite "Test"` gibt den Link aus.

Wichtig: Das Projekt nicht in einem synchronisierten Ordner (OneDrive, Nextcloud) ablegen. Jeder Build
löscht und erzeugt hunderte Dateien neu, das löst dort Massenlösch-Warnungen aus.

## Weitere Befehle (in `web/`)

| Befehl | Zweck |
|---|---|
| `npm run check` | TypeScript- und Svelte-Prüfung |
| `npm run build` | Statischen Build nach `web/build/` erzeugen |
| `npm run preview` | Build lokal ansehen |

## Einspielen (Deploy)

App und Server laufen zusammen auf dem Heimserver: PocketBase liefert die gebaute App aus `pb_public/`
selbst aus, unter derselben Adresse wie die API. Ein eigenes Hosting (z. B. Cloudflare) ist nicht nötig.

```sh
scripts/deploy.sh          # App bauen + Hooks/Migrationen hochladen + Container neu bauen
scripts/deploy.sh --web    # nur die App (schnell, wenn sich in pocketbase/ nichts geändert hat)
```

Das Skript baut die App mit `PUBLIC_POCKETBASE_URL=same-origin`, kopiert sie per SSH (Schlüssel `~/.ssh/id_deploy`)
nach `/srv/docker/whatshouldwewatch/pb_public` und prüft danach Server, App, Unterseiten und API.
Neue Migrationen laufen beim Neustart des Containers automatisch.

## Server (PocketBase auf dem Heimserver)

| | |
|---|---|
| Rechner | Linux-Laptop im Heimnetz (`<server-ip>`), Docker |
| Ordner | `/srv/docker/whatshouldwewatch` (Compose, Dockerfile, `backup.sh`) |
| Daten | `/srv/appdata/whatshouldwewatch` |
| App öffentlich | **https://<app>.<tailnet>.ts.net** (Tailscale Funnel → `127.0.0.1:8091`) |
| Heimnetz | `http://<server-ip>:8091` |
| Adminbereich | `/_/` an beiden Adressen |

Die Dateien in `pocketbase/` sind die Vorlage: `docker-compose.prod.yml` liegt auf dem Server als
`docker-compose.yml`. Aktualisieren mit `scripts/deploy.sh`. Geheimnisse (`TMDB_API_TOKEN`, `OMDB_API_KEY`,
`WSWW_APP_URL`) stehen auf dem Server in `.env` neben der Compose-Datei.

Admin-Befehle auf dem Server:

```sh
docker exec whatshouldwewatch /pb/pocketbase invite "für Lisa"     # neue Einladung (7 Tage, einmalig)
docker exec whatshouldwewatch /pb/pocketbase login-link "Lisa"     # neuer Anmeldelink, der alte wird ungültig
docker exec whatshouldwewatch /pb/pocketbase make-admin "Name"    # Konto bekommt den Admin-Bereich in der App
docker exec whatshouldwewatch /pb/pocketbase fill-genres           # Genres und TMDB-Wertungen der Bibliothek nachtragen
docker exec whatshouldwewatch /pb/pocketbase recs "Name" [trash]  # Empfehlungen einer Person anzeigen (Fehlersuche)
docker exec whatshouldwewatch /pb/pocketbase lists-check           # alle Listen (Studios, Filmreihen …) gegen TMDB prüfen
docker exec whatshouldwewatch /pb/pocketbase lists-check top-action-movie 1980,1990  # eine Liste, optional Jahrzehnte
docker exec whatshouldwewatch /pb/pocketbase gsugg "home" tv fantasy  # Vorschläge einer Gruppe, optional Filme/Serien und Genre (Fehlersuche)
```

Anmeldelinks erneuern, Personen entfernen und Einladungen zurückziehen geht auch im **Admin-Bereich der App**
(Profil → Admin-Bereich). Admin-Recht zurücknehmen: im PocketBase-Adminbereich `/_/` das Feld `admin` abwählen.
Fehlende Genres trägt außerdem ein Cronjob alle 10 Minuten nach.

Funnel prüfen bzw. neu einschalten (auf dem Server): `tailscale funnel status` bzw. `tailscale funnel --bg 8091`.

## Backups

Jede Nacht um 03:30 läuft `backup.sh` (crontab des Benutzers, Log in `backup.log`):

1. **Konsistente Kopie** der Datenbanken im laufenden Betrieb (`sqlite3 .backup`).
2. **Externe Platte** `/mnt/backup-disk/Backups/whatshouldwewatch`: tägliche Archive für 14 Tage,
   das Archiv vom 1. jedes Monats dauerhaft in `monthly/`.
3. **GitHub** (privates Repo `<you>/<app>-backups`): AES-256-verschlüsselt,
   jeder Tag bleibt in der Git-Historie erhalten. Der Server schreibt mit einem Deploy Key,
   der nur dieses Repo darf.

Die Passphrase zum Entschlüsseln liegt auf dem Server in `~/.config/whatshouldwewatch/backup-passphrase`
und muss **zusätzlich sicher außerhalb** aufbewahrt werden (Passwort-Manager, Ausdruck).
Ohne sie sind die GitHub-Backups wertlos. Entschlüsseln und Einspielen: README im Backup-Repo.
