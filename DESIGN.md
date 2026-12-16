---
name: What Should We Watch?
description: Private Film- und Serien-App für den Freundeskreis – ein warm-dunkler Kinosaal, in dem nur die Leinwand leuchtet.
colors:
  ground: "#140A0E"
  velvet: "#2E1119"
  velvet-line: "#4A1E2A"
  screen: "#F4EFE8"
  mute: "#BFADA6"
  faint: "#8F7B74"
  amber: "#F0A64A"
  amber-hover: "#F6B866"
  amber-ink: "#2A1606"
typography:
  display:
    fontFamily: "Big Shoulders Display, system-ui, sans-serif"
    fontSize: "clamp(46px, 13vw, 92px)"
    fontWeight: 800
    lineHeight: 0.88
    letterSpacing: "0.005em"
  headline:
    fontFamily: "Big Shoulders Display, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.01em"
  title:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.2
rounded:
  focus: "4px"
  poster: "6px"
  surface: "10px"
  pill: "24px"
  full: "50%"
spacing:
  gutter: "20px"
  gutter-laptop: "44px"
  gutter-tv: "72px"
  shelf-gap: "12px"
  stack: "10px"
  section: "30px"
components:
  button-primary:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.amber-ink}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.amber-hover}"
  button-primary-pressed:
    backgroundColor: "{colors.velvet}"
    textColor: "{colors.amber}"
  button-ghost:
    backgroundColor: "rgba(244, 239, 232, 0.12)"
    textColor: "{colors.screen}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-compact:
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "40px"
  icon-button:
    textColor: "{colors.mute}"
    rounded: "{rounded.full}"
    size: "44px"
  icon-button-hover:
    backgroundColor: "{colors.velvet}"
    textColor: "{colors.screen}"
  notice-card:
    backgroundColor: "{colors.velvet}"
    textColor: "{colors.screen}"
    rounded: "{rounded.surface}"
    padding: "14px 16px"
  poster:
    rounded: "{rounded.poster}"
    width: "118px"
  nav-link-active:
    backgroundColor: "{colors.velvet}"
    textColor: "{colors.screen}"
    rounded: "20px"
    padding: "10px 14px"
  tab-bar-item:
    textColor: "{colors.faint}"
    typography: "{typography.label}"
  tab-bar-item-active:
    textColor: "{colors.amber}"
---

# Design System: What Should We Watch?

## Overview

**Creative North Star: "Der Saal beim Licht-aus"**

Die App ist der Moment, in dem im Kino das Licht ausgeht. Der Raum ist warm-dunkel, samtrot-schwarz statt neutralem Streaming-Schwarz, und nur die Leinwand leuchtet. Alles andere – Reihen, Hinweise, Navigation – sitzt im Saal und wird von der Leinwand beleuchtet, nicht von eigenen Effekten. Die Stilrichtung „wie ein Streamingdienst“ (Poster-Reihen, großes Empfehlungsbild, Pillen-Knöpfe) bleibt erkennbar, ohne Rot-auf-Schwarz und ohne fremde Markenzeichen.

Die Dichte ist die einer Streaming-Startseite: horizontale Poster-Regale, große Display-Überschriften in schmalen Versalien, kompakte Systemschrift für alles Bedienbare. Gemacht für abends, wenig Licht, Handy zuerst; dieselbe Struktur skaliert auf Laptop und Fernseher, indem Rand, Posterbreite und Display-Größe wachsen.

Licht ist das eine Gestaltungsmittel mit Bedeutung: Bernstein-Gang-Licht markiert die Hauptaktion, die Auswahl und alles, was auf die Person wartet. Die Leinwand wirft einen weichen Bernstein-Schein auf die Inhalte darunter, und Reihen außerhalb des Blickfelds sind gedimmt, bis man sie erreicht.

**Key Characteristics:**
- Warm-dunkler Grund (Samt statt Grau), Text in Leinwandweiß, ein einziger Akzent: Bernstein.
- Big Shoulders Display, fett, Versalien, schmal – nur für Titel und Reihenüberschriften.
- Systemschrift für UI-Text, Meta und Bedienung.
- Poster 2:3 mit kleinem Radius, Pillen-Knöpfe, Linien in Samtton.
- Signatur: Leinwand-Lichtwurf und gedimmte Reihen, die beim Erreichen aufhellen.

## Colors

Eine Kinosaal-Palette: samtige Rot-Schwarz-Töne als Raum, warmes Weiß als Leinwand, Bernstein als Gang-Licht.

### Primary
- **Gang-Licht Bernstein** (amber): Hauptknopf („Auf die Watchlist“, „Abstimmen“), aktiver Tab, Icons in Hinweisen, Sterne, offene Bewertungen, hervorgehobene Wörter in Begründungen, Fokusring, Textauswahl, Caret, Benachrichtigungspunkt. Der Lichtwurf der Leinwand ist dieselbe Farbe in geringer Deckkraft.
- **Gang-Licht hell** (amber-hover): nur Hover des Bernstein-Knopfs.
- **Bernstein-Tinte** (amber-ink): Text und Icons auf Bernstein-Flächen (Knopf, Avatar, Auswahl).

### Neutral
- **Saal** (ground): Seitengrund, Kopfzeilen-Verlauf, Scrollbar-Spur, `theme-color`.
- **Samt** (velvet): Flächen (Hinweis-Karten, aktiver Navigationspunkt, Hover von Icon-Knöpfen, gedrückter Watchlist-Knopf), Trennlinie der Tab-Leiste.
- **Samtkante** (velvet-line): 1px-Rahmen von Karten, Scrollbar-Griff.
- **Leinwandweiß** (screen): Haupttext, Überschriften.
- **Gedämpft** (mute): Meta-Zeilen, Untertitel, sekundäre Links und Icons (ca. 8:1 auf Saal).
- **Leise** (faint): Zähler, Trennpunkte, inaktive Tabs, leere Sterne, Fußzeile. Nur für Nebensachen; nicht für Fließtext.

### Named Rules
**Die Saal-Familie folgt der Akzentfarbe.** Samt (Bernstein-Standard) ist eine von sechs Saal-Familien; jede Akzentfarbe bringt Hintergrund, Flächen, Linien und Grautöne im eigenen Farbton mit (gleiche Helligkeit und Kontraste, `web/src/lib/accent.ts`). Feste Farbwerte für Saal-Töne sind deshalb tabu: immer `var(--ground)`, `rgb(var(--ground-rgb) / x)`, `var(--velvet)` usw.

**Die Gang-Licht-Regel.** Bernstein ist die Standard-Akzentfarbe; jede Person kann im Profil eine andere wählen (Lila, Rosé, Türkis, Grün, Blau – nie Rot), dann ersetzt diese das Bernstein überall. Es gibt immer genau eine Akzentfarbe und bedeutet immer „hier handeln“ oder „das gehört dir“. Nie dekorativ, nie für Flächen größer als ein Knopf (Ausnahme: der Lichtwurf mit ≤ 22 % Deckkraft).

**Die Samt-statt-Grau-Regel.** Linien, Flächen und Hover-Hintergründe kommen aus der Samt-Familie. Kein neutrales Grau, kein reines Schwarz.

## Typography

**Display Font:** Big Shoulders Display (selbst gehostet, variable woff2, latin + latin-ext, `font-display: swap`; Fallback system-ui)
**Body Font:** Systemschrift (system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue)

**Character:** Schmale, fette Versalien wie auf einem Kinoplakat oder einer Saal-Anzeigetafel, gepaart mit unauffälliger Systemschrift, die das Bedienen leise hält.

### Hierarchy
- **Display** (800, clamp(46px, 13vw, 92px), 0.88; ab 1600px 110px): Titel der Empfehlung auf der Leinwand. Versalien, `text-wrap: balance`.
- **Headline** (800, 26px, ab 900px 30px, 1.0): Reihenüberschriften („Deine Watchlist“). Versalien.
- **Marke** (800, 21px, ab 900px 24px): App-Name in der Kopfzeile, Display-Schrift in Versalien, ein Wort in Bernstein.
- **Poster-Titel** (800, 19px, ab 900px 24px, 0.92): Titel-Overlay im Poster, Display-Schrift in Versalien, Weiß.
- **Title** (600, 14px, 1.25): Titelname unter dem Poster, max. 2 Zeilen. Hinweis-Überschriften in 650.
- **Body** (400, 16px, 1.45; ab 1600px 18px): Grundtext. Meta 14px, Begründung 15px, Untertitel 13px.
- **Label** (600, 11px): Tab-Leisten-Beschriftung.

Knopftext: 650, 15px (kompakt 14px). Zahlen in Zählern und Bewertungen mit `tabular-nums`.

### Named Rules
**Die Plakat-Regel.** Big Shoulders erscheint nur in Versalien und nur bei 800 – für Titel, Reihenüberschriften, Marke und Poster-Overlay. Alles, was man liest oder bedient, ist Systemschrift.

**Die Keine-Kicker-Regel.** Über Überschriften steht nichts: keine Dachzeilen, keine Eyebrows. Kontext gehört in die Meta-Zeile darunter.

## Layout

Eine Spalte, Handy zuerst. Seitlicher Rand über `gutter`: 20px, ab 900px 44px, ab 1600px 72px. Abschnitte (Reihen, Hinweise) beginnen mit 30px Abstand; Reihenkopf 12px über dem Regal.

- **Regale:** horizontal scrollend mit `scroll-snap` (start), 12px Abstand, Scrollbar verborgen, Innenabstand gleich dem Rand. Posterbreite 118px, ab 900px 196px, ab 1600px 220px.
- **Kopfzeile:** sticky, Grund verläuft nach unten ins Transparente. Unter 900px: Marke links, Suche und Avatar rechts; Hauptnavigation als feste Tab-Leiste unten (body erhält 76px + Safe-Area Abstand). Ab 900px: Tab-Leiste verschwindet, Navigation als Pillen-Links in der Kopfzeile.
- **Leinwand:** volle Breite minus Rand, mindestens 400px hoch, ab 900px min(50vh, 460px); Inhalt unten links, ab 900px max. 760px breit mit 36px/40px Innenabstand.
- **Hinweise:** gestapelt mit 10px Abstand, ab 900px zweispaltig.
- Safe-Area-Insets oben und unten werden berücksichtigt (`viewport-fit=cover`).

## Elevation & Depth

Tiefe entsteht durch Licht, nicht durch Kartenschatten. Der Saal ist flach; Flächen heben sich tonal ab (Samt auf Saal, Samtkante als Rahmen). Schatten gibt es an genau zwei Stellen: unter der Leinwand (Lichtwurf) und weich unter Postern.

### Shadow Vocabulary
- **Leinwand-Lichtwurf** (`box-shadow: 0 46px 60px -44px rgba(240,166,74,.55), 0 12px 30px -12px rgba(0,0,0,.6)`, dazu ein radialer Verlauf `radial-gradient(70% 70% at 50% 0%, rgba(240,166,74,.22), rgba(240,166,74,.07) 45%, transparent 75%)` über 360px unter der Leinwand): nur an der Leinwand. Versetzt und weich, kein Halo rundum.
- **Poster-Auflage** (`box-shadow: 0 10px 20px -12px rgba(0,0,0,.8)`): unter jedem Poster.

### Named Rules
**Die Eine-Lichtquelle-Regel.** Pro Bildschirm leuchtet nur die Leinwand. Kein anderer Bernstein-Schein, keine Glows an Knöpfen oder Karten.

**Die Saal-dimmt-Regel.** Poster in Reihen außerhalb des Blickfelds sind gedimmt (`brightness(.55) saturate(.7)`), Übergang 0,9s ease-out. Gedimmt wird nur Bildmaterial, nie Text. Ohne JavaScript bleibt alles hell; bei `prefers-reduced-motion` entfallen die Übergänge.

## Shapes

Kleine, ruhige Radien für Bildmaterial, volle Pillen für alles Drückbare. Poster 6px, Leinwand und Karten 10px, Knöpfe 24px (Pille), Icon-Knöpfe, Avatare und Abstimmungs-Kreise rund. Fokusring 2px Bernstein mit 3px Abstand und 4px Radius. Icons sind Linien-SVGs (24er Raster, 1,8px Strich, runde Enden), Standardgröße 22px.

## Components

### Buttons
Satt und eindeutig: eine Bernstein-Pille pro Kontext, alles andere zurückhaltend.
- **Shape:** volle Pille (24px), 48px hoch; kompakte Variante 40px in Karten.
- **Primary:** Bernstein mit Bernstein-Tinte, 650/15px, Icon links. Auf dem Handy füllt er die Zeile.
- **Hover / Active:** Hover hellt auf (amber-hover), Active skaliert auf 0,97 (0,2s ease-out).
- **Gedrückt (Toggle):** `aria-pressed="true"` wechselt zu Samt mit Bernstein-Text und 1,5px Bernstein-Innenkontur; Icon wechselt von Plus zu Haken, Text zu „Auf deiner Watchlist“.
- **Ghost:** Leinwandweiß mit 12 % Deckkraft, Hover 20 %. Unter 900px als runder 48px-Icon-Knopf mit verborgenem Label.

### Icon-Knöpfe und Avatar
- 44px Tippfläche, rund, Icon in Gedämpft; Hover Samt-Fläche und Leinwandweiß.
- Avatar 36px rund, Bernstein mit Initialen in Bernstein-Tinte (700/13px).

### Cards / Containers (Hinweise)
- **Corner Style:** 10px.
- **Background:** Samt mit 1px Samtkante.
- **Inhalt:** Bernstein-Icon links, fette Zeile plus gedämpfte Unterzeile, Chevron rechts; optional eine Fußzeile mit Abstimmungs-Kreisen und kompaktem Primärknopf.
- **Internal Padding:** 14px 16px.

### Abstimmungs-Kreise
28px rund, Initialen 700/11px, 2px Samtrand, −3px überlappend. Ausstehende Stimmen als gestrichelter Kreis (1,5px, Leise) mit Fragezeichen. Der Fortschritt steht zusätzlich als Text im `aria-label`.

### Navigation
- **Tab-Leiste (Handy):** fest unten, Saal mit 94 % Deckkraft und 14px Hintergrund-Unschärfe, 1px Samt-Linie oben. Icon über Label (11px/600), inaktiv Leise, aktiv Bernstein, Hover Leinwandweiß. Neuigkeiten als 8px-Bernsteinpunkt mit 2px Saal-Ring.
- **Kopfzeilen-Navigation (ab 900px):** Pillen-Links 600/15px in Gedämpft; aktiv Samt-Fläche mit Leinwandweiß.
- **Reihen-Link „Alle“:** Gedämpft mit Chevron, Hover Bernstein, 44px Mindesthöhe.

### Leinwand (Signatur)
Das Empfehlungsbild des Abends. Backdrop füllt die Fläche (`object-fit`/`slice`, rechts unten verankert), darüber ein Scrim von unten: `linear-gradient(180deg, transparent 30%, rgba(20,10,14,.55) 62%, rgba(20,10,14,.94) 100%)`. Unten links Display-Titel, Meta-Zeile (Typ · Jahr · Länge · Streamingdienste, Trennpunkte in Leise), Begründung mit Bernstein-Hervorhebung, dann Primär- und Ghost-Knopf. Darunter der Lichtwurf.

### Poster
Seitenverhältnis 2:3, 6px Radius, Poster-Auflage als Schatten. Unteres Drittel mit Scrim (`linear-gradient(180deg, rgba(12,6,8,0), rgba(12,6,8,.82) 70%)` ab 45 % Höhe) und Titel-Overlay in Display-Schrift. Hover hebt das Poster um 3px. Darunter Titelname (max. 2 Zeilen) und eine Unterzeile: Streamingdienst, Begründung, Sterne mit Zahl oder „Bewertung offen“ in Bernstein.

### Sterne
Bewertung 1–10 als fünf Sterne mit halben Sternen, 13px, voll in Bernstein, leer als Kontur in Leise, daneben die Zahl in `tabular-nums`. Immer mit `role="img"` und Text-Label („8 von 10“).

## Do's and Don'ts

### Do:
- **Do** Flächen, Linien und Hover aus Samt und Samtkante bauen.
- **Do** Bernstein für genau eine Hauptaktion pro Kontext und für Dinge reservieren, die auf die Person warten.
- **Do** Big Shoulders Display nur in Versalien bei 800 für Titel, Reihenüberschriften, Marke und Poster-Overlay einsetzen.
- **Do** Poster immer 2:3 mit 6px Radius, Scrim unten und Titel-Overlay zeigen.
- **Do** Tippflächen von mindestens 44px und einen sichtbaren 2px-Bernstein-Fokusring einhalten.
- **Do** Bedeutung zusätzlich in Text oder `aria-label` tragen (Sterne, Abstimmungsfortschritt).

### Don't:
- **Don't** reines Schwarz, neutrales Grau oder Rot als Akzent verwenden – keine Netflix-Optik, keine Netflix-Markenzeichen.
- **Don't** einen zweiten Lichtschein oder Glow neben dem Leinwand-Lichtwurf einführen.
- **Don't** Text dimmen; die Saal-dimmt-Signatur gilt nur für Bilder.
- **Don't** Kicker, Dachzeilen oder Eyebrows über Überschriften setzen.
- **Don't** Leise (faint) für Fließtext oder wichtige Information nutzen.
