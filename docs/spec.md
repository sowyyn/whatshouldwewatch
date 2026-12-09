# What Should We Watch? – Spezifikation

Stand: 2026-12-08 · Status: Version 1 umgesetzt und live; dieses Dokument beschreibt den gebauten Stand
(inklusive der Erweiterungen nach dem ersten Testen).

## 1. Ziel

Eine Web-App für einen kleinen Freundeskreis (ca. 2–20 Personen). Jede Person führt eine
eigene Film- und Serien-Bibliothek mit Bewertungen. In Gruppen entscheidet man gemeinsam,
was man als Nächstes zusammen schaut – und sieht dabei, wer einen Titel schon kennt.

Vorerst ist die App privat und nicht-kommerziell. Ob mehr daraus wird, ist offen.

## 2. Begriffe

| Begriff | Bedeutung |
|---|---|
| **Titel** | Ein Film oder eine Serie, identifiziert über die TMDB-ID plus Typ (`movie` / `tv`). |
| **Bibliothekseintrag** | Die Beziehung einer Person zu einem Titel: `gesehen`, `watchlist` oder `kein_interesse`. |
| **Bewertung** | 1–10 Punkte, dargestellt als 5 Sterne mit halben Sternen. Nur bei `gesehen`. |
| **Gruppe** | Mehrere Personen, die zusammen schauen. Eine Person kann in beliebig vielen Gruppen sein. |
| **Ersteller/in** | Die Person, die eine Gruppe angelegt hat. Darf Mitglieder entfernen. |
| **Einladung** | Ein einmal gültiger Link, 7 Tage gültig, optional mit Notiz („für Lisa“). |
| **Anmeldelink** | Der persönliche, dauerhafte Zugangslink einer Person. Ersetzt das Passwort. |
| **Abstimmung** | Eine Auswahl von 2–10 Titeln, über die eine Gruppe mit 👍 / 🤷 / 👎 abstimmt. |
| **Top 10** | Die 10 liebsten Filme bzw. Serien einer Person, in fester Reihenfolge. |
| **Admin** | Konto mit Zugriff auf den Admin-Bereich der App (wird nur auf dem Server vergeben). |
| **Streamingdienste** | Die Dienste, die eine Person hat (z. B. Netflix). Gruppe = Summe aller Mitglieder. |

## 3. Funktionen (Version 1)

### 3.1 Konten und Anmeldung (ohne Passwort, ohne E-Mail)

- Neue Personen kommen **nur über eine Einladung** in die App.
- Öffnet man eine Einladung, wählt man einen **Anzeigenamen** und ist angemeldet.
  Es gibt keinen separaten Benutzernamen, kein Passwort und keine E-Mail.
- Das Gerät merkt sich die Anmeldung dauerhaft.
- Jede Person hat einen **persönlichen Anmeldelink**. Er wird im Profil angezeigt, auch als QR-Code,
  damit man sich auf weiteren Geräten anmelden kann.
- Beim ersten Login erscheint einmalig der Hinweis: „Speicher dir diesen Link, damit kommst du immer
  wieder rein.“
- Ist der Link verloren, erzeugt ein Admin im **Admin-Bereich der App** (oder per Server-Befehl
  `login-link`) einen neuen. Der alte wird damit ungültig, und alle bestehenden Sitzungen mit dem alten
  Link werden beendet.
- Anzeige anderer Personen: Anzeigename plus farbiges Kürzel aus den Initialen.
- Profil-Einstellungen: Anzeigename, Sprache (Deutsch/Englisch), eigene Streamingdienste,
  Lieblingsgenres (werden beim ersten Wischen abgefragt), Top 10, eigene Einladungen.

**Sicherheitsannahme:** Der Anmeldelink ist das Geheimnis. Wer ihn hat, ist diese Person.
Das ist für den Testbetrieb ohne sensible Daten bewusst so gewählt. Ein Passwort- oder E-Mail-Login
lässt sich später nachrüsten, ohne dass Daten verloren gehen.

### 3.2 Titel suchen und ansehen

- Suche über TMDB nach Filmen und Serien, in der eingestellten Sprache.
- Die Suche findet auch **Personen** (Schauspiel, Regie). Eine Personenseite zeigt „Bekannt für“ und
  die Filmografie; Gesehenes ist markiert.
- Die Detailseite zeigt Poster, Titel, Jahr, Beschreibung, Genres, Besetzung, TMDB-Bewertung,
  **IMDb, Rotten Tomatoes und Metacritic** (über OMDb) und **wo der Titel in Deutschland läuft**
  (Streaming, Leihen, Kaufen).
- Auf der Detailseite stehen der eigene Status und die eigene Bewertung. Darunter zeigt
  **„Aus deinen Gruppen“**, wer aus den eigenen Gruppen den Titel gesehen hat (mit Bewertung und
  Staffeln) oder ihn auf der Watchlist hat.

### 3.3 Persönliche Bibliothek

- Drei Status pro Titel: **gesehen**, **watchlist**, **kein Interesse**.
- Bei `gesehen`: Bewertung 1–10, Datum (optional), bei Serien optional die **gesehenen Staffeln**
  (einzelne Staffeln oder „ganze Serie“).
- Wird ein Titel mehrmals gesehen, zählt die App das nicht extra; eine neue Bewertung
  überschreibt die alte.
- Ansichten: Gesehen, Watchlist, Kein Interesse; filterbar nach Film/Serie und **Genre**, sortierbar
  nach Datum, Bewertung, Titel oder **„Nach Genre“** (ein Abschnitt je Genre). Karten auf der
  Watchlist zeigen die TMDB-Bewertung.
- Genres der App: Action, Abenteuer, Komödie, Drama, Krimi, Thriller, Horror, Science-Fiction,
  Fantasy, Romantik, Animation, **Anime** (Animation aus Japan), Doku, Familie, Mystery,
  Geschichte & Krieg. Der Server leitet sie aus den TMDB-Genres ab; ein Titel hat meist mehrere.
- **Schnell nachtragen (Wischen):** rechts gesehen, links kenne ich nicht, hoch Watchlist,
  runter kein Interesse.
  - Die Karten kommen abwechselnd aus den bekanntesten Titeln, aktuell beliebten Titeln und den
    bekanntesten Titeln je Genre; Lieblingsgenres kommen doppelt so oft.
  - In den ersten 25 Karten lernt der Stapel nichts. Danach schiebt eine Bewertung ab 8 von 10
    höchstens 2 ähnliche Titel zufällig zwischen die nächsten Karten, ohne Ketten.
  - Nach „gesehen“ erscheint oben eine Bewertungsleiste; man kann währenddessen weiterwischen.
  - „Durchgehen“ zeigt alle Karten der Runde; jede Entscheidung lässt sich ändern.

### 3.4 Persönliche Empfehlungen

- **Quellen:** die Top 10 (zählen am meisten, Platz 1 am stärksten) und die bis zu 15 besten eigenen
  Bewertungen ab 7. Für jede Quelle holt die App die TMDB-Empfehlungen („Leute, die das mochten,
  mochten auch …“) und führt sie zusammen.
- **Punkte je Kandidat:** Gewicht der Quelle × Platz in TMDBs Liste × TMDB-Bewertung. Kaum bekannte
  (unter 150 Stimmen) oder schwache (unter 6) Titel fallen raus. Wird ein Titel von mehreren Quellen
  empfohlen, steigt er deutlich.
- **Genre-Passung:** Aus Bewertungen, Watchlist, „kein Interesse“, Top 10 und Lieblingsgenres
  entsteht ein Geschmacksprofil je Genre. Es verstärkt oder dämpft jeden Kandidaten (Faktor 0,4–1,6).
  Teilt eine Empfehlung kein Genre mit ihrer Quelle, zählt sie nur knapp die Hälfte. Drama zählt
  wenig, weil es in fast allem steckt.
- Vorn wird gemischt, damit nicht alle Empfehlungen von einem einzigen Lieblingstitel kommen.
- Titel, die man schon gesehen, auf der Watchlist oder als `kein Interesse` markiert hat,
  werden ausgeblendet. Bei jedem Titel steht, weil man welche Titel mochte.
- Optionaler Filter: „nur bei meinen Diensten verfügbar“.

### 3.5 Gruppen

- Jede Person kann Gruppen anlegen und wird damit zur Ersteller/in.
- **Einladen:** Jedes Mitglied kann eine Einladung zu seinen Gruppen erstellen. Die Einladung ist
  einmal gültig, 7 Tage lang, und hat optional eine Notiz.
  - Wer noch kein Konto hat, legt beim Öffnen eines Gruppenlinks direkt ein Konto an und ist dann
    Mitglied der Gruppe.
  - Wer schon ein Konto hat, tritt der Gruppe einfach bei.
- Die Ersteller/in kann Mitglieder entfernen. Jede Person kann eine Gruppe verlassen.
- Innerhalb einer Gruppe sieht man Gesehenes, Bewertungen und Watchlist der anderen Mitglieder.

### 3.6 Vorschläge in der Gruppe

Die App sammelt mögliche Titel aus drei Quellen:

1. **Watchlists** der Mitglieder. Titel auf mehreren Watchlists zählen mehr.
2. **Empfehlungen** auf Basis der guten Bewertungen (ab 7, bis zu 5 je Person) und der Top 10
   der Gruppenmitglieder.
3. **Freie Suche**: Jedes Mitglied kann einen Titel direkt vorschlagen.

Sortierung (Grundidee, Feinschliff bei der Umsetzung):

- Viele Watchlist-Treffer bzw. Empfehlungen ⇒ weiter oben.
- Viele Mitglieder haben ihn schon gesehen ⇒ weiter unten; haben ihn alle gesehen, ganz unten.
- `kein Interesse` bei einem Mitglied ⇒ deutlich weiter unten bzw. markiert.

Bei jedem Titel steht, wer ihn schon gesehen hat und mit welcher Bewertung, z. B.
„2 von 5 haben ihn gesehen – Lisa 9 von 10, Tom 6 von 10“.

Filter:

- „nur ungesehen“: Titel, die noch niemand aus der Gruppe gesehen hat.
- „nur bei unseren Diensten“: verfügbar bei mindestens einem Dienst eines Mitglieds
  (Summe der Dienste).

### 3.7 Abstimmung

- Ein Mitglied startet eine Abstimmung und wählt dafür 2–10 Titel aus den Vorschlägen
  bzw. der Suche aus (bewusst ab 2, damit es auch für kleine Runden passt).
- Optionen beim Start: Titel der Abstimmung (optional), Frist (Standard 3 Tage), Veto an oder aus
  (Standard: aus).
- Jede Person vergibt pro Titel 👍 (2 Punkte), 🤷 (1 Punkt) oder 👎 (0 Punkte).
  Ist das Veto an, scheidet ein Titel mit mindestens einem 👎 aus. Scheiden so alle aus, entscheiden
  doch die Punkte, und die App sagt das dazu.
- Die Abstimmung läuft zeitversetzt. Sitzen alle zusammen, fühlt sie sich durch
  Echtzeit-Updates trotzdem wie live an.
- Sie endet, wenn die Frist abläuft, alle abgestimmt haben oder die Person, die sie gestartet hat,
  sie beendet.
- Gewonnen hat der Titel mit den meisten Punkten. Bei Gleichstand entscheidet das Los,
  und die App zeigt das auch so an.
- Während der Abstimmung sieht man, wer schon abgestimmt hat, aber nicht wie.
  Das Ergebnis mit allen Stimmen erscheint am Ende.

### 3.8 Nach dem Schauen

- Beim Gewinner gibt es den Knopf **„Haben wir geschaut“**. Wer ihn drückt, hakt die Anwesenden ab.
- Für jede abgehakte Person wird der Titel als `gesehen` eingetragen (ohne Bewertung), und sie bekommt
  eine **Erinnerung zum Bewerten**: einen Hinweis in der App beim nächsten Öffnen.
- Ein Titel, der als `gesehen` eingetragen ist, aber noch keine Bewertung hat, zählt als
  „Bewertung offen“. Das passiert nach „Haben wir geschaut“ und wenn man beim Wischen die
  Bewertung überspringt. Die Startseite erinnert daran, die Seite „Offene Bewertungen“ sammelt sie.

### 3.9 Sprache

- Die Oberfläche lässt sich zwischen Deutsch und Englisch umschalten. Alle Texte stehen in
  Übersetzungsdateien, Deutsch wird zuerst geschrieben.
- Titel und Beschreibungen kommen von TMDB in der gewählten Sprache. Fehlt eine Übersetzung,
  zeigt die App die Originalfassung bzw. die englische Fassung.

### 3.10 Über-Seite

- Pflichtangaben laut TMDB-Nutzungsbedingungen: TMDB-Logo (kleiner als das eigene Logo) und der
  Hinweis „This product uses the TMDB API but is not endorsed or certified by TMDB.“
- Quellenangabe für die Streaming-Angaben (JustWatch) und für OMDb (CC BY-NC 4.0).

### 3.11 Top 10

- Jede Person stellt eine Top 10 Filme und eine Top 10 Serien auf, aus ihrem Gesehenen,
  mit fester Reihenfolge.
- Sie stehen im eigenen Profil und auf der Profilseite, die Gruppenmitglieder sehen.
- Sie zählen bei den persönlichen Empfehlungen und den Gruppenvorschlägen besonders viel.

### 3.12 Admin-Bereich

- Nur für Konten mit Admin-Recht (vergeben per Server-Befehl `make-admin`).
- Zeigt Zahlen auf einen Blick, alle Personen und offene Einladungen.
- Ein Admin kann für eine Person einen neuen Anmeldelink erzeugen, eine Person entfernen
  (ihre Gruppen gehen an ein anderes Mitglied) und Einladungen zurückziehen.

### 3.13 Listen zum Stöbern

- Seite `/listen` (erreichbar über die Startseite und die leere Suche) mit fester Auswahl, nach Bereichen:
  Top-Listen (Top 200 Filme, Top 100 Serien, diese Woche angesagt, Kult-Trash, deutsche Filme und Serien, K-Dramen),
  Top 100 je Genre (Filme und Serien), Studios (Disney, Pixar, Marvel, Ghibli …), Filmreihen (TMDB-Collections),
  Themen (TMDB-Schlagwörter wie Weihnachten, Zombies, Zeitreisen) und Serien nach Sender (Netflix, HBO …).
- Jede Filmreihe lässt sich auch suchen.
- Eine Liste lädt beim Scrollen nach. Top-Listen zeigen den Platz und nehmen nur Titel, die mindestens neun Monate
  draußen sind (frische Wertungen sind oft aufgebläht). Studios, Sender und Themen lassen sich nach bekanntesten,
  besten oder neuesten sortieren. „Nur ungesehene“ blendet Gesehenes aus; Genres mit „weniger davon“ wirken hier nicht.
- Die Auswahl steht in `pocketbase/pb_hooks/wsww_lists.js`; `lists-check` prüft alle Listen gegen TMDB.

## 4. Technik

### 4.1 Architektur

```
Handy/Laptop (Browser, PWA)
        │  HTTPS (App, API-Aufrufe, Echtzeit per SSE – alles unter einer Adresse)
        ▼
Tailscale Funnel  https://<app>.<tailnet>.ts.net  → nur Port 8091
        │
        ▼
Linux-Laptop (Docker)
  ├─ PocketBase   (liefert die App aus pb_public aus; Datenbank, Anmeldung, Echtzeit, Hooks)
  └─ andere Dienste (unverändert, nicht öffentlich)
```

- **Oberfläche:** SvelteKit + TypeScript, als statische Seite gebaut (adapter-static) und als PWA
  installierbar. Zuerst für das Handy gestaltet.
- **Hosting der Oberfläche:** PocketBase liefert die gebaute App selbst aus (`pb_public`), unter
  derselben Adresse wie die API. Kein Cloudflare, kein CORS. Einspielen mit `scripts/deploy.sh`.
- **Backend:** PocketBase in Docker auf dem Laptop. Ein offizielles Image gibt es nicht; das Image wird
  nach der offiziellen Dockerfile-Vorlage gebaut, die Daten liegen in einem Volume `/pb/pb_data`.
- **Öffentlicher Zugang:** Tailscale Funnel (Gratis-Tarif). Öffentlich ist nur PocketBase;
  Alles andere bleibt zu, im Router ist kein Port offen.
- **TMDB-Zugriff:** Über PocketBase-Hooks als Proxy. Der TMDB-Schlüssel bleibt auf dem Server, und
  Antworten werden 7 Tage zwischengespeichert (erlaubt sind bis zu 6 Monate).
- **Bewertungen von IMDb, Rotten Tomatoes, Metacritic:** OMDb (Gratis-Tarif, 1.000 Abfragen am Tag),
  ebenfalls über den Server und zwischengespeichert.

### 4.2 Datenmodell (PocketBase-Collections)

| Collection | Wichtige Felder |
|---|---|
| `users` (Auth) | `name`, `language` (`de`/`en`), `services` (TMDB-Provider-IDs), `genres` (Lieblingsgenres), `top_movie`, `top_tv` (Top 10), `admin`, `login_key_hash` (verborgen) |
| `titles` (Cache) | `tmdb_id`, `media_type` (`movie`/`tv`), `data_de`, `data_en`, `similar_de`, `similar_en`, `ratings` (JSON) mit Abrufzeitpunkten |
| `library` | `user`, `tmdb_id`, `media_type`, `status` (`seen`/`watchlist`/`not_interested`), `rating` (1–10, optional), `seen_on` (optional), `seasons` (Liste, leer = ganze Serie), `genres` und `vote` (vom Server aus TMDB gesetzt), `title`/`poster`/`year` (Kopie für Listen) – eindeutig pro (`user`, `tmdb_id`, `media_type`) |
| `groups` | `name`, `owner` |
| `memberships` | `group`, `user` – eindeutig pro Paar |
| `invites` | `token_hash`, `group` (optional), `created_by`, `note`, `expires_at`, `used_by`, `used_at` |
| `group_suggestions` | `group`, `tmdb_id`, `media_type`, `suggested_by` |
| `polls` | `group`, `created_by`, `title`, `deadline`, `veto`, `status` (`open`/`closed`), `voters`, `results`, `winner`, `tie_broken`, `veto_ignored` |
| `poll_options` | `poll`, `tmdb_id`, `media_type` |
| `votes` | `poll_option`, `user`, `value` (0/1/2) – eindeutig pro (`poll_option`, `user`) |
| `watch_events` | `group`, `poll` (optional), `tmdb_id`, `media_type`, `attendees` (Liste), `watched_on` |

**Zugriffsregeln (Grundsatz):**

- Jede Regel verlangt eine Anmeldung; ohne Anmeldung ist nichts lesbar.
- Die eigene Bibliothek darf nur die Person selbst ändern.
- Lesen dürfen auch Personen, die mindestens eine Gruppe mit ihr teilen.
- Gruppen-Daten dürfen nur Mitglieder lesen bzw. schreiben.
- Einladungen werden ausschließlich über eigene Hook-Endpunkte eingelöst.

### 4.3 Anmeldung technisch

- Beim Einlösen einer Einladung erzeugt ein Hook ein Konto und einen zufälligen **Anmeldeschlüssel**
  mit ausreichender Länge. Gespeichert wird nur ein Hash davon.
- Der Anmeldelink hat die Form `https://<app>/login#key=<schlüssel>`. Der Schlüssel steht im
  Fragment, damit er nicht in Server-Logs landet.
- Ein Hook-Endpunkt tauscht den Schlüssel gegen ein PocketBase-Auth-Token. Der Client speichert
  das Token und erneuert es regelmäßig.
- Ein Admin kann (App oder Server-Befehl) einen neuen Schlüssel erzeugen; der alte wird ungültig,
  und bestehende Sitzungen enden.
- Falls PocketBase das E-Mail-Feld bei Auth-Collections verlangt, vergibt die App intern eine
  Platzhalter-Adresse. Für die Nutzer ist das unsichtbar.

### 4.4 Betrieb

- Der Laptop läuft dauerhaft und darf beim Zuklappen nicht in den Ruhemodus gehen.
- **Backup:** jede Nacht um 03:30 (`backup.sh`): konsistente Kopie per `sqlite3 .backup`, Archiv auf
  der externen Platte (14 Tage, dazu dauerhaft eines pro Monat) und AES-256-verschlüsselt in ein
  privates GitHub-Repo. Details im README.
- Updates von PocketBase erfolgen manuell, durch Austausch des Images.

## 5. Bewusst nicht in Version 1

- Passwort- oder E-Mail-Login, „Passwort vergessen“
- CSV-Import (IMDb, Letterboxd)
- Push- oder E-Mail-Benachrichtigungen
- Profilbilder
- Folgengenaues Abhaken bei Serien
- Eigene Domain bzw. Cloudflare Tunnel
- Zählen, wie oft man einen Titel gesehen hat

## 6. Noch zu prüfen bei der Umsetzung

- [x] Streaming-Angaben für DE kommen über TMDB (Daten von JustWatch); die Quellenangabe steht auf der Über-Seite.
- [x] PocketBase verlangt eine E-Mail bei Auth-Collections: die App vergibt intern eine Platzhalter-Adresse.
- [x] Tailscale Funnel läuft auf dem Laptop und trägt auch die Echtzeit-Updates.
- [x] CORS entfällt, weil App und API unter derselben Adresse laufen.

## 7. Umsetzungsreihenfolge (Arbeitspakete)

Jedes Paket ist ein GitHub-Issue und liefert einen Durchstich, der durch alle Schichten bis zur
sichtbaren Funktion reicht.

Alle Pakete sind umgesetzt (Issues #1–#14).

1. **Projektgerüst:** SvelteKit + TypeScript + PWA + i18n (de/en), PocketBase lokal per Docker (später: Auslieferung durch PocketBase statt Cloudflare)
2. **Anmeldung per Einladung:** Einladung einlösen, Konto anlegen, Anmeldelink/QR, Profil (Name, Sprache)
3. **TMDB-Anbindung:** Proxy-Hook, Suche, Detailseite, Cache
4. **Bibliothek:** Status setzen, Bewertung, Listenansichten
5. **Schnell nachtragen:** Wisch-Ansicht
6. **Streamingdienste:** Dienste im Profil und „Wo läuft das?“ auf der Detailseite
7. **Persönliche Empfehlungen**
8. **Gruppen:** anlegen, einladen (kombinierter Link), beitreten, verlassen, entfernen; Bibliotheken der Mitglieder sehen
9. **Gruppen-Vorschläge:** Quellen, Sortierung, „wer hat ihn gesehen“, Filter
10. **Abstimmung:** starten, abstimmen (Echtzeit), auswerten, Gleichstand
11. **Nach dem Schauen:** „Haben wir geschaut“, Anwesende abhaken, Erinnerung zum Bewerten
12. **Betrieb:** PocketBase auf dem Laptop, Tailscale Funnel, Backups
13. **Über-Seite:** TMDB- und JustWatch-Quellenangaben
14. **Personen:** Personensuche und Personenseiten

Danach, nach dem ersten Testen: abwechslungsreicherer Wischstapel mit Lieblingsgenres, Genre-Filter
in der Bibliothek, Anime, IMDb-Bewertungen über OMDb, TMDB-Wertung auf Karten, Top 10, Admin-Bereich,
Durchgehen nach dem Wischen, Staffelauswahl, „Aus deinen Gruppen“ auf der Detailseite und eine
Durchsicht mit Sicherheitskorrekturen.
