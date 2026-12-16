<div align="center">

<img src="web/static/icon.svg" width="96" height="96" alt="" />

# What Should We Watch?

**Schluss mit „Keine Ahnung, was willst du schauen?“**
Eine private Film- und Serien-App für den Freundeskreis: eigene Bibliothek mit Bewertungen,
Empfehlungen, die den eigenen Geschmack verstehen, und Gruppen, die sich in zwei Minuten einigen.

*A private movie and TV app for a circle of friends: personal libraries, taste-aware recommendations
and group votes that end the “what do we watch?” debate. The app and these docs are in German.*

[![SvelteKit](https://img.shields.io/badge/SvelteKit-5-FF3E00?logo=svelte&logoColor=white)](https://svelte.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PocketBase](https://img.shields.io/badge/PocketBase-0.40-B8DBE4?logo=pocketbase&logoColor=black)](https://pocketbase.io)
[![TMDB](https://img.shields.io/badge/Daten-TMDB-01B4E4?logo=themoviedatabase&logoColor=white)](https://www.themoviedb.org)
[![PWA](https://img.shields.io/badge/PWA-installierbar-5A0FC8?logo=pwa&logoColor=white)](#)

</div>

---

## Was die App kann

| | |
|---|---|
| 📚 **Eigene Bibliothek** | Gesehen (Bewertung 1–10, Datum, einzelne Staffeln), Watchlist, kein Interesse. Filter nach Film/Serie und Genre, Ansicht „Nach Genre“. |
| 👆 **Schnell nachtragen** | Karten wischen: rechts gesehen, links kenne ich nicht, hoch Watchlist, runter kein Interesse. Antippen dreht die Karte um und zeigt die Beschreibung. |
| ✨ **Empfehlungen** | Aus den eigenen Lieblingen und der Top 10, gemessen am **eigenen Bewertungsmaßstab**. Dazu ein **Trash-Abend** für bekannte, herrlich schlechte Filme. |
| 🗂️ **Listen zum Stöbern** | Top 100 je Genre, Studios (Disney, Pixar, Ghibli …), Filmreihen, Themen, Sender – filterbar nach Jahrzehnten, mit Gesehen-Knopf auf jedem Poster. |
| 👥 **Gruppen** | Vorschläge aus Watchlists und Bewertungen aller Mitglieder, mit „2 von 5 haben ihn gesehen – Lisa 9 von 10“. Filter nach Genre, Film/Serie, Diensten. |
| 🗳️ **Abstimmung** | 👍 / 🤷 / 👎 in Echtzeit, optional mit Veto, Frist und fairem Losentscheid. Danach „Haben wir geschaut“ und Erinnerung zum Bewerten. |
| 🤝 **Gemeinsam** | Profile vergleichen: Welche Filme habt ihr beide gesehen, wo liegt ihr weit auseinander, was wollt ihr beide noch sehen? |
| 📺 **Wo läuft das?** | Streaming, Leihen, Kaufen in Deutschland, dazu IMDb, Rotten Tomatoes und Metacritic. |
| 🎨 **Deine Farbe** | Sechs Akzentfarben, jede mit passender Hintergrund-Familie. Dazu bei jedem Start eine von fünf Kino-Startanimationen. |
| 🔐 **Nur mit Einladung** | Kein Passwort, keine E-Mail: Einladungslink öffnen, Namen wählen, fertig. Deutsch und Englisch. |

## Wie die Empfehlungen entstehen

Kein Zufall und kein reines Genre-Raten. Für jede Person:

1. **Eigener Maßstab.** Wer fast nur 8–10 vergibt, bei dem zählt eine 7 wenig; bei strengen Bewertern viel.
2. **Quellen.** Alles über dem eigenen Schnitt und die Top 10 – für jeden Titel holt die App TMDBs
   „Leute, die das mochten, mochten auch …“.
3. **Qualität.** TMDB-Wertung mit Stimmen-Ausgleich; alte Filme müssen besser sein, um vorzukommen.
4. **Filmreihen bündeln.** Herr der Ringe und Hobbit zählen als eine Quelle, damit eine Reihe nicht alles dominiert.
5. **Genre-Passung.** Ein Geschmacksprofil aus Bewertungen, Watchlist und den Genres im Profil
   („mag ich“ / „weniger davon“) verstärkt oder dämpft jeden Kandidaten.

Die Details stehen in der [Spezifikation, Abschnitt 3.4](docs/spec.md#34-persönliche-empfehlungen).

## Aufbau

```mermaid
flowchart LR
    phone["📱 Handy / Laptop<br/>(PWA im Browser)"] -->|HTTPS · API · Echtzeit| pb
    subgraph server["Eigener Server (Docker)"]
        pb["PocketBase<br/>Datenbank · Anmeldung · Hooks<br/>liefert die App aus"]
    end
    pb -->|Proxy, Schlüssel bleibt auf dem Server| tmdb["TMDB<br/>Titel · Bilder · Streaming"]
    pb --> omdb["OMDb<br/>IMDb · RT · Metacritic"]
```

| Ordner | Inhalt |
|---|---|
| [`web/`](web) | Oberfläche: SvelteKit 5 + TypeScript, statisch gebaut, als PWA installierbar |
| [`pocketbase/`](pocketbase) | Backend: Dockerfile, Migrationen (`pb_migrations/`), eigene Endpunkte und Logik (`pb_hooks/`) |
| [`docs/`](docs) | [Spezifikation](docs/spec.md) – beschreibt den gebauten Stand |
| [`scripts/`](scripts) | Deploy-Skript |
| [`prototype/`](prototype) | Design-Prototyp der Startseite |

Weiterarbeiten: [docs/UEBERGABE.md](docs/UEBERGABE.md) (Stand, offene Aufgaben, Einrichtung) und
[CLAUDE.md](CLAUDE.md) (Arbeitsregeln). Weitere Dokumente: [CHANGELOG.md](CHANGELOG.md) (Versionen) · [PRODUCT.md](PRODUCT.md) (Zielgruppe und Prinzipien) · [DESIGN.md](DESIGN.md)
(Gestaltung „Saal wird dunkel“: warm-dunkler Kinosaal, in dem nur die Leinwand leuchtet).

## Entwicklung

Voraussetzungen: **Node.js 22+**, **Docker** und ein kostenloser
[TMDB-API-Zugang](https://www.themoviedb.org/settings/api) (optional ein [OMDb-Schlüssel](https://www.omdbapi.com/apikey.aspx)).

```sh
# 1. Schlüssel eintragen (TMDB_API_TOKEN, OMDB_API_KEY, WSWW_APP_URL)
cp pocketbase/.env.example pocketbase/.env

# 2. Backend starten (PocketBase auf http://127.0.0.1:8090)
docker compose up -d

# 3. Beim ersten Start einen PocketBase-Admin anlegen: Link aus dem Log öffnen
docker compose logs pocketbase

# 4. Oberfläche starten (http://localhost:5173)
cd web
cp .env.example .env
npm install
npm run dev

# 5. Erstes Konto: Einladungslink erzeugen und im Browser öffnen
docker compose exec pocketbase /pb/pocketbase invite "Test"
```

> [!NOTE]
> Das Projekt nicht in einem synchronisierten Ordner (OneDrive, Nextcloud) ablegen: Jeder Build löscht
> und erzeugt hunderte Dateien neu.

### Befehle in `web/`

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm run check` | TypeScript- und Svelte-Prüfung |
| `npm run build` | Statischen Build nach `web/build/` erzeugen |

### Server-Befehle

Alle laufen im Container (`docker exec <container> /pb/pocketbase …`):

| Befehl | Zweck |
|---|---|
| `invite "für Lisa"` | Einladung (7 Tage, einmal gültig) |
| `login-link "Lisa"` | Neuer persönlicher Anmeldelink, der alte wird ungültig |
| `make-admin "Name"` | Konto bekommt den Admin-Bereich in der App |
| `fill-genres` | Genres und TMDB-Wertungen der Bibliothek nachtragen |
| `recs "Name" [trash]` | Empfehlungen einer Person mit Punkten und Quellen (Fehlersuche) |
| `gsugg "Gruppe" [movie\|tv] [genre]` | Vorschläge einer Gruppe (Fehlersuche) |
| `lists-check [liste] [jahrzehnte]` | Listen gegen TMDB prüfen |
| `stats` | Anonyme Nutzungsstatistik als JSON |
| `secure-admin` | Superuser nur aus Heimnetz/Tailnet, Rate-Limits für Anmeldung und Einladungen (danach Neustart) |

## Eigener Betrieb

PocketBase liefert die gebaute App selbst aus (`pb_public/`), unter derselben Adresse wie die API –
kein zweites Hosting, kein CORS. Öffentlich erreichbar machen lässt es sich z. B. über
[Tailscale Funnel](https://tailscale.com/kb/1223/funnel) oder einen Reverse Proxy.

- `pocketbase/docker-compose.prod.yml` ist die Vorlage für den Server, Geheimnisse stehen dort in `.env`.
- `scripts/deploy.sh` baut die App und spielt sie per SSH ein; Ziel und Schlüssel kommen aus
  `scripts/deploy.env` (Vorlage: `scripts/deploy.env.example`, nicht im Repo).
- `pocketbase/backup.sh` sichert die Datenbank nachts konsistent, auf eine externe Platte und verschlüsselt
  in ein privates Git-Repo.

## Datenschutz und Sicherheit

- Neue Personen kommen nur über einen einmal gültigen Einladungslink herein.
- Der persönliche Anmeldelink ist das Geheimnis: Auf dem Server liegt nur ein Hash, im Link steht der
  Schlüssel im Fragment (`#key=…`) und landet so nicht in Server-Logs.
- Jede Datenbank-Regel verlangt eine Anmeldung. Bibliotheken sehen nur Personen, die eine Gruppe teilen.
- TMDB- und OMDb-Schlüssel bleiben auf dem Server; die App fragt über einen eigenen Proxy an.

Sicherheitslücke gefunden? Bitte nicht als öffentliches Issue, sondern über
[GitHub Security Advisories](../../security/advisories/new) melden.

## Quellen und Lizenzen

<img src="web/static/credits/tmdb.svg" height="14" alt="TMDB" />&nbsp; This product uses the TMDB API but is not endorsed or certified by TMDB.
Streaming-Angaben: [JustWatch](https://www.justwatch.com) über TMDB. IMDb-, Rotten-Tomatoes- und Metacritic-Werte:
[OMDb API](https://www.omdbapi.com) (CC BY-NC 4.0). Schrift: Big Shoulders Display (SIL Open Font License).

Die App ist ein privates, nicht-kommerzielles Projekt.

## Nutzung

© 2026 sowyyn. **Alle Rechte vorbehalten.** Der Code ist öffentlich, damit man ihn ansehen und daraus
lernen kann. Kopieren, Weiterverbreiten, Ändern oder ein eigener Betrieb sind ohne schriftliche Erlaubnis
nicht gestattet. Die laufende App ist privat und nur mit persönlicher Einladung nutzbar.

*All rights reserved. The source is published for reading only; no license is granted to copy, modify,
redistribute or run it.*
