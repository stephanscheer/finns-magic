# SPEC — Finns Magic

## §G Ziel

Browser-Dungeon-Crawler für Finn (8) & Stephan, eigene Welt, Spielprinzip nah an Might and Magic 5 (1993): Ego-Sicht, Rasterbewegung, Drehung 90°, Gruppe aus 4 Helden, Rundenkampf, Zauber lernen & kaufen, Gegenstände & Ausrüstung, Stufenaufstieg per Training, Automap, Stadt + Dungeon. Schwierigkeit wählbar: schwerer → stärkere Monster & schwerere Rätsel.
Stufe 1 (dieses Spec): 1 Stadt, 1 Dungeon m. 3 Ebenen, Endgegner, Spielzeit ≈ 1–2 h. Stufe 2 (Außenwelt, mehr Dungeons, Quests, 5–10 h) & Stufe 3 (großes Spiel) → spätere Specs.

## §C Rahmen

- Plattform: Browser, statische Dateien, ⊥ Backend. Hauptgerät Samsung Galaxy Tab S5e (Chrome, CSS-Viewport ≈ 1280×800 quer / 800×1280 hoch), Quer bevorzugt. Touch zuerst; Tastatur am Computer zusätzlich. ⊥ Hover-Abhängigkeit, ⊥ Tastatur nötig.
- Gerätecheck vor Veröffentlichung, Tablets zuerst: Tab S5e, Fire 7 / HD 8 / HD 10 (Silk, Kinder-Profile), Samsung Tab A 8", iPad mini; dann iPhone 16 (Safari + installiert), Android-Handy.
- Stack wie Finns Quest: Vite + TypeScript, Vanilla DOM + 1 `<canvas>` für Sichtfenster, ⊥ Framework, Vitest. Skripte `dev` (vite --host), `build` (tsc --noEmit && vite build), `check`, `test`, `balance`. Boring > clever.
- PWA (`vite-plugin-pwa`): installierbar, offline nach 1. Laden, Update automatisch beim nächsten Öffnen m. Internet. `base: "./"`.
- Hosting: GitHub Pages via Actions `.github/workflows/pages.yml` (Tests → Build → Deploy). Repo privat `stephanscheer/finns-magic`. Commit-Identität `stephan` / `stephan.scheer@gmail.com` (repo-lokal gesetzt); ⊥ Firmenkonto `stephan-schorka`, ⊥ clintworld.de-Adresse. `gh` aktiv = `stephan-schorka` → Befehle fürs Repo m. `GH_TOKEN=$(gh auth token -u stephanscheer)`; Remote-URL m. `stephanscheer@`.
- Datenschutz: ⊥ externe Requests zur Laufzeit, ⊥ Tracking, ⊥ Accounts. Daten nur `localStorage`.
- Rechtlich: eigene Welt. ⊥ Namen, Karten, Texte, Grafiken, Musik, Zauber-/Monsternamen aus Might and Magic (Rechte Ubisoft). Übernommen nur allgemeines Spielprinzip.
- Zielgruppe: Finn, darf komplexer sein (Werte, Zahlen, Ausrüstung ok). Sprache Deutsch, kurze Sätze, Alltagswörter; Spielbegriffe einfach (Lebenspunkte, Zauberpunkte, Stufe).
- Gewalt: Blut ok wie bei Xeen (Treffer-Spritzer, verwundete Monster). ⊥ Gore (abgetrennte Körperteile, Eingeweide), ⊥ Horror-Fratzen. Ton: spannend, ⊥ verstörend.
- Kein Frust-Ende: Helden können sterben (MM-Stil) → Tempel belebt wieder. Ganze Gruppe tot/bewusstlos → erwacht im Tempel der Stadt, Strafe nur Gold (nach Schwierigkeit). ⊥ endgültiger Verlust, ⊥ Game Over.
- Ansicht wie Original: fertige Wandbilder in festen Entfernungen. Wand-/Boden-/Decken-Texturen m. FLUX → Build-Skript verzerrt perspektivisch in feste Slots (Tiefe 0–3, Spalten −1/0/+1) inkl. Abdunklung nach Entfernung → `webp` m. Alpha. Laufzeit nur `drawImage` der Slots fern→nah, ⊥ Pixel-Schleifen, ⊥ WebGL → flüssig auch auf Fire 7.
- Sichtfenster intern 1280×800 (16:10), CSS-skaliert.
- Monster als freigestellte Bilder (Alpha) im Gang, Größe je Entfernung. Freistellung im Build (`rembg` lokal | Farbschlüssel vor schwarzem Grund). Risiko: Freistellung unsauber → Rückfall: Monster-Bild gerahmt über abgedunkelter Sicht.
- Bilder: Agent erzeugt selbst lokal m. FLUX.1 [schnell] (`mflux-generate`, `mflux-community/flux-1-schnell-mflux-q8`, `--base-model schnell --steps 4`, 1216×768, ≈ 40–60 s/Bild). Pro Bild mehrere Seeds → Kontaktbogen → Stephan wählt. Prompt + Seed in `docs/bilder.json` → reproduzierbar. Export `webp` ≤ 300 KB. Vorlage `finns-quest/scripts/bilder.py`.
- Bildstil: „Concept-Art, dunkel“ (Fantasy-Concept-Art, Matte Painting, Volumenlicht, tiefe Schatten, realistische Proportionen). ⊥ Chibi, ⊥ Riesenaugen, ⊥ Pastell. ⊥ Prompt-Wörter „graphic novel“, „watercolor“, „gouache“, „storybook“ (→ Anime-Augen). Negativ-Prompts wirken kaum → Gewünschtes positiv beschreiben. ⊥ Schrift/Ziffern im Bild; Text & Zahlen als HTML/SVG drüber.
- Texturen-Prompts: „seamless texture, flat frontal orthographic view, even lighting“. Fugen zw. Nachbarwänden ok (MM-Look).
- Schrift `Andika` (SIL OFL) lokal gebündelt.
- Bedienung: oben immer Leiste m. Home-Knopf & Zahnrad (auch Intro, Gebäude, Kampf, Ende). Eltern-Menü = Zahnrad 3 s gedrückt halten.
- Speicher blockiert (eingeschränkte Profile) → Spiel läuft im RAM, Warnhinweis.
- Eltern-Anleitung eigene Seite `eltern.html`, ⊥ Link aufs Repo.
- Layout-Lehren Finns Quest: ⊥ `position: fixed` über scrollendem Inhalt; kompakte Layouts für niedrige Querformat-Höhen (Fire 7, Handy quer); Eingaben unten anheften, Inhalt scrollt, Scroll-Hinweis ▼; Safe Areas (Notch, Home-Indicator).
- Spielprinzip Stufe 1 (MM5-nah, eigene Namen):
  - Gruppe 4 Helden (? später 6). Völker: Mensch, Elf, Zwerg, Gnom, Halbork (kleine Start-Boni). Klassen: Ritter, Paladin, Bogenschütze, Kleriker, Zauberer, Dieb. Standardgruppe vorgeschlagen: Ritter, Dieb, Kleriker, Zauberer.
  - Werte (gewürfelt, neu würfeln erlaubt): Kraft, Klugheit, Weisheit, Ausdauer, Tempo, Geschick, Glück (je 3–20). Abgeleitet: Lebenspunkte (LP), Zauberpunkte (ZP), Rüstungsklasse, Trefferwert.
  - Zustände: vergiftet, schläft, bewusstlos (LP ≤ 0), tot (LP ≤ −Ausdauer). Heilung: Zauber, Tränke, Tempel, Rast.
  - Erfahrung (EP) aus Kämpfen/Ereignissen; Stufenaufstieg nur in Trainingshalle gegen Gold, wenn EP reichen. Stufe 1 Spiel ≈ max. Stufe 7.
  - Zauber: 2 Schulen — arkan (Zauberer voll, Bogenschütze ab Stufe 3) & heilig (Kleriker voll, Paladin ab Stufe 3). Lernen: in Magiergilde kaufen (einmalig Mitgliedschaft) | Schriftrolle im Dungeon lesen. Kosten ZP, starke Zauber zusätzlich Edelsteine. Je Zauber Mindeststufe, Einsatz Kampf | Erkundung | beides.
  - Gegenstände: Waffen (Nah, Fern), Rüstung (Körper, Schild, Helm), Schmuck (Ring, Amulett), Tränke, Schriftrollen, Schlüssel, Quest-Dinge. Klassen-Beschränkungen. Je Held Inventar ≤ 12. Gold & Edelsteine gemeinsam. Proviant für Rast.
  - Stadt-Gebäude: Schmiede (kaufen/verkaufen), Magiergilde (Zauber), Tempel (heilen, wiederbeleben, entgiften, Spende → Segen), Trainingshalle (Stufe), Gasthaus (Proviant, Gerüchte/Hinweise).
  - Kampf rundenbasiert, Reihenfolge nach Tempo (Helden & Monster gemischt). Monster in Entfernung 1–3, bis 3 nebeneinander, kommen pro Runde näher. Aktionen: Angreifen (Entf. 1), Schießen (Fernwaffe), Zaubern, Benutzen, Abwehren, Fliehen; „Schnellkampf“ = Standardaktion ∀ Helden. Ziel per Antippen.
  - Erkundung: Türen, verschlossene Türen (Schlüssel | Dieb knackt | Zauber „Öffnen“ | aufbrechen m. Kraft), Geheimtüren, Fallen, Truhen, Hebel, Treppen, Teleporter, Brunnen (zeitweise Boni), Inschriften, Dunkelzonen (Zauber „Licht“), NPCs.
  - Rast überall außerhalb Kampf: kostet Proviant, heilt LP/ZP, Zufallsbegegnung möglich.
  - Zufallsbegegnungen im Dungeon + feste Begegnungen.
- Schwierigkeit (bei neuem Spiel wählen, im Eltern-Menü änderbar), Werte zentral `src/regeln/schwierigkeit.ts`:

  stufe|monster LP|monster Schaden|anzahl|zufall/schritt|goldverlust K.O.|wiederbeleben|rätsel
  ---|---|---|---|---|---|---|---
  leicht|×0,7|×0,6|−1 (≥1)|3 %|0 %|gratis|leicht
  normal|×1,0|×1,0|±0|6 %|25 %|Gold|normal
  schwer|×1,4|×1,3|+1|9 %|50 %|Gold|schwer

- Rätsel: Typen Auswahl, Zahl (Ziffernblock), Wort (Buchstaben-Kacheln). Je Rätsel Varianten `leicht|normal|schwer`. ⊥ Tastatur-Eingabe nötig.
- Speichern: 3 Spielstand-Plätze (z. B. Finn, Papa). Autosave.
- Welt Stufe 1 (Vorschlag, änderbar): Land Dämmerau, Stadt Eschenfurt. Schattenmagier Morvan hat Sonnenkristall der Stadt geraubt → Stadt in Dämmerung. Dungeon „Die Tiefen unter Eschenfurt“: E1 Alte Keller (Ratten, Schleim, Fledermäuse), E2 Zwergenmine (Kobolde, Spinnen, Fallen, Hebel), E3 Kristallhalle (Golems, Skelettkrieger, Endgegner Morvan). Karten je 16×16.
- Nicht-Ziele Stufe 1: Außenwelt, Musik/Sound, Tageszeit/Kalender, Bank, Söldner/Gruppe umbesetzen, Fertigkeiten-Kauf (Schwimmen, Bergsteigen…), Gegenstand-Identifizieren & Zufalls-Verzauberungen, Mehrspieler, Freitext-Eingabe.

## §I Schnittstellen

cmd: `npm run dev` → Dev-Server :5173, im LAN
cmd: `npm run build` → `dist/` statisch
cmd: `npm run preview -- --host` → LAN-URL fürs Tablet
cmd: `npm run check` → `tsc --noEmit`
cmd: `npm test` → Vitest inkl. Karten-Validator, Daten-Checks, Text-Lint, Blockliste
cmd: `npm run balance` → stdout je Begegnung × Schwierigkeit: Siegquote Referenzgruppe (Monte-Carlo, fester Seed), Ø Runden, Ø LP-Verlust; Exit ≠ 0 bei Verstoß V16
cmd: `python3 scripts/bilder.py gen [id…]` → `bilder-roh/<id>-<seed>.png` (gitignored); `sheet [id…]` → Kontaktbogen; `export` → `public/img/<id>.webp`, Icons → `public/icons/`
cmd: `python3 scripts/waende.py` → ∀ Kachelsatz: Texturen + `src/ansicht/slots.json` → `public/wand/<satz>/<slot>.webp` (Alpha, Abdunklung)
cmd: `python3 scripts/freistellen.py [id…]` → Monster-Bild → `public/monster/<id>.webp` m. Alpha

data: `src/regeln/` → Völker, Klassen, Formeln (LP, ZP, Treffer, Schaden, EP-Tabelle, Trainingskosten), `schwierigkeit.ts`
data: `src/daten/gegenstaende.ts` `zauber.ts` `monster.ts` `raetsel.ts` → Record<id, Def>
data: `src/welt/karten/<id>.ts` → `Karte`; `src/welt/index.ts` → `karten`, `start`
data: `src/ansicht/slots.json` → Slot-Geometrie (einzige Quelle für Python-Prerender & Renderer)

schema:
```ts
type Richtung = "N" | "O" | "S" | "W";
type Pos = { karte: string; x: number; y: number; blick: Richtung };
type Karte = {
  id: string; name: string;
  satz: "stadt" | "keller" | "mine" | "kristall";   // Kachelsatz
  raster: string[];         // (2h+1) Zeilen × (2b+1) Zeichen: Zellen auf ungeraden, Wände/Türen auf geraden Koordinaten
  ereignisse: Record<string /* "x,y" */, Ereignis[]>;
  begegnungen?: { tabelle: { monster: string; anzahl: [number, number] }[] };  // Zufall, Rate aus Schwierigkeit
  dunkel?: boolean;
};
type Ereignis =
  | { art: "text"; text: string[]; einmal?: boolean }
  | { art: "kampf"; gruppe: { monster: string; anzahl: number }[]; einmal: true; flag?: string }
  | { art: "truhe"; inhalt: Beute; schloss?: number; falle?: Falle; flag: string }
  | { art: "treppe" | "teleport"; ziel: Pos }
  | { art: "tuer"; seite: Richtung; schluessel?: string; schloss?: number }
  | { art: "geheim"; seite: Richtung; flag: string }
  | { art: "hebel"; seite: Richtung; flag: string; schaltet: { x: number; y: number; seite: Richtung }[] }
  | { art: "raetsel"; raetsel: string; flag: string; belohnung?: Beute }
  | { art: "laden"; gebaeude: "schmiede" | "gilde" | "tempel" | "training" | "gasthaus" }
  | { art: "brunnen"; wert: string; bonus: number; flag?: string }
  | { art: "falle"; schaden: number; entdecken: number }
  | { art: "inschrift"; seite: Richtung; text: string[] }
  | { art: "gespraech"; npc: string; text: string[]; wenn?: Bedingung; effekte?: Effekt[] }
  | { art: "ende" };
type Raetsel = { id: string; varianten: Record<"leicht" | "normal" | "schwer",
  { frage: string[]; typ: "auswahl" | "zahl" | "wort"; loesung: string; optionen?: string[]; hilfen: string[] }> };
```

store: `localStorage["finns-magic.save.<platz>.v1"]` (platz 1–3) → `{ v: 1, schwierigkeit, gruppe: Held[], pos, gold, edelsteine, proviant, flags[], gesehen: Record<karte, bitset>, rng, kampf?: Kampfstart, statistik: { spielzeitSek, kaempfe, siege, schritte }, beendet? }`
store: `localStorage["finns-magic.settings.v1"]` → `{ schriftGroesse, vorlesen, tastenhilfe }`

ui: Startbildschirm → 3 Plätze (Gruppenbild, Stufe, Ort, Spielzeit) m. „Weiterspielen“ | „Neues Spiel“; Link „Für Eltern: Anleitung“ → `eltern.html`
ui: Neues Spiel → Schwierigkeit → Gruppe: Standardgruppe | je Held Volk, Klasse, Werte würfeln, Name, Porträt → Intro
ui: Erkundung quer → Leiste oben; Sichtfenster links; rechts Kompass + Steuerkreuz (↶ ↑ ↷ / ← ↓ →) + Knöpfe Untersuchen ✋, Karte, Zaubern, Rast; unten 4 Porträts m. LP/ZP-Balken & Zustand. Hochkant → Sicht oben, Porträts, Steuerung unten
ui: Tastatur → ↑/W vor, ↓/S zurück, ←/→ drehen, A/D seitlich, Leertaste untersuchen, M Karte, C zaubern, R Rast, 1–4 Held-Bogen, Esc schließen
ui: Held-Bogen → Werte, Zustände, Ausrüstung, Inventar (antippen → anlegen/benutzen/geben/wegwerfen), Zauberbuch
ui: Automap → Vollbild-Karte je Ebene, Pfeil = Gruppe, Symbole Tür/Treppe/Gebäude; Vorschau klein in Erkundung ? wenn Platz
ui: Kampf → Monster im Sichtfenster, Meldungsleiste, aktiver Held hervorgehoben, Aktionsknöpfe, Ziel antippen; Treffer-Effekt (Blut-Spritzer, Wackeln)
ui: Gebäude → Innenraum-Bild + Menü; Kaufen/Verkaufen m. Held-Auswahl
ui: Rätsel → Frage + Auswahl-Knöpfe | Ziffernblock | Buchstaben-Kacheln; falsch → nächste Hilfe
ui: Eltern-Menü (Zahnrad 3 s) → Schwierigkeit, Statistik, Notfall „Gruppe heilen & in die Stadt“, Spielstand löschen, Schriftgröße, Vorlesen
ui: Ende → Abschlussbild + Urkunde (Gruppe, Stufe, Spielzeit, Siege), Knöpfe ohne Scrollen sichtbar
ui: localStorage gesperrt → Speicher im RAM + Hinweis auf Startseite
api: Web Speech `speechSynthesis` `de-DE` → ? Textfenster vorlesen auf Knopfdruck, abschaltbar
page: `eltern.html` (2. Vite-Eingang) → was, installieren, bedienen, Schwierigkeit, Eltern-Menü, Spielstände; ⊥ Link aufs Repo

assets: `public/img/*.webp` (Titel, Intro, Porträts, Gebäude, Ende), `public/wand/<satz>/*.webp`, `public/monster/*.webp`, `public/icons/*` (App-Icon 192/512 + maskable, Gegenstand-Icons), `src/assets/fonts/Andika-*.woff2`, `public/fonts/OFL.txt`
pwa: `manifest.webmanifest` → `display: "fullscreen"`, `orientation: "any"`, `lang: "de"`; Service Worker precache ∀ Assets
data: `docs/bilder.json` → `{ stil, figuren: Record<name, text>, bilder: [{ id, art: "bild" | "textur" | "monster" | "portraet" | "icon", figuren[], szene, seeds[], gewaehlt: seed|null }] }`
doc: `docs/bildstil.md` → Stilentscheidung, Ablauf, Freistellung, Textur-Regeln

## §V Invarianten

V1: Engine (Bewegung, Ereignisse, Kampf, Zauber, Laden, Rätsel) pur & DOM-frei; Zufall nur über Seed-RNG im Zustand → gleicher Seed + Eingaben = gleiches Ergebnis
V2: Karten-Raster: ∀ Zeile Länge 2b+1, Rand geschlossen, Zeichen ∈ Legende; Wand zw. 2 Zellen = 1 Zeichen → von beiden Seiten gleich
V3: ∀ `treppe`/`teleport`-Ziel ∈ begehbare Zelle; ∀ Ereignis-Zelle begehbar; ∀ Monster/Gegenstand/Zauber/Rätsel-id ∃
V4: ∀ Karte: von Start erreichbar (BFS über (Zelle, Schlüssel, Flags)) ∀ Pflicht-Zellen; ∀ erreichbare Zelle → ∃ Weg zurück in Stadt; Endgegner erreichbar. ⊥ Softlock
V5: ∀ Schlüssel für Pflichtweg ∈ erreichbar vor seiner Tür; verschlossene Pflicht-Türen ⊥ nur per Dieb/Zauber öffenbar (Schlüssel | Aufbrechen immer möglich)
V6: ∀ Rätsel auf Pflichtweg: ∀ Variante `hilfen` ≥ 2 & letzte nennt Lösung; Hilfe n nach n-tem Fehlversuch
V7: Bewegung: ⊥ durch Wand/geschlossene Tür; Drehen ändert nur `blick`; Seitschritt & Rückschritt = Bewegung ohne Drehen
V8: Renderer zeichnet fern→nah; ∀ Slot aus `slots.json`; pro Schritt ≤ 40 `drawImage`, ⊥ Pixel-Schleifen zur Laufzeit
V9: `public/wand/<satz>/` ∀ Slot aus `slots.json` vorhanden ∀ Satz; Geometrie nur in `slots.json`
V10: Automap zeigt nur gesehene Zellen/Wände; Geheimtür erst nach Entdecken; Pfeil = `pos.blick`
V11: Autosave nach ∀ Schritt, Ereignis, Kampfende, Kauf; Reload → gleiche Pos & Zustand. Reload im Kampf → Kampf ab Kampfstart
V12: Save-Version ≠ v1 | kaputtes JSON → Hinweis „Spielstand unlesbar“ + Neustart-Option, ⊥ Absturz
V13: localStorage wirft → ⊥ leere Seite; Spiel läuft, Hinweis sichtbar
V14: Laufzeit ⊥ Netzwerk-Requests außer eigene statische Assets
V15: ⊥ Game Over: Gruppe ∀ tot|bewusstlos → Tempel Eschenfurt, LP 1 | wiederbelebt nach Schwierigkeit, Goldverlust laut Tabelle; ⊥ Verlust von Gegenständen/EP
V16: Balance (`npm run balance`, Referenzgruppe m. erwarteter Stufe & Ausrüstung je Ebene, Rast zw. Kämpfen): Siegquote ∀ feste Begegnung leicht ≥ 95 %, normal ≥ 80 %, schwer 50–90 %; Endgegner gleiche Schwellen
V17: Schwierigkeit wirkt nur über Faktoren aus `schwierigkeit.ts` & Rätsel-Variante; Wechsel mitten im Spiel → ab nächster Begegnung/Rätsel
V18: Klassen-Beschränkung: Held kann nur erlaubte Waffen/Rüstung anlegen & nur Zauber seiner Schule ab Mindeststufe lernen; Zaubern prüft ZP & Edelsteine vor Abzug
V19: Stufenaufstieg nur in Trainingshalle, nur wenn EP ≥ Schwelle & Gold ≥ Kosten
V20: Gold/Edelsteine/Proviant ≥ 0; Verkaufspreis < Kaufpreis; Inventar ≤ 12/Held → voll → Hinweis, ⊥ Gegenstand verloren
V21: ⊥ Namen/Begriffe aus Blockliste `tests/blockliste.txt` (Might-and-Magic-Eigennamen: Orte, Figuren, Zauber, Monster) in `src/`, `public/`, `eltern.html`, `docs/bilder.json`
V22: Text-Lint: Satz ≤ 16 Wörter, Textfenster ≤ 60 Wörter, Knopf-Text ≤ 4 Wörter
V23: ∀ Bild ⊥ lesbare Schrift/Ziffern; ⊥ Gore & Horror-Fratzen (Sichtprüfung vor `gewaehlt`); ∀ Prompts enthalten `stil` aus `docs/bilder.json`
V24: ∀ `public/img|wand-Textur|monster|icons` Bild → Eintrag in `docs/bilder.json` m. Prompt & gewähltem Seed
V25: Touch-Ziele ≥ 48×48 px (Steuerkreuz ≥ 64 px bei Höhe > 720 px), Abstand ≥ 8 px; ⊥ Doppeltipp-Zoom, ⊥ Pull-to-Refresh, ⊥ Textauswahl auf Knöpfen
V26: ∀ Bildschirm (Start, Gruppe, Intro, Erkundung, Karte, Held-Bogen, Kampf, Gebäude, Rätsel, Eltern-Menü, Ende, `eltern.html`) × Geräte (Tab S5e quer/hoch, Fire 7/HD 8/HD 10, Tab A 8", iPad mini, iPhone 16 hoch/quer, Android-Handy) → ⊥ waagrechter Überlauf, ⊥ Überlappung, Steuerkreuz & Aktionsknöpfe ohne Scrollen sichtbar, Safe Areas frei
V27: ∀ Bildschirm Leiste m. Home & Zahnrad sichtbar; Android-Zurück ⊥ schließt App aus dem Spiel; Eltern-Menü nur per 3 s Halten
V28: Offline nach 1. Laden: Flugmodus → Spiel startet, alle Bilder da; Precache gesamt ≤ 40 MB
V29: Kampf: Reihenfolge nach Tempo (Gleichstand → Held vor Monster, dann Seed); bewusstlos/tot/schlafend ⊥ handelt; Nahkampf nur Entfernung 1
V30: 3 Spielstand-Plätze unabhängig; Löschen eines Platzes ⊥ berührt andere

## §T Aufgaben

id|status|task|cites
T1|.|Gerüst: Vite+TS+Vitest, Skripte, PWA, Andika, Leiste m. Home & Zahnrad (3 s), Safe Areas, Gesten-Sperren, `.gitignore` (`bilder-roh/`)|I.cmd,I.pwa,V25,V27
T2|.|Typen & Regeln: Völker, Klassen, Werte, Formeln, EP-Tabelle, `schwierigkeit.ts`, Seed-RNG|V1,V17,I.data
T3|.|Karten-Parser (ASCII-Raster) + Validator-Test|V2,V3,V4,V5,I.schema
T4|.|Engine Bewegung: vor/zurück/seitlich/drehen, Türen, Ereignis-Auslösung, Flags|V1,V7
T5|.|`slots.json` + Renderer Canvas m. Platzhalter-Texturen (prozedural) + Testgang → früher Gerätecheck Tab S5e & Fire 7 (Flüssigkeit, Layout)|V8,V9,C
T6|.|UI Erkundung: Layout quer/hoch/niedrig, Steuerkreuz, Tastatur, Kompass, Porträt-Leiste, Untersuchen|V25,V26,I.ui
T7|.|Automap (gesehen-Bitset, Vollbild-Karte)|V10
T8|.|Speichern: 3 Plätze, Autosave, Versionsprüfung, RAM-Fallback|V11,V12,V13,V30,I.store
T9|.|Neues Spiel: Schwierigkeit, Gruppe erstellen (Volk, Klasse, würfeln, Name, Porträt), Standardgruppe|I.ui,V18
T10|.|Gegenstände: Daten, Ausrüsten, Inventar, Held-Bogen, Beute|V18,V20
T11|.|Kampf-Engine pur: Initiative, Treffer, Schaden, Fernkampf, Annähern, Zustände, Monster-KI, Flucht, Schnellkampf, EP & Beute + Tests|V1,V29,V15
T12|.|Kampf-UI: Monster-Slots je Entfernung, Ziel antippen, Meldungen, Treffer-Effekt|V26,I.ui
T13|.|Zauber: 2 Schulen × ≈ 8 Zauber, ZP/Edelsteine, Lernen (Gilde, Rolle), Einsatz Kampf/Erkundung (Licht, Öffnen, Ortung …)|V18
T14|.|Stadt-Gebäude: Schmiede, Magiergilde, Tempel, Trainingshalle, Gasthaus|V19,V20,V15
T15|.|Ereignisse: Truhen, Schlösser, Fallen, Hebel, Geheimtüren, Treppen, Teleporter, Brunnen, Inschriften, Dunkelzonen, Gespräche, Rast|V4,V5
T16|.|Rätsel-System: Auswahl, Ziffernblock, Buchstaben-Kacheln, Varianten je Schwierigkeit, Hilfen|V6,V17
T17|.|Balance: Referenzgruppen je Ebene, `npm run balance`, Werte justieren|V16,I.cmd
T18|.|Bild-Pipeline: `scripts/bilder.py` aus Finns Quest übernehmen & um `art` erweitern, `docs/bildstil.md`, `docs/bilder.json`; Stilprobe Textur/Monster/Porträt → Stephan wählt|V23,V24
T19|.|`scripts/waende.py` (Perspektive-Prerender, Abdunklung) + `scripts/freistellen.py` (Alpha)|V9,C
T20|.|Inhalt Stadt Eschenfurt: Karte, Gebäude, NPCs, Gerüchte|V3,V4,V22
T21|.|Inhalt E1 Alte Keller: Karte, Begegnungen, Schätze, Rätsel|V3-V6,V16,V22
T22|.|Inhalt E2 Zwergenmine|V3-V6,V16,V22
T23|.|Inhalt E3 Kristallhalle + Endgegner Morvan + Ende|V3-V6,V16,V22
T24|.|Bilder erzeugen & auswählen: Texturen 4 Sätze, Monster ≈ 12 + Endgegner, Porträts ≈ 16, Gebäude 5, Titel, Intro 4, Ende, Icons|V23,V24
T25|.|Intro + Ende/Urkunde|V26,I.ui
T26|.|Eltern-Menü: Schwierigkeit, Statistik, Notfall-Heimkehr, Löschen, Schriftgröße, Vorlesen|V17,V27,I.ui
T27|.|Text-Lint + Blockliste als Tests|V21,V22
T28|.|`eltern.html`|I.page
T29|.|Geräte-Audit (Viewports aus V26) + Gerätecheck Tablets zuerst, dann Handys|V26,V28
T30|.|Pages-Workflow (Tests → Build → Deploy), Offline-Test installierte App|V14,V28
T31|.|Spieltest m. Finn: Schwierigkeit, Texte, Bedienung → §B|V16,V22

## §B Bugs

id|date|cause|fix
B1|2026-12-21|Initial-Commit m. globaler Firmen-Adresse (`~/.gitconfig` clintworld.de) erstellt; `gh` aktiv = Firmenkonto|C
