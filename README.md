# Finns Magic

Dungeon-Abenteuer im Browser für Kinder ab etwa 8 Jahren und ihre Eltern. Vier feste Helden ziehen in die Tiefen unter der Stadt Sonnendorf, um den geraubten Sonnenkristall zurückzuholen: Ego-Sicht, Schritt für Schritt auf einem Raster, Rundenkampf mit Nah- und Fernkampf, Zauber, Schätze und Ausrüstung, automatische Karte. Ein Durchlauf dauert etwa 1–2 Stunden.

- **Helden:** Tom (Barbar), Lia (Diebin), Ben (Kleriker), Ida (Zauberin).
- **Schwierigkeit:** leicht, normal oder schwer. Schwerer heißt stärkere Monster und kniffligere Rätsel.
- **Lesen lernen:** Kurze Texte liest das Kind selbst. Lange Texte (Intro, Geschichte, Aufträge) lassen sich am Stück vorlesen, der gerade gesprochene Satz wird markiert.

**Am besten auf einem Tablet**, quer gehalten. Am Computer geht es auch mit Tastatur.

**Spielen:** https://stephanscheer.github.io/finns-magic/
**Anleitung für Eltern:** https://stephanscheer.github.io/finns-magic/eltern.html

## Auf dem Tablet installieren

1. Link in Chrome öffnen und warten, bis der Startbildschirm erscheint.
2. Menü **⋮** → **„App installieren“** (oder „Zum Startbildschirm hinzufügen“). Auf iPhone/iPad: Teilen → „Zum Home-Bildschirm“.
3. Die App startet im Vollbild und läuft danach auch ohne Internet.

Für das Vorlesen muss eine deutsche Stimme auf dem Gerät installiert sein (Android: Einstellungen → Text-in-Sprache → Google-Sprachausgabe → Deutsch offline laden).

## Bedienung

| Touch | Tastatur | |
|---|---|---|
| ↑ / ↓ | W / S oder Pfeil hoch/runter | vor / zurück |
| ↶ / ↷ | Pfeil links/rechts | drehen |
| ← / → | A / D | seitlich gehen |
| ✋ | Leertaste | Wand untersuchen (Geheimtür, Hebel, Inschrift) |
| Karte, Zaubern, Rast | M, C, R | |
| Porträt antippen | 1–4 | Held-Bogen (Ausrüstung, Rucksack, Zauberbuch) |

## Spielstand

Drei Spielstand-Plätze, automatisch gespeichert nach jedem Schritt. Der Spielstand liegt nur auf dem Gerät. Updates des Spiels behalten ihn.

## Eltern-Menü

Zahnrad oben rechts **3 Sekunden gedrückt halten**: Schwierigkeit, Statistik, Notfall „Gruppe heilen & in die Stadt“, Spielstand löschen, Schriftgröße, Vorlesen, Effekte, Ton und Lautstärke.

## Entwicklung

Voraussetzung: Node 24, für Bilder Python 3 mit Pillow und [mflux](https://github.com/filipstrand/mflux) (Apple Silicon).

```sh
npm install
npm run dev      # Entwicklungsserver, auch im WLAN erreichbar (Port 5173)
npm run check    # Typprüfung
npm test         # Tests inkl. Karten-Validator, Text-Lint, Blockliste
npm run balance  # Simulation aller festen Kämpfe je Schwierigkeit (Siegquoten)
npm run build    # fertige App nach dist/
```

### Aufbau

| Pfad | Inhalt |
|---|---|
| `SPEC.md` | Spezifikation: Ziel, Rahmen, Schnittstellen, Regeln (§V), Aufgaben (§T), Fehler (§B) |
| `docs/architektur.md` | Module, feste IDs, Abläufe zwischen den Teilen |
| `src/typen.ts` | gemeinsame Typen |
| `src/engine/` | Spiellogik ohne DOM: Welt, Bewegung, Ereignisse, Kampf, Zauber, Gegenstände, Stadt, Speichern |
| `src/regeln/` | Helden, Klassen, Formeln, Schwierigkeit |
| `src/daten/` | Monster, Zauber, Gegenstände, Beute, Rätsel |
| `src/welt/` | Karten (Stadt, drei Ebenen), Intro, Ende, Gerüchte |
| `src/ansicht/`, `src/effekte/`, `src/ton/` | Gang-Ansicht, Kampf-Effekte, synthetisierte Geräusche |
| `src/ui/` | Bildschirme |
| `public/wand/` | vorgerenderte Wandbilder je Entfernung (`scripts/waende.py`) |
| `docs/bilder.json` | Prompts, Figuren und gewählte Variante je Bild |

### Karten bearbeiten

Eine Karte ist ein Raster aus (2·Höhe+1) Zeilen à (2·Breite+1) Zeichen, Dungeons meist 16×16 Zellen, Städte größer. Zellen liegen auf ungeraden Positionen, Wände und Türen dazwischen (`D` Tür, `L` verschlossen, `S` geheim, `T` Tor). In Städten gibt es außerdem Wasser `=`, Bäume `*`, Wiese `,` und Holzbrücken `%`. Buchstaben in Zellen sind Marken für Ereignisse (Kampf, Truhe, Rätsel, Treppe …). Das Format ist an `KarteDef` in `src/typen.ts` beschrieben. `npm test` prüft danach, ob alles erreichbar ist und kein Weg in eine Sackgasse führt; `npm run balance` prüft die Kämpfe.

### Bilder erzeugen

Lokal mit FLUX.1 [schnell]:

```sh
python3 scripts/bilder.py gen [id ...]     # Varianten nach bilder-roh/
python3 scripts/bilder.py sheet [id ...]   # Kontaktbogen zum Vergleichen
python3 scripts/bilder.py export           # gewählte Variante → public/img/, Texturen → assets-quelle/
python3 scripts/freistellen.py             # Monster freistellen → public/monster/
python3 scripts/waende.py                  # Wandbilder je Entfernung → public/wand/
```

## Veröffentlichen

Jeder Push auf `main` testet, baut und veröffentlicht das Spiel per GitHub Actions auf GitHub Pages (`.github/workflows/pages.yml`). Die installierte App holt sich das Update beim nächsten Start mit Internet.

Auf dem Raspberry Pi (`ssh scoreboard`) läuft es unter https://finns-magic.mini-spielfest.de: `npm run deploy:pi` testet, baut und kopiert `dist/` nach `~/finns-magic/www`. Dort liefert ein eigener Caddy (Benutzerdienst `finns-magic-web`, nur 127.0.0.1:8095) aus, ein eigener Cloudflare-Tunnel (`finns-magic-tunnel`) macht ihn erreichbar. Scoreboard und Mini-Spielfest bleiben davon unberührt. Die Dateien dazu liegen in `scripts/pi/`.

## Lizenzen

Schrift: [Andika](https://software.sil.org/andika/) von SIL, SIL Open Font License (`public/fonts/OFL.txt`). Eigene Welt; inspiriert vom Spielprinzip klassischer Party-Rollenspiele.
