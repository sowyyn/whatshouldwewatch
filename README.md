# What Should We Watch?

Private Web-App für den Freundeskreis: eigene Film- und Serien-Bibliothek mit Bewertungen,
Empfehlungen und Gruppen, in denen ihr gemeinsam entscheidet, was ihr als Nächstes schaut.

- Spezifikation: [docs/spec.md](docs/spec.md)
- Produkt und Zielgruppe: [PRODUCT.md](PRODUCT.md)
- Design („Saal wird dunkel“): [DESIGN.md](DESIGN.md), Prototyp in [prototype/home.html](prototype/home.html)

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
# 1. Backend starten (PocketBase auf http://127.0.0.1:8090)
docker compose up -d

# 2. Beim ersten Start einen Admin-Zugang anlegen: Link aus dem Log öffnen
docker compose logs pocketbase

# 3. Oberfläche starten (http://localhost:5173)
cd web
cp .env.example .env
npm install
npm run dev
```

Die Startseite zeigt an, ob die Verbindung zu PocketBase steht.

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
scripts/deploy.sh --web    # nur die App (schnell)
```

Das Skript baut die App mit `PUBLIC_POCKETBASE_URL=same-origin`, kopiert sie per SSH (Schlüssel `~/.ssh/id_deploy`)
nach `/srv/docker/whatshouldwewatch/pb_public` und prüft danach Server, App und Unterseiten.

## Server (PocketBase auf dem Heimserver)

| | |
|---|---|
| Rechner | Linux-Laptop im Heimnetz (`<server-ip>`), Docker |
| Ordner | `/srv/docker/whatshouldwewatch` (Compose, Dockerfile, `backup.sh`) |
| Daten | `/srv/appdata/whatshouldwewatch` |
| App öffentlich | **https://<server>.<tailnet>.ts.net** (Tailscale Funnel → `127.0.0.1:8091`) |
| Heimnetz | `http://<server-ip>:8091` |
| Adminbereich | `/_/` an beiden Adressen |

Die Dateien in `pocketbase/` sind die Vorlage: `docker-compose.prod.yml` liegt auf dem Server als
`docker-compose.yml`. Aktualisieren mit `scripts/deploy.sh`. Geheimnisse (`TMDB_API_TOKEN`, `OMDB_API_KEY`,
`WSWW_APP_URL`) stehen auf dem Server in `.env` neben der Compose-Datei.

Admin-Befehle auf dem Server:

```sh
docker exec whatshouldwewatch /pb/pocketbase invite "für Lisa"     # neue Einladung (7 Tage, einmalig)
docker exec whatshouldwewatch /pb/pocketbase login-link "Lisa"     # neuer Anmeldelink, der alte wird ungültig
```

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
