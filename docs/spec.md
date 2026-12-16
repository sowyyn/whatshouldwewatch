# What Should We Watch? – Spezifikation

Stand: 2026-12-11 · Status: Version 1 umgesetzt und live; dieses Dokument beschreibt den gebauten Stand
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
  Genres (werden beim ersten Wischen abgefragt), Top 10, eigene Einladungen, **Akzentfarbe**.
- **Akzentfarbe:** Bernstein (Standard), Lila, Rosé, Türkis, Grün oder Blau (`web/src/lib/accent.ts`, alle mit
  geprüftem Kontrast). Sie ersetzt das Bernstein überall und wird in `users.accent` und auf dem Gerät gespeichert,
  damit schon das Startbild passt. Jede Farbe bringt eine passende Saal-Familie mit (`--ground`, `--velvet`,
  `--velvet-line`, `--screen`, `--mute`, `--faint`): gleiche Helligkeit und Sättigung wie der Samt-Saal in OKLCH, nur
  im Farbton der Akzentfarbe (bei kühlen Farben etwas weniger satt). Kontraste wie beim Samt-Saal.
- **App-Symbol „Samt-W“:** `static/icon.svg`, `icon-maskable.svg` und PNGs (192/512, maskable, `apple-touch-icon.png`).
  Dasselbe Symbol klein in der Kopfzeile neben dem Titel, dort in Akzent- und Saalfarben.
- **Genres in drei Stufen:** Antippen schaltet ein Genre von neutral auf **mag ich**, dann auf
  **weniger davon** und zurück. „Mag ich“ kommt beim Wischen doppelt so oft und hebt Empfehlungen an;
  „weniger davon“ fliegt aus dem Wischstapel und halbiert Empfehlungen mit diesem Genre.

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
- Auf der Detailseite stehen der eigene Status und die eigene Bewertung. Ein zweiter Tipp auf den
  aktiven Knopf (Gesehen, Watchlist, Kein Interesse) nimmt den Status wieder weg; bei einem bewerteten
  Titel fragt die App vorher nach. Darunter zeigt
  **„Aus deinen Gruppen“**, wer aus den eigenen Gruppen den Titel gesehen hat (mit Bewertung und
  Staffeln) oder ihn auf der Watchlist hat.
- Talkshows, Nachrichten, Reality und Soaps blendet die App bei Vorschlägen, Wischen und Listen aus
  (TMDB-Genres 10767, 10763, 10764, 10766); über die Suche bleiben sie auffindbar.

### 3.2a Überall in der App

- **Poster-Karten** zeigen unten links die TMDB-Wertung und haben drei Zeilen Platz für den Titel,
  damit der Teil einer Filmreihe („… 2“, „: Die zwei Türme“) sichtbar bleibt.
- **Gesehen-Knopf auf dem Poster:** Auf Seiten zum Stöbern (Listen, Empfehlungen, Suche, Personenseiten,
  Profile anderer) sitzt oben rechts ein kleiner runder Knopf. Antippen markiert als gesehen (ohne
  Bewertung, landet bei „Offene Bewertungen“), nochmal antippen nimmt es zurück (bei Bewertung mit Nachfrage).
  Der Rest des Posters öffnet den Titel.
- **Zurück-Taste:** Man landet wieder an der Stelle, an der man die Seite verlassen hat. Die App wartet
  dafür bis zu 8 Sekunden, bis die Seite ihre Inhalte geladen hat, und hört auf, sobald man selbst scrollt.
  Reiter und Filter bleiben erhalten (Profile, Bibliothek, Personenseiten, Listen); Listen behalten
  30 Minuten lang auch alle schon geladenen Seiten.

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
  - Die Karte zeigt Titel, Jahr, Film/Serie und die TMDB-Wertung. **Antippen dreht die Karte um:**
    hinten stehen Wertung, Stimmen, Genres und die Kurzbeschreibung (fehlt die deutsche, lädt die App
    die englische nach). Nochmal antippen dreht zurück; jede neue Karte zeigt die Vorderseite.
    Am Computer dreht die Leertaste.
  - Quellen im Wechsel: eine allgemeine Liste, dann ein Genre. Allgemein sind die meistbewerteten
    Filme und Serien, die bestbewerteten Filme ab 1990 mit mindestens 8.000 Stimmen, die bestbewerteten
    Serien, aktuell beliebte Titel und bekannter Trash (viele Stimmen, Wertung bis 6,2).
    „Mag ich“-Genres kommen doppelt, „weniger davon“ gar nicht, und ihre Titel werden aussortiert.
  - Titel aus der Bibliothek und schon übersprungene Karten (bis 1.500, auf dem Gerät gemerkt) kommen
    nicht wieder. Sind die ersten Seiten einer Quelle schon bekannt, blättert der Stapel bis zu 20 Runden
    weiter; bleibt er trotzdem leer, gibt es den Knopf „Weitere Karten suchen“.
  - In den ersten 25 Karten lernt der Stapel nichts. Danach schiebt eine Bewertung ab 8 von 10
    höchstens 2 ähnliche Titel zufällig zwischen die nächsten Karten, ohne Ketten.
  - Nach „gesehen“ erscheint oben eine Bewertungsleiste; man kann währenddessen weiterwischen.
    Karte, Knöpfe und Tab-Leiste passen ohne Scrollen auf den Bildschirm.
  - „Durchgehen“ zeigt alle Karten der Runde; jede Entscheidung lässt sich ändern.

### 3.4 Persönliche Empfehlungen

- **Eigener Maßstab:** Jede Bewertung wird an der Person gemessen. Die App rechnet aus Schnitt und Streuung
  der eigenen Bewertungen aus, wie weit eine Bewertung über oder unter dem eigenen Schnitt liegt. Bei
  wenigen Bewertungen mischt sie einen üblichen Maßstab bei (Schnitt 7, Streuung 1,5). Wer fast nur
  8–10 vergibt, bei dem zählt eine 7 wenig; bei strengen Bewertern zählt sie viel.
- **Quellen:** alle Titel über dem eigenen Schnitt (Gewicht 1 bis 2,2, je nach Abstand) und die Top 10
  (Platz 1 zählt 2,0, Platz 10 noch 1,55), höchstens 80. Für jede Quelle holt die App die
  TMDB-Empfehlungen („Leute, die das mochten, mochten auch …“).
- **Qualität:** Die TMDB-Wertung wird mit einem Stimmen-Ausgleich berechnet: Wenige Stimmen ziehen sie
  Richtung 6,8. Serien bekommen 0,3 abgezogen, weil sie auf TMDB im Schnitt höher liegen. Die Qualität
  geht hoch drei ein: Eine 8,3 zählt rund achtmal so viel wie eine 6,7.
- **Was überhaupt infrage kommt:** mindestens 400 Stimmen (Serien 200) und Wertung ab 6,5; Titel vor 2005
  erst ab 7,2, vor 1990 erst ab 8. Talkshows, Nachrichten, Reality und Soaps nie.
- **Filmreihen bündeln:** Quellen mit ähnlichen Empfehlungslisten (Herr der Ringe und Hobbit, MCU …)
  gelten als eine Gruppe und zählen pro Kandidat nur einmal. Mehrere unabhängige Gruppen zählen mehr,
  aber abnehmend.
- **Genre-Passung:** Aus Bewertungen (am eigenen Maßstab), Watchlist, „kein Interesse“, Top 10 und
  den Genres im Profil entsteht ein Geschmacksprofil. Es verstärkt oder dämpft jeden Kandidaten
  (Faktor 0,4–1,6). Teilt eine Empfehlung kein Genre mit ihrer Quelle, zählt sie weniger; Drama zählt
  wenig, weil es in fast allem steckt. „Weniger davon“ halbiert zusätzlich.
- Vorn wird gemischt, damit nicht alle Empfehlungen von einem einzigen Lieblingstitel kommen.
- Titel, die man schon gesehen, auf der Watchlist oder als `kein Interesse` markiert hat,
  werden ausgeblendet. Bei jedem Titel steht, weil man welche Titel mochte.
- Filter: „nur bei meinen Diensten verfügbar“, **Filme & Serien / Filme / Serien** und ein **Genre**
  (beides auf dem Gerät gemerkt).
- **Für heute Abend:** ein Schalter auf der Empfehlungsseite (Adresse `?abend`). Empfehlungen und die eigene
  Watchlist erscheinen im Wechsel; die Watchlist sortiert nach Genre-Passung und TMDB-Wertung. Watchlist-Titel
  tragen den Hinweis „Auf deiner Watchlist“.
- **Trash-Abend:** ein Schalter auf der Empfehlungsseite (Adresse `?trash`). Statt guter Titel kommen
  bekannte, schwach bewertete (mindestens 1.000 Stimmen, Wertung 4 bis unter 6,5), sortiert danach, wie
  bekannt sie sind und wie gut sie zu den eigenen Lieblingstiteln passen; dazu die bekanntesten schwachen
  Filme allgemein.
- Server-Befehl `recs "Name" [trash]` zeigt die Liste einer Person mit Punkten und Quellen (zur Fehlersuche).

### 3.5 Gruppen

- Jede Person kann Gruppen anlegen und wird damit zur Ersteller/in.
- **Einladen:** Jedes Mitglied kann eine Einladung zu seinen Gruppen erstellen. Die Einladung ist
  einmal gültig, 7 Tage lang, und hat optional eine Notiz.
  - Wer noch kein Konto hat, legt beim Öffnen eines Gruppenlinks direkt ein Konto an und ist dann
    Mitglied der Gruppe.
  - Wer schon ein Konto hat, tritt der Gruppe einfach bei.
- Die Ersteller/in kann Mitglieder entfernen. Jede Person kann eine Gruppe verlassen.
- Innerhalb einer Gruppe sieht man Gesehenes, Bewertungen und Watchlist der anderen Mitglieder.
- **Profilseite eines Mitglieds:** Top 10, Reiter Gesehen / Watchlist / **Gemeinsam**, jeweils filterbar
  nach Filmen und Serien. „Gemeinsam“ zeigt die Titel, die beide gesehen haben, mit beiden Bewertungen
  und dem durchschnittlichen Unterschied, sortierbar nach größtem Unterschied, größter Einigkeit oder
  besten Titeln; dazu „Wollt ihr beide sehen“ (auf beiden Watchlists).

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
- **Filme & Serien / Filme / Serien** und ein **Genre** (eine Zeile zum Wischen). Bei „Serien“ fehlen
  Genres, die TMDB bei Serien nicht kennt (Horror, Romantik). Alle Filter bleiben auf dem Gerät gemerkt.
- Server-Befehl `gsugg "Gruppe" [movie|tv] [genre]` zeigt die Vorschläge einer Gruppe (zur Fehlersuche).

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

### 3.11b Startbild

- Beim ersten Öffnen pro Sitzung zeigt `web/src/app.html` das Logo in einer von fünf zufällig gewählten Animationen
  (Leinwand, Projektor, Vorhang, Wort für Wort, Ruhig; nie zweimal dieselbe hintereinander, gemerkt in
  `localStorage['wsww.splashLast']`); „WE“ endet in der Akzentfarbe, darunter der Lichtwurf. Das Ausblenden steuert
  das Skript per `requestAnimationFrame` (ein CSS-Übergang ließ Firefox am Ende kurz das volle Bild zeigen). Es steht schon vor dem App-Code und verschwindet, sobald
  die erste Seite bereit ist (mindestens ca. 1,5–1,9 s je nach Variante, Überblendung 0,8 s; die Startseite wartet auf ihre Daten, höchstens 2,5 s, und
  blendet dann als Ganzes ein; Sicherheitsnetz 3 s, ohne JavaScript nach 5 s). Antippen überspringt;
  bei `prefers-reduced-motion` nur eine kurze Einblendung.

### 3.11a Version

- Die Über-Seite zeigt Versionsnummer und Build-Datum und verlinkt auf `CHANGELOG.md`.
- Zählweise Hauptversion.Unterversion.Korrektur: große Umbauten 2.0.0 → 3.0.0, neue Funktionen 2.0.0 → 2.1.0,
  kleine Korrekturen 2.1.0 → 2.1.1. Die Nummer steht in `web/package.json`.

### 3.12 Admin-Bereich

- Nur für Konten mit Admin-Recht (vergeben per Server-Befehl `make-admin`).
- Zeigt Zahlen auf einen Blick, alle Personen und offene Einladungen.
- Ein Admin kann für eine Person einen neuen Anmeldelink erzeugen, eine Person entfernen
  (ihre Gruppen gehen an ein anderes Mitglied) und Einladungen zurückziehen.
- **Nutzung (anonym):** nur Summen über alle, ohne Namen. Gesehen/bewertet/Watchlist, neu eingetragene Titel
  und aktive Personen pro Woche (8 Wochen), meistgenutzte Bereiche und Listen (aus dem 5-Tage-Protokoll von
  PocketBase, das keine Person kennt), von den meisten gesehene Titel und Watchlist-Favoriten (erst ab zwei
  Personen) und Genres. Es gibt kein Klick-Tracking. Server-Befehl `stats` zeigt dasselbe.
- Das Protokoll selbst bleibt bei 5 Tagen. Jede Nacht (00:20) übernimmt ein Cronjob die abgeschlossenen Tage
  als Summen je Bereich und Liste in die Collection `usage_daily` (Tag, Schlüssel, Anzahl; über die API
  nicht lesbar). So reicht die Statistik beliebig weit zurück, ohne Rohdaten länger aufzubewahren.
- Suchbegriffe landen nicht im Protokoll: Suche und Filmreihen-Suche laufen per POST, und die App sendet als
  Referrer nur ihre Adresse.

### 3.13 Listen zum Stöbern

- Seite `/listen`, erreichbar über die Zeile „Listen zum Stöbern“ auf der Startseite und die leere Suche.
  Feste Auswahl, nach Bereichen:
  - **Top-Listen:** Top 200 Filme, Top 100 Serien, diese Woche angesagt (Filme, Serien), die bekanntesten
    Filme, Kult-Trash, deutsche Filme und Serien, K-Dramen
  - **Top 100 je Genre**, jeweils für Filme und Serien
  - **Studios:** Disney, Disney Animation, Pixar, Marvel Studios, Lucasfilm, DreamWorks, Illumination,
    Ghibli, A24, Blumhouse, Laika, Aardman
  - **Filmreihen** (TMDB-Collections) in Erscheinungsreihenfolge; jede andere Filmreihe lässt sich suchen
  - **Themen** (TMDB-Schlagwörter): Weihnachten, Superhelden, Zombies, Zeitreisen, Endzeit u. a.
  - **Serien nach Sender:** Netflix, HBO, Disney+, Apple TV+, Prime Video, AMC, FX
- Eine Liste lädt beim Scrollen nach. Top-Listen zeigen den Platz und nehmen nur Titel, die mindestens
  neun Monate draußen sind (frische Wertungen sind oft aufgebläht).
- **Jahrzehnte:** Alle Jahre, 2020er … 80er, Älter; mehrere gleichzeitig wählbar (Adresse `?jahre=1980,2010`).
  Aneinandergrenzende Jahrzehnte werden ein Zeitraum. Bei Lücken holt die App die Zeiträume getrennt und
  mischt sie nach der Sortierung der Liste; dann stimmt der Platz nur ungefähr. Für die 80er und älter
  halbiert sich die nötige Stimmenzahl. Nicht bei Filmreihen und „angesagt“.
- Studios, Sender und Themen lassen sich nach bekanntesten, besten oder neuesten sortieren.
  „Nur ungesehene“ blendet Gesehenes aus und lädt weiter, bis genug Titel da sind; oben steht, wie viele
  der Liste man schon gesehen hat. Genres mit „weniger davon“ wirken hier nicht.
- Die Auswahl steht in `pocketbase/pb_hooks/wsww_lists.js`. `lists-check` prüft alle Listen gegen TMDB,
  `lists-check <liste> [jahrzehnte]` eine einzelne.

## 4. Technik

### 4.1 Architektur

```
Handy/Laptop (Browser, PWA)
        │  HTTPS (App, API-Aufrufe, Echtzeit per SSE – alles unter einer Adresse)
        ▼
Tailscale Funnel  https://<name>.<tailnet>.ts.net  → nur der App-Port
        │
        ▼
Eigener Server (Docker)
  └─ PocketBase   (liefert die App aus pb_public aus; Datenbank, Anmeldung, Echtzeit, Hooks)
```

- **Oberfläche:** SvelteKit + TypeScript, als statische Seite gebaut (adapter-static) und als PWA
  installierbar. Zuerst für das Handy gestaltet.
- **Hosting der Oberfläche:** PocketBase liefert die gebaute App selbst aus (`pb_public`), unter
  derselben Adresse wie die API. Kein Cloudflare, kein CORS. Einspielen mit `scripts/deploy.sh`.
- **Backend:** PocketBase in Docker auf dem Laptop. Ein offizielles Image gibt es nicht; das Image wird
  nach der offiziellen Dockerfile-Vorlage gebaut, die Daten liegen in einem Volume `/pb/pb_data`.
- **Öffentlicher Zugang:** Tailscale Funnel (Gratis-Tarif). Öffentlich ist nur PocketBase,
  im Router ist kein Port offen. Der PocketBase-Adminbereich (`/_/`, Superuser-Anmeldung) antwortet über
  die öffentliche Adresse mit 404 und ist nur aus dem Heimnetz bzw. Tailnet erreichbar.
- **TMDB-Zugriff:** Über PocketBase-Hooks als Proxy. Der TMDB-Schlüssel bleibt auf dem Server, und
  Antworten werden 7 Tage zwischengespeichert (erlaubt sind bis zu 6 Monate).
- **Bewertungen von IMDb, Rotten Tomatoes, Metacritic:** OMDb (Gratis-Tarif, 1.000 Abfragen am Tag),
  ebenfalls über den Server und zwischengespeichert.

### 4.2 Datenmodell (PocketBase-Collections)

| Collection | Wichtige Felder |
|---|---|
| `users` (Auth) | `name`, `language` (`de`/`en`), `services` (TMDB-Provider-IDs), `genres` („mag ich“), `genres_less` („weniger davon“), `top_movie`, `top_tv` (Top 10), `admin`, `login_key_hash` (verborgen) |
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

### 4.5 Sicherheit

- **Anmeldung:** Einladungen und Anmeldeschlüssel sind 40 Zeichen lang und kryptografisch zufällig
  (rund 238 Bit). Gespeichert wird nur ihr SHA-256-Hash. In Links stehen sie im Fragment (`#key=`, `#token=`)
  und landen so nicht in Server-Logs. Ein neuer Schlüssel beendet alle alten Sitzungen.
- **Datenregeln:** Jede PocketBase-Regel verlangt eine Anmeldung. Bibliotheken sehen nur Personen, die eine
  Gruppe teilen; ändern darf sie nur die Person selbst. Einladungen, Stimmen und der TMDB-Zwischenspeicher
  sind über die API gar nicht lesbar. Konten lassen sich nicht selbst per API löschen.
- **Eigene Endpunkte** prüfen Anmeldung und Gruppenmitgliedschaft; Filter laufen nur mit Platzhaltern.
- **Missbrauchsgrenzen:** höchstens 6.000 Bibliothekseinträge und 20 offene Einladungen je Person. Titel,
  Poster und Jahr von Abstimmungsoptionen kommen vom Server, nicht aus der Anfrage. „Haben wir geschaut“
  ändern danach nur, wer es eingetragen oder die Abstimmung gestartet hat. Gruppen-Einladungen verfallen,
  wenn ihr Absender die Gruppe verlässt.
- **Zwischenspeichern:** `/_app/immutable/…` dauerhaft (`immutable`), alles andere `no-cache`, damit Updates sofort ankommen.
- **Header:** Content-Security-Policy (nur eigene Skripte, Bilder nur von TMDB), `Referrer-Policy: same-origin`,
  `frame-ancestors 'none'`. `robots.txt` sperrt Suchmaschinen aus.
- **Adminbereich:** nur aus dem Heimnetz bzw. Tailnet, in drei Ebenen (`pb_hooks/wsww_security.pb.js`):
  ein Router-Filter für `/_/` und die Superuser-Collection (auch über ihre interne ID `pbc_…` und in jeder
  Groß-/Kleinschreibung), Hooks direkt an Superuser-Anmeldung, Passwort-Reset und Einmalcodes, und die
  PocketBase-Einstellung `superuserIPs` (Heimnetz, Tailnet) für angemeldete Superuser-Anfragen.
- **Rate-Limits** nur für Anmeldungen (`*:auth`), `/api/wsww/login`, Einladung einlösen und prüfen. Hinter Funnel
  teilen sich alle eine IP, deshalb keine allgemeinen Limits. Server-Befehl `secure-admin` setzt beides.
- **Keine Geheimnisse in Adressen:** Einladungen werden per POST geprüft und eingelöst, Anmeldeschlüssel per POST
  getauscht; in Links stehen sie nur im Fragment (`#`), das nie an den Server geht.
- **Geheimnisse** (TMDB-, OMDb-Schlüssel, Serverzugang, Backup-Passphrase) liegen nur auf dem Server bzw.
  in nicht versionierten Dateien (`.env`, `scripts/deploy.env`, `backup.env`).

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

Danach: neu aufgebaute Empfehlungen (eigener Maßstab, Qualität, Filmreihen bündeln), Genres in drei
Stufen, Trash-Abend, Gemeinsam-Reiter auf Profilen, Listen zum Stöbern mit Jahrzehnten, umdrehbare
Wischkarten, Gesehen-Knopf auf Postern, Zurück-Taste mit Scrollposition, Filter für Gruppen-Vorschläge.
