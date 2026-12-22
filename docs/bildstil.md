# Bildstil — Finns Magic

Stil steht fest: „Concept-Art, dunkel“ – Fantasy-Concept-Art, Matte Painting, Volumenlicht, tiefe Schatten, realistische Proportionen. Keine separate Stilprobe.

## Quelle der Prompts

`docs/bilder.json` ist die einzige Quelle (V24):

- `stil` – steht wortgleich am Anfang jedes Prompts (V23).
- `figuren` – fester Steckbrief je Figur (Torvik, Lysa, Hagen, Mira, Morvan).
- `bilder[]` – `id`, `art` (`textur` | `monster` | `portraet` | `bild`), `figuren`, `szene`, `seeds`, `gewaehlt`.

Prompt = `<stil>. <steckbrief 1>, <steckbrief 2>, …, <szene>`

Größen (Vielfache von 64): Textur 768×768, Monster 768×1024, Porträt & Bild 1216×768.
Modell `mflux-community/flux-1-schnell-mflux-q8`, `--base-model schnell --steps 4`, ≈ 50 s/Bild.

## Ablauf

```sh
nohup python3 scripts/bilder.py alle > bilder-roh/gen.log 2>&1 &   # Stapel im Hintergrund, danach Kontaktbögen
python3 scripts/bilder.py gen monster-ratte                        # einzelnes Motiv (z. B. nach 3. Seed)
python3 scripts/bilder.py sheet monster                            # bilder-roh/_sheet-<art>.jpg
# jeden Kandidaten ansehen, besseren Seed bei "gewaehlt" eintragen
python3 scripts/bilder.py export
```

Export: `bild`/`portraet` → `public/img/<id>.webp` (≤ 300 KB), `titel` zusätzlich → App-Icons in `public/icons/` (Mitte-Ausschnitt);
`textur` (`textur-<satz>-<teil>`) → `assets-quelle/texturen/<satz>/<teil>.png` → weiter mit `scripts/waende.py` (Slice Ansicht);
`monster` (`monster-<name>`) → `scripts/freistellen.py` → `public/monster/<name>.webp`.

Nie zwei mflux-Prozesse gleichzeitig (eine GPU): `gen` hält eine Sperre `bilder-roh/.gpu.lock`.

## Seeds

2 Seeds je Motiv. Nur bei Fehlbild in beiden einen 3. Seed ergänzen, nie mehr (V34).

## Prüfung vor `gewaehlt` (V23)

- keine Schrift, keine Ziffern (Schilder, Bücher, Ränder genau ansehen)
- keine Kulleraugen, kein Chibi/Anime
- kein Gore, keine Horror-Fratzen; Blut höchstens angedeutet
- Figur passt zum Steckbrief
- Textur wirklich frontal & flächig, ohne Figuren

## Formulierungsregeln

FLUX schnell ignoriert Negativ-Prompts weitgehend → Gewünschtes positiv beschreiben (Lichtstimmung, Material, Blickrichtung).
Nie die Wörter „graphic novel“, „watercolor“, „gouache“, „storybook“ (→ Anime-Augen).
Schrift-Auslöser (sign, notice board, book page, letters) vermeiden oder als „plain“/„blank“ beschreiben.

## Steckbrief-Regel

Jede wiederkehrende Figur nur über `figuren.<name>` einbinden, nie in der Szene neu beschreiben.
Jeder Steckbrief enthält `realistic proportions, natural-sized eyes`. Passt die Figur nicht, Seed wechseln – nicht den Steckbrief.

## Texturen

Szene beginnt mit „seamless texture, flat frontal orthographic view, even lighting“, ohne Figuren. Je Satz (`stadt`, `stein`, `kristall`) `wand`, `tuer`, `boden`, `decke` (Stadt: `decke` = Himmel). Fugen zwischen Nachbarwänden sind ok.

## Monster & Freistellung

Ganze Figur frontal, „isolated on plain pure black background“, spannend, nicht verstörend.
`scripts/freistellen.py`: Helligkeitsschlüssel – nur der mit dem Bildrand verbundene schwarze Grund wird transparent, weiche Kante, Säume entfärbt, ~600 px hoch.
Menschen (Helden-Figuren `figur-*`, Stadt-Personen `person-*`) stellt Apple Vision frei (`scripts/motivmaske.swift`, „Motiv anheben“, macOS 14+, offline): Der Schlüssel hält schwarze Kleidung für Hintergrund (Witwe Greta war durchsichtig, V74). Für Monster, Gegenstände und übrige Objekte bleibt der Schlüssel – Vision verliert dort Leuchten (Sockel, Morvans Zauber) und füllt Ring-Löcher.
Schwelle Standard 12 (Helligkeit 0–255); Motive mit Bodenschatten, aber hellem Körper bekommen `"schwelle": 28` in `bilder.json` (dunkle Monster wie Spinne, Golem, Morvan bleiben bei 12, sonst werden sie löchrig).
Objekte (`art: "objekt"`: truhe, truhe-offen, brunnen, person, sockel) laufen gleich: 768×768, frontal leicht von oben, schwarzer Grund, `schwelle` je Motiv → `public/objekte/<id>.webp`, längste Seite 512 px. Der Renderer zeichnet sie im Sichtfenster (V46).
Figuren (`art: "figur"`: `figur-torvik|lysa|hagen|mira`, Held-Bogen): 768×1024, ganze Figur frontal, Arme leicht vom Körper, Steckbrief wortgleich wie im Porträt → freigestellt nach `public/img/<id>.webp` (~900 px hoch). Beim Wählen auf Ähnlichkeit zum Porträt achten.
Objekt-Prompts enden mit „floating, isolated on plain pure black background, no shadow, no floor, evenly lit from the front with warm light“ – gleichmäßig beleuchtete Objekte ohne Bodenschatten lassen sich sauber lösen.
Weitere Schlüssel-Felder je Motiv: `kalt` (kühl-grauen Lichtkegel hinter der Figur bis zu dieser Helligkeit entfernen) und `leuchten` (warmer Lichtschein unter dieser Helligkeit wird durchscheinend, z. B. `sockel`: Glühen statt dunkler Ring). Objekte & Figuren: lose Inseln (< 0,4 % der Hauptfläche) und Lichtschein-Flecken am oberen/seitlichen Bildrand werden entfernt. Hinter offenen Deckeln liegt oft ein dunkelgrauer Schein → `schwelle` 20.
Truhen-Trio (`truhe`, `truhe-offen`, `truhe-leer`) mit gleichem Seed, damit die Truhe in allen Zuständen gleich aussieht.
Eingeschlossener schwarzer Grund (Loch im Schlüsselring, Lücke zwischen Arm und Körper) ab 0,4 % der Bildfläche wird bei Objekten, Figuren & Gegenständen durchsichtig.

## Personen, Gegenstände, Figur-Varianten

- **Personen** (`person-<npc>`, `art: "objekt"`, `gruppe: "personen"`): Beschreibung aus der NPC-Liste + „full body from head to feet including the shoes, front view, calm standing pose, isolated on plain pure black background, no light behind the figure, evenly lit“. Kein Hintergrund (kein Tor, kein Raum) im Prompt.
- **Gegenstände** (`gegenstand-<defId>`, `art: "gegenstand"`, 512×512 → `public/img/gegenstand/<defId>.webp`, 256×256, ≤ 30 KB): ein Gegenstand schräg, „isolated on plain pure black background, no shadow, evenly lit, highly detailed, noble dark fantasy prop“. 1 Seed, 2. nur bei Fehlbild. Ein Bild für mehrere Grundtypen über `ziele` (alle arkanen bzw. heiligen Rollen). „Runen“ nicht ins Prompt (Schrift-Gefahr) → „glowing swirling ornaments“. Ringe: „macro close-up“, helles Metall (dunkler Ring auf Schwarz lässt sich nicht lösen).
- **Figur-Varianten** (`figur-<held>-<ruestungDef>`, `gruppe: <held>`): nur für Körperrüstungen, die die Klasse tragen darf. Steckbrief `figuren.<held>_koerper` = Grund-Steckbrief ohne Kleidung (sonst wortgleich), dazu „wearing <Rüstung>“ vor der Grund-Szene, **gleicher Seed wie die Grundfigur** → gleiches Gesicht, gleiche Pose.
- Kontaktbögen je `gruppe`: `bilder-roh/_sheet-<art>-<gruppe>.jpg`; `export <id …>` exportiert nur diese Motive.
Ergebnis vor dunkelgrauem Grund prüfen: `bilder-roh/_pruef-<name>.jpg`. Varianten (z. B. Pestratte) per Laufzeit-Tönung, kein eigenes Motiv.
