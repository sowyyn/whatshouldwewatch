# What Should We Watch? – Spezifikation

Stand: 2026-12-08 · Status: abgestimmt, Version 1 (MVP)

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
| **Abstimmung** | Eine Auswahl von 5–10 Titeln, über die eine Gruppe mit 👍 / 🤷 / 👎 abstimmt. |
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
- Ist der Link verloren, erzeugt der Admin (Projektinhaber) im PocketBase-Adminbereich einen neuen.
  Der alte wird damit ungültig.
- Anzeige anderer Personen: Anzeigename plus farbiges Kürzel aus den Initialen.
- Profil-Einstellungen: Anzeigename, Sprache (Deutsch/Englisch), eigene Streamingdienste.

**Sicherheitsannahme:** Der Anmeldelink ist das Geheimnis. Wer ihn hat, ist diese Person.
Das ist für den Testbetrieb ohne sensible Daten bewusst so gewählt. Ein Passwort- oder E-Mail-Login
lässt sich später nachrüsten, ohne dass Daten verloren gehen.

### 3.2 Titel suchen und ansehen

- Suche über TMDB nach Filmen und Serien, in der eingestellten Sprache.
- Die Detailseite zeigt Poster, Titel, Jahr, Beschreibung, Genres, TMDB-Bewertung und
  **wo der Titel in Deutschland läuft** (Streaming, Leihen, Kaufen).
- Auf der Detailseite stehen der eigene Status und die eigene Bewertung. In Gruppen-Kontexten
  sieht man zusätzlich die Mitglieder, die den Titel gesehen haben, mit ihrer Bewertung.

### 3.3 Persönliche Bibliothek

- Drei Status pro Titel: **gesehen**, **watchlist**, **kein Interesse**.
- Bei `gesehen`: Bewertung 1–10 (Pflicht), Datum (optional), bei Serien optional die Staffel,
  bis zu der man gekommen ist.
- Wird ein Titel mehrmals gesehen, zählt die App das nicht extra; eine neue Bewertung
  überschreibt die alte.
- Ansichten: Gesehen (sortierbar nach Bewertung bzw. Datum), Watchlist, Kein Interesse.
- **Schnell nachtragen:** Man wischt durch eine Liste bekannter bzw. populärer Titel und tippt
  „gesehen“ (dann Bewertung), „will ich sehen“, „kein Interesse“ oder „überspringen“.

### 3.4 Persönliche Empfehlungen

- Grundlage: die eigenen gut bewerteten Titel (z. B. ab 7 Punkten). Für diese holt die App die
  TMDB-Empfehlungen und führt sie zusammen.
- Titel, die man schon gesehen, auf der Watchlist oder als `kein Interesse` markiert hat,
  werden ausgeblendet.
- Titel, die von mehreren gut bewerteten Titeln empfohlen werden, stehen weiter oben.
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
2. **Empfehlungen** auf Basis der guten Bewertungen der Gruppenmitglieder.
3. **Freie Suche**: Jedes Mitglied kann einen Titel direkt vorschlagen.

Sortierung (Grundidee, Feinschliff bei der Umsetzung):

- Viele Watchlist-Treffer bzw. Empfehlungen ⇒ weiter oben.
- Viele Mitglieder haben ihn schon gesehen ⇒ weiter unten.
- `kein Interesse` bei einem Mitglied ⇒ deutlich weiter unten bzw. markiert.

Bei jedem Titel steht, wer ihn schon gesehen hat und mit welcher Bewertung, z. B.
„2 von 5 haben ihn gesehen – Lisa ★★★★½, Tom ★★★“.

Filter:

- „nur ungesehen“: Titel, die noch niemand aus der Gruppe gesehen hat.
- „nur bei unseren Diensten“: verfügbar bei mindestens einem Dienst eines Mitglieds
  (Summe der Dienste).

### 3.7 Abstimmung

- Ein Mitglied startet eine Abstimmung und wählt dafür 5–10 Titel aus den Vorschlägen
  bzw. der Suche aus.
- Optionen beim Start: Frist (Standard 3 Tage), Veto an oder aus (Standard: aus).
- Jede Person vergibt pro Titel 👍 (2 Punkte), 🤷 (1 Punkt) oder 👎 (0 Punkte).
  Ist das Veto an, scheidet ein Titel mit mindestens einem 👎 aus.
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
  „Bewertung offen“. Das ist die einzige Ausnahme von der Pflicht-Bewertung.

### 3.9 Sprache

- Die Oberfläche lässt sich zwischen Deutsch und Englisch umschalten. Alle Texte stehen in
  Übersetzungsdateien, Deutsch wird zuerst geschrieben.
- Titel und Beschreibungen kommen von TMDB in der gewählten Sprache. Fehlt eine Übersetzung,
  zeigt die App die Originalfassung bzw. die englische Fassung.

### 3.10 Über-Seite

- Pflichtangaben laut TMDB-Nutzungsbedingungen: TMDB-Logo (kleiner als das eigene Logo) und der
  Hinweis „This product uses the TMDB API but is not endorsed or certified by TMDB.“
- Quellenangabe für die Streaming-Angaben (JustWatch), falls TMDB das verlangt.

## 4. Technik

### 4.1 Architektur

```
Handy/Laptop (Browser, PWA)
        │  HTTPS
        ▼
Cloudflare Pages ── liefert die SvelteKit-App (statisch) aus
        │
        │  HTTPS (API-Aufrufe + Echtzeit per SSE)
        ▼
Tailscale Funnel  https://<laptop>.<tailnet>.ts.net
        │
        ▼
Linux-Laptop (Docker)
  ├─ PocketBase   (Datenbank, Anmeldung, Echtzeit, eigene Hooks)
  └─ andere Dienste (unverändert, nicht öffentlich)
```

- **Oberfläche:** SvelteKit + TypeScript, als statische Seite gebaut (adapter-static) und als PWA
  installierbar. Zuerst für das Handy gestaltet.
- **Hosting der Oberfläche:** Cloudflare Pages (Gratis-Tarif), Deploy aus GitHub.
- **Backend:** PocketBase in Docker auf dem Laptop. Ein offizielles Image gibt es nicht; das Image wird
  nach der offiziellen Dockerfile-Vorlage gebaut, die Daten liegen in einem Volume `/pb/pb_data`.
- **Öffentlicher Zugang:** Tailscale Funnel (Gratis-Tarif, Beta, Ports 443/8443/10000).
  Später ist ein Wechsel auf Cloudflare Tunnel mit eigener Domain möglich; dafür muss sich in der
  App nur die API-Adresse ändern.
- **TMDB-Zugriff:** Über PocketBase-Hooks als Proxy. Der TMDB-Schlüssel bleibt auf dem Server, und
  Antworten können zwischengespeichert werden (maximal 6 Monate laut Nutzungsbedingungen).

### 4.2 Datenmodell (PocketBase-Collections, Entwurf)

| Collection | Wichtige Felder |
|---|---|
| `users` (Auth) | `name`, `language` (`de`/`en`), `services` (Liste von TMDB-Provider-IDs), `login_key_hash` |
| `titles` (Cache) | `tmdb_id`, `media_type` (`movie`/`tv`), `data_de`, `data_en` (JSON), `providers_de` (JSON), `fetched_at` |
| `library` | `user`, `tmdb_id`, `media_type`, `status` (`seen`/`watchlist`/`not_interested`), `rating` (1–10, optional), `seen_on` (optional), `season` (optional) – eindeutig pro (`user`, `tmdb_id`, `media_type`) |
| `groups` | `name`, `owner` |
| `memberships` | `group`, `user` – eindeutig pro Paar |
| `invites` | `token_hash`, `group` (optional), `created_by`, `note`, `expires_at`, `used_by`, `used_at` |
| `group_suggestions` | `group`, `tmdb_id`, `media_type`, `suggested_by` |
| `polls` | `group`, `created_by`, `deadline`, `veto`, `status` (`open`/`closed`), `winner` (optional), `tie_broken` |
| `poll_options` | `poll`, `tmdb_id`, `media_type` |
| `votes` | `poll_option`, `user`, `value` (0/1/2) – eindeutig pro (`poll_option`, `user`) |
| `watch_events` | `group`, `poll` (optional), `tmdb_id`, `media_type`, `attendees` (Liste), `watched_on` |

**Zugriffsregeln (Grundsatz):**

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
- Der Admin kann im Adminbereich einen neuen Schlüssel erzeugen; der alte wird damit ungültig.
- Falls PocketBase das E-Mail-Feld bei Auth-Collections verlangt, vergibt die App intern eine
  Platzhalter-Adresse. Für die Nutzer ist das unsichtbar.

### 4.4 Betrieb

- Der Laptop läuft dauerhaft und darf beim Zuklappen nicht in den Ruhemodus gehen.
- **Backup:** nächtlich automatisiert. Dazu gehören ein Snapshot von `pb_data` (PocketBase-eigenes
  Backup oder `sqlite3 .backup`) und eine Kopie an einen zweiten Ort (Cloud oder externe Platte),
  mit begrenzter Aufbewahrung, z. B. 14 Tage.
- Updates von PocketBase erfolgen manuell, durch Austausch des Images.

## 5. Bewusst nicht in Version 1

- Passwort- oder E-Mail-Login, „Passwort vergessen“
- CSV-Import (IMDb, Letterboxd)
- IMDb-Bewertung über OMDb (Gratis-Tarif mit 1.000 Abfragen am Tag)
- Push- oder E-Mail-Benachrichtigungen
- Profilbilder
- Folgengenaues Abhaken bei Serien
- Eigene Domain bzw. Cloudflare Tunnel
- Zählen, wie oft man einen Titel gesehen hat

## 6. Noch zu prüfen bei der Umsetzung

- [ ] Die TMDB-Angaben zu Streamingdiensten (`/movie/{id}/watch/providers`, `/tv/{id}/watch/providers`)
      für die Region DE funktionieren mit einem echten Aufruf, und die Pflicht zur JustWatch-Quellenangabe ist geklärt.
- [ ] Ob PocketBase Auth-Collections ohne E-Mail erlaubt oder eine Platzhalter-Adresse nötig ist.
- [ ] Tailscale Funnel läuft auf dem Laptop (Host oder Container) und hält den PocketBase-Echtzeitverkehr (SSE) stabil aus.
- [ ] CORS zwischen Cloudflare Pages und PocketBase ist korrekt eingestellt.

## 7. Umsetzungsreihenfolge (Arbeitspakete)

Jedes Paket ist ein GitHub-Issue und liefert einen Durchstich, der durch alle Schichten bis zur
sichtbaren Funktion reicht.

1. **Projektgerüst:** SvelteKit + TypeScript + PWA + i18n (de/en), PocketBase lokal per Docker, Deploy auf Cloudflare Pages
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
