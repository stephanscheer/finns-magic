# Architektur & Zuständigkeiten (Bau Stufe 1)

Quelle der Wahrheit für Anforderungen: `SPEC.md` (§C Rahmen, §I Schnittstellen, §V Invarianten, §T Aufgaben).
Gemeinsame Typen: `src/typen.ts`. Zufall: nur `src/engine/rng.ts` (V1).

## Grundregeln für alle Slices

- Jede Datei gehört genau einem Slice (Tabelle unten). Fremde Dateien nur lesen. Brauchst du dort etwas → Nachricht an den Besitzer bzw. an den Integrator; nicht selbst ändern.
- `src/typen.ts`, `src/engine/rng.ts`, `src/ui/app.ts`, `src/ui/app.css`, `src/basis.css`, `src/main.ts`, `vite.config.ts`, `package.json`, `SPEC.md` gehören dem Integrator. Fehlt ein Typ → im eigenen Modul ergänzend definieren oder Integrator fragen; Felder in `typen.ts` nicht eigenmächtig umbenennen.
- Vertrags-Stubs (`nichtUmgesetzt(...)`) in deinen Dateien ersetzt du durch die echte Umsetzung. **Exportierte Namen & Signaturen der Stubs bleiben** (andere Slices rufen sie). Zusätzliche Exporte sind frei.
- Engine (`src/engine/**`, `src/regeln/**`) ist pur & DOM-frei (V1): kein `document`, kein `Math.random`, kein `Date.now`. Funktionen dürfen den übergebenen `Spielstand` verändern (mutierend ist ok).
- UI: Vanilla DOM, jede UI-Datei importiert ihre eigene CSS-Datei (`import "./xyz.css"`). Gemeinsame Klassen: `.knopf`, `.knopf.gross`, `.knopf.haupt`, `.knopf.gefahr`, `.knopfreihe`, `.dialog` (siehe `src/ui/app.css`). CSS-Variablen `--schrift`, `--knopf`, `--abstand`, Farben aus `src/basis.css`. Touch zuerst, ⊥ Hover-Abhängigkeit, Ziele ≥ 48 px (V25), ⊥ `position: fixed` über scrollendem Inhalt. Niedrige Höhen (`max-height: 560px`) und Hochformat mitdenken (V26).
- Bildschirme: `app.zeige(titel, el => { …; return aufraeumen })`. Dialoge: `app.dialog((el, schliessen) => …)`. Autosave: `app.speichern()` nach jeder Zustandsänderung (V11). Toast: `app.hinweis(text)`.
- Texte deutsch, für einen 8-Jährigen: Satz ≤ 16 Wörter, Textfenster ≤ 60 Wörter, Knopf-Text ≤ 4 Wörter (V22). Keine Might-and-Magic-Namen (V21).
- Geräusche: `ton.spiele(…)` aus `src/ton/ton.ts`. Effekte: `Effekte` aus `src/effekte/effekte.ts`.
- Tests: Vitest unter `tests/<slice>/*.test.ts`. Während der Arbeit nur eigene Testdateien und `npx tsc --noEmit` laufen lassen; Fehler in fremden Dateien ignorieren (die sind evtl. gerade in Arbeit). Kein `npm run build`, keine komplette Testsuite, kein Commit, kein Push — das macht der Integrator.

## Slices & Dateien

| Slice | besitzt |
|---|---|
| **Erkundung** | `src/engine/welt/**`, `src/engine/spiel.ts`, `src/engine/speicher.ts`, `src/ui/erkundung/**`, `src/ui/karte/**` (Automap), `src/ui/portraets.ts` (+css), `tests/welt/**` (inkl. Karten-Validator über `KARTEN`, V2–V5) |
| **Kampf** | `src/regeln/**`, `src/daten/monster.ts`, `src/daten/zauber.ts`, `src/engine/kampf/**`, `src/engine/zauber.ts`, `src/ui/kampf/**`, `src/ui/zauber/**`, `scripts/balance.ts`, `tests/kampf/**` |
| **Ausrüstung** | `src/daten/gegenstaende.ts`, `src/daten/beute.ts`, `src/engine/gegenstaende.ts`, `src/engine/stadt.ts`, `src/ui/held/**`, `src/ui/fund/**`, `src/ui/stadt/**`, `src/ui/symbole.ts` (+ SVGs), `tests/ausruestung/**` |
| **Ansicht** | `src/ansicht/**` (inkl. `slots.json`, `sichtfenster.ts`), `src/effekte/**`, `src/ton/**`, `scripts/waende.py`, `public/wand/**`, `tests/ansicht/**` |
| **Menüs** | `src/ui/start/**`, `src/ui/geschichte/**`, `src/ui/vorlesen.ts`, `src/engine/raetsel.ts`, `src/ui/raetsel/**`, `src/ui/eltern/**`, `src/ui/ende/**`, `eltern.html`, `src/eltern.css`, `tests/menues/**` |
| **Inhalt** | `src/welt/**` (Karten, Texte, Intro/Ende), `src/daten/raetsel.ts`, `tests/inhalt/**` (Text-Lint V22, Blockliste V21), `tests/blockliste.txt` |
| **Bilder** | `scripts/bilder.py`, `scripts/freistellen.py`, `scripts/motivmaske.swift`, `docs/bilder.json`, `docs/bildstil.md`, `public/img/**`, `public/monster/**`, `public/icons/**`, `assets-quelle/**`, `bilder-roh/` (gitignored) |

## Feste IDs (alle Slices verlassen sich darauf)

**Karten**: `stadt` (Ebene 0, Satz `stadt`, 24×19, V138), `e1` Alte Keller (1, `stein`), `e2` Zwergenmine (2, `stein`), `e3` Kristallhalle (3, `kristall`). Dungeons je 16×16 Zellen.
`welt` Außenwelt (V101, Ebene 0, Satz `stadt` für Mauern & Tore): 160×160 Gelände-Felder (`src/welt/aussen/`), offene Sektoren in `SEKTOREN`, Regeln in `src/engine/welt/aussen.ts`, Ansicht draußen in `src/ansicht/gelaende.ts`.
`burg` Burg Sturmwacht (V106, Ebene 0, Satz `burg`, 20×20) mit `burg-palas` (V137, Stockwerk 1, Satz `palast`) und `burg-turm` (Stockwerk 2, Satz `burg`), Kerker `verlies` (Ebene 1, Satz `kerker`), Höhlen (Ebene 1, Satz `stein`, `KarteDef.stufe` = Balance-Stufe): `koboldhoehle`, `spinnenhoehle`, `trollloch-korn`, `trollloch-weide`, `trollloch-muehle`.
`windhafen` zweite Stadt (T106, Satz `hafen`, 24×20, Hafenbecken, Stufe 9, `ladenStufe` 3, Tor → Außenwelt 24,88), `kanal` Kanal von Windhafen (T107, Satz `kanal`, Stufe 9, Dunkelzonen `~`).

**Stadtflächen** (V136): Rasterzellen `=` Wasser, `*` Baum (nicht begehbar, Sicht frei), `,` Wiese, `%` Holzbrücke/Holzsteg; Ereignis `deko` (Boot, Marktstand, Busch, Leuchtturm). Treppenrichtung nach `ebene − stockwerk` (`fuehrtHinab`). Wohnhäuser (V139): Ereignis `haus` → Bildschirm `src/ui/stadt/haus.ts` (Innenbild `img/haus-<innen>.webp`, Person davor).

**Helden** (`HeldId`): `torvik` Barbar, `lysa` Diebin, `hagen` Kleriker, `mira` Zauberin. Werte laut SPEC §C.
Startzauber: Ida (`mira`) `funke`, `licht`; Ben (`hagen`) `heilen`, `segen`. Startgeld/-proviant: Konstanten `START_GOLD`, `START_PROVIANT` in `src/regeln/helden.ts`.

**Startausrüstung** (Gegenstand-ids, V129 knapp): Tom `keule`, Lia `dolch` + `schleuder`, Ben `keule`, Ida `stab` + `robe`.

**Monster** (id → Bild, Tod-Art, Ebene):
| id | bild | tod | Ebene | Besonderes |
|---|---|---|---|---|
| `riesenratte` | ratte | blut | 1 | |
| `pestratte` | ratte (getönt) | blut | 1 | Gift |
| `schleim` | schleim | schleim | 1 | |
| `saeureschleim` | schleim (getönt) | schleim | 1–2 | |
| `kobold` | kobold | blut | 2 | |
| `koboldschuetze` | kobold (getönt) | blut | 2 | Fernangriff |
| `hoehlenspinne` | spinne | blut | 2 | Gift |
| `schattenspinne` | spinne (getönt) | blut | 2–3 | Schlaf |
| `steingolem` | golem (getönt) | stein | 3 | |
| `kristallgolem` | golem | kristall | 3 | |
| `skelettkrieger` | skelett | knochen | 3 | untot |
| `skelettschuetze` | skelett (getönt) | knochen | 3 | untot, Fernangriff |
| `morvan` | morvan | rauch | 3 | Endgegner, Fern-Zauber |
| `wolf` / `leitwolf` | wolf (getönt) | blut | draußen | Sonnenwiesen |
| `keiler` | keiler | blut | draußen | |
| `hornisse` | hornisse | schleim | draußen | Gift |
| `riesenkrebs` | krebs | stein | draußen | hohe Rüstung |
| `waldspinne` | spinne (getönt) | blut | draußen | Gift |
| `riesenspinne` | spinne (getönt) | blut | Höhle | Gift, Auftrag |
| `koboldhaeuptling` | kobold (getönt) | blut | Höhle | |
| `troll` | troll | blut | Trollloch | viele LP |
| `kanalratte` | ratte (getönt) | blut | Kanal | Windhafen |
| `kanalschleim` | schleim (getönt) | schleim | Kanal | Gift |
| `riesenassel` | assel | stein | Kanal | hohe Rüstung |
| `schlammkrebs` | krebs (getönt) | stein | Kanal | hohe Rüstung |
| `rattenkoenig` | rattenkoenig | blut | Kanal | Boss, Auftrag Wiebke |

**Zauber**: arkan `funke`, `licht`, `schlaf`, `schutzschild`, `eispfeil`, `oeffnen`, `blitz`, `heimweg`, `feuerball`; heilig `heilen`, `segen`, `entgiften`, `aufwecken`, `sonnenstrahl`, `gruppenheilung`, `erwecken`. Schriftrollen = Gegenstände `rolle-<zauber>` (Slice Ausrüstung legt sie an).

**Schlüssel & Quest-Gegenstände** (Slice Ausrüstung legt an, Slice Inhalt benutzt): `schluessel-keller`, `schluessel-mine`, `schluessel-kristall` (art `schluessel`), `sonnenkristall` (art `quest`, Endgegner-Beute → Ende). Tränke: `heiltrank`, `zaubertrank`, `gegengift`.

**Gerüchte** im Gasthaus: `GERUECHTE: string[]` aus `src/welt/index.ts` (Slice Inhalt schreibt, Slice Ausrüstung zeigt).

**Beutetabellen** (Slice Ausrüstung): `e1`, `e2`, `e3`, `endgegner` (+ beliebige weitere). Monster verweisen per `beute`, Truhen per `{ tabelle, anzahl }`.

**Bilder** (Slice Bilder liefert, alle anderen haben Platzhalter, V34):
- `public/img/titel.webp`, `intro-1.webp` … `intro-4.webp`, `ende.webp`
- `public/img/portraet-torvik.webp`, `-lysa`, `-hagen`, `-mira`
- `public/img/gebaeude-laden.webp` (Schmiede, Gilde, Training), `gebaeude-tempel.webp`, `gebaeude-gasthaus.webp`
- `public/monster/<bild>.webp` mit Alpha (`ratte`, `schleim`, `kobold`, `spinne`, `golem`, `skelett`, `morvan`)
- Texturen `assets-quelle/texturen/<satz>/{wand,tuer,boden,decke}.png` (Stadt: `decke` = Himmel) → `scripts/waende.py` (Slice Ansicht) → `public/wand/<satz>/<slot>.webp`
- Türen samt Rahmen (V112) `assets-quelle/texturen/tueren/<name>.webp` (Art `tuer`, freigestellt): `<satz>` ersetzt die Tür des Satzes, `<satz>-<gebaeude>` = Geschäftstür je Satz laut `ladenTueren` in `slots.json`, im Stil der Mauer gemalt; `waende.py` gleicht Licht & Rahmenmaterial an die Mauer an → `public/wand/<satz>/<slot>-tuer-<gebaeude>.webp`
- Ortsbilder draußen (V111) `public/objekte/ort-<ort>.webp`: Stadt/Burg als ein Feld (`treppe` mit `ort`), als Gelände-Figur gezeichnet
- Bild-URLs zur Laufzeit relativ: `"img/titel.webp"` (Vite `base: "./"`), fehlende Datei → Platzhalter (dunkler Verlauf), nie leerer Bildschirm.

## Ablauf-Verträge zwischen Slices

- **Neues Spiel** (Menüs): Schwierigkeit wählen → Helden-Vorstellung → `zeigeGeschichte(app, "Intro", INTRO, …)` → `app.spiel = neuesSpiel(platz, schwierigkeit, seed)` → `zeigeErkundung(app)`.
- **Erkundung** ruft je `Folge`: `text` → eigener Textdialog; `geschichte` → `zeigeGeschichte`; `kampf` → `zeigeKampf(app, kampf, ergebnis => …)` (Niederlage → `gruppeImTempel`); `fund` → `zeigeFund`; `truhe`/`tuerZu` → eigener Dialog (Knacken mit Dieb, Aufbrechen, Schlüssel, Zauber „Öffnen“) mit Chancen aus `src/regeln/formeln.ts`; `laden` → `zeigeGebaeude` (danach Gruppe einen Schritt zurück auf die vorige Zelle); `raetsel` → `zeigeRaetsel`; `ende` → `zeigeEnde`. Knöpfe Karte → `zeigeAutomap`, Zaubern → `zeigeZauberErkundung`, Porträt → `zeigeHeldBogen`.
- **Kampf** würfelt Beute mit `wuerfleBeute(s, [{ tabelle: monster.beute, anzahl: 1 }], kampf.ebene)` je besiegtem Monster (zusammengefasst) und zeigt `zeigeFund`, bevor `fertig("sieg")` kommt.
- **Sichtfenster** (Ansicht): `erzeugeSichtfenster()` in `src/ansicht/sichtfenster.ts` liefert `{ el, renderer, effekte, zuCanvas(clientX, clientY) }` – zwei gestapelte Canvas (Gang + Effekte), skaliert per CSS auf den verfügbaren Platz (16:10). Erkundung & Kampf benutzen es.
- **Ton**: `ton.spiele(id)`; Effekte spielen ihre Geräusche selbst.
- **Flags**: frei wählbare Strings; Kanten-Flags nur über `kantenFlag()`.
- **Licht**: `s.licht > 0` → Dunkelzonen voll sichtbar, sonst `Sichtfeld.dunkel = true`.
