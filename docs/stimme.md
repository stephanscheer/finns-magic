# Erzählerstimme (SPEC V70, T71)

Lange Texte (Intro, `geschichte`-Folien, Ende, Textfenster ≥ 40 Wörter) liest eine vorab erzeugte Erzählerstimme vor
(XTTS-v2, lokal). Das Spiel spielt ein Audio nur ab, wenn der Text genau dem erzeugten entspricht – also mit den
Standard-Heldennamen Tom, Lia, Ben, Ida (`STANDARD_NAMEN` in `src/regeln/helden.ts`). Eigene Namen oder geänderte Texte → Browser-Stimme.

Lizenz der Stimme (CPML, nur nicht-kommerziell): siehe [lizenzen.md](lizenzen.md).

## Wie es zusammenhängt

- `scripts/vorlesetexte.ts` sammelt alle vorlesbaren Texte → JSON `{ id, hash, text }` (eine Äußerung je Folie/Textfenster).
- `hash` = FNV-1a 32 Bit über den normalisierten Text (`vorleseId` in `src/ui/stimme.ts`, dieselbe Funktion nutzt der Browser).
- `scripts/stimmen.py` erzeugt `public/stimme/<hash>.opus` (Opus mono 28 kbit/s) und `public/stimme/index.json` (Liste der Hashes).
- Export liefert auch `saetze` (Satz-Zerlegung wie im Spiel); gesprochen wird satzweise (siehe Qualitätssicherung).
- Im Spiel: `stimmeFuer(text)` lädt `stimme/index.json` einmal und liefert `stimme/<hash>.opus` oder `null`.

## Einrichtung (einmalig)

```sh
uv python install 3.11
uv venv --python 3.11 .venv-stimmen
VIRTUAL_ENV=.venv-stimmen uv pip install "coqui-tts[codec]" torch torchaudio faster-whisper
```

Das Modell (~1,8 GB) lädt beim ersten Lauf herunter (auf Stephans Mac schon geschehen).
Die Lizenzfrage beantwortet das Skript selbst (`COQUI_TOS_AGREED=1`).

## Befehle

Nur nach den Bildern, nie parallel zu FLUX, immer mit `taskpolicy -b` (Mac-Hitze):

```sh
# Texte ansehen (Anzahl & Wörter auf stderr)
npx tsx scripts/vorlesetexte.ts > /tmp/vorlesetexte.json

# alle fehlenden Audios erzeugen (vorhandene Hashes werden übersprungen)
taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py

# nach Textänderungen: neu erzeugen und verwaiste Audios löschen
taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py --aufraeumen

# alles neu (z. B. nach Sprecherwechsel); Prüfbericht → /tmp/stimmen-bericht.txt
taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py --neu --aufraeumen

# vorhandene Audios nur zurückhören (Whisper), Bericht → /tmp/stimmen-pruefung.txt
.venv-stimmen/bin/python scripts/stimmen.py --pruefen

# nur einzelne Texte neu
taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py --nur intro-1,e2-geschichte-1-1

# Sprecher-Vergleich an einem Satz → /tmp/stimme-test/<Sprecher>.opus
taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py --test

# anderer Sprecher
taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py --sprecher "Ludvig Milivoj"
```

Rechnet auf der CPU mit halben Kernen (`--geraet mps` geht schneller, wird aber wärmer).

## Qualitätssicherung

XTTS-v2 macht im Deutschen bei langen Stücken Fehler: spricht „Punkt“ am Satzende („Kristallpunkt“),
halluziniert Kauderwelsch nach Sätzen, wiederholt Sätze, lange Stille. Deshalb in `scripts/stimmen.py`:

- satzweise sprechen (`enable_text_splitting=False`), Anführungszeichen und Satzende-Punkt/„…“ entfernen, „!“ vor Komma weg,
- `temperature 0.6`, `top_p 0.8`, `top_k 40`, `repetition_penalty 10`, Tempo 0,9,
- jeden Satz mit faster-whisper (`small`, int8, CPU) zurückhören: Wort-Übereinstimmung ≥ 0,9, höchstens 1 Zusatzwort,
  keine Lücke > 1 s; Namen-Varianten (Morwan, Thorvik, Lisa, Aschenfurt …) per Alias-Liste toleriert;
  sonst neuer Seed, bis 6 Versuche, der beste gewinnt,
- Stille am Satzrand trimmen, Sätze mit 0,45 s Pause verbinden, Lautheit `loudnorm` −16 LUFS, Opus 28 kbit/s,
- Prüfbericht (je Clip Gesamt-ratio, schwächster Satz, Versuche; alles < 0,95 mit Transkript) → stdout und `/tmp/stimmen-bericht.txt`.

## Sprecherwahl (2026-12-21)

Testsatz: „Es war einmal das Land Dämmerau. Mitten darin liegt die kleine Stadt Sonnendorf.“, Tempo 0,9.

| Sprecher | Audio | Grundton (Median) | Tonhöhen-Streuung | Eindruck |
|---|---|---|---|---|
| **Damien Black** | 7,6 s | 87 Hz | 21 Hz | tief, ruhig, gleichmäßiges Tempo, keine Aussetzer → **gewählt** |
| Viktor Menelaos | 10,4 s | 122 Hz | 31 Hz | höher, unruhigere Melodie |
| Ludvig Milivoj | 11,7 s | 114 Hz | 20 Hz | ruhig, aber viele Pausen |
| Torcull Diarmuid | 15,4 s | 118 Hz | 18 Hz | stark zerdehnt, 13 Sprechabschnitte |

Gewählt nach Messung (tiefer, ruhiger Grundton, natürliche Länge ohne Pausen-Artefakte). Wer anders hört:
Proben in `/tmp/stimme-test/` vergleichen und `SPRECHER` in `scripts/stimmen.py` ändern; danach
`public/stimme/*.opus` löschen und neu erzeugen (der Hash hängt nur am Text, nicht am Sprecher).

## Umfang & Dauer

Stand 2026-12-21: 20 Texte (Intro 6, Stadt 4, E1 3, E2 3, Ende 4), 601 Wörter ≈ 5 min Audio.
98 Sätze; mit Whisper-Prüfung & Wiederholungen ≈ 40 s je Satz (CPU, Hintergrund-Priorität) → volle Erzeugung ≈ 80 min.
Wenn die Ausgabe in eine Datei geht: `python -u` (sonst steht der Fortschritt erst am Ende im Log).
