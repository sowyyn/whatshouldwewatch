# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

SvelteKit + TypeScript, statisch gebaut (adapter-static), als PWA installierbar, ausgeliefert von PocketBase selbst.
Backend: PocketBase (Docker) auf einem privaten Linux-Laptop, öffentlich über Tailscale Funnel.
Film- und Seriendaten: TMDB-API. Details: `docs/spec.md`.

## Users

Ein kleiner Freundes- und Familienkreis (ca. 2–20 Personen), der regelmäßig zusammen Filme und Serien schaut.
Wer sie nutzt, wann und wofür:

- **Abends auf dem Sofa**, kurz vorm Schauen, oft im abgedunkelten Raum, jede Person mit ihrem Handy:
  „Was schauen wir jetzt?“ – vorschlagen, abstimmen, loslegen.
- **Gemeinsam vor Laptop oder Fernseher**: die Auswahl auf einem größeren Bildschirm ansehen und besprechen.
- Für sich allein: Gesehenes eintragen und bewerten, die Watchlist pflegen, sich Empfehlungen holen.

Alle Nutzer kennen sich persönlich. Es gibt keine anonyme Öffentlichkeit.

## Product Purpose

Die App beendet das endlose „Keine Ahnung, was willst du schauen?“. Jede Person führt eine eigene Bibliothek
(gesehen mit Bewertung 1–10, Watchlist, kein Interesse) und bekommt daraus Empfehlungen. In Gruppen
schlägt die App Titel vor, zeigt, wer was schon gesehen hat und wie es ihm gefiel, und führt eine kurze
Abstimmung (👍/🤷/👎) bis zu einem Gewinner.

Erfolg heißt: Die Gruppe hat sich schnell und ohne Streit geeinigt, und die Bibliotheken wachsen nebenbei mit.

## Positioning

Andere Apps sind entweder persönliche Tagebücher (Letterboxd, Trakt) oder Swipe-Spiele ohne Gedächtnis.
Diese App verbindet beides: Die persönliche Geschichte jeder Person, also was sie gesehen hat und wie sie es fand,
fließt direkt in die Gruppenentscheidung ein. Beispiel: „2 von 5 haben ihn gesehen – Lisa ★★★★½“.
Außerdem ist die App privat, nur mit Einladung nutzbar und gehört dem Freundeskreis selbst.

## Operating Context

- Hauptsächlich auf dem Handy, abends, bei wenig Licht; außerdem auf Laptop- und Fernseher-Bildschirmen.
- Mehrere Personen nutzen die App gleichzeitig im selben Raum. Die Abstimmung kann aber auch zeitversetzt laufen,
  mit einer Frist von standardmäßig 3 Tagen.
- Zugang per persönlichem Link, ohne Passwort und ohne E-Mail. Neue Personen kommen nur über eine Einladung herein.
- Inhalte: Poster, Titel, Beschreibungen und Angaben zu Streamingdiensten (Region DE) von TMDB, auf Deutsch oder Englisch.

## Capabilities and Constraints

- Version 1 umfasst: Anmeldung per Einladung, Suche und Detailseite, Bibliothek, Schnell-Nachtragen per Wischen,
  persönliche Empfehlungen, Streamingdienste, Gruppen, Gruppen-Vorschläge, Abstimmung, „Haben wir geschaut“.
- Seitdem dazugekommen: Top 10, IMDb-/Rotten-Tomatoes-Werte, Admin-Bereich, Trash-Abend, Listen zum Stöbern,
  Profilvergleich „Gemeinsam“, Genres in drei Stufen.
- Oberfläche auf Deutsch und Englisch umschaltbar; Deutsch zuerst.
- Bewertung: 1–10 Punkte, dargestellt als 5 Sterne mit halben Sternen.
- Nicht-kommerziell. TMDB-Quellenangabe ist Pflicht (Logo kleiner als das eigene Logo, plus Hinweistext).
- Später, nicht in Version 1: Passwort- bzw. E-Mail-Login, CSV-Import, Benachrichtigungen,
  Profilbilder, folgengenaues Abhaken bei Serien.
- Begriffe: Titel, Bibliothek, Watchlist, Gruppe, Einladung, Anmeldelink, Abstimmung (siehe `docs/spec.md`).

## Brand Commitments

- Name: **What Should We Watch?** (Arbeitsname, gleich dem Repo).
- Tonfall: **locker und verspielt**. Die App duzt, spricht in kurzen Sätzen und zwinkert ab und zu,
  z. B. „Schon wieder Fast & Furious?“. Die Witze dürfen nie verhindern, dass eine Aktion klar ist.
- Bewertungen: In Fließtext und Sätzen klingt „9 von 10“ oder „eine 9“ natürlicher. Die Kurzform „9/10“
  ist erlaubt, wo es knapp sein muss (Listen, Badges, Metazeilen), aber nicht überall.
- Ein Logo oder andere Markenzeichen gibt es noch nicht.
- **Visuelle Vorgabe (vom Nutzer festgelegt):** eine App im **Stil von Netflix**. Das ist eine Stilrichtung,
  keine Kopie: Name, Logo und Markenzeichen von Netflix werden nicht übernommen.

## Evidence on Hand

Keine. Es gibt keine eigenen Bilder, kein Logo und keine Nutzerstimmen. Film- und Serienbilder kommen
ausschließlich von TMDB. Es dürfen keine Zitate, Nutzerzahlen oder Bewertungen erfunden werden.

## Product Principles

1. **Schnell zur Einigung.** Jeder Schritt in der Gruppe führt sichtbar auf einen Gewinner zu. Im besten Fall
   dauert das von der Idee bis zum Film unter zwei Minuten.
2. **Die eigene Geschichte zählt.** Was jemand gesehen und bewertet hat, ist überall dort sichtbar,
   wo es die Entscheidung erleichtert.
3. **Fair und transparent.** Abstimmung und Losentscheid sind nachvollziehbar. Niemand wird überstimmt,
   ohne es zu sehen.
4. **Mitmachen ohne Hürde.** Ein Link genügt: kein Passwort, keine Installation, kein Formular.
5. **Gemütlich statt grell.** Die App passt zu einem Abend auf dem Sofa und blendet nicht.

## Accessibility & Inclusion

Keine besonderen Anforderungen bekannt. Es gelten die üblichen Standards: ausreichende Kontraste (WCAG AA),
große Tippflächen, Unterstützung größerer Systemschrift, bedienbar per Tastatur am Laptop,
und Bedeutung wird nicht allein über Farbe vermittelt (z. B. bei 👍/🤷/👎).
