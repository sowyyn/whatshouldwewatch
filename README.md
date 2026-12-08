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
Das Betreiben von PocketBase auf dem Heimserver ist Issue #12.
