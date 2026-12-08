# What Should We Watch?

Private Web-App für den Freundeskreis: eigene Film- und Serien-Bibliothek mit Bewertungen,
Empfehlungen und Gruppen, in denen ihr gemeinsam entscheidet, was ihr als Nächstes schaut.

- Spezifikation: [docs/spec.md](docs/spec.md)
- Produkt und Zielgruppe: [PRODUCT.md](PRODUCT.md)
- Design („Saal wird dunkel“): [DESIGN.md](DESIGN.md), Prototyp in [prototype/home.html](prototype/home.html)

## Aufbau

| Ordner | Inhalt |
|---|---|
| `web/` | Oberfläche: SvelteKit + TypeScript, statische PWA für Cloudflare Pages |
| `pocketbase/` | Backend: PocketBase (Docker), Migrationen in `pb_migrations/`, eigene Hooks in `pb_hooks/` |
| `docs/` | Spezifikation |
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

## Deploy der Oberfläche (Cloudflare Pages)

Im Cloudflare-Dashboard ein Pages-Projekt mit diesem GitHub-Repo verbinden:

| Einstellung | Wert |
|---|---|
| Root directory | `web` |
| Build command | `npm run build` |
| Build output directory | `build` |
| Umgebungsvariable | `PUBLIC_POCKETBASE_URL` = öffentliche PocketBase-Adresse (Tailscale Funnel) |

Alle Routen landen auf `index.html` (Single-Page-App); die Daten kommen zur Laufzeit von PocketBase.

## Server (PocketBase auf dem Heimserver)

| | |
|---|---|
| Rechner | Linux-Laptop im Heimnetz (`<server-ip>`), Docker |
| Ordner | `/srv/docker/whatshouldwewatch` (Compose, Dockerfile, `backup.sh`) |
| Daten | `/srv/appdata/whatshouldwewatch` |
| Heimnetz | `http://<server-ip>:8091` (Adminbereich: `/_/`) |
| Öffentlich | `https://<server>.<tailnet>.ts.net` (Tailscale Funnel → `127.0.0.1:8091`) |

Die Dateien in `pocketbase/` sind die Vorlage: `docker-compose.prod.yml` liegt auf dem Server als
`docker-compose.yml`. Aktualisieren: geänderte Dateien hinüberkopieren, dann auf dem Server
`docker compose up -d --build`.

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
