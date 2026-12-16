# Änderungen

Die Version steht in `web/package.json` und wird in der App auf der Über-Seite angezeigt.

**So wird gezählt** (Hauptversion.Unterversion.Korrektur):

- **Große Änderung** (neuer Bereich, Umbau, spürbar andere App): `2.0.0` → `3.0.0`
- **Neue Funktion oder sichtbare Verbesserung**: `2.0.0` → `2.1.0`
- **Kleine Korrektur** (Fehler behoben, Text, Feinschliff): `2.1.0` → `2.1.1`

## 2.6.0 – 16. Dezember 2026

**Neu**

- **Neues App-Symbol „Samt-W“:** helles W auf Samt, darunter der Lichtkegel des Kinos. Für den Startbildschirm
  jetzt auch als PNG in allen üblichen Größen (Android, iPhone). Klein auch oben in der App neben dem Titel, dort in
  der gewählten Akzentfarbe.
- **Hintergründe passen zur Akzentfarbe:** Jede Akzentfarbe bringt ihre eigene Saal-Familie mit (Hintergrund,
  Flächen, Linien, Grautöne), z. B. dunkles Petrol bei Türkis oder tiefes Violett bei Lila. Gleiche Helligkeit und
  Kontraste wie der Samt-Saal; bei Bernstein bleibt alles wie bisher.

## 2.5.3 – 16. Dezember 2026

**Behoben**

- Akzentfarbe: Die große „Leinwand“ oben (Startseite, Titelseite, Abstimmung, Willkommen) blieb orange-braun.
  Ihr Verlauf wird jetzt aus der gewählten Farbe gemischt (`--stage-top/-mid/-low` in global.css).

## 2.5.2 – 16. Dezember 2026

**Verbessert**

- Das Startbild bleibt länger stehen (je nach Variante etwa 1,5–1,9 Sekunden), damit man den Titel in Ruhe lesen
  kann, und blendet langsamer in die Startseite über (0,8 statt 0,55 Sekunden).

## 2.5.1 – 16. Dezember 2026

**Behoben**

- Updates kommen sofort an: Die Startdatei und die Seiten der App werden jetzt bei jedem Öffnen neu geprüft
  (`Cache-Control: no-cache`); vorher konnte ein Browser nach einem Update noch eine Weile die alte App zeigen.
  Programmdateien mit Hash im Namen werden dauerhaft zwischengespeichert.

## 2.5.0 – 16. Dezember 2026

**Neu**

- **Fünf Startanimationen, bei jedem App-Start eine zufällige** (nie zweimal dieselbe hintereinander): Leinwand,
  Projektor (sanftes Anlaufen, ohne harte Blitze), Vorhang, Wort für Wort und Ruhig. Mit „Bewegung reduzieren“
  immer die ruhige.

**Behoben**

- Das Startbild blitzte nach dem Ausblenden noch einmal kurz voll auf (Firefox, im Handy-Video Bild für Bild
  nachvollzogen). Das Ausblenden läuft jetzt Bild für Bild im Skript statt als CSS-Übergang, und die Notbremse-
  Animation ist dabei abgeschaltet.

## 2.4.0 – 16. Dezember 2026

**Neu**

- **Akzentfarbe wählbar** (Profil → Akzentfarbe): Bernstein, Lila, Rosé, Türkis, Grün oder Blau. Gilt sofort, für
  Knöpfe, Auswahl, Sterne, Lichtschein und Startbild, und wird am Konto gespeichert (auf allen Geräten gleich).

**Behoben**

- Kein kurzes Aufblitzen des Schriftzugs mehr nach dem Startbild: Es wartet auf die Schriften und hält seine
  Animation beim Ausblenden im Endzustand fest.

## 2.3.1 – 16. Dezember 2026

**Verbessert**

- Kein Flackern mehr nach dem Startbild: Die Startseite wartet auf ihre Daten (höchstens 2,5 s) und erscheint dann
  in einem Zug, statt Empfehlungen, Listen und Abstimmungen nacheinander hereinspringen zu lassen. Das Startbild
  blendet weicher in die fertige Seite über.

## 2.3.0 – 16. Dezember 2026

**Neu**

- **Startbild „Licht aus, Leinwand an“:** Beim Öffnen der App öffnet sich das Logo wie eine Kinoleinwand aus einer
  Lichtlinie, „WE“ leuchtet bernsteinfarben auf, darunter der Lichtschein. Einmal pro App-Start, höchstens etwa eine
  Sekunde, überbrückt nur die Ladezeit; Antippen überspringt es. Mit „Bewegung reduzieren“ nur eine kurze Einblendung.

## 2.2.2 – 16. Dezember 2026

**Sicherheit**

- Die Sperre des Adminbereichs ließ sich umgehen: Über die interne ID der Superuser-Sammlung oder eine andere
  Groß-/Kleinschreibung war die Superuser-Anmeldung von außen erreichbar (Passwort raten möglich, Zugriff gab es
  keinen). Jetzt in drei Ebenen gesperrt und von außen getestet.
- Rate-Limits für Anmeldung und Einladungen eingeschaltet.
- Einladungen werden per POST geprüft: das Einladungs-Token landet nicht mehr im Server-Protokoll.

## 2.2.1 – 15. Dezember 2026

**Behoben**

- Seit dem Sicherheits-Update (2.0.0, ca. 19:45 Uhr) schlug jeder neue Bibliothekseintrag fehl („Etwas ist schiefgelaufen“),
  auch beim Wischen und beim Gesehen-Knopf. Ursache war ein Programmierfehler in der neuen Höchstgrenze für Einträge.

## 2.2.0 – 15. Dezember 2026

**Verbessert**

- Die Nutzungsstatistik reicht jetzt beliebig weit zurück: Jede Nacht wird der abgeschlossene Tag als anonyme
  Summe je Bereich und Liste gesichert, bevor das 5-Tage-Protokoll ihn löscht. Die Tage seit dem 10. Dezember
  sind nachgetragen.

## 2.1.0 – 15. Dezember 2026

**Neu**

- **Nutzungsstatistik im Admin-Bereich**, anonym und nur mit Summen: Einträge und aktive Personen pro Woche,
  meistgenutzte Bereiche und Listen, beliebteste Titel und Genres. Kein Klick-Tracking, nichts Neues gespeichert.

**Datenschutz**

- Suchbegriffe landen nicht mehr im Server-Protokoll (Suche per POST, Referrer nur noch als Adresse der App).
- Die Über-Seite erklärt, was gespeichert wird und was nicht.

## 2.0.0 – 15. Dezember 2026

Die große Ausbaustufe nach dem ersten Testen mit Freunden.

**Neu**

- **Listen zum Stöbern:** Top 100 je Genre, Studios, Filmreihen, Themen und Sender, filterbar nach mehreren Jahrzehnten.
- **Für heute Abend:** Empfehlungen und die eigene Watchlist im Wechsel.
- **Trash-Abend:** bekannte, schwach bewertete Filme passend zum eigenen Geschmack.
- Empfehlungen und Gruppen-Vorschläge lassen sich nach **Filmen/Serien und Genre** filtern.
- **Gemeinsam:** Profile vergleichen, wer was wie bewertet hat und was beide sehen wollen.
- **Top 10** Filme und Serien pro Person, auf dem Profil und in den Empfehlungen.
- **Genres in drei Stufen:** mag ich, neutral, weniger davon.
- Wischkarten lassen sich **umdrehen** und zeigen dann die Beschreibung, dazu die TMDB-Wertung auf jeder Karte.
- **Gesehen-Knopf** direkt auf den Postern; die **Zurück-Taste** führt wieder an die alte Stelle.
- IMDb-, Rotten-Tomatoes- und Metacritic-Werte, Staffelauswahl bei Serien, Admin-Bereich.

**Verbessert**

- Empfehlungen neu aufgebaut: eigener Bewertungsmaßstab pro Person, Qualität mit Stimmen-Ausgleich, Filmreihen gebündelt.
- Talkshows, Nachrichten, Reality und Soaps fliegen aus Vorschlägen und Wischstapel.
- Der Wischstapel bleibt nicht mehr leer, wenn man schon sehr viel eingetragen hat.

**Sicherheit**

- Adminbereich von außen gesperrt, Sicherheits-Header, Missbrauchsgrenzen, Prüfungen bei Abstimmungen und Einladungen.

## 1.0.0 – 8. Dezember 2026

Erste Version: Anmeldung per Einladung, Suche und Detailseite, Bibliothek mit Bewertungen, Schnell-Nachtragen per Wischen,
persönliche Empfehlungen, Streamingdienste, Gruppen mit Vorschlägen, Abstimmung und „Haben wir geschaut“.
