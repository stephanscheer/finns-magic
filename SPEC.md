# SPEC — Finns Magic

## §G Ziel

Browser-Dungeon-Crawler für Finn (8) & Stephan, eigene Welt, Spielprinzip nah an Might and Magic 5 (1993): Ego-Sicht, Rasterbewegung, Drehung 90°, 4 feste Helden, Rundenkampf m. Nah- & Fernkampf, Zauber lernen & kaufen, Zufallsbeute (Waffen, Rüstung, Schmuck) m. Voraussetzungen, Stufenaufstieg per Training, Automap, Stadt + Dungeon. Schwierigkeit wählbar: schwerer → stärkere Monster & schwerere Rätsel.
Stufe 1 (dieses Spec): 1 Stadt, 1 Dungeon m. 3 Ebenen, Endgegner, Spielzeit ≈ 1–2 h. Stufe 2 (Außenwelt, mehr Dungeons, Quests, 5–10 h) & Stufe 3 (großes Spiel) → spätere Specs.

## §C Rahmen

- Plattform: Browser, statische Dateien, ⊥ Backend. Hauptgerät Samsung Galaxy Tab S5e (Chrome, CSS-Viewport ≈ 1280×800 quer / 800×1280 hoch), Quer bevorzugt. Touch zuerst; Tastatur am Computer zusätzlich. ⊥ Hover-Abhängigkeit, ⊥ Tastatur nötig.
- Gerätecheck vor Veröffentlichung, Tablets zuerst: Tab S5e, Fire 7 / HD 8 / HD 10 (Silk, Kinder-Profile), Samsung Tab A 8", iPad mini; dann iPhone 16 (Safari + installiert), Android-Handy.
- Stack wie Finns Quest: Vite + TypeScript, Vanilla DOM + 1 `<canvas>` für Sichtfenster, ⊥ Framework, Vitest. Skripte `dev` (vite --host), `build` (tsc --noEmit && vite build), `preview`, `check`, `test`, `balance`. Boring > clever.
- PWA (`vite-plugin-pwa`): installierbar, offline nach 1. Laden, Update automatisch beim nächsten Öffnen m. Internet. `base: "./"`.
- Hosting: GitHub Pages via Actions `.github/workflows/pages.yml` (Tests → Build → Deploy), live `https://stephanscheer.github.io/finns-magic/`. Repo `stephanscheer/finns-magic` öffentlich wie finns-quest (Konto Free → Pages auf privatem Repo ⊥; Stephan 2026-12-21). Pages `build_type: workflow` aktiv. README, `.gitignore`, Workflow wie finns-quest. Commit-Identität `stephan` / `stephan.scheer@gmail.com` (repo-lokal gesetzt); ⊥ Firmenkonto `stephan-schorka`, ⊥ clintworld.de-Adresse. `gh` aktiv = `stephan-schorka` → Befehle fürs Repo m. `GH_TOKEN=$(gh auth token -u stephanscheer)`; Remote-URL m. `stephanscheer@`.
- Datenschutz: ⊥ externe Requests zur Laufzeit, ⊥ Tracking, ⊥ Accounts. Daten nur `localStorage`.
- Rechtlich: eigene Welt. ⊥ Namen, Karten, Texte, Grafiken, Musik, Zauber-/Monsternamen aus Might and Magic (Rechte Ubisoft). Übernommen nur allgemeines Spielprinzip.
- Zielgruppe: Finn, darf komplexer sein (Werte, Zahlen, Ausrüstung ok). Sprache Deutsch, kurze Sätze, Alltagswörter; Spielbegriffe einfach (Lebenspunkte, Zauberpunkte, Stufe).
- Gewalt: Blut ok wie bei Xeen (Treffer-Spritzer, verwundete Monster). ⊥ Gore (abgetrennte Körperteile, Eingeweide), ⊥ Horror-Fratzen. Ton: spannend, ⊥ verstörend.
- Kein Frust-Ende: Helden können sterben (MM-Stil) → Tempel belebt wieder. Ganze Gruppe tot/bewusstlos → erwacht im Tempel der Stadt, Strafe nur Gold (nach Schwierigkeit). ⊥ endgültiger Verlust, ⊥ Game Over.
- Ansicht wie Original: fertige Wandbilder in festen Entfernungen. Wand-/Boden-/Decken-Texturen m. FLUX → Build-Skript verzerrt perspektivisch in feste Slots (Tiefe 0–3, Spalten −1/0/+1) inkl. Abdunklung nach Entfernung → `webp` m. Alpha. Laufzeit nur `drawImage` der Slots fern→nah, ⊥ Pixel-Schleifen, ⊥ WebGL → flüssig auch auf Fire 7.
- Sichtfenster intern 1280×800 (16:10), CSS-skaliert.
- Monster als freigestellte Bilder (Alpha) im Gang, Größe je Entfernung. Freistellung im Build (`rembg` lokal | Farbschlüssel vor schwarzem Grund). Risiko: Freistellung unsauber → Rückfall: Monster-Bild gerahmt über abgedunkelter Sicht.
- Bilder: Agent erzeugt selbst lokal m. FLUX.1 [schnell] (`mflux-generate`, `mflux-community/flux-1-schnell-mflux-q8`, `--base-model schnell --steps 4`, ≈ 40–60 s/Bild). Prompt + Seed in `docs/bilder.json` → reproduzierbar. Export `webp` ≤ 300 KB. Vorlage `finns-quest/scripts/bilder.py`.
- Bildaufwand klein halten (Lehre Finns Quest: zu viele Bilder & Auswahlrunden):
  - Spiel komplett spielbar m. prozeduralen Platzhaltern (Texturen, Monster-Silhouetten) → Bilder blockieren ⊥ Entwicklung.
  - ≤ 32 FLUX-Motive Stufe 1: Texturen 3 Sätze (Stadt, Stein für E1 & E2, Kristall) × (Wand, Tür, Boden, Decke) = 12, Monster-Grundbilder 7 (inkl. Endgegner), Porträts 4, Gebäude 3 (Laden, Tempel, Gasthaus; Gilde/Training/Schmiede teilen Bild „Laden“), Titel 1, Intro 4 (Stephan 2026-12-21), Ende 1 → 32.
  - Monster-Varianten (z. B. Ratte → Pestratte) per Laufzeit-Tönung (`MonsterDef.toenung`, Canvas `source-atop`) aus Grundbild, ⊥ eigenes Motiv.
  - Gegenstand-Icons als eigene SVG-Symbole je Typ (Schwert, Bogen, Schild …), ⊥ FLUX.
  - 2 Seeds/Motiv Standard, 3. nur bei Fehlbild. Erzeugung als Stapel im Hintergrund während Code-Arbeit.
  - 1 Kontaktbogen je Kategorie, Agent wählt vor; Stephan antwortet nur m. Abweichungen → ≤ 1 Auswahlrunde je Kategorie.
  - Größen: Texturen 768×768, Monster 768×1024, Rest 1216×768.
- Bildstil: „Concept-Art, dunkel“ (Fantasy-Concept-Art, Matte Painting, Volumenlicht, tiefe Schatten, realistische Proportionen). ⊥ Chibi, ⊥ Riesenaugen, ⊥ Pastell. ⊥ Prompt-Wörter „graphic novel“, „watercolor“, „gouache“, „storybook“ (→ Anime-Augen). Negativ-Prompts wirken kaum → Gewünschtes positiv beschreiben. ⊥ Schrift/Ziffern im Bild; Text & Zahlen als HTML/SVG drüber.
- Texturen-Prompts: „seamless texture, flat frontal orthographic view, even lighting“. Fugen zw. Nachbarwänden ok (MM-Look).
- Alle Bilder (auch Texturen) m. FLUX wie geplant, ⊥ prozedural (Stephan 2026-12-21: 1 h Rechenzeit ok). Prozedural nur Platzhalter & SVG-Icons.
- Gleiche Figur auf mehreren Bildern (4 Helden: Porträt, Titel, Intro, Ende; Morvan: Monster, Intro, Ende) → fester Steckbrief `figuren.<name>` in `docs/bilder.json`, wortgleich in ∀ Prompts, + Seeds bis Figur passt.
- Schrift `Andika` (SIL OFL) lokal gebündelt.
- Bedienung: oben immer Leiste m. Home-Knopf & Zahnrad (auch Intro, Gebäude, Kampf, Ende). Eltern-Menü = Zahnrad 3 s gedrückt halten.
- Speicher blockiert (eingeschränkte Profile) → Spiel läuft im RAM, Warnhinweis.
- Eltern-Anleitung eigene Seite `eltern.html`, ⊥ Link aufs Repo.
- Layout-Lehren Finns Quest: ⊥ `position: fixed` über scrollendem Inhalt; kompakte Layouts für niedrige Querformat-Höhen (Fire 7, Handy quer); Eingaben unten anheften, Inhalt scrollt, Scroll-Hinweis ▼; Safe Areas (Notch, Home-Indicator).
- Spielprinzip Stufe 1 (MM5-nah, eigene Namen):
  - 4 feste Helden, ⊥ Gruppe erstellen, ⊥ Würfeln, ⊥ Völker. Jedes neue Spiel gleiche Startwerte & Startausrüstung (Namen Vorschlag):

    held|klasse|Kraft|Klugheit|Weisheit|Ausdauer|Tempo|Geschick|Glück|Start nah|Start fern|Start Rüstung
    ---|---|---|---|---|---|---|---|---|---|---|---
    Tom|Barbar|18|7|8|17|12|12|10|Keule|–|–
    Lia|Diebin|11|12|9|11|17|16|15|Dolch|Schleuder|–
    Ben|Kleriker|13|9|17|13|10|10|11|Keule|–|–
    Ida|Zauberin|8|18|11|9|12|13|12|Stab|–|Robe

  - Start knapp (V129, Stephan: „am Anfang mit fast nix“): 30 Gold, 6 Proviant, 2 Fackeln; nur Lia hat eine Fernwaffe; Rest aus Schmiede & Truhen (Schleuder & Kurzbogen immer billig in Sonnendorf). Schild nur Barbar & Kleriker (Zauberin & Diebin ⊥ Schild-Platz im Heldenbogen)

  - Namen kurz & lauttreu für Leseanfänger (Stephan 2026-12-22: „Anfangsnamen einfacher“; bis dahin Torvik, Lysa, Hagen, Mira). Interne Ids & Platzhalter bleiben `torvik` `lysa` `hagen` `mira`; alte Stände mit alten Standardnamen → neue beim Laden, eigene Namen bleiben.

  - Abgeleitet: Lebenspunkte (LP), Zauberpunkte (ZP), Rüstungsklasse, Trefferwert (Nah: Kraft/Geschick, Fern: Geschick).
  - Klassen-Rollen: Barbar viel LP, alle Nahwaffen, Bogen/Armbrust/Wurfwaffen, ⊥ Zauber. Dieb knackt Schlösser & entschärft Fallen, leichte Waffen, alle Fernwaffen, ⊥ Zauber. Kleriker heilige Zauber, stumpfe Waffen, Schleuder, Schild. Zauberer arkane Zauber, Dolch/Stab, Schleuder/Wurfdolch, nur Robe.
  - Zustände: vergiftet, schläft, bewusstlos (LP ≤ 0), tot (LP ≤ −Ausdauer). Heilung: Zauber, Tränke, Tempel, Rast — ⊥ für Tote; Tote nur durch Zauber „Erwecken“ oder Tempel „Wiederbeleben“ (Stephan 2026-12-21). Porträt: bewusstlos = „K.O.“, tot = 💀, schläft = 💤 (⊥ Smiley).
  - Erfahrung (EP) aus Kämpfen/Ereignissen; Stufenaufstieg nur in Trainingshalle gegen Gold, wenn EP reichen. Stufe 1 Spiel ≈ max. Stufe 7.
  - Zauber: 2 Schulen — arkan (Zauberer) & heilig (Kleriker). Lernen: in Magiergilde kaufen (einmalig Mitgliedschaft) | Schriftrolle im Dungeon lesen. Kosten ZP, starke Zauber zusätzlich Edelsteine. Je Zauber Mindeststufe, Einsatz Kampf | Erkundung | beides.
  - Gegenstände: Waffen (Nah, Fern), Rüstung (Körper, Schild, Helm), Schmuck (Ring, Amulett), Tränke, Schriftrollen, Schlüssel, Quest-Dinge. Gemeinsamer Rucksack der Gruppe (Stephan 2026-12-21) ≤ 40 Plätze; je Held nur angelegte Ausrüstung. Gold & Edelsteine gemeinsam. Proviant für Rast.
  - Ausrüstungsplätze je Held: Nahwaffe, Fernwaffe, Körper, Schild, Helm, Ring, Amulett. Zweihandwaffe ⊥ Schild.
  - Voraussetzungen je Gegenstand: erlaubte Klassen + ? Mindestwerte (z. B. Zweihänder Kraft ≥ 16, Langbogen Geschick ≥ 14) + ? Mindeststufe. Nicht erfüllt → im Rucksack (für gewählten Helden) markiert m. Grund („Kraft 16 nötig“), ⊥ anlegen.
  - Zufallsbeute: Truhen & besiegte Monster → Wurf auf Beutetabelle der Ebene (Gold, Edelsteine, Tränke, Rollen, Ausrüstung). Gegenstand = Grundtyp + ? Material (Eisen, Stahl, Silber … → Schaden/Rüstung +) + ? Zusatz (z. B. „Flammen-“, „der Stärke“ → Bonus). Seltenheit 1–4 steigt m. Ebene. Gefunden = sofort bekannt (⊥ Identifizieren). Stärke Zufallsbeute begrenzt je Ebene → Balance bleibt.
  - Fernkampf wie MM5: Fernwaffen (Kurzbogen, Langbogen, Armbrust, Schleuder, Wurfdolch, Wurfaxt) ⊥ Munition. „Schießen“ = ∀ Helden m. Fernwaffe schießen auf gewähltes Monster in Entfernung 2–3; direkt davor (Entfernung 1) ⊥ Fernangriff (Stephan 2026-12-21). Nahkampf nur Entfernung 1. Monster nähern sich pro Runde → Fernkampf lohnt vor Nahkampf. ∃ Monster m. eigenem Fernangriff (Schützen, Zauberer) → bleiben auf Abstand.
  - Stadt-Gebäude: Schmiede (kaufen/verkaufen), Magiergilde (Zauber), Tempel (heilen, wiederbeleben, entgiften, Spende → Segen), Trainingshalle (Stufe), Gasthaus (Proviant, Gerüchte/Hinweise).
  - Kampf rundenbasiert, Reihenfolge leicht/normal fest (Helden der Reihe nach, dann Monster), schwer nach Tempo (Helden & Monster gemischt). Monster in Entfernung 1–3, bis 3 nebeneinander, kommen pro Runde näher. Aktionen je Held: Angreifen (Entf. 1), Zaubern, Benutzen, Abwehren, Fliehen; Gruppen-Aktion „Schießen“ (s. o.); Gruppen-Aktionen „Vorgehen“ / „Zurückweichen“ (Stephan 2026-12-21: im Kampf gehen, um näher ranzukommen oder Abstand zu gewinnen; Gruppe bewegt sich 1 Feld auf der Karte, Monster-Entfernung −1 / +1); „Schnellkampf“ = Standardaktion ∀ Helden (Entf. 1 → Angreifen, sonst Schießen). Ziel per Antippen.
  - Erkundung: Türen, verschlossene Türen (Schlüssel | Dieb knackt | Zauber „Öffnen“ | aufbrechen m. Kraft), Geheimtüren, Fallen, Truhen, Hebel, Treppen, Teleporter, Brunnen (zeitweise Boni), Inschriften, Dunkelzonen (Zauber „Licht“), NPCs.
  - Rast überall außerhalb Kampf: kostet Proviant, heilt LP/ZP; ⊥ Zufallsbegegnung beim Rasten (Stephan 2026-12-21).
  - Zufallsbegegnungen im Dungeon + feste Begegnungen.
- Schwierigkeit (bei neuem Spiel wählen, im Eltern-Menü änderbar), Werte zentral `src/regeln/schwierigkeit.ts`:

  stufe|monster LP|monster Schaden|anzahl|zufall/schritt|goldverlust K.O.|wiederbeleben|rätsel
  ---|---|---|---|---|---|---|---
  leicht|×0,7|×0,6|−1 (≥1)|1 %|0 %|gratis|leicht
  normal|×1,0|×1,0|±0|2 %|25 %|Gold|normal
  schwer|×1,4|×1,3|+1|3 %|50 %|Gold|schwer

  Zufallsbegegnungen seltener (Stephan 2026-12-21: „zu viele Monster, gerade wenn man zurück will“): Raten oben; Schonzeit 25 Schritte nach jedem Kampf/Flucht & nach Treppe/Ebenenwechsel; auf schon betretenen Feldern halbe Rate.

- Rätsel: Typen Auswahl, Zahl (Ziffernblock), Wort (Buchstaben-Kacheln). Je Rätsel Varianten `leicht|normal|schwer`. ⊥ Tastatur-Eingabe nötig.
- Speichern: 3 Spielstand-Plätze (z. B. Finn, Papa). Autosave.
- Welt Stufe 1 (Vorschlag, änderbar): Land Dämmerau, Stadt Sonnendorf. Schattenmagier Morvan hat Sonnenkristall der Stadt geraubt → Stadt in Dämmerung. Dungeon „Die Tiefen unter Sonnendorf“: E1 Alte Keller (Ratten, Schleim, Fledermäuse), E2 Zwergenmine (Kobolde, Spinnen, Fallen, Hebel), E3 Kristallhalle (Golems, Skelettkrieger, Endgegner Morvan). Karten je 16×16.
- Lesen lernen + Spaß (Stephan 2026-12-21): Finn liest kurze Texte selbst (Meldungen, Knöpfe, Inschriften, Gespräche, Kampf-Meldungen) → ⊥ Vorlesen. Lange Texte (Intro, Geschichte zw. Ebenen, lange Aufträge, Ende) → Knopf „Vorlesen“ liest die aktuelle Folie & stoppt danach (Stephan 2026-12-21: Kind soll versuchen, die nächste Seite selbst zu lesen); laufender Satz farbig markiert → Mitlesen. Vorlesen im Eltern-Menü abschaltbar → ⊥ Vorlesen-Knopf überall. Silbenfarben wie Finns Quest (Sprechsilben abwechselnd blau/rot, Standard an, im Eltern-Menü abschaltbar). Grenze „lang“: zusammenhängender Text ≥ 40 Wörter. Intro bewusst lang (≈ 250–350 Wörter, 5–7 Folien).
- Vorlesen: Web Speech `de-DE`, Stimme ! offline auf Gerät (Android: Google-Sprachausgabe Deutsch offline laden; iOS: deutsche Stimme vorhanden; Fire: ? Amazon-Stimme, ungetestet). 1 Äußerung je Folie (Stephan 2026-12-21: Klick bei jedem Punkt war „kacke“); Satz-Markierung über `boundary`-Events. ∄ deutsche Stimme → Knopf weg, Hinweis im Eltern-Menü.
- Kampf-Effekte (Stephan 2026-12-21: „geile Effekte“, wenn Monster fällt): Canvas-Partikel über Sichtfenster. Treffer: Blut-Spritzer, Monster blinkt rot, Schadenszahl fliegt hoch, kurzes Wackeln. Kritischer Treffer: Mini-Zeitlupe + größerer Spritzer + Blitz. Monster besiegt → Tod-Effekt je Monster-Art (`blut` kleiner Spritzer, Monster sackt zusammen & verblasst, `knochen` Skelett zerfällt in Knochen-Splitter, `stein` Golem zerbricht in Brocken & Staub, `schleim` platzt in grüne Tropfen, `rauch` löst sich in Rauch & Funken auf, `kristall` zerspringt glitzernd). Endgegner: großer Lichtblitz, Bildschirm-Beben, Sonnenkristall leuchtet auf. Zauber-Effekte: Funken, Feuerball-Explosion, Eis, Heil-Licht. Beute: Münzen & Edelsteine funkeln.
- Blut kindgerecht (Stephan 2026-12-21): sparsam, klein, kurz (≤ 0,6 s sichtbar), dunkelrot, verschwindet ⊥ Pfützen/Flecken bleiben; ⊥ Fontäne, ⊥ Körperteile, ⊥ Schmerzensschreie. Effekt-Wucht über Licht, Funken, Wackeln, Ton statt über Blutmenge.
- Ton (Stephan 2026-12-21): kurze Geräusche per Web Audio API zur Laufzeit synthetisiert (Oszillatoren, Rauschen, Hüllkurven) → ⊥ Audiodateien, ⊥ Rechte-Fragen, ⊥ Precache-Größe. Geräusche: Schritt, Wand-Stoß, Drehen, Tür, Truhe, Hieb, Pfeil/Schuss, Treffer, Krit, Daneben, Monster fällt (je `tod`-Art), Zauber (je Schule/Art), Heilen, Münzen, Stufenaufstieg, Rätsel richtig/falsch, Endgegner-Finale. ⊥ Musik. AudioContext erst nach 1. Antippen (Autoplay-Regel iOS/Chrome). Eltern-Menü: Ton an/aus + Lautstärke.
- Effekte flüssig auf Fire 7: Partikel ≤ 300 gleichzeitig, `requestAnimationFrame`, Dauer ≤ 1,5 s (Endgegner ≤ 3 s), Antippen überspringt. Eltern-Menü „Effekte: voll | reduziert“; `prefers-reduced-motion` → reduziert.
- Nicht-Ziele Stufe 1: Außenwelt, Musik, Audiodateien, Tageszeit/Kalender, Bank, Söldner/Gruppe umbesetzen, Gruppe erstellen/Würfeln, Völker, Fertigkeiten-Kauf (Schwimmen, Bergsteigen…), Gegenstand-Identifizieren, verfluchte Gegenstände, Munition, Mehrspieler, Freitext-Eingabe.

## §I Schnittstellen

cmd: `npm run dev` → Dev-Server :5173, im LAN
cmd: `npm run build` → `dist/` statisch
cmd: `npm run preview -- --host` → LAN-URL fürs Tablet
cmd: `npm run check` → `tsc --noEmit`
cmd: `npm test` → Vitest inkl. Karten-Validator, Daten-Checks, Text-Lint, Blockliste
cmd: `npm run balance` → stdout je Begegnung × Schwierigkeit: Siegquote Referenzgruppe (Monte-Carlo, fester Seed), Ø Runden, Ø LP-Verlust; Exit ≠ 0 bei Verstoß V16
cmd: `python3 scripts/bilder.py gen [id…]` → `bilder-roh/<id>-<seed>.png` (gitignored); `sheet [id…]` → Kontaktbogen; `export` → `public/img/<id>.webp`, Icons → `public/icons/`
cmd: `python3 scripts/waende.py` → ∀ Kachelsatz: Texturen + `src/ansicht/slots.json` → `public/wand/<satz>/<slot>.webp` (Alpha, Abdunklung)
cmd: `python3 scripts/freistellen.py [id…]` → Monster-Grundbild → `public/monster/<bild>.webp` m. Alpha
doc: `docs/architektur.md` → Slices, Datei-Besitz, feste IDs, Ablauf-Verträge

data: `src/regeln/` → `helden.ts` (4 feste Helden: Startwerte, Startausrüstung), Klassen, Formeln (LP, ZP, Treffer nah/fern, Schaden, EP-Tabelle, Trainingskosten), `schwierigkeit.ts`
data: `src/daten/gegenstaende.ts` (Grundtypen, Materialien, Zusätze) `beute.ts` (Tabellen je Ebene) `zauber.ts` `monster.ts` `raetsel.ts` → Record<id, Def>
data: `src/welt/karten/<id>.ts` → `Karte`; `src/welt/index.ts` → `karten`, `start`
data: `src/ansicht/slots.json` → Slot-Geometrie (einzige Quelle für Python-Prerender & Renderer)
data: `src/welt/aussen/` → `gelaende.ts` (WELT_GELAENDE 160 Zeilen), `sektoren.ts` (offene Sektoren: Name, Stufe, Ebene, Begegnungen), `welt.ts` (Karte `welt`: tore, ereignisse "x,y"); Regeln `src/engine/welt/aussen.ts` (GELAENDE, sperre, Fähigkeits-Flags)
cmd: `python3 scripts/aussenwelt.py` → Planungskarte `docs/aussenwelt/` (welt.png, welt.txt, sektoren.json, fortschritt.json); Spiel-Gelände danach von Hand in `src/welt/aussen/gelaende.ts`

schema:
```ts
type Richtung = "N" | "O" | "S" | "W";
type Pos = { karte: string; x: number; y: number; blick: Richtung };
type Karte = {
  id: string; name: string;
  satz: "stadt" | "stein" | "kristall";   // Kachelsatz; E1 & E2 teilen "stein"
  raster: string[];         // (2h+1) Zeilen × (2b+1) Zeichen: Zellen auf ungeraden, Wände/Türen auf geraden Koordinaten
  ereignisse: Record<string /* "x,y" */, Ereignis[]>;
  begegnungen?: { tabelle: { monster: string; anzahl: [number, number] }[] };  // Zufall, Rate aus Schwierigkeit
  dunkel?: boolean;
};
type Ereignis =
  | { art: "text"; text: string[]; einmal?: boolean }
  | { art: "kampf"; gruppe: { monster: string; anzahl: number }[]; einmal: true; flag?: string }
  | { art: "truhe"; inhalt: Beute[]; schloss?: number; falle?: Falle; flag: string }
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
  | { art: "geschichte"; folien: { bild?: string; text: string[] }[]; flag?: string }   // lange Story-Texte, vorlesbar
  | { art: "ende" };
type MonsterDef = { id: string; name: string; bild: string; farbton?: number; lp: number; ruestung: number;
  angriff: { schaden: [number, number]; fern?: boolean; zustand?: "gift" | "schlaf" };
  tempo: number; ep: number; beute: string; tod: "blut" | "knochen" | "stein" | "schleim" | "rauch" | "kristall" };
type Wert = "kraft" | "klugheit" | "weisheit" | "ausdauer" | "tempo" | "geschick" | "glueck";
type Klasse = "barbar" | "dieb" | "kleriker" | "zauberer";
type Platz = "nah" | "fern" | "koerper" | "schild" | "helm" | "ring" | "amulett";
type GegenstandDef = {
  id: string; name: string; icon: string;   // icon = SVG-Symbol-id
  art: "waffe" | "ruestung" | "schmuck" | "trank" | "rolle" | "schluessel" | "quest";
  platz?: Platz; schaden?: [number, number]; zweihand?: boolean; ruestung?: number;
  boni?: Partial<Record<Wert, number>>;
  klassen: Klasse[]; braucht?: Partial<Record<Wert | "stufe", number>>;
  preis: number; seltenheit: 1 | 2 | 3 | 4;
};
type Zusatz = { id: string; name: string; fuer: Platz[]; boni?: Partial<Record<Wert, number>>; schaden?: number; ruestung?: number; preisFaktor: number; seltenheit: 1 | 2 | 3 | 4 };
type Gegenstand = { def: string; material?: string; zusatz?: string };   // Instanz im Save
type Beute = { gegenstand: string } | { tabelle: string; anzahl: number } | { gold: [number, number] } | { edelsteine: number };
type Raetsel = { id: string; varianten: Record<"leicht" | "normal" | "schwer",
  { frage: string[]; typ: "auswahl" | "zahl" | "wort"; loesung: string; optionen?: string[]; hilfen: string[] }> };
```

store: `localStorage["finns-magic.save.<platz>.v1"]` (platz 1–3) → `{ v: 1, schwierigkeit, gruppe: Held[] /* werte, lp, zp, stufe, ep, zustaende, ausruestung: Partial<Record<Platz, Gegenstand>>, zauber[] */, rucksack: Gegenstand[], pos, gold, edelsteine, proviant, flags[], gesehen: Record<karte, bitset>, rng, kampf?: Kampfstart, statistik: { spielzeitSek, kaempfe, siege, schritte, funde }, beendet? }`
store: `localStorage["finns-magic.settings.v1"]` → `{ schriftGroesse, vorlesen: boolean, silbenFarben: boolean /* Standard true */, effekte: "voll" | "reduziert", ton: boolean, lautstaerke: number /* 0–1 */, tastenhilfe }`
api: Web Audio `AudioContext` → synthetisierte Geräusche `spiele(geraeusch)`; ⊥ Dateien

ui: Startbildschirm → 3 Plätze (Gruppenbild, Stufe, Ort, Spielzeit) m. „Weiterspielen“ | „Neues Spiel“; Link „Für Eltern: Anleitung“ → `eltern.html`
ui: Neues Spiel → Schwierigkeit → Vorstellung der 4 Helden (Porträt, Klasse, 1 Satz) → Intro
ui: Erkundung quer → Leiste oben; Sichtfenster links; rechts Kompass + Steuerkreuz (↶ ↑ ↷ / ← ↓ →) + Knöpfe Untersuchen ✋, Karte, Zaubern, Rast; unten 4 Porträts m. LP/ZP-Balken & Zustand. Hochkant → Sicht oben, Porträts, Steuerung unten
ui: Tastatur → ↑/W vor, ↓/S zurück, ←/→ drehen, A/D seitlich, Leertaste untersuchen, M Karte, C zaubern, R Rast, 1–4 Held-Bogen, Esc schließen
ui: Held-Bogen → Werte, Zustände, 7 Ausrüstungsplätze, gemeinsamer Rucksack (antippen → Werte-Vergleich zur Ausrüstung des gewählten Helden, anlegen/benutzen/wegwerfen; Ablegen → zurück in Rucksack; nicht erfüllte Voraussetzung rot m. Grund; Filter „passt“ für gewählten Helden), Zauberbuch
ui: Fund → Gold/Edelsteine/Gegenstände direkt in Rucksack; Rucksack voll → wählen, was liegen bleibt
ui: Beute → Fund-Fenster nach Kampf/Truhe: Gegenstände m. Icon & Werten, Symbol der Helden, denen es passt
ui: Automap → Vollbild-Karte je Ebene, Pfeil = Gruppe, Symbole Tür/Treppe/Gebäude
ui: Minikarte (Stephan 2026-12-21) → in Erkundung immer sichtbar: Ausschnitt um Gruppe (≈ 7×7 Zellen), nur gesehene Zellen/Wände, Pfeil = Blick; quer im freien Platz rechts oben, hoch/niedrig als kleine Einblendung in Ecke der Sicht; antippen → Automap
ui: Kampf → Monster im Sichtfenster, Meldungsleiste, aktiver Held hervorgehoben, Aktionsknöpfe, „Schießen“ als großer Gruppen-Knopf, Ziel antippen; Pfeil-/Geschoss-Flug animiert; Treffer-, Krit-, Tod-, Zauber- & Beute-Effekte laut §C
ui: Geschichte (Intro, Zwischentexte, lange Aufträge, Ende) → Folien m. Bild (opt.) + Text, „Weiter“/„Zurück“; Knopf „Vorlesen“ nur bei ≥ 40 Wörtern → liest NUR die aktuelle Folie, markiert laufenden Satz, stoppt am Folienende (⊥ automatisch blättern); „Stopp“; Folie wechseln von Hand → Vorlesen stoppt
ui: Gebäude → Innenraum-Bild + Menü; Kaufen/Verkaufen m. Held-Auswahl
ui: Rätsel → Frage + Auswahl-Knöpfe | Ziffernblock | Buchstaben-Kacheln; falsch → nächste Hilfe
ui: Eltern-Menü (Zahnrad 3 s) → Schwierigkeit, Statistik, Notfall „Gruppe heilen & in die Stadt“, Spielstand löschen, Schriftgröße, Vorlesen
ui: Ende → Abschlussbild + Urkunde (Gruppe, Stufe, Spielzeit, Siege), Knöpfe ohne Scrollen sichtbar
ui: localStorage gesperrt → Speicher im RAM + Hinweis auf Startseite
api: Web Speech `speechSynthesis` `de-DE` → lange Texte am Stück vorlesen (1 `SpeechSynthesisUtterance` je Satz), abschaltbar
page: `eltern.html` (2. Vite-Eingang) → was, installieren, bedienen, Schwierigkeit, Eltern-Menü, Spielstände; ⊥ Link aufs Repo

assets: `public/img/*.webp` (Titel, Intro, Porträts, Gebäude, Ende), `public/wand/<satz>/*.webp`, `public/monster/*.webp`, `public/icons/*` (App-Icon 192/512 + maskable), `src/ui/symbole.svg` (Gegenstand-Icons, selbst gezeichnet), `src/assets/fonts/Andika-*.woff2`, `public/fonts/OFL.txt`
pwa: `manifest.webmanifest` → `display: "fullscreen"`, `orientation: "any"`, `lang: "de"`; Service Worker precache ∀ Assets
data: `docs/bilder.json` → `{ stil, figuren: Record<name, text>, bilder: [{ id, art: "bild" | "textur" | "monster" | "portraet", figuren[], szene, seeds[], gewaehlt: seed|null }] }`; App-Icon = Ausschnitt aus Titelbild
doc: `docs/bildstil.md` → Stilentscheidung, Ablauf, Freistellung, Textur-Regeln

## §V Invarianten

V1: Engine (Bewegung, Ereignisse, Kampf, Zauber, Laden, Rätsel) pur & DOM-frei; Zufall nur über Seed-RNG im Zustand → gleicher Seed + Eingaben = gleiches Ergebnis
V2: Karten-Raster: ∀ Zeile Länge 2b+1, Rand geschlossen, Zeichen ∈ Legende; Wand zw. 2 Zellen = 1 Zeichen → von beiden Seiten gleich
V3: ∀ `treppe`/`teleport`-Ziel ∈ begehbare Zelle; ∀ Ereignis-Zelle begehbar; ∀ Monster/Gegenstand/Zauber/Rätsel-id ∃
V4: ∀ Karte: von Start erreichbar (BFS über (Zelle, Schlüssel, Flags)) ∀ Pflicht-Zellen; ∀ erreichbare Zelle → ∃ Weg zurück in Stadt; Endgegner erreichbar. ⊥ Softlock
V5: ∀ Schlüssel für Pflichtweg ∈ erreichbar vor seiner Tür; verschlossene Pflicht-Türen ⊥ nur per Dieb/Zauber öffenbar (Schlüssel | Aufbrechen immer möglich)
V6: ∀ Rätsel auf Pflichtweg: ∀ Variante `hilfen` ≥ 2 & letzte nennt Lösung; Hilfe n nach n-tem Fehlversuch
V7: Bewegung: ⊥ durch Wand/geschlossene Tür; Drehen ändert nur `blick`; Seitschritt & Rückschritt = Bewegung ohne Drehen
V8: Renderer zeichnet fern→nah; ∀ Slot aus `slots.json`; pro Schritt ≤ 60 `drawImage` (inkl. Objekte & Deko), ⊥ Pixel-Schleifen zur Laufzeit; draußen (V101) zusätzlich ≤ `MAX_GELAENDE` = 60 Gelände-Figuren (nächste bleiben)
V9: `public/wand/<satz>/` ∀ Slot aus `slots.json` vorhanden ∀ Satz; Geometrie nur in `slots.json`
V10: Automap zeigt nur gesehene Zellen/Wände (besuchte kräftig, nur gesehene blass, V124); Geheimtür erst nach Entdecken; Pfeil = `pos.blick`; Truhen ⊥ auf Automap & Minikarte (V107)
V11: Autosave nach ∀ Schritt, Ereignis, Kampfende, Kauf; Reload → gleiche Pos & Zustand. Reload im Kampf → Kampf ab Kampfstart
V12: Save-Version ≠ v1 | kaputtes JSON → Hinweis „Spielstand unlesbar“ + Neustart-Option, ⊥ Absturz
V13: localStorage wirft → ⊥ leere Seite; Spiel läuft, Hinweis sichtbar
V14: Laufzeit ⊥ Netzwerk-Requests außer eigene statische Assets
V15: ⊥ Game Over: Gruppe ∀ tot|bewusstlos → Tempel Sonnendorf, LP 1 | wiederbelebt nach Schwierigkeit, Goldverlust laut Tabelle; ⊥ Verlust von Gegenständen/EP
V16: Balance (`npm run balance`, Referenzgruppe = 4 feste Helden m. erwarteter Stufe je Ebene & nur garantierter Ausrüstung (Start, feste Funde, bezahlbare Ladenware), ⊥ Zufallsbeute; Rast zw. Kämpfen): Siegquote ∀ feste Begegnung leicht ≥ 95 %, normal ≥ 80 %, schwer 50–90 %; Endgegner gleiche Schwellen
V17: Schwierigkeit wirkt nur über Faktoren aus `schwierigkeit.ts` & Rätsel-Variante (leicht = frei eingeben, Stephan: „auch auf einfach als Freitext, mit paar Buchstaben mehr“: Wort-Kacheln mit 2 Ablenkern | Ziffernblock, einfache Fragen; normal/schwer Typ frei auswahl|zahl|wort, abwechslungsreich: Reime, Reihen, Logik, Wochentage, Anfangsbuchstaben …; normal ≤ 3 Zahl-Rätsel; ≥ 1–2 schwerere auf Nebenwegen, Stephan: „nur einfache Mathe-Aufgaben“); Wechsel mitten im Spiel → ab nächster Begegnung/Rätsel
V18: Anlegen nur wenn Klasse ∈ `klassen` & ∀ `braucht` erfüllt (Werte inkl. Boni der übrigen Ausrüstung, Stufe); Zweihand ⊥ Schild; Zauber nur eigene Schule ab Mindeststufe; Zaubern prüft ZP & Edelsteine vor Abzug
V19: Stufenaufstieg nur in Trainingshalle, nur wenn EP ≥ Schwelle & Gold ≥ Kosten
V20: Gold/Edelsteine/Proviant ≥ 0; Verkaufspreis < Kaufpreis; Rucksack ≤ 40 → voll → Hinweis, ⊥ Gegenstand verloren (auch beim Ablegen/Tauschen)
V21: ⊥ Namen/Begriffe aus Blockliste `tests/blockliste.txt` (Might-and-Magic-Eigennamen: Orte, Figuren, Zauber, Monster) in `src/`, `public/`, `eltern.html`, `docs/bilder.json`
V22: Text-Lint: Satz ≤ 16 Wörter, Textfenster/Folie ≤ 60 Wörter, Knopf-Text ≤ 4 Wörter; lange Story → mehrere Folien, ⊥ längere Folie
V23: ∀ Bild ⊥ lesbare Schrift/Ziffern; ⊥ Gore & Horror-Fratzen (Sichtprüfung vor `gewaehlt`); ∀ Prompts enthalten `stil` aus `docs/bilder.json`
V24: ∀ Bild in `public/img|monster` & ∀ Textur hinter `public/wand` → Eintrag in `docs/bilder.json` m. Prompt & gewähltem Seed
V25: Touch-Ziele ≥ 48×48 px (Steuerkreuz ≥ 64 px bei Höhe > 720 px), Abstand ≥ 8 px; ⊥ Doppeltipp-Zoom, ⊥ Pull-to-Refresh, ⊥ Textauswahl auf Knöpfen
V26: ∀ Bildschirm (Start, Gruppe, Intro, Erkundung, Karte, Held-Bogen, Kampf, Gebäude, Rätsel, Eltern-Menü, Ende, `eltern.html`) × Geräte (Tab S5e quer/hoch, Fire 7/HD 8/HD 10, Tab A 8", iPad mini, iPhone 16 hoch/quer, Android-Handy) → ⊥ waagrechter Überlauf, ⊥ Überlappung, Steuerkreuz & Aktionsknöpfe ohne Scrollen sichtbar, Safe Areas frei
V27: ∀ Bildschirm Leiste m. Home & Zahnrad sichtbar; Android-Zurück ⊥ schließt App aus dem Spiel; Eltern-Menü nur per 3 s Halten
V28: Offline nach 1. Laden: Flugmodus → Spiel startet, alle Bilder da; Precache gesamt ≤ 40 MB
V29: Kampf: Reihenfolge schwer nach Tempo (Gleichstand → Held vor Monster, dann Seed), leicht/normal V84; bewusstlos/tot/schlafend ⊥ handelt; Nahkampf nur Entfernung 1
V30: 3 Spielstand-Plätze unabhängig; Löschen eines Platzes ⊥ berührt andere
V31: Neues Spiel → ∀ Held Startwerte & Startausrüstung exakt laut `helden.ts`, unabhängig von Seed & Schwierigkeit
V32: Zufallsbeute: ∀ Beutetabelle-Eintrag ∃ (Grundtyp, Material, Zusatz); Seltenheit ≤ Maximum der Ebene; ∀ Ebene ∀ Held ≥ 1 Ausrüstungs-Eintrag, den er benutzen kann; Wurf nur über Seed-RNG → gespeichert als `Gegenstand`-Instanz
V33: Fernkampf: „Schießen“ nur auf die vorderste Monster-Reihe (kleinste Entfernung mit lebenden Monstern; Stephan 2026-12-21: hintere Monster sind verdeckt) & nur wenn diese in Entfernung 2–3, Ziel in Entfernung 1 ⊥ (Knopf deaktiviert, wenn kein Monster in 2–3; Monster in 1 nicht anwählbar zum Schießen); gilt auch für Monster-Fernangriffe (Entf. 1 → Nahangriff); Held ohne Fernwaffe | bewusstlos | schlafend ⊥ schießt; ⊥ Munitionsverbrauch; Nahangriff bei Entfernung > 1 ⊥ möglich (Knopf deaktiviert)
V34: Bildumfang: `docs/bilder.json` ≤ 420 Motive (Texturen, Monster, Porträts, Gebäude, Story, Objekte, Personen je NPC, Helden-Figuren je Körperrüstung, Gegenstand-Bilder je Grundtyp; Stephan 2026-12-21: „reichlich Bilder, die Nacht durch generieren“), je ≤ 3 Seeds je Prompt-Version; FLUX-Gegenstand-Bilder erlaubt (SVG bleibt Rückfall); Spiel ohne `public/img|wand|monster` voll spielbar (Platzhalter)
V35: Vorlesen-Knopf ⇔ zusammenhängender Text (alle Folien einer `geschichte` | 1 Textfenster) ≥ 40 Wörter & Einstellung `vorlesen` an & ∃ Stimme `de`; Text < 40 Wörter ⊥ vorlesbar (⊥ Knopf, ⊥ Antippen-Vorlesen). Intro ≥ 40 Wörter → immer vorlesbar
V36: Vorlesen: liest Sätze der aktuellen Folie in Text-Reihenfolge ohne Lücke & ohne Doppel, stoppt am Folienende (⊥ Auto-Blättern); 1 Äußerung je Folie/Textfenster (⊥ je Satz: Sprachausgabe klickt zw. Äußerungen); Markierung = laufender Satz über `boundary`-Events, ohne Events ganze Folie markiert; lokale Stimme (`localService`) bevorzugt; Bildschirm verlassen | Folie von Hand wechseln | „Stopp“ → `speechSynthesis.cancel()`, ⊥ Weiterreden im Hintergrund
V37: Effekte & Ton nur Darstellung: Kampf-Ergebnis & Zustand identisch m. Effekten voll/reduziert/aus & Ton an/aus (Engine ⊥ kennt Effekte/Ton); Partikel ≤ 300; Dauer ≤ 1,5 s (Endgegner ≤ 3 s); Antippen überspringt; Blut-Partikel ≤ 40 je Effekt & ≤ 0,6 s; ⊥ Körperteile
V38: ∀ `MonsterDef.tod` ∈ Effekt-Liste; ∀ Effekt-Art ∃ Umsetzung & Geräusch
V39: Ton: ⊥ `fetch`/Audiodatei; AudioContext erst nach Nutzer-Geste; Ton aus | ∄ Web Audio → stumm, ⊥ Fehler; ⊥ Ton spielt weiter nach Verlassen/Pausieren der App (`visibilitychange` → suspend)
V40: Balance-Referenz folgt Fortschritt: Stufe & Ausrüstung je Begegnung = erwarteter Stand beim 1. Erreichen auf Pflichtweg (E1-Eingang: Stufe 1, nur Startausrüstung, ⊥ Ladenkäufe, ⊥ Rast-Annahme vor 1. Kampf); Referenz-KI = Schnellkampf-Logik (das drückt ein Kind). V16-Schwellen gelten damit
V41: Alter Spielstand m. `Held.inventar` → beim Laden in `rucksack` übernommen, ⊥ Gegenstand verloren, ⊥ „unlesbar“
V42: Minikarte zeigt dieselben gesehenen Zellen wie Automap (V10), ⊥ mehr
V43: Kampf-Bewegung: Vorgehen nur wenn vorderste Monster-Reihe Entfernung ≥ 2 & Feld voraus begehbar; Zurückweichen nur wenn Feld hinter Gruppe begehbar (⊥ durch Wand/geschlossene Tür); Bewegung = Gruppen-Aktion (verbraucht Zug wie Schießen); Monster folgen nach ihren Regeln; `pos` ändert sich mit; Reload im Kampf → Pos vom Kampfbeginn
V44: Silbenfarben an → ∀ Lesetext (Geschichte-Folien, Textfenster/Gespräch/Inschrift, Rätsel-Frage & -Hilfen, Gerüchte) Wörter in Sprechsilben abwechselnd `.s1`/`.s2` (je Wort neu ab blau), Satz-Markierung bleibt sichtbar, Wortlaut unverändert (textContent gleich); aus → normaler Text; Knöpfe/Meldungen/Werte ⊥ gefärbt
V45: Vorlesen aus (Eltern-Menü) → ⊥ Vorlesen-Knopf auf ∀ Bildschirmen, laufendes Vorlesen stoppt sofort
V46: Objekte sichtbar (Stephan 2026-12-21: Truhen nur auf Minikarte sichtbar): ∀ Zelle im Sichtfeld m. Truhe | Treppe | Brunnen | Person (Gespräch) | Sockel (Ende) | Teleporter → Objekt im Sichtfenster in Größe & Nebel der Tiefe gezeichnet, fern→nah m. Wänden verdeckt; Hebel & Inschrift als Wand-Deko; Zustand aktuell (Truhe offen nach Flag, Hebel umgelegt); `wenn`-Bedingung nicht erfüllt → ⊥ gezeichnet; Bild `public/objekte/<id>.webp` falls ∃, sonst gezeichnete Form
V47: Gespräch | Text | Inschrift | Brunnen-Text beim Betreten nur beim 1. Mal automatisch (Stephan 2026-12-21: „muss man nicht immer sehen“); danach still, erneut lesbar über ✋ (Untersuchen/Ansprechen) auf bzw. vor der Zelle; Effekte weiterhin nur 1×; gemerkt im Spielstand (Flag je Ereignis)
V48: Truhe & Brunnen ⊥ automatisch beim Betreten (Stephan 2026-12-21: „erst bei Klick“); Betreten → nur kurzer Hinweis in Meldungszeile („Eine Truhe. Tippe ✋.“); Aktion erst über ✋ auf der Zelle oder Antippen des Objekts im Sichtfenster (Tiefe 0; Tiefe ≥ 1 → Hinweis „Geht näher heran.“); Fallen der Truhe greifen erst beim Öffnen
V49: Schmiede-Sortiment zufällig (Stephan 2026-12-21): beim 1. Besuch per Seed-RNG gewürfelt (8–12 Ausrüstungsstücke, Material/Zusatz möglich, Seltenheit ≤ tiefste besuchte Ebene + 1, ≥ 1 Stück passend je Held, Doppelte erlaubt) & im Spielstand gespeichert; jedes Stück 1× → gekauft = weg; verkaufte Ware erscheint im Sortiment; Nachschub (neu würfeln) erst nach ≥ 3 Kämpfen seit letztem Nachschub; Tränke & Proviant unbegrenzt; Reload ändert Sortiment ⊥
V50: Held tot → ⊥ LP/ZP-Heilung durch Heil-Zauber, Gruppenheilung, Trank, Rast, Tempel-„Heilen“, Notfall bleibt (Eltern); nur „Erwecken“/Tempel-„Wiederbeleben“ machen lebendig; tot ⊥ handelt/schießt/zaubert; Schnellkampf heilt ⊥ Tote; Zauber/Trank-Ziel tot → Grund „Tom ist tot. Nur Erwecken hilft.“
V51: Gegenstand-Marken je Held (Rucksack, Fund, Schmiede) zeigen kleines Badge mit Verbesserung ggü. aktueller Ausrüstung dieses Helden am selben Platz: Waffe Ø-Schaden-Differenz, Rüstung/Schild/Helm Rüstungs-Differenz, Schmuck Summe Boni-Differenz; „+n“ grün, „−n“ rot, „=“ grau; nur wenn Held den Gegenstand benutzen darf; Held-Bogen-Rucksack: nur Badge des gezeigten Helden (Stephan), Fund & Schmiede: ∀ Helden
V52: Kampf ⇒ Monster immer sichtbar: Kampfbeginn (fest | zufällig | Reload) & Gruppe blickt auf Wand/geschlossene Tür/Tor → Gruppe dreht sich zur freien Seite (Reihenfolge: links, rechts, hinten); Monster-Entfernung ≤ Länge des freien Gangs voraus (Sichtlinie); nach Vor/Zurück gleiche Regel; ⊥ Monster hinter Wand
V53: Held-Bogen zeigt Ausrüstung als Figur (Stephan 2026-12-21: „Person mit den Slots“): Ganzkörperbild des Helden `img/figur-<id>.webp` (FLUX, freigestellt; fehlt → SVG-Silhouette) mit 7 Plätzen an Körperstellen (Helm Kopf, Amulett Hals, Körper Brust, Nahwaffe rechte Hand, Schild linke Hand, Fernwaffe Rücken/Schulter, Ring Hand); leerer Platz = Umriss; Gegenstand im Rucksack antippen → passende Plätze leuchten auf, Badge (V51) auch in der Detailansicht neben Werte-Vergleich; Platz antippen → Details/Ablegen; quer & hoch & Handy ohne Überlauf
V54: Rast ⊥ Zufallsbegegnung (Engine-Test)
V55: Zufallsbegegnung nur im Dungeon & draußen (V104), ⊥ Stadt, Rate aus `SCHWIERIGKEIT.zufall`, ⊥ während Schonzeit (`ruhe` > 0: nach Kampf-Ende/Flucht & Treppe/Teleport auf 25 gesetzt, −1 je Schritt); Feld schon betreten → Rate ×0,5
V56: Heldennamen änderbar (Stephan 2026-12-21): beim neuen Spiel in der Helden-Vorstellung & später im Held-Bogen; 1–12 Zeichen (Buchstaben inkl. ÄÖÜß, Leerzeichen, Bindestrich), leer → Standardname; gespeichert in `Held.name`; Inhaltstexte nennen Helden nur über Platzhalter `{torvik}` `{lysa}` `{hagen}` `{mira}` (Test: ⊥ Literal-Namen in `src/welt`), ∀ Anzeige & Vorlesen über `app.namen()`/`app.lesetext()`; Kampf-/Spielmeldungen nutzen `Held.name`
V57: Personen (Stephan 2026-12-21: „nur Interaktion, wenn ich sie anklicke“): Gespräch & Geschichte auf einer Personen-Zelle ⊥ automatisch beim Betreten, nur über Antippen der Person / ✋ „Ansprechen“ (Betreten → Hinweis „<Wer> ist hier. Tippe sie an.“); Inschriften ebenso nur über ✋/Antippen; Person ⊥ in Tiefe 0 gezeichnet (steht in ihrer Zelle, Gruppe auf derselben Zelle → Person nicht im Bild, Ansprechen über ✋), Füße auf Bodenlinie der Zelle, Größe ≈ 0,75 Wandhöhe der Tiefe
V58: Truhe 3 Zustände (Stephan 2026-12-21): zu → (Öffnen/Knacken/Aufbrechen über Antippen) → offen & voll (Bild `truhe-offen` mit Gold, Dialog schließt, ⊥ Beute automatisch) → Antippen „Nehmen“ → Fund-Dialog → leer (Bild `truhe-leer`, ⊥ weitere Interaktion außer Hinweis „Die Truhe ist leer.“); Zustände über Flags `<flag>-offen` & `<flag>` (geleert), alte Stände: `<flag>` gesetzt ⇒ leer; Truhen-Bild Unterkante auf Boden, ⊥ abgeschnitten, ⊥ Freistell-Reste
V59: Monster im Bild (Stephan 2026-12-21: „Spinnen fliegen in der Luft“): Unterkante Bildinhalt (Alpha-Begrenzung) auf Bodenlinie ihrer Entfernung (= Zellmitte-Boden wie Objekte V57); nebeneinander stehende Monster innerhalb der Bodenbreite des Gangs dieser Tiefe (⊥ in Seitenwand ragen), zu breit → gleichmäßig verkleinern/leicht überlappen; hintere Reihe zuerst gezeichnet
V60: Nebenaufträge (Stephan 2026-12-21: „zu wenig Rätsel/Aufgaben, auf mittel nur am Kämpfen“): ≥ 4 Aufträge von Stadt-Personen (`AUFTRAEGE` in `src/welt/auftraege.ts`, Typ `Auftrag`), Ziele in E1–E3 (gestohlene/verlorene Gegenstände art "quest", in Truhen/Verstecken, teils bewacht); Annehmen & Abgeben über Gespräch (Antippen, V57) mit `wenn`/`effekte`; Abgabe: `nimm` Gegenstand, Belohnung Gold + EP (+ teils besonderer Gegenstand), Meldung „Auftrag erledigt!“; Auftragsliste (📜) zeigt offene („Finde …“, „Bring es zu <Geber>“) & erledigte; quest-Gegenstände ⊥ verkaufen/ablegen/anlegen; Validator: ∀ Auftrag Gegenstand erreichbar, Geber-Gespräch existiert, Flags konsistent; ≥ 2 weitere Rätsel (E3 & Stadt/E1), Dungeon-Pfad je Ebene ≥ 2 Nicht-Kampf-Aufgaben (Rätsel, Auftrag, Hebel)
V61: Stapel: Gegenstände art trank | rolle | licht (Fackel) ohne Material/Zusatz stapeln (gleiche def → 1 Rucksack-Platz, `anzahl` ≤ 20, Anzeige „×n“); Fund/Kauf legt auf Stapel, Benutzen/Verkaufen −1, Stapel 0 → weg; alte Stände beim Laden zusammengeführt; Rucksack-Limit zählt Plätze
V62: Kampftempo einstellbar (Stephan: „Kampfanimation zu langsam“): `Einstellungen.kampfTempo` normal | schnell | blitz = Faktor 1 | 0,5 | 0,25 auf alle Kampf-Animationen & Pausen, Standard schnell; Umschalter ⏩ im Kampf (wechselt reihum, gespeichert) & im Eltern-Menü
V63: E2 ganz dunkel (Stephan): Karte E2 `dunkel` überall; ohne Licht Sichtfenster schwarz (⊥ Wände/Objekte), ⊥ neue `gesehen`-Felder, Minikarte zeigt nur Bekanntes; Licht (Zauber „Licht“ | Fackel) → normale Sicht; Licht endet → sofort schwarz + Meldung „Das Licht ist aus!“; Fackel (art licht, stapelbar, 60 Schritte) im Gasthaus kaufbar & 2 in Startausrüstung; Kampf im Dunkeln: Monster sichtbar (V52); E2 ohne Licht weiter lösbar (Validator ⊥ Licht nötig)
V64: Auftraggeber auf Karte: Auftrag angenommen ∧ ¬erledigt → Symbol 📜 an Geber-Zelle auf großer Karte & Minikarte (sichtbar auch wenn Zelle noch ungesehen); Gegenstand dabei → Symbol hervorgehoben
V65: Koordinaten wie „Schiffe versenken“: große Karte mit Spalten A, B, C … oben & Zeilen 1, 2, 3 … links (`feldName`/`spaltenName` aus `src/regeln/feld.ts`), eigene Position „Du bist auf C5.“; Auftragsliste: ⊥ Belohnung bei offenen Aufträgen (erst nach Abgabe), zeigt „<Geber> ist in <Ort> auf Feld B11.“ (Ort & Feld aus Karte abgeleitet, Test)
V66: Personen: je NPC eigenes FLUX-Bild `objekte/person-<bild>.webp` (gespraech.bild, Rückfall `person`); Person & Brunnen in Tiefe 1 stehen an der Vorderkante der Zelle (wirkt direkt davor, Stephan: „zu weit weg, obwohl direkt davor“), Höhe ≈ 0,8 Wandhöhe dieser Ebene, Füße auf Boden
V67: Ausrüstung am Helden sichtbar (Stephan: „Kettenhemd soll auch so aussehen“): Figurbild je (Held, Körperrüstung, die er tragen darf) `img/figur-<held>-<ruestungDef>.webp`, fehlt → Grundbild; Waffen/Schild/Helm/Schmuck/Tränke als FLUX-Gegenstandsbild `img/gegenstand/<def>.webp` (freigestellt) in Plätzen, Listen, Fund, Schmiede; fehlt → SVG
V68: Stadt verwinkelt (Stephan): Gassen mit Ecken, Sackgassen, kleine Plätze, ⊥ gerader Gang > 5 Felder; Größe 16×16 bleibt; alle Gebäude, NPCs, Rätsel, Keller erreichbar (Validator); alter Stand mit Position in Fels/Wand → Startfeld
V69: Bessere Gegenstände (Stephan): ≥ 12 neue Grundtypen (u. a. Runenaxt, Flammenschwert, Elfenbogen, Mithrilhemd, Drachenschuppen, Spiegelschild, Zwergenhelm, Kristallstab), neue Materialien (Mithril, Drachen) & Zusätze; Verteilung nach Ebene (E3 & Endgegner-nah beste), Schmiede-Sortiment je Fortschritt; V16/V32 bleiben grün
V70: Erzählerstimme (Stephan: „vernünftige Stimmen für die langen Intros“): vorab erzeugte Audios (XTTS-v2 lokal, männlicher Erzähler, Deutsch) für Intro, alle `geschichte`-Folien, Ende & Textfenster ≥ 40 Wörter → `public/stimme/<hash>.opus` (Hash = FNV-1a `vorleseId` des Textes mit Standardnamen) + `public/stimme/index.json` = Liste der Hashes; offline im Precache; Vorlesen spielt Audio ⇔ Hash(aktueller Text nach `app.namen`) ∈ Liste, Abspielfehler → Browser-Stimme, sonst Browser-Stimme (eigene Heldennamen → Browser); Markierung ohne boundary → ganze Folie; Stopp/Folienwechsel/Verlassen stoppt Audio; Erzeugung nur nach den Bildern, `taskpolicy -b`, nie parallel zu FLUX; Lizenz CPML = ⊥ kommerziell (auch Audios) → `docs/lizenzen.md`
V71: Vorlesen kostet Gold (Stephan): 2 Gold je Folie/Textfenster, abgebucht beim Start des Vorlesens; Intro gratis (vor Spielstart); zu wenig Gold → Knopf aus, „Zu wenig Gold.“; Knopf zeigt Preis „🔊 2 Gold“; Eltern-Menü kann Preis auf 0 stellen
V72: Stadtausgang (Stephan): Stadttor am Stadtrand, davor Torwache (eigenes Bild); Antippen → Hinweis auf die Sonnenwiesen & sichere Straße; seit V101 Tor passierbar (Blick zum Tor + vor) → Außenwelt
V73: ersetzt durch V77 (Personen versperrten Zellen → Sackgassen-Ecken & Marktplatz-Zugang dicht, B10)
V74: Freistellen Menschen (Stephan: „Figuren oft durchsichtig“): Helden-Figuren & `person-*` → Motiv-Maske Apple Vision (`scripts/motivmaske.swift`), dunkle Kleidung auf schwarzem Grund bleibt deckend; Monster, Gegenstände, übrige Objekte → Helligkeitsschlüssel (Leuchten, Ring-Löcher); ohne Vision → Schlüssel; Monster mit dunklen Schattenfurchen (Troll, Kobold, Keiler, Morvan, Golem, Wolf, Schleim) `motiv: true` → ebenfalls Vision (B15)
V75: Gebäude (Schmiede, Gilde, Tempel, Training, Gasthaus): Esc = „Hinaus“; offener Dialog darüber (Held-Bogen, Eltern-Menü) schließt zuerst sich selbst
V76: Wand-/Objekt-/Monsterbilder in geteiltem Speicher (∀ Renderer, Erkundung & Kampf) → neuer Bildschirm ⊥ Neuladen; ∀ fertig geladenes Bild → Neuzeichnen (rAF, gebündelt), ⊥ warten auf ganzen Satz; Fehlschlag | hängt > 15 s → Wand: nach 4 s erneut laden + zeichnen; Start lädt `stadt`→`stein`→`kristall` vor
V77: Person, Brunnen & Sockel stehen an einer Wand ihrer Zelle (`gespraech.wand`, sonst Rückwand der Sackgasse | erste Wand; keine Wand → Zellmitte wie bisher): Zelle begehbar, ⊥ versperrt; Betreten → „<Wer> ist hier. Tippe ✋.“ ⊥ Gespräch; ✋ | Antippen auf ihrer Zelle | von davor → Gespräch; Bild: Wand vorn → knapp davor, hinten → Vorderkante, links/rechts → an Seitenwand; eigene Zelle (Tiefe 0, Spalte 0) ∀ Blickrichtung sichtbar direkt vor der Gruppe, Wand links/rechts → zu dieser Seite versetzt (Stephan: „immer sehen, wenn man auf dem Feld ist“); Nachbarzelle neben der Gruppe ⊥; Validator: ∀ Person an `wand` | `tor`; draußen (V101) frei im Gelände
V78: Auftrag annehmen = Frage (Stephan: „Könnt ihr mir helfen?“): `gespraech.frage` → Dialog „Ja, wir helfen!“ | „Jetzt nicht“ (Esc); Ja → Effekte (Annehmen-Flag, Startgaben) + „Neuer Auftrag“; Nein → „Schade. Kommt wieder, wenn ihr Zeit habt.“, nächstes Ansprechen fragt erneut; Geben-Text endet ∀ mit „?“ (sonst + „Könnt ihr mir helfen?“)
V79: Spielstand als Datei (Eltern-Menü, je Platz): „Sichern“ → Download `finns-magic-platz<p>-<datum>.json` (laufendes Spiel vorher gespeichert); „Laden“ → Datei wählen, belegter Platz erst nach Rückfrage; Prüfung & Migration wie normales Laden (`importiereSpiel`), ungültig → „Diese Datei ist kein Spielstand.“ & Platz unverändert; Ziel = laufender Platz → zurück zum Start (Autosave ⊥ überschreibt)
V80: Steuerspalte ∀ Formate untereinander: Kompass & Vorräte oben, Minikarte, Steuerkreuz, Aktionen (Stephan); breites Querformat (≥ 16:9, Höhe > 560 px): Kreuzgröße aus Höhe (nutzt sie ganz), Spalte = Inhaltsbreite, Sicht (16:10) & Spalte dicht nebeneinander mittig, übrige Breite an den Außenrändern ⊥ Lücke dazwischen
V81: Objekt-/Personenbild lädt noch → nichts zeichnen (⊥ kurz fremdes Bild `person.webp` | Ersatzform); Rückfall erst nach Fehlschlag; Start lädt nach Stadtwänden ∀ Personen-, Objekt- & Monsterbilder vor
V82: Erledigte Aufträge: Geber-Marke 📜 bleibt auf Karte & Minikarte, ausgegraut (grau, blass) + grüner Haken ✓, Titel „<Wer> (erledigt)“, Legende „✓ erledigt“; offene wie V64
V83: Arena (Stephan: „Raum zum Trainieren“): Hof in Sonnendorf (6–10, 2–3, Eingang N bei 6,1), Kampfmeisterin Runa (eigenes Bild, Ostwand 10,2, Karte 🏆); Ansprechen → Auswahl `ARENA_KAEMPFE` (Leiter: 1. offen, nächster nach 1. Sieg im vorigen, gewonnene ✓ wiederholbar); Kampf auf `ARENA_START` (9,2 W, 3 frei voraus); ⊥ Tod (höchstens bewusstlos), ⊥ Beute, ⊥ Tempel/Goldverlust; danach Bewusstlose 1 LP; EP wie normal; Preis (Gold + teils Gegenstand) nur beim 1. Sieg; Balance V16 bei empfohlener `stufe` (normal ≥ 80 %, schwer 50–90 %)
V84: Zug-Reihenfolge leicht & normal fest, ⊥ Tempo (Stephan: „verstehen die Kids eh nicht“): Helden der Reihe nach (1. Held beginnt), dann Monster (Aufstellung), Endgegner-2.-Zug zuletzt; schwer V29
V85: Turmduell im Gasthaus (Stephan: „wie Arcomage, einmal am Tag, Gold bei Sieg“): eigenes Kartenspiel nach Arcomage-Regeln (⊥ arcomage-hd/Original-Karten: Bilder & Texte © Ubisoft, Repo öffentlich), deutsch, `src/daten/karten.ts` (≥ 20 eigene Karten, Farbe = Rohstoff 🧱 Steine | 💎 Edelsteine | 🐺 Tiere, Text ≤ 4 Wörter je Zeile), Engine pur & geseedet `src/engine/kartenspiel.ts`; Turm & Mauer, Schaden erst Mauer; Zug = Produktion → 1 Karte spielen (bezahlbar) | abwerfen → nachziehen; Sieg: Turm ≥ 50 | gegnerischer Turm 0; Gegnerin Wirtin Rosi (Stellungs-KI), Rosis Start je Schwierigkeit schwächer → einfach spielendes Kind gewinnt leicht ≥ 75 %, normal 55–80 %, schwer 35–60 %, ≤ 25 eigene Züge; einmal je Spieltag (V86): Start setzt `kartenTag` (Aufgeben/Neuladen zählt), Gasthaus zeigt dann nur „Ihr habt gerade gespielt. Kommt morgen wieder!“; Sieg + 50 Gold; Karten mit Bild (FLUX `img/karte/<id>.webp`, immer ganz sichtbar 4:3, Höhe ≤ 22vh bzw. ≤ 16vh bei Höhe ≤ 650px → schmaler statt beschnitten), ✚ spielen | ✕ wegwerfen je Karte (Tablet), Rahmen wie Sammelkarte (Goldlinie, Ecknieten, Pergament-Namensband, Kosten-Medaillon), Kartenzeilen mit Symbol wie das Spielfeld (🏰 Turm, 🧱 Mauer/Steine, 💥 Schaden, 💎, 🐺, ⛏️); Turm & Mauer als SVG vor Nachthimmel mit Mond & Hügeln (Sockel, Bogenfenster erleuchtet, Tor, Wehrgang, Schindeldach, wehende Fahne; Mauer mit Abdeckung, Zinnen, Schießscharten), Mauer beider Seiten zur Mitte
V86: Spielzeit (Stephan: „Tag und Nacht, Zeit pro Schritt“): `zeit` Minuten seit Tag 1 0:00 (fehlt → Tag 1, 8:00); Schritt + 5 min, Drehen 0; Rast = Schlaf bis nächsten Morgen 8:00 (vor 8 Uhr: selber Kalendertag) + Meldung „Tag n beginnt“; draußen (Ebene 0) Himmel dunkler je Uhrzeit (Stephan: „22–6 h dunkel“): Dämmerung 18–22 steigt, Nacht 22–6 voll, Morgen 6–8 hell werdend; Himmel stark, Szene leicht abgedunkelt (Renderer, `Sichtfeld.nacht`); 🌙 22–6 Uhr; Anzeige ☀️/🌙 „Tag n · hh:mm“ über den Vorräten
V87: Zauberbuch als Buch (Stephan: „eigenes Buch wie in HoMM3“): Ledereinband, 2 Pergamentseiten; links Kopf (Porträt, ZP, Edelsteine) + Bilder ∀ Zauber der Schule (gelernt farbig, ungelernt blass + 🔒 „Stufe n“), rechts gewählter Zauber groß (FLUX `img/zauber/<id>.webp`), Text, Einsatz, Kosten, Grund rot, „✨ Zaubern“; Lesezeichen = Zauberer (Erkundung), Reiter Alle | ⚔️ Kampf | 🧭 Erkunden (Start je Kontext); gleiche Komponente für Held-Bogen (nur lesen), Kampf (aktiver Held) & Erkundung; Esc/✕ schließt; hoch: Seiten untereinander
V88: Heimweg (Stephan: „erspart langes Zurücklaufen“): ⊥ Edelsteine; im Dungeon → Stadt (`START`) & merkt Ort in `rueckweg`; in der Stadt → zurück an `rueckweg` (danach gelöscht), ohne `rueckweg` ⊥ zaubern („Ihr wart noch an keinem anderen Ort.“); vorher Nachfrage mit Ziel („… bringt euch zurück: <Karte>, Feld F7. Wollt ihr dorthin?“ Ja, los! | Lieber nicht → Buch); Ankunft: Schonzeit, Karte gesehen
V89: Sieg über Morvan (Flag `morvan-besiegt`; Stephan: „Hella will noch den Kristall, obwohl ich ihn habe“): Ende auch bei Hella – ✋ → „Ist das der Sonnenkristall? …“ → Ende-Geschichte ab Sonnendorf-Folie (`ENDE_HEIMKEHR`, Bild bleibt) → Urkunde; Sockel in e3 bleibt 2. Weg; Leute (Pia, Jost, Kai) & Gasthaus-Gerüchte ⊥ Morvan-Dunkelheit, schicken zu Hella
V90: Karten-Symbole Tempel & Magiergilde gezeichnet (SVG, ⊥ Schriftzeichen; Stephan: „richtiges Kreuz“, „eindeutiger Zauberstab“): Tempel = lateinisches Kreuz, Gilde = Zauberstab mit Stern, Schmiede = Amboss mit Hammer, Gasthaus = Bierkrug mit Schaum (Stephan: „Schmiede größer, Gasthaus besser“), Zellen-füllend; gleich in Legende
V91: Rätselstein im Dungeon (Rätsel ⊥ Tor; Stephan: „falsch → HINFORT, wieder am Anfang“): Warnung „Vorsicht! Wer falsch antwortet, fliegt hinaus.“; 1. falsche Antwort → „HINFORT!“ (groß, 1,6 s) → Gruppe an Anfang der Ebene (Ziel der Treppe von oben), Schonzeit, Dialog „HINFORT! Ein Wirbel trägt euch zurück an den Anfang.“; Rätsel bleibt offen (⊥ Hilfen beim Stein); Tor-Rätsel (Pflichtweg) & Stadt ⊥ Strafe, Hilfen wie V6
V92: Edelsteine (Stephan: „wo bekommt man Kristalle her?“): Quellen Truhen, Rätselsteine, Monster, Endgegner + Magiergilde verkauft Mitgliedern 1 Edelstein je 30 Gold (Zeile über den Zaubern, ∀ Held)
V93: Weiterspielen nach dem Sieg (Stephan: „auch weiterspielen als Option“): Ende → `gewinne` (beendet, Flag `kristall-heim`, Sonnenkristall aus dem Rucksack); Urkunde: Drucken | Zum Start | „Weiterspielen“ → Gruppe auf Marktplatz (`START`), Schonzeit; danach ⊥ 2. Ende (Hella & Sockel), Hella/Pia/Jost/Kai danken, Gerücht „Ganz Sonnendorf feiert euch!“, Sockel in e3 leer
V94: Aus Gebäuden hinaus (Stephan: „muss mich erst drehen, das nervt“): „Hinaus“ & Weiterspielen eines im Gebäude gespeicherten Stands (Laden-Zelle, ⊥ Kampf) → Gruppe durch die Tür auf die Nachbarzelle, Blick weg vom Haus (Straße)
V95: Turmduell groß im Gasthaus angekündigt (Stephan: „größer als nur eine Zeile“): oben eigener Kasten mit Kartenfächer (3 Bilder), Titel „🏰 Turmduell mit Wirtin Rosi“, 2 kurze Sätze, großer Knopf „Spielen ▶“; gespielt → blass + „Kommt morgen wieder!“
V96: Rätselsteine (Stephan: „ein paar schwere Rätsel, auch bei Leicht“; Wort „Scherzfrage“ ⊥ im Spiel, Stein ruft „Rate mal!“, nur echte deutsche Rätsel ⊥ Übersetzungen): 5 Rätselsteine mit Wortspiel-Fragen, gleiche Frage in allen Schwierigkeiten (Buchstaben-Kacheln: leicht/normal 2 Ablenker, schwer 4): Kamm (Stadt 1,11), Nase (e1 15,2), Loch (e2 0,13), Flasche (e2 15,5), Buch (e3 0,0); Belohnung Gold + 1–2 Edelsteine; im Dungeon HINFORT (V91)
V97: Rätsel gelöst → Erfahrung (Stephan: „auch Erfahrung, wenn ich ein Rätsel löse“): jeder lebende Held + `RAETSEL_EP` je Ebene (Stadt 5, e1 10, e2 25, e3 50; draußen Ebene des Sektors; V117 Orte nach `ladenStufe`: Sonnendorf 5, Burg 25 – Stephan: „lächerlich wenig“), Fenster „Rätsel gelöst! Jeder bekommt n Erfahrung.“ (+ „… kann jetzt trainieren!“) vor dem Fund; gilt ∀ Rätsel (Tor & Stein)
V98: Klang (Stephan: „Kampfsound zu simpel, leises Geplänkel; Stadt freundlich, Dungeon dunkler“): weiter ⊥ Audiodateien (V39), alles Web-Audio-Synthese; Kampfgeräusche geschichtet (Hieb = Sausen, Treffer = Schlag + Metallklirren, Schuss = Sehne + Sausen + Tock, Krit mit Nachklang), je Abspielen ±6 % Tonhöhe, Hall (Faltung, Rausch-Antwort) je Ort; Hintergrundmusik `src/ton/musik.ts` generativ (nie gleich): Stadt C-Dur Laute/Flöte/Flächen/Trommel, nachts ruhig ohne Trommel; Dungeon d-Moll Brummen, Glocken, Tropfen, Grollen; Kristallhalle tiefer; Kampf a-Moll Trommeln & Bass; Überblenden 1,5 s; Musik ≈ 10 dB unter Geräuschen; Einstellung „Musik“ an/aus (Eltern-Menü, Standard an); Start-/Stadt-/Kampf-Bildschirm setzen die Stimmung
V99: Sprechende Tür (keller-tuer, Stephan: „Katze zu leicht – Bremer Stadtmusikanten“): alle Stufen „Wie viele Beine haben die Bremer Stadtmusikanten zusammen?“ = 14 (leicht Auswahl 12|14|16, normal/schwer Zahl); Tipp = 1. Gerücht („Esel, Hund, Katze, Hahn“); Gasthaus: 1 Gerücht je Spieltag, der Reihe nach (`geruechtTag`, `geruechtNr`), am selben Tag dasselbe + „Morgen gibt es ein neues Gerücht.“
V100: Gerüchte verfallen (Stephan: „Rätsel gelöst → Gerücht soll nicht mehr auftauchen“): `Geruecht = { text, bis? }`, `bis` = Flag des Geheimnisses (Tor-Rätsel, Schlüssel-/Geheimtruhe, Hebel, Morvan); gesetzt → Gerücht übersprungen, nächstes offenes der Reihe; ∀ `bis` ∈ Flags der Karten (Test)
V101: Außenwelt (Stephan: „mit den Sektoren starten, mit Monstern & Quests“): Karte `welt` aus Gelände (`KarteDef.gelaende`, 160×160 = 10×10 Sektoren à 16×16, Zeichen laut `GELAENDE`), Ereignisse über "x,y"; nur Sektoren aus `SEKTOREN` betretbar (sonst „Hier geht es noch nicht weiter. Bald …“); Stadttor Ost stadt (15,4,O) → welt Sonnendorf-Feld (72,68) über `KarteDef.tore`, zurück per Feld (V111); Gelände ohne Fähigkeits-Flag gesperrt m. eigenem Satz (Fluss/Untiefe → `kann-schwimmen`, Berg → `kann-klettern`, Schnee → `hat-fellmantel`, Schneeberg → beides, Wüste → `hat-wasserschlauch`, Vulkan → `hat-hitzeschutz`, Meer → `hat-boot`; Gipfel & Mauer nie) – gilt für Gehen & Kampf (`kanteAktuell`); Wände nur an Mauern (Stadt `S`, Haus `h`) & Toren; Ansicht: Taghimmel, Boden je Zelle nach Gelände, Figuren (Baum, Tanne, Busch, Hügel, Berg; Bild `objekte/gelaende-*.webp`, sonst gezeichnet), Fernsicht bis Tiefe 8 im Dunst, Mauern fern als Block, Haus m. Dach; Berge verdecken Automap-Sicht dahinter; Titel = Sektor, Automap = Weltkarte (V107; Geländefarben, Feld A–P/1–16), Orte „<Sektor> (F5), Feld A5“; Musik „wiese“ am Tag; Beute-Ebene je Sektor
V102: `sperre`-Ereignis: Zelle zu, solange `wenn` gilt (Satz beim Versuch); Person auf gesperrter Zelle von davor ansprechbar; Rätsel einer Person folgt ihrem Gespräch (Brückentroll Knorz an der Alten Brücke: Rätsel gelöst → Brücke frei); Validator: Person-Rätsel vom Nachbarfeld lösbar
V103: Auftrag mit `beweis`-Flag statt Gegenstand (Monster vertreiben | Botengang): geschafft ⇔ Flag (Status „gefunden“, Liste „Geht zurück zu <Geber>!“), Abgabe ⊥ `nimm`; ∀ Auftrag genau eins von `gegenstand` | `beweis`, Beweis = Flag genau eines festen Kampfs | genau eines Gesprächs einer anderen Person (Botengang: Geber gibt Ding beim Annehmen, Empfänger `nimm` + `setze` Beweis); Aufträge draußen: Dinge in Truhen ∈ beliebiger Karte (Außenwelt, Höhlen)
V104: Zufallsbegegnung draußen: Tabelle, Beute-Ebene & Balance-Stufe des Sektors (`Sektor.stufe`); auf Straße & Brücke Rate ×0,5; Balance (V16) ∀ feste Kämpfe draußen & ∀ Zufallsbegegnung je offenem Sektor an typischer Stelle
V105: Boden draußen (Stephan: „Wiesen & Fluss mau“): Textur je Gelände (`BODEN_TEXTUR` → `public/img/boden/<art>.webp`, FLUX, beim Export nahtlos), Kachel = ½ | 1 Zelle, Kachelkanten = Zellkanten (Schritt → Boden wandert genau 1 Zelle), perspektivisch in Tiefenscheiben (nah 6, mittel 3, fern 1); Tönung für Meer/Sumpf/Hügel/Brücke; Dunst als 1 Verlauf über ganzen Boden (nur Tiefe ↔ Bildzeile); fehlt Bild → Farbe + kleines Muster; Figuren: Birke im Wald, Blumen & Felsen auf Wiese, Felsen auf Hügeln, Schilf am Flussufer (`FernZelle.ufer`); Budget V8 + `MAX_GELAENDE` bleibt
V106: Burg Sturmwacht & Höhlen (Stephan: „Burg, restliche Sonnenwiesen, kleine Höhlen“): Karte `burg` (16×16, Satz `burg`, ebene 0) Burgtor Süd (8,15,S) → welt Burg-Feld (88,48), zurück per Feld (V111); Thronsaal (Königin Aurelia), Turnierplatz (Ritter Bertram), Burgküche (Koch Kuno), Kerker-Vorraum (Grimm, Treppe → `verlies`), Kapelle/Waffenkammer/Ritterschule = Tempel/Schmiede/Training; Sektoren C5 Kornfelder, D6 Bienenwiese, E6 Dämmerhain, F6 Mühlenufer offen; Höhlen (ebene 1, Satz `stein`, `KarteDef.stufe` = Balance-Stufe): `koboldhoehle` (Eingang 42,79), `spinnenhoehle` (70,90), `verlies`; Eingang draußen = Treppe → Objekt `hoehle` (Felshügel m. Öffnung, Karte ▼); 5 Aufträge über mehrere Gebiete (Krone ← Koboldhöhle, Riesenspinne, Schlüsselbund ← Verlies, Mehl Mia → Kuno, Hornissen bei Emil)
V107: Weltkarte & Karten (Stephan: „in der Übersichtskarte scrollen“, „Worldmap im Spiel sehen“, „Truhe ⊥ Minimap“): draußen Automap = Weltkarte aller offenen Sektoren + 1 Sektor Rand (`weltBereich`, fest), großes SVG zum Scrollen/Ziehen, beim Öffnen auf Gruppe zentriert, Sektorgrenzen gestrichelt, Sektorname sobald dort etwas gesehen, Spalten/Zeilen (V65) im eigenen Sektor; in Stadt/Burg/Höhle Knopf „Weltkarte“ ↔ „Ortskarte“ (sobald Welt gesehen; Pfeil am Ausgang dieser Karte, `weltOrt` folgt Treppen & Toren); Truhen ⊥ Kartensymbol; Gruppen-Schießen = Salve: alle Schüsse gleichzeitig (Versatz 120 ms), danach Treffer/Tod gemeinsam
V108: Trolllöcher (Stephan: „paar Trolllöcher“): 3 Mini-Höhlen (`trollloch-korn` 34,65 | `trollloch-weide` 75,48 | `trollloch-muehle` 80,90; 4×3, Stufe 2): Gang → Kammer mit Troll (+ Ratten) → Schatztruhe (e2-Tabelle, Gold, Edelsteine) + Ecktruhe; Monster `troll` (Bild `troll`)
V109: Schmiede (Stephan: „zwischen Waffen, Rüstungen und Sonstiges wechseln“): 2. Reiterzeile Waffen (nah|fern) | Rüstungen (Körper|Schild|Helm) | Sonstiges (Rest, Tränke) für Kaufen & Verkaufen; Heldenbogen zeigt nur Plätze, die die Klasse belegen kann (`plaetzeVon`; Zauberin & Diebin ⊥ Schild), angelegtes bleibt sichtbar; Knopf-Pfeile als CSS-Dreieck (`.pfeil-vor`/`.pfeil-zurueck`), ⊥ „▶“/„◀“ (Samsung zeigt sie als blau-weißes Emoji)
V110: Stadtpässe (Stephan: „für jede Stadt ein Pass, draußen finden oder Quest lösen“): ∀ Ort-Feld welt (`treppe` mit `ort`, V111) → Karte ebene 0 ≠ `stadt` ! `sperre` auf dem Feld mit `wenn: {nicht: {hat: <pass>}}` + Text mit „Pass“; Pass = Gegenstand art `schluessel` (⊥ verkaufen/wegwerfen, bleibt im Rucksack), ∃ als Truhen-Inhalt | Gespräch-`gib`; Sonnendorf (Heimat) ⊥ Pass; Burg: `burgpass` ← Wächter Udo (89,48, neben dem Burg-Feld), Auftrag `pass-udo` „Ratten im Kornfeld“ (5 Riesenratten 38,72, C5; 3 → schwer 97 % > V16)
V111: Orte als ein Feld (Stephan: „Städte genau ein Feld, wie ein Eingang oder ’ne Treppe, feines Stadtbild wie bei Might and Magic“ – Name nur hier, ⊥ src/public): Stadt/Burg draußen = 1 Feld mit `treppe` + `ort` (Bild `objekte/ort-<ort>.webp`, FLUX, freigestellt); Schritt aufs Feld → in den Ort; Stadttor → zurück aufs Feld (`durchsTor` löst dort Treppe ⊥ aus, Texte schon); Ortsbild als Gelände-Figur (auch fern bis `FERN_TIEFE`, außerhalb Budget, sonst nichts auf dem Feld), kein Objekt; Karte 🏰; ⊥ Mauerblöcke `S` in offenen/angrenzenden Sektoren: E5 Sonnenfelder (Sonnendorf 72,68, Felder, Teich, Wäldchen; offen), F3 Hügelland hinter der Burg (Burg-Feld 88,48 in F4); Gegenstück-Tor im Ort führt auf dieses Feld
V112: Türen je Geschäft (Stephan: „pro Geschäft eine eigene gestaltete Tür“, „Burgtür passend“): Tür in eine Laden-Zelle → `SichtWand` `tuer-<gebaeude>`; Tür ! zum Mauerwerk ihres Ortes passen (Stephan: „passt doch nicht zusammen“): FLUX-Tür je Ort im Stil seiner Mauer gemalt (Stadt: dunkle Fachwerkbalken, Burg: dunkelgrauer Granit; `tueren/<satz>-<gebaeude>.webp`, Satz-Tür `tueren/<satz>.webp`, Stadt/Burg/Stein), samt Rahmen freigestellt (`scripts/bilder.py` Art `tuer`); `scripts/waende.py` setzt sie mittig unten in die Mauer (Mauer läuft ringsum), rechnet großflächiges Licht im Türbild heraus, gleicht Helligkeit an und färbt den Rahmen ins Material der Mauer (`RAHMEN_ART`: Stein → Farbe/Kontrast der Mauersteine; Fachwerk → Farbe/Kontrast der dunklen Balken, nur Pfosten & Sturz, Türblatt bleibt) → je Satz laut `ladenTueren` (slots.json: stadt 5, burg 3) eigene Slot-Dateien
V113: Dächer (Stephan: „ggf. Dächer“): in der Stadt (Satz `stadt`, nicht draußen) über jeder Wand, die zur Gruppe zeigt, ein Ziegeldach (Pfade, ⊥ Bild, ⊥ drawImage): Traufe = Mauerkrone, First +0,34 hoch & 0,5 Zelle zurück, Ziegelreihen, dunkle Traufe; Seitenwände mit Dach (V140), Tor ⊥
V114: Waren je Ort (Stephan: „Gegenstände in der ersten Stadt nicht so gut wie in der zweiten“): Schmiede-Sortiment je Karte (`Spielstand.schmieden[karte]`, alter Stand `schmiede` → `stadt`); `KarteDef.ladenStufe` L (fehlt → 1; Burg 2): Seltenheit ≤ min(Max_L, tiefste Ebene + L), Max 1→2, 2→4; ab L 2 nur Stücke ab Seltenheit L (falls vorhanden, je Held ≥ 1 passend); Material/Zusatz 15/5 % (L1) | 45/30 % (L2); große Heiltränke ab Ebene + L − 1 ≥ 2
V115: Offene Türen (Stephan: „wenn ich durch eine Tür durchgegangen bin, soll die offen bleiben“): Schritt durch eine Tür (Kante `tuer`, auch aufgeschlossen) setzt `durch:<kante>` (kantenFlag); Ansicht zeigt sie dann von beiden Seiten als `tuer-offen`: Rahmen bleibt, Öffnung durchsichtig (Gruppe sieht hindurch, verdeckt nichts), Türblatt steht innen offen; Bild je Satz `tueren/<satz>-offen.webp` (FLUX, schwarze Öffnung → durchsichtig), ohne Bild Durchgang im Türfeld; Ladentüren ⊥ offen (fallen hinter euch zu); offen stehende Tür auch rückwärts/seitwärts passierbar (Stephan: „durch eine geöffnete Tür auch rückwärts“), geschlossene nur vorwärts
V116: Personenbild nach Zustand (Stephan: „ihr wurde eine Krone gestohlen? was hat sie auf dem Kopf?“): Bild = `bild` des gerade gültigen Gesprächs der Zelle; `auftragsGespraeche(…, bildDanach)` → Königin Aurelia ohne Krone (`aurelia`, nur Haarreif), nach dem Auftrag mit Krone (`aurelia-krone`); Bild muss zur Geschichte passen
V117: Rätsel-Erfahrung nach Ort (Stephan: „Rätsel in der zweiten Stadt geben lächerlich wenig XP“): Orte (ebene 0, ⊥ draußen) zählen wie Ebene 2·(`ladenStufe` − 1) → Sonnendorf 5, Burg 25; V97 sonst unverändert
V118: Hügel draußen (Stephan: „komische Hügel, sieht nicht fertig aus“, „Hügel sehen noch ganz schlimm aus“): Hügelland `n` = wildes Grasland mit Felsen (30 %), Büschen (40 %) und mal einer Birke (10 %), Boden leicht trockener getönt; ⊥ Kuppen-/Hügel-Figuren (flache Halbkreise, Maulwurfshügel, abgeschnittene Hügelketten wirkten unfertig)
V119: Himmel draußen (Stephan: „die Wolken sehen ganz schlimm aus“): gemalter Rundblick `img/himmel/tag.webp` (FLUX Art `himmel`, Bild + Spiegelbild → waagrecht nahtlos) als Muster, je Blickrichtung ein Viertel gedreht, unten in den Horizont-Dunst; ⊥ gezeichnete Ellipsen-Wolken; Bilder nacheinander mit Abkühlpause (`BILDER_PAUSE`, Stephan: „Pause, damit mein Rechner nicht pustet“)
V120: Treppe, Höhleneingang & Stadt/Burg-Feld ⊥ automatisch (Stephan: „nicht automatisch die Minen betreten … nochmal Space drücken, ggf. mit Frage“): Betreten → Folge `treppe` = Frage mit 2 Knöpfen (Stadt/Höhle „<Name> betreten?“ Hineingehen; hinaus „Hinausgehen?“ Hinaus; sonst „Treppe nach unten/oben. Hinab-/Hinaufsteigen?“ Hinab/Hinauf | Bleiben); Enter/Leertaste = ja, Esc = Bleiben; auf dem Feld stehend ✋/Leertaste fragt erneut; erst `nimmTreppe` wechselt Karte (Schonzeit wie bisher); Teleport bleibt sofort; Ankunft per Tor ⊥ Frage
V121: Höhlen immer dunkel (Stephan: „in einer Höhle sollte es immer dunkel sein, da muss man Licht zaubern“): Koboldhöhle, Spinnenhöhle, Trolllöcher `dunkel` wie E2 (V63) → ohne Licht schwarz, Hinweis „Es ist stockdunkel …“ beim Hineingehen; Licht-Zauber | Fackel
V122: Truhen mal leer (Stephan: „es kann auch mal ne Kiste leer sein“): Glückstruhe (Inhalt nur `tabelle`/`gold`, ≥1 Eintrag) beim Öffnen mit `LEER_CHANCE` 20 % leer → Meldung „Die Truhe ist leer. Schade!“, Flag gesetzt (Bild `truhe-leer`, ⊥ Nehmen); Truhen mit festem Fund (Gegenstand, Edelsteine, Auftrag) ⊥ leer; Falle springt trotzdem
V123: Kampf – nichts vor den Monstern (Stephan: „mach bitte, dass im Kampf nichts vor den Monstern steht“): Objekt | Gelände-Figur (⊥ Mauer/Dach) mit Tiefe ≤ Entfernung eines Monsters, deren Bildrechteck dessen Rechteck schneidet → nicht gezeichnet (davor & daneben in seiner Zelle); dahinter & abseits bleibt
V124: Karte: besuchte Felder kräftig, nur gesehene blass (Stephan: „bei M&M nur Felder, wo man war … so weiß man genau, dass man da schon war“): `MapZelle.besucht`/`MapKante.besucht` aus `besucht`-Bitset (Mauerfeld draußen neben besuchtem = besucht); Klasse `blass` (Deckkraft 0,38) für Zellen, Symbole, Wände, Türen; Legende „da wart ihr“ / „nur gesehen“; Automap, Weltkarte & Minikarte gleich
V125: Gebietsstufe = Ziel-Heldenstufe beim 1. Betreten, ∀ Ort eine Zahl (Stephan: „XP und Gold sollen zum Schwierigkeitsbereich passen“, „erst die Stadt fertig, früher raus möglich aber extrem schwer“): Karten `KarteDef.stufe` (Sonnendorf 1, E1 1, E2 2, E3 4, Burg 8, Verlies/Koboldhöhle/Spinnenhöhle 8, Trolllöcher 9, Windhafen 9, Kanalisation 9), Morvan 5; draußen `Sektor.stufe` (Sonnenfelder, Schafweide, Silberufer, Rübenhof 7; Sternwarte, Alte Brücke, Kornfelder, Bienenwiese, Dämmerhain, Mühlenufer 8; Westküste & Windhafen-Sektor 9); `gebietsStufe(k, pos)` einzige Quelle
V126: Monster-Stufe: `MonsterDef.stufe` = Stufe, für die seine Werte gelten; Kampf im Gebiet S > def.stufe (Δ) → `monsterWerte(id, S)`: LP ×(1+0,3Δ), Rüstung +⌊0,5Δ⌉, Treffer +Δ, Schaden ×(1+0,15Δ), EP ×Abstand(S)/Abstand(def.stufe), Beute-Tabelle nach S (≤2 e1, ≤4 e2, ≤6 e3, sonst `land`); Δ ≤ 0 → unverändert; `KampfMonster.stufe` merkt die Stufe (Reload gleich)
V127: Abseits der Wege gefährlicher (Stephan): draußen Feld ohne Straße/Brücke/Ort im Umkreis 1 = abseits → Zufallskampf Stufe S+2, Rate ×1,5; Straße/Brücke ×0,5 (V104); feste Kämpfe ohne Aufschlag
V128: Erfahrung & Gold nach Gebietsstufe: Abstand(S) = EP für Stufe S − EP für S−1; Rätsel → jeder 40 % Abstand(S) (Sonnendorf 12 … Stufe 9 140; ersetzt `RAETSEL_EP`/V117); Auftrags-Lohn ~ 50–70 % Abstand(S) EP je Held + Gold für ~1 Ausrüstungsstück der Stufe; Truhen draußen `truhe-land`; Training −40 % (Stephan: „Trainieren etwas günstiger“)
V129: Start knapp (Stephan: „am Anfang mit fast nix“, „nur 1–2 Helden eine Fernwaffe“): Tom Keule, Lia Dolch + Schleuder, Ben Keule, Ida Stab + Robe; sonst ⊥ Rüstung; 30 Gold; Sonnendorfer Schmiede führt immer billige Fernwaffen (Schleuder, Wurfdolch, Kurzbogen) → wer klug kauft, hat es leichter
V130: Balance mit Ausrüstungsstand (Stephan: „ohne optimale Ausrüstung machbar, mit guter easy“): Referenzgruppe je Stufe S mit `einfach`-Ausrüstung (Seltenheit des vorigen Abschnitts, typische Funde) erfüllt V16; mit `gut` (beste Seltenheit des Abschnitts, je Held Fernwaffe) normal ≥ 95 %; abseits (V127) mit Referenz S+2; `npm run balance` prüft beides
V131: Nach Morvan weiter (Stephan: „am Ende der ersten Stadt ein Auftrag zur zweiten“): `kristall-heim` → Bürgermeisterin Hella gibt Auftrag „Brief nach Windhafen“ + `hafenbrief` (= Pass Windhafen); Westküste (C6) & Windhafen-Sektor (B6) offen; Windhafen = Ortsfeld (V111) mit Sperre ohne Brief
V132: Windhafen (2. Stadt): eigene 16×16-Karte, Satz `hafen` (weiß verputzte Häuser, Kopfstein am Kai), alle 5 Läden (Tempel, Gasthaus, Schmiede, Gilde, Training) mit eigenen Türen, `ladenStufe` 3 (bessere Ware, Stephan: „je später desto bessere Sachen“), Bewohner Hafenmeisterin Wiebke, Kapitän Hinnerk, Fischerjunge Jan; Gilde/Gasthaus/Tempel wie Sonnendorf, Preise gleich; eigene Gasthaus-Gerüchte (`HAFEN_GERUECHTE`); K.O. in Windhafen/Kanal/Westküste (mit Brief) → Tempel Windhafen (`TEMPEL_WINDHAFEN`, V15)
V133: Kanalisation unter Windhafen (Stephan: „Kanalisation mit Wasser, von Ungeziefer befreien“): Satz `kanal` (Ziegel, Wasser im Gang), dunkel nur abschnittsweise, Ungeziefer Kanalratte, Riesenassel, Kanalschleim, Schlammkrebs, Endgegner Rattenkönig; Auftrag Wiebke „Ungeziefer im Kanal“
V134: Werte erklärt (Stephan: „nicht klar, was Kraft, Klugheit, Ausdauer bringen“): Heldenbogen je Wert Kurzerklärung als `title` (Maus) + Antippen (Tablet), Texte aus dem Formelcode belegt; gleiche Texte in eltern.html
V135: Botengang in eine ferne Stadt (`Auftrag.empfaenger`, Hellas Brief): Geber gibt Ding beim Annehmen (`extraGeben`), Abgabe + Lohn + `erledigt` beim Empfänger (`botengangAbgabe`, nur nach `angenommen`), Geber hat ⊥ Abgabe-Gespräch, danach nur Dank; Ding bleibt (Brief = Pass V110); Auftragsliste zeigt den Ort des Empfängers; ∀ Auftrag genau eins von `gegenstand` | `beweis` | `empfaenger`
V136: Stadtflächen (Stephan: „Städte nicht 0815, gerne größer“): Raster-Zellen `=` Wasser, `*` Baum (⊥ begehbar, Sicht frei, Kanten dorthin offen, Satz „Dort ist Wasser.“ / „Dort steht ein Baum.“), `,` Wiese (begehbar), `%` Holzbrücke/Holzsteg (begehbar, Bohlen quer zur Laufrichtung, Geländer zum Wasser, Wasser fließt darunter weiter ⊥ Kaimauer); Sichtfenster: Wasser/Wiese als Boden bis Tiefe 6 (gleiche Abdunklung wie Wände), Kaimauer am Wasserrand, Baum = Objekt; Schmuck `deko` (Boot, Marktstand, Busch) nur zu sehen, ⊥ antippen; Karte färbt Wasser/Bäume/Wiese wie draußen
V137: Stockwerke (Stephan: „Burg geht nach oben, hat einen Kerker“): `KarteDef.stockwerk` (0 Erdgeschoss, 1 Obergeschoss, 2 Turm); Treppe hinauf/hinab (Frage, Text, ▲▼, Treppenbild) nach `ebene − stockwerk`; Sätze `palast` (Burg innen, Decke) & `kerker` (Kerker)
V138: Städte groß & eigen: Sonnendorf wächst nach Osten/Süden (Kern & Koordinaten bleiben: Start, Tempel, Arena, Keller), Mühlbach, Teich, Obstgarten, Marktstände; Windhafen mit Hafenbecken, Stegen, Booten, Mole & Leuchtturm, Fischmarkt; Burg Sturmwacht = Erdgeschoss (Hof, Garten) + Palas (Thronsaal, Bibliothek, Schatzkammer) + Turm (Wehrgang) + Kerker (Zellen); Bewohner auch andere Wesen (Stephan: „müssen nicht Personen ähneln“): Frosch Lorenz, Igelfrau Rosa, Seebär Klaas (Bär), Eule Anselm, Wichtelfrau Hedwig, Kobold Kaspar
V139: Wohnhäuser (Stephan: „Häuser mit Eingang, drinnen bekomme ich das Quest – wie bei M&M“): Ereignis `haus` (Name, Innenbild) auf der Zelle hinter einer Tür; Betreten → Innenbild `img/haus-<innen>.webp` + Person davor, sie spricht sofort; „Ansprechen“ wiederholt, „Hinaus“/Esc → vor die Tür (wie Laden V94), Tür bleibt zu; leer → „Niemand ist zu Hause.“; Auftraggeber in Städten wohnen drinnen (Hella im Rathaus am Marktplatz, Start blickt zur Rathaustür; Wiebke im Hafenamt)
V140: Dächer rundum (Stephan: „die Ecken beim Dach fehlen“, „die Hausdächer sind immer noch nix“): auch Seitenwände der Gasse tragen ein Dach, steigt nach außen; Dachneigung (0,55 hoch auf 0,5 tief) steiler als der Blick von der Gasse zur Traufe, sonst nur von unten (Rückseiten ⊥ gezeichnet); an sichtbaren Hausecken Walm: First endet eine Dachtiefe früher, vorderes & seitliches Dach treffen sich in der Gratlinie; Innenecke (Kehle): First des vorderen & des seitlichen Dachs laufen eine Dachtiefe weiter und treffen sich ohne Lücke
V141: Geschichte ohne Folienbild (Stephan: „erstmal schwarzer Hintergrund, doof“) → Standbild der Szene davor: Wohnhaus samt Person (Kopie `.haus-szene`) | Gang (Kopie Leinwand); keine Szene → Text volle Breite. Innenbilder `haus-*` laden gleich beim Start, auch beim ersten Besuch
V142: Rätsel-Tipps im Gasthaus (Stephan: „die Hinweise kann es in der Schenke geben“): Rätsel ungelöst verlassen (später | HINFORT) → `raetselOffen`; Gasthaus listet je offenem Rätsel die Frage + „Tipp kaufen“ (5 Gold) = 1. Hilfe der aktuellen Variante; gekauft → `raetselTipps`, steht im Rätsel gleich da, Fehlversuche zeigen ab der 2. Hilfe; gelöst → aus beiden Listen
V143: Gebäude, Wohnhaus, Arena-Frage: Esc | Pfeil nach unten | S = „Hinaus“ (Stephan: „mit dem Pfeil nach unten die Schmiede verlassen“); offener Dialog darüber schließt zuerst sich selbst
V144: Porträt zeigt goldenen Stern ⇔ Held lebt & EP ≥ Schwelle der nächsten Stufe (Stephan: „wenn ich trainieren kann, ein Stern am Char“); Effekte reduziert → ohne Pulsieren
V145: Truhen & Türen mit Schloss (Stephan: „aussuchen, wer die Kiste öffnet“, „Diebin soll nicht alle Truhen mit Stufe 1 öffnen“, „nicht zu kompliziert“): verschlossen → je Held ein Knopf mit Bild, was er tut („Lia knackt“, „Ida zaubert“ (kennt Öffnen, Schloss ≤ Stufe + 2, ZP da), sonst „Tom bricht auf“), ein Tipp = Versuch; zu schwer → gesperrt „Name: zu schwer“, alle gesperrt → „Das Schloss ist zu schwer. Kommt später wieder!“; Knacken nur Dieb bis `knackStufe` = Stufe + ⌊Geschick-Bonus/2⌋; Truhe aufbrechen bis `bruchStufe` = ⌊Stufe/2⌋ + ⌊Kraft-Bonus/2⌋ (Tür: immer, V5); bekannte Falle → je Held „öffnet“ (Diebin: „entschärft“, Chance; sonst springt sie); ohne Schloss & ohne bekannte Falle nur „Öffnen“ (wer die meisten LP hat); Falle trifft nur den Öffnenden. Schlösser 1–10 nach Gebiet (Stadt 1, e1 2, e2 2–5, e3 5, Welt 2–7, Burg/Höhlen 5–9, Windhafen/Kanal 8–10); Auftrags-Truhen ≤ 2
V146: Eigene Markierungen (Stephan: „ungeöffnete Truhen merken“): auf der großen Karte gesehene Zelle antippen → 🧰 Truhe | ⭐ Stern | ❓ Frage | ❗ Achtung | Wegnehmen; je Karte in `markierungen`, sichtbar auf Karte & Minikarte; Ziehen der Weltkarte setzt nichts
V147: Fernangriff der Gruppe (Stephan: „geschossen, dann waren alle nochmal einzeln dran – alle Fernangriff, Zauber im Zauberbuch einstellbar“): Knopf 🏹 „Fernangriff“ (F) → alle, die in der Runde noch dran sind: Schützen schießen (Salve, V107), Zauberer wirken ihren Fernangriffs-Zauber, Rest schlägt zu (Monster auf 1) | wehrt ab; Fernangriffs-Zauber je Held im Zauberbuch (`Held.fernZauber`, nur Angriffszauber, erneut tippen = keiner, fehlt → erster gelernter aus Eispfeil, Funke, Sonnenstrahl; 🏹 am Bild); Schnellkampf nutzt denselben Zauber
V148: Fähigkeiten (Stephan: „später schwimmen lernen, auch Bergsteiger & Waldläufer – nur mit den Skills die Gebiete betreten, schützt vor zu starken Gebieten; geschenkt, wenn man das Quest schafft“): 🏊 Schwimmen (`kann-schwimmen`: Fluss, Untiefe) ← Fischer Fritz, 🧗 Bergsteigen (`kann-klettern`: Berg) ← Hirtin Lene, 🌲 Waldläufer (`kann-waldlaufen`: Urwald `&`) ← Imker Emil – je als Auftragslohn (`setze`), Abgabe-Text sagt es; wer es beibringt ⊥ Sperr-Satz, ⊥ Aufträge-Fenster, ⊥ Belohnungs-Text (Stephan: „soll nicht bei der Aufgabe stehen, das ist zu einfach“) → nur Gasthaus-Gerüchte `FAEHIGKEIT_GERUECHTE` (`bis` = Fähigkeits-Flag, in jedem Gasthaus mit in der Reihe); Aufträge-Fenster „Fähigkeiten“ gelernt kräftig, sonst „Noch nicht gelernt.“; alter Stand mit erledigtem Auftrag → Flag beim Laden nachgereicht; je eine Belohnung dahinter: Flussinsel (F6 89,81), Adlerhorst (F6 93,84), alte Eiche im Urwald (E6 67,83, Urwald 65–70 × 81–85); künftige Gebiete hinter Fähigkeiten = stärkere Gebiete
V149: Kapitel „Schatten von Nox“ (Stephan: „paar Quadranten bauen, Overall Story erfinden, reichlich Bilder“): Morvan war Diener von Nox (Schattenfürst, Schattenfeste auf dem Feuerberg); Nox hat die 4 Elementkristalle (Wald, Wasser, Eis, Sand) gestohlen → Land wird grau; Tor der Schattenfeste nur mit allen 4. Kette: Wiebke (nach Kanal) `schatten-wiebke` Botengang Schattenstein → Hexe Hilde (welt 51,101 vor Hexenturm 52,101) nimmt Stein, Geschichte Nox (5 Folien), gibt `hexenbrief` (= Pass Moorbach V110) → `mondlilie-hilde` (Nebelmoor 35,105) → `blubbertrank` (Schlüssel) → `kristall-hilde` (versunkener Tempel, Insel 57,123: nur schwimmend & mit Blubbertrank) → Geschichte Wasserkristall + Ausblick Waldkristall; je Antippen genau ein Zustand (spätere Aufträge vorn in der Liste). Sektoren C7 Nebelmoor, D7 Hexenturm, E7 Krähenhügel, C8 Moorbach (Ort 40,112, ⊥ Mauerblock), Stufe 10; D8 Tempelsee Stufe 10. Karten `moorbach` (Satz `moor`, Stelzen, ladenStufe 3, alle Läden, Quaxi, Bruno, Olli, Rudi), `hexenturm`(-2/-3, Satz `hexe`, Kater Mo, Schattenbesen), `seetempel` (Satz `tempel`, Schattenwächter, Krake Kalle befreit). K.O. im Süden mit Hildes Brief → `TEMPEL_MOORBACH`; `MOOR_GERUECHTE`. Monster Irrlicht, Moorkröte, Schattenwolf, Besen, Schattenbesen, Muschelgolem, Schattenaal, Schattenwächter
V150: Eingang draußen mit eigenem Bild (`treppe.eingang`: `hexenturm` | `tempelruine`, `objekte/<eingang>.webp`, sonst gezeichnete Form) statt Felshöhle; Größe in slots.json `objekte.formen`

## §T Aufgaben

id|status|task|cites
T1|x|Gerüst: Vite+TS+Vitest, Skripte, PWA, Andika, Leiste m. Home & Zahnrad (3 s), Safe Areas, Gesten-Sperren, `.gitignore` wie finns-quest (`node_modules/` `dist/` `bilder-roh/` `*.log` `.DS_Store`), README|I.cmd,I.pwa,V25,V27
T2|x|Typen & Regeln: 4 Klassen, `helden.ts`, Werte, Formeln, EP-Tabelle, `schwierigkeit.ts`, Seed-RNG|V1,V17,V31,I.data
T3|x|Karten-Parser (ASCII-Raster) + Validator-Test|V2,V3,V4,V5,I.schema
T4|x|Engine Bewegung: vor/zurück/seitlich/drehen, Türen, Ereignis-Auslösung, Flags|V1,V7
T5|x|`slots.json` + Renderer Canvas m. Platzhalter-Texturen & -Monstern (prozedural) + Testgang → früher Gerätecheck Tab S5e & Fire 7 (Flüssigkeit, Layout)|V8,V9,V34,C
T6|x|UI Erkundung: Layout quer/hoch/niedrig, Steuerkreuz, Tastatur, Kompass, Porträt-Leiste, Untersuchen|V25,V26,I.ui
T7|x|Automap (gesehen-Bitset, Vollbild-Karte)|V10
T8|x|Speichern: 3 Plätze, Autosave, Versionsprüfung, RAM-Fallback|V11,V12,V13,V30,I.store
T9|x|Neues Spiel: Schwierigkeit, 4 feste Helden aus `helden.ts`, Helden-Vorstellung|I.ui,V31
T10|x|Gegenstände: Grundtypen, Materialien, Zusätze, Voraussetzungen, Ausrüsten (7 Plätze), Inventar, Held-Bogen m. Vergleich, SVG-Icons|V18,V20
T11|x|Kampf-Engine pur: Initiative, Treffer, Schaden, Annähern, Zustände, Monster-KI (inkl. Monster-Fernangriff), Flucht, Schnellkampf, EP + Tests|V1,V29,V15
T12|x|Kampf-UI: Monster-Slots je Entfernung, Ziel antippen, Meldungen|V26,I.ui
T13|x|Zauber: 2 Schulen × ≈ 8 Zauber, ZP/Edelsteine, Lernen (Gilde, Rolle), Einsatz Kampf/Erkundung (Licht, Öffnen, Ortung …)|V18
T14|x|Stadt-Gebäude: Schmiede, Magiergilde, Tempel, Trainingshalle, Gasthaus|V19,V20,V15
T15|x|Ereignisse: Truhen, Schlösser, Fallen, Hebel, Geheimtüren, Treppen, Teleporter, Brunnen, Inschriften, Dunkelzonen, Gespräche, Rast|V4,V5
T16|x|Rätsel-System: Auswahl, Ziffernblock, Buchstaben-Kacheln, Varianten je Schwierigkeit, Hilfen|V6,V17
T17|x|Balance: Referenzgruppen je Ebene, `npm run balance`, Werte justieren|V16,I.cmd
T18|x|Bild-Pipeline: `scripts/bilder.py` aus Finns Quest übernehmen & um `art`, Größen, Stapel-Lauf im Hintergrund erweitern, `docs/bildstil.md`, `docs/bilder.json`; ⊥ separate Stilprobe (Stil steht fest)|V23,V24,V34
T19|x|`scripts/waende.py` (Perspektive-Prerender, Abdunklung) + `scripts/freistellen.py` (Alpha)|V9,C
T20|x|Inhalt Stadt Sonnendorf: Karte, Gebäude, NPCs, Gerüchte|V3,V4,V22
T21|x|Inhalt E1 Alte Keller: Karte, Begegnungen, Schätze, Rätsel|V3-V6,V16,V22
T22|x|Inhalt E2 Zwergenmine|V3-V6,V16,V22
T23|x|Inhalt E3 Kristallhalle + Endgegner Morvan + Ende|V3-V6,V16,V22
T24|x|Bilder als Stapel (≤ 32 Motive × 2 Seeds ≈ 1 h, Hintergrund): Texturen 3 Sätze, Monster 7, Porträts 4, Gebäude 3, Titel, Intro 4, Ende; 1 Kontaktbogen je Kategorie, Agent wählt vor|V23,V24,V34
T25|x|Geschichte-Bildschirm (Folien) + langes Intro (≈ 250–350 Wörter) + Zwischentexte zw. Ebenen + Ende/Urkunde|V22,V26,I.ui
T26|x|Eltern-Menü: Schwierigkeit, Statistik, Notfall-Heimkehr, Löschen, Schriftgröße, Vorlesen, Effekte voll/reduziert, Ton an/aus + Lautstärke|V17,V27,I.ui
T27|x|Text-Lint + Blockliste als Tests|V21,V22
T28|x|`eltern.html`|I.page
T29|~|Geräte-Audit (Viewports aus V26) + Gerätecheck Tablets zuerst, dann Handys|V26,V28
T30|~|Pages-Workflow (Tests → Build → Deploy), Offline-Test installierte App|V14,V28
T31|.|Spieltest m. Finn: Schwierigkeit, Texte, Bedienung → §B|V16,V22
T32|x|Fernkampf: Fernwaffen, Gruppen-Aktion „Schießen“, Trefferwert fern, Geschoss-Animation + Tests|V33,V1
T33|x|Zufallsbeute: Beutetabellen je Ebene, Wurf (Truhe, Monster), Fund-Fenster, Verteilen an Helden + Tests|V32,V20,V1
T34|x|Vorlesen langer Texte: Satz-Zerlegung, Warteschlange je Satz, Satz-Markierung, Mitblättern, Stopp, Stimmen-Erkennung, ≥ 40-Wörter-Regel + Tests (Satz-Zerlegung, Regel)|V35,V36,I.api
T35|x|Kampf-Effekte: Partikel-System (Canvas), Treffer, Krit, Schadenszahlen, Wackeln, Tod-Effekt je `tod`-Art, Endgegner-Finale, Zauber- & Beute-Effekte, Modus reduziert; Gerätecheck Fire 7|V37,V38,C
T36|x|Ton: Web-Audio-Synthese ∀ Geräusche aus §C, Lautstärke, an/aus, Autoplay-Freigabe, suspend bei `visibilitychange`|V39,V38,I.api
T37|x|Gemeinsamer Rucksack: Typen, Engine (Aufnehmen, Anlegen/Ablegen, Benutzen, Verkaufen, Kaufen), Held-Bogen, Fund, Läden, Kampf „Benutzen“, Balance, Lade-Übernahme alter Stände|V18,V20,V41,I.store
T38|x|Minikarte in Erkundung (quer rechts oben, hoch/niedrig Einblendung), antippen → Automap|V42,V26
T39|x|Fernkampf nur Entfernung 2–3 (Helden & Monster), Schießen-Knopf/Zielwahl, Schnellkampf, Balance neu|V33,V16,V40
T40|x|Kampf-Bewegung Vorgehen/Zurückweichen: Engine, Knöpfe ↑/↓ im Kampf (+ Tasten W/S), Pos-Schnappschuss, Schnellkampf unverändert, Tests, Balance|V43,V11,V16
T41|x|Vorlesen stoppt nach jeder Folie; Silbenfarben (hyphen/de, `src/ui/silben.ts`, Eltern-Schalter) in allen Lesetexten; Vorlesen-aus wirkt überall|V36,V44,V45
T42|x|Objekte & Wand-Deko im Sichtfenster: `Sichtfeld` um `objekt`/`deko` erweitern (Erkundung), Renderer zeichnet Sprites je Tiefe/Spalte m. Nebel (Ansicht), Platzhalter-Formen, Tests|V46,V8
T43|x|Wiederholte Meldungen: Gespräch/Text/Inschrift nur beim 1. Betreten automatisch, sonst über ✋; Test|V47
T44|x|Truhe & Brunnen erst auf ✋/Antippen: Engine (Betreten löst nicht aus), Untersuchen & Objekt-Antippen (Treffer-Rechteck aus Renderer), Hinweis, Tests|V48,V46
T45|x|Schmiede mit zufälligem, begrenztem Sortiment: Würfeln, Kauf entfernt, Verkauf fügt hinzu, Nachschub nach 3 Kämpfen, UI, Tests|V49,V20,V32
T46|x|Tote nicht heilbar (Zauber, Trank, Rast, Tempel-Heilen, Schnellkampf), K.O./💀/💤-Symbole|V50
T47|x|Verbesserungs-Badge (+n/−n/=) an Helden-Marken bei Gegenständen|V51
T48|x|FLUX-Bilder für Objekte (truhe, truhe-offen, brunnen, person, sockel) → `public/objekte/<id>.webp` m. Alpha, Pausen & niedrige Priorität|V34,V46,V23,V24
T49|x|Held-Bogen m. Figur & Slots an Körperstellen, Aufleuchten passender Plätze|V53,V51,V26
T50|x|Schießen nur auf vorderste Monster-Reihe, Ziel-Auswahl entsprechend, Balance|V33,V16
T51|x|Rast ohne Zufallsbegegnung|V54
T52|x|4 Ganzkörper-Figuren (FLUX, Steckbrief, freigestellt) für Held-Bogen|V53,V34,V24
T53|x|Seltenere Zufallsbegegnungen: Raten 1/2/3 %, Schonzeit 25 Schritte, halbe Rate auf betretenen Feldern, Tests|V55
T54|x|Eigene Heldennamen: Eingabe in Helden-Vorstellung & Held-Bogen, Platzhalter in Inhaltstexten, Ersetzung in Anzeige & Vorlesen, Tests|V56
T55|x|Personen nur auf Antippen, Personen-Darstellung (keine Tiefe 0, Füße auf Boden, Maßstab), neues Personen-Bild (erwachsene Stadtwache, saubere Freistellung)|V57,V46,V23
T56|x|2 zusätzliche Rätsel m. Gold-Belohnung (Nebenwege), je 3 Varianten|V6,V22
T57|x|Truhe 3 Zustände (zu/offen-voll/leer), neues Bild truhe-leer, Freistellung Objekte prüfen, Truhe in Tiefe 0/1 richtig auf Boden|V58,V34,V46
T58|x|Monster auf Boden & innerhalb Gangbreite, Größe passend zur Tiefe, Tests + Screenshots Gang/Raum mit 1–3 Monstern je Reihe|V59,V52
T59|x|Nebenaufträge: Typ, Daten (≥ 4), Stadt-NPCs, Gegenstände in E1–E3, Belohnungen, Validator|V60
T60|x|Auftragsliste 📜 (offen/gefunden/erledigt), Knopf in Erkundung, „Auftrag erledigt!“-Meldung|V60
T61|x|≥ 2 weitere Rätsel (E3, Stadt/E1), Belohnung Gold/Gegenstand|V60,V6
T62|x|Stapel für Tränke/Rollen/Fackeln (Rucksack, Kauf, Fund, Benutzen, Laden-Migration)|V61
T63|x|Kampftempo normal/schnell/blitz, ⏩ im Kampf, Eltern-Menü|V62
T64|x|E2 ganz dunkel ohne Licht, Fackeln, „Das Licht ist aus!“|V63
T65|x|Auftraggeber 📜 auf Karte/Minikarte, Koordinaten A1 auf großer Karte, Auftragsliste ohne Belohnung & mit Feld|V64,V65
T66|x|Personen-Bilder je NPC, Person/Brunnen näher in Tiefe 1|V66
T67|.|Helden-Figuren je Körperrüstung, FLUX-Gegenstandsbilder für alle Grundtypen|V67,V34
T68|x|Stadtkarte verwinkelt, Positions-Rettung alter Stände|V68
T69|x|Neue & bessere Gegenstände, Materialien, Zusätze, Verteilung|V69,V16,V32
T70|x|Steingolem entschärfen, Balance-Referenz prüfen|V16,V40
T71|x|Stimmen-Pipeline: Texte exportieren, XTTS-v2 erzeugen, Opus + index.json, Abspielen mit Rückfall|V70,V36
T72|x|Vorlesen kostet 2 Gold je Folie, Intro gratis, Eltern-Preis|V71
T73|x|Stadttor + Torwache + Bild|V72,V66
T74|x|Personen versperren Zelle + Nischen in Stadt, Vision-Freistellung Menschen, Esc verlässt Gebäude, einfache Heldennamen + 4 Stimmen neu|V73,V74,V75,V56,V70
T75|x|Arena: Hof + Runa (FLUX), Auswahl-Dialog, Leiter & Preise, kein Tod/Tempel, Balance je Kampf, Tests|V83,V16,V66
T76|x|Rätsel kreativer (Reime, Reihen, Logik, Wochentage, Anfangsbuchstaben), 2 schwerere, Text-Lint|V17,V6,V22
T77|x|Feste Zug-Reihenfolge leicht/normal, Tests|V84,V29
T78|x|Turmduell im Gasthaus: Karten, Engine & KI, Bildschirm (quer/hoch), Sperre Rast/50 Schritte, Gold, Balance-Test|V85,V1,V22
T79|x|Spielzeit & Tag/Nacht, Turmduell einmal je Tag, Kartenbilder (FLUX), ✚/✕ je Karte, SVG-Turm & -Mauer, Mauer zur Mitte|V86,V85
T80|x|Zauberbuch-Komponente (Buch, Lesezeichen, Reiter), 16 Zauberbilder (FLUX), Einbau Held-Bogen/Kampf/Erkundung|V87,V18
T81|x|Heimweg hin & zurück, ohne Edelsteine, Nachfrage mit Ziel, Tests|V88,V18
T82|x|Ende bei Hella nach Morvans Sieg, Sieg-Texte der Leute & Gerüchte, Tests|V89
T83|x|Kreuz & Zauberstab als Karten-Symbole (Karte, Minikarte, Legende)|V90,V10
T84|x|HINFORT beim Rätselstein: Engine (Anfang der Ebene), Rätsel-Ansicht (Warnung, HINFORT-Anzeige), Tests|V91,V6
T85|x|Edelsteine in der Magiergilde kaufen, Test|V92
T86|x|Weiterspielen auf der Urkunde, Dank-Texte nach dem Sieg, kein 2. Ende, Test|V93,V89
T87|x|Turmduell: Sammelkarten-Rahmen, Symbole in Kartenzeilen, Burgturm & Mauer vor Nachthimmel|V85
T88|x|Aus Gebäuden mit Blick auf die Straße (Hinaus & Weiterspielen), Test|V94
T89|x|Turmduell-Ankündigung groß im Gasthaus|V95
T90|x|5 Scherzfragen-Steine (Stadt, e1–e3)|V96,V17
T91|x|Erfahrung für gelöste Rätsel, Test|V97,V19
T92|x|Bremer-Stadtmusikanten-Rätsel, Gerücht als Tipp, ein Gerücht je Tag, Test|V99
T93|x|Kampfgeräusche verfeinert, Hall, generative Hintergrundmusik je Ort, Einstellung Musik, Tests|V98,V39
T94|x|Gerüchte mit Ablauf-Flag, gelöste Geheimnisse übersprungen, Test|V100,V99
T95|x|Außenwelt geplant (Stufe 2): 10×10 Sektoren à 16×16, Sonnendorf = E5, Gelände-Sperren (Schwimmen, Bergsteigen, Boot, Fellmantel, Wasserschlauch, Hitzeschutz), 8 Städte, 13 Dungeons; Generator `scripts/aussenwelt.py` → `docs/aussenwelt/` (Karte, Sektoren-JSON, Fortschritt-Prüfung)|§G
T96|x|Außenwelt Teil 1 – Sonnenwiesen (D4 Sternwarte, E4 Schafweide, F4 Alte Brücke, D5 Rübenhof, F5 Silberufer): Karte `welt` aus Gelände, Stadttor offen, Gelände-Sperren & Sektoren, Ansicht draußen (Himmel, Boden, Bäume, Berge, Fernsicht), Automap je Sektor, Musik „wiese“, 5 Tiere (Wolf, Leitwolf, Keiler, Riesenhornisse, Riesenkrebs), Brückentroll mit Rätsel, 4 Aufträge (2 holen, 2 vertreiben), Truhen, Quelle, Scherzfrage, Balance, Tests|V101,V102,V103,V104,V8,V55,V72,V16
T97|x|Burg Sturmwacht (Karte, Satz `burg`, 4 Personen, Kapelle/Waffenkammer/Ritterschule, Brunnen, Scherzfrage), Sektoren C5/D6/E6/F6 mit Inhalt, Koboldhöhle, Spinnenhöhle, Burgverlies, 3 Trolllöcher, 5 Aufträge über mehrere Gebiete (inkl. Botengang), Monster Waldspinne/Riesenspinne/Koboldhäuptling/Troll, Boden-Texturen & neue Gelände-Figuren, scrollbare Weltkarte (auch aus Orten), Truhen ⊥ Karte, Schuss-Salve, Balance, Tests|V105,V106,V107,V108,V103,V10,V16
T98|x|Start knapper (60 Gold, 6 Proviant, Ida ohne Schleuder), Schild-Platz nur für Barbar & Kleriker, Schmiede-Reiter Waffen/Rüstungen/Sonstiges, Knopf-Pfeile ⊥ Emoji, Balance, Tests|V109,V31,V16
T99|x|Rätselsteine ohne Wort „Scherzfrage“ („Rate mal!“), Uhr-Rätsel → Würfel; Burgpass (Wächter Udo, Ratten im Kornfeld), Pass-Regel für alle Städte draußen + Test|V96,V110,V103
T100|x|Orte als ein Feld mit Ortsbild (Sonnendorf, Burg), E5 Sonnenfelder offen, F3 Hügelland; Burgtür & Geschäftstüren freigestellt in der Mauer; Dächer in der Stadt; Schmiede je Ort mit Ladenstufe; Tests|V111,V112,V113,V114,V110,V101,V106,V49
T101|x|Türen passend zum Mauerwerk (je Ort gemalt, Licht & Rahmen angeglichen), offene Türen nach dem Durchgehen, Königin ohne Krone bis zum Auftrag, Rätsel-Erfahrung in der Burg, Hügelland ohne Kuppen, gemalter Himmel, Tests|V112,V115,V116,V117,V118,V119
T102|x|Treppen/Höhlen/Städte erst nach Frage, Höhlen dunkel, Troll & Monster vollständig freigestellt, Tests|V120,V121
T103|x|Freistell-Prüfung aller Monster/Objekte/Gegenstände (`bilder.py vergleich`), 20 Bilder auf Vision, Bergfuß weich, leere Truhen, Tests|V74,V122
T104|x|Kampfbild ohne Verdecken, Karte besucht/gesehen, Tests|V123,V124
T105|x|Gebietsstufe, Monster-Skalierung, abseits, EP/Gold/Training, Start knapp, Balance mit Ausrüstungsstand|V125,V126,V127,V128,V129,V130
T106|x|Hella-Auftrag nach Morvan, Westküste + Windhafen offen, Windhafen-Karte & Läden & Bewohner|V131,V132,V135
T107|x|Kanalisation mit Ungeziefer & Rattenkönig, Bilder, Tests|V133
T108|x|Werte erklären (Hover + Antippen) & Anleitung|V134
T109|x|Stadtflächen, Stockwerke, Paläste & Kerker; Sonnendorf, Windhafen, Burg neu & größer; Bilder; Tests|V136,V137,V138
T110|x|Wohnhäuser mit Innenbild & Person; Auftraggeber nach drinnen; Bewohner als andere Wesen; Bilder; Tests|V138,V139
T111|x|Kapitel „Schatten von Nox“: Story Nox & 4 Kristalle, Sektoren C7 D7 E7 C8 D8, Moorbach, Hexenturm, versunkener Tempel, 8 Monster, 8 Personen, Gerüchte; Fähigkeits-Lehrer nur im Gasthaus; Bilder; Tests|V148,V149,V150,V16,V110

## §B Bugs

id|date|cause|fix
B1|2026-12-21|Initial-Commit m. globaler Firmen-Adresse (`~/.gitconfig` clintworld.de) erstellt; `gh` aktiv = Firmenkonto|C
B2|2026-12-21|Repo privat angelegt → Pages 422 „plan does not support“; finns-quest war öffentlich, Übergabe sagte „privat“|C
B3|2026-12-21|Sichtprüfung: frische Gruppe (Stufe 1, Schnellkampf, normal) verliert 1. Kampf E1 (4 Riesenratten) → Tempel. Balance rechnete E1 m. Stufe 2 & kluger KI|V40
B4|2026-12-21|Vorlesen: je Satz eigene `SpeechSynthesisUtterance` → hörbarer Klick bei jedem Punkt (Start/Stopp des Audio-Streams der Sprachausgabe)|V36
B5|2026-12-21|Kampf vor Wand (Zufallsbegegnung/Feldkampf m. Blick auf Wand) → Ziel-Pfeil sichtbar, Ratten unsichtbar: Renderer verdeckt Monster hinter Front-Wand (V46-Verdeckung), Kampf stellt Monster in nicht begehbare Felder|V52
B6|2026-12-21|Steingolem fühlt sich zu schwer an, obwohl Simulation 99 % (Stufe 3): Spitzen-Schaden 6–13 (Krit 20) bei 52 LP; Sim-KI heilt besser als Kind → Golem 40 LP / 5–9, Gruppen m. Schützen; Prüfung normal auch m. Stufe −2 ≥ 85 % (`simuliere(…, versatz)`)|V16,V40
B7|2026-12-22|Gruppe auf Personen-Zelle → Person verschwindet (V57 zeichnet ⊥ Tiefe 0); Personen standen in 1-breiten Gassen, Draufgehen nötig zum Durchkommen|V73
B8|2026-12-22|Witwe Greta (schwarzes Kleid) durchsichtig: Helligkeitsschlüssel + Loch-Suche hält Kleid-Schwarz (< Schwelle, mit Rand verbunden bzw. eingeschlossen) für Hintergrund|V74
B9|2026-12-22|Platzhalter-Wände sichtbar, teils erst nach Schritt richtig: je Bildschirm neuer Renderer lädt 104 Bilder neu, Neuzeichnen erst nach `Promise.all`; Fehlschlag (null) blieb je Renderer endgültig|V76
B10|2026-12-22|V73 Personen versperren Zelle → Hella (7,6) blockiert Zugang Marktplatz, Ilse-Ecke unbetretbar; Validator prüfte nur Erreichbarkeit über Umwege|V77
B11|2026-12-22|Auf dem Brunnen stehend ist er weg: V57 zeichnet hohe Objekte ⊥ Tiefe 0; V77 galt nur für Personen|V77
B12|2026-12-22|Personen wechseln kurz vor Ankunft das Aussehen: während `person-<id>` lädt, zeichnete Renderer Rückfall `person.webp` (andere Figur)|V81
B13|2026-12-22|Turmduell-Kartenbilder nur halb zu sehen (Stephan): feste Bildhöhe 15vh × volle Kartenbreite + `cover` → auf breiten/flachen Bildschirmen schmaler Streifen|V85
B14|2026-12-22|iPad: Auftraggeber mit Gegenstand leuchtet nicht auf der Karte – Safari ignoriert CSS `filter` (drop-shadow) an SVG-Kindern → Leuchten als pulsierender SVG-Kreis + Ring, Legende „abgeben“|V64
B15|2026-12-23|Troll im Kampf „nur halb drauf“ (Stephan): Helligkeitsschlüssel macht dunkle Schattenfurchen, die mit dem Rand verbunden sind, bis ins Innere durchsichtig (Beine, Brust weg); auch Kobold, Keiler, Morvan, Golem, Wolf, Schleim löchrig → `motiv: true` in bilder.json = Vision-Maske wie bei Menschen (Spinne bleibt Schlüssel: Vision füllt Zwischenräume der Beine)|V74
B16|2026-12-25|„Immer mal wieder Personen und Gegenstände nur halb drauf“ (Stephan, offene Truhe, Krebse): B15 nur für gemeldete Monster behoben, ⊥ Prüfung aller Freistellungen → `bilder.py vergleich` (ausgeliefert vs. Vision vor Magenta) über alle 98 Motive; 20 weitere auf `motiv: true` (Krebs, offene/leere Truhe, Brunnen, Sockel, Helme, Kettenhemd, Tränke, Krone …); Vision schlechter bei Ringen/Ketten/Bögen/Spinne (füllt Löcher schwarz) → Schlüssel bleibt; neue Freistellung ⇒ `vergleich` ansehen. Berge: Fuß 16 % weich ausgeblendet (⊥ graue Kante)|V74
B17|2026-12-25|Truhe „nicht einfach im Vordergrund“ (Stephan): Renderer blendete jedes Objekt-Sprite links/rechts/oben 8 % weich aus (`randWeich`, gedacht für Leuchtschein) → Landschaft schimmerte durch Deckel & Seiten → nur noch `LEUCHTEND` (Sockel)|V76
B18|2026-12-25|Stadt & Burg morgens mit Nachthimmel (Decke `nachthimmel`/decke.png aus der Zeit vor Tag/Nacht), draußen gemalter Taghimmel → Stadt & Burg ohne Decke, Renderer malt denselben Himmel (`img/himmel/tag.webp`, Tageszeit, Sterne, dreht mit `Sichtfeld.blick`); decke.webp & decke.png für stadt/burg gelöscht|V119
B19|2026-12-26|Westküste (C6) geöffnet → Kobold-Wache an der Sektorgrenze (42,78) plötzlich zu leicht (schwer 90 %): Blick nach Süden reichte jetzt in C6, Monster standen weiter weg → mehr Fernschüsse. Fix Wache 1 Kobold + 3 Riesenratten (62 %); V16-Lauf nach jedem Öffnen eines Sektors fängt das|V16
B20|2026-12-26|GitHub Pages „Rate limit exceeded“ (Stephan): 1. Besuch ≈ 3.600 Anfragen – Precache-Liste jede Datei doppelt (`includeAssets` + `globPatterns`, Manifest-Icons) und Seite lud alle Wandsätze parallel zum Service Worker nochmal → Liste eindeutig (1.843), beim 1. Besuch nur Stadt & Figuren vorladen (übrige Orte beim Betreten bzw. ab 2. Besuch aus dem Offline-Speicher)|V28,V76
