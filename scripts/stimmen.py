"""Erzählerstimme erzeugen (SPEC V70, T71): XTTS-v2 lokal → public/stimme/<hash>.opus + public/stimme/index.json.

Aufruf (siehe docs/stimme.md), immer mit niedriger Priorität und nie parallel zu FLUX:
    taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py                 # alle fehlenden Audios
    taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py --neu           # alle neu (z. B. nach Sprecherwechsel)
    taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py --nur intro-1   # nur bestimmte Ids (Komma-Liste)
    taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py --aufraeumen    # + verwaiste Audios löschen
    taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py --test          # Sprecher-Vergleich an einem Satz → /tmp

Texte kommen aus `npx tsx scripts/vorlesetexte.ts` (gleicher Hash & gleiche Satz-Zerlegung wie im Spiel).
XTTS-v2 macht im Deutschen bei langen Stücken Fehler (spricht „Punkt“, halluziniert Kauderwelsch, wiederholt Sätze).
Darum: satzweise sprechen, Satzzeichen-Fallen entfernen, jeden Satz mit faster-whisper prüfen und bei Abweichung
neu würfeln (bis VERSUCHE, bester gewinnt), Stille trimmen, Sätze mit PAUSE verbinden, Lautheit normalisieren.
Prüfbericht: stdout + /tmp/stimmen-bericht.txt.
"""

from __future__ import annotations

import argparse
import difflib
import json
import os
import re
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path

import numpy as np

WURZEL = Path(__file__).resolve().parent.parent
ZIEL = WURZEL / "public" / "stimme"
BERICHT = Path("/tmp/stimmen-bericht.txt")
MODELL = "tts_models/multilingual/multi-dataset/xtts_v2"
# Sprecher-Vergleich 2026-12-21 (docs/stimme.md): ruhigster, wärmster männlicher Erzähler
SPRECHER = "Damien Black"
KANDIDATEN = ["Viktor Menelaos", "Damien Black", "Ludvig Milivoj", "Torcull Diarmuid"]
TESTSATZ = "Es war einmal das Land Dämmerau. Mitten darin liegt die kleine Stadt Sonnendorf."
RATE = 24000  # XTTS-Ausgabe
# etwas langsamer als normal: Finn liest mit
TEMPO = 0.9
# niedriger als XTTS-Standard 0.75 → weniger Ausreißer; hohe repetition_penalty gegen Wiederholungen
XTTS = dict(temperature=0.6, length_penalty=1.0, repetition_penalty=10.0, top_k=40, top_p=0.8)
VERSUCHE = 6
GUT_AB = 0.9  # Wort-Übereinstimmung je Satz
MAX_EXTRA = 1  # zusätzliche (halluzinierte) Wörter je Satz
MAX_LUECKE = 1.0  # s Stille mitten im Satz
PAUSE = 0.45  # s zwischen Sätzen
BITRATE = "28k"

# Whisper schreibt Eigennamen anders – gleich behandeln
ALIAS = {
    "morwan": "morvan", "morfan": "morvan", "morvahn": "morvan",
    "thorvik": "torvik", "torwik": "torvik", "thorwik": "torvik", "torvig": "torvik",
    "lisa": "lysa", "liesa": "lysa", "hagan": "hagen", "myra": "mira",
    "ashenfurt": "eschenfurt", "aschenfurt": "eschenfurt", "eschenfurth": "eschenfurt", "eschenfort": "eschenfurt", "äschenfurt": "eschenfurt",
    "dämmerrau": "dämmerau", "demmerau": "dämmerau", "ashenford": "eschenfurt", "heller": "hella", "morwen": "morvan",
}


def texte_laden() -> list[dict]:
    aus = subprocess.run(
        ["npx", "tsx", "scripts/vorlesetexte.ts"], cwd=WURZEL, check=True, capture_output=True, text=True
    )
    sys.stderr.write(aus.stderr)
    return json.loads(aus.stdout)


def sprechtext(satz: str) -> str:
    """Satz → was XTTS bekommt: ohne Anführungszeichen, ohne Satzende-Punkt/… (XTTS-de spricht sonst „Punkt“),
    „!“ vor Komma weg („…ihr vier!“, ruft sie“ → „…ihr vier, ruft sie“)."""
    s = re.sub(r"[„“”\"»«‚‘]", "", satz)
    s = re.sub(r"!\s*,", ",", s)
    s = re.sub(r"[.…]+$", "", s.strip())
    return s.strip()


def woerter(text: str) -> list[str]:
    ws = re.sub(r"[^a-zäöüß0-9 ]", " ", text.lower().replace("-", " ")).split()
    return [ALIAS.get(w, w) for w in ws]


@dataclass
class Pruefung:
    ratio: float
    extra: int
    luecke: float
    transkript: str

    @property
    def gut(self) -> bool:
        return self.ratio >= GUT_AB and self.extra <= MAX_EXTRA and self.luecke <= MAX_LUECKE

    @property
    def wert(self) -> float:
        return self.ratio - 0.05 * max(0, self.extra - MAX_EXTRA) - 0.1 * (self.luecke > MAX_LUECKE)


def vergleiche(soll: str, ist: str) -> tuple[float, int]:
    """Wort-Übereinstimmung (ähnliche Wörter, z. B. Namen-Varianten, zählen als Treffer) & Zusatzwörter."""
    a, b = woerter(soll), woerter(ist)
    if not a and not b:
        return 1.0, 0
    treffer = extra = 0
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == "equal":
            treffer += i2 - i1
        elif op == "insert":
            extra += j2 - j1
        elif op == "replace":
            for x, y in zip(a[i1:i2], b[j1:j2]):
                treffer += difflib.SequenceMatcher(None, x, y).ratio() >= 0.75
            extra += max(0, (j2 - j1) - (i2 - i1))
    return 2 * treffer / (len(a) + len(b)), extra


class Pruefer:
    def __init__(self) -> None:
        from faster_whisper import WhisperModel

        self.m = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=max(1, (os.cpu_count() or 4) // 2))

    def hoere(self, wav: np.ndarray) -> str:
        import librosa

        y = librosa.resample(wav.astype(np.float32), orig_sr=RATE, target_sr=16000)
        segs, _ = self.m.transcribe(y, language="de", beam_size=5, vad_filter=False, condition_on_previous_text=False)
        return " ".join(s.text.strip() for s in segs)

    def pruefe(self, soll: str, wav: np.ndarray) -> Pruefung:
        import librosa

        ist = self.hoere(wav)
        ratio, extra = vergleiche(soll, ist)
        teile = librosa.effects.split(wav, top_db=40)
        luecke = max((teile[k + 1][0] - teile[k][1]) / RATE for k in range(len(teile) - 1)) if len(teile) > 1 else 0.0
        return Pruefung(ratio, extra, luecke, ist)


class Sprecher:
    def __init__(self, name: str, geraet: str) -> None:
        os.environ["COQUI_TOS_AGREED"] = "1"  # CPML akzeptiert (privat, docs/lizenzen.md)
        import torch
        from TTS.api import TTS

        torch.set_num_threads(max(1, (os.cpu_count() or 4) // 2))  # Mac-Hitze: halbe Kerne
        self.torch = torch
        self.modell = TTS(MODELL).to(geraet).synthesizer.tts_model
        self.waehle(name)

    def waehle(self, name: str) -> None:
        self.latent, self.einbettung = self.modell.speaker_manager.speakers[name].values()

    def sprich(self, text: str, seed: int) -> np.ndarray:
        self.torch.manual_seed(seed)
        aus = self.modell.inference(
            text, "de", self.latent, self.einbettung, speed=TEMPO, enable_text_splitting=False, **XTTS
        )
        wav = np.asarray(aus["wav"], dtype=np.float32)
        return trimme(wav)


def trimme(wav: np.ndarray) -> np.ndarray:
    """Stille vorn/hinten weg, kleiner Rand bleibt (kein abgehackter Anlaut)."""
    import librosa

    teile = librosa.effects.split(wav, top_db=40)
    if len(teile) == 0:
        return wav
    rand = int(0.04 * RATE)
    return wav[max(0, teile[0][0] - rand) : min(len(wav), teile[-1][1] + rand)]


@dataclass
class Satzergebnis:
    satz: str
    versuche: int
    pruefung: Pruefung
    wav: np.ndarray


def satz_erzeugen(sp: Sprecher, pr: Pruefer, satz: str, basis_seed: int) -> Satzergebnis:
    text = sprechtext(satz)
    bestes: Satzergebnis | None = None
    for v in range(1, VERSUCHE + 1):
        wav = sp.sprich(text, basis_seed + v)
        p = pr.pruefe(satz, wav)
        if bestes is None or p.wert > bestes.pruefung.wert:
            bestes = Satzergebnis(satz, v, p, wav)
        if p.gut:
            break
        print(f"      Versuch {v}: ratio {p.ratio:.2f}, +{p.extra} Wörter, Lücke {p.luecke:.1f} s – „{p.transkript}“")
    assert bestes is not None
    bestes.versuche = v
    return bestes


def als_opus(wav: np.ndarray, ziel: Path) -> None:
    """WAV → Lautheit normalisieren (Sprache, -16 LUFS) → Opus mono."""
    import soundfile

    with tempfile.TemporaryDirectory() as tmp:
        roh = Path(tmp) / "a.wav"
        soundfile.write(str(roh), wav, RATE)
        halb = ziel.with_name(ziel.name + ".tmp.opus")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(roh), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000",
             "-ac", "1", "-c:a", "libopus", "-b:a", BITRATE, "-application", "voip", str(halb)],
            check=True,
        )
        halb.replace(ziel)


def clip_erzeugen(sp: Sprecher, pr: Pruefer, t: dict) -> tuple[list[Satzergebnis], Pruefung]:
    seed = int(t["hash"], 16) % 100000
    saetze = [satz_erzeugen(sp, pr, s, seed + 100 * i) for i, s in enumerate(t["saetze"])]
    pause = np.zeros(int(PAUSE * RATE), dtype=np.float32)
    teile: list[np.ndarray] = []
    for s in saetze:
        if teile:
            teile.append(pause)
        teile.append(s.wav)
    wav = np.concatenate(teile)
    als_opus(wav, ZIEL / f"{t['hash']}.opus")
    ist = pr.hoere(wav)
    return saetze, Pruefung(*vergleiche(t["text"], ist), 0.0, ist)


def test(sp: Sprecher) -> None:
    """Sprecher-Vergleich: ein kurzer Satz je Kandidat → /tmp/stimme-test/<sprecher>.opus."""
    ordner = Path("/tmp/stimme-test")
    ordner.mkdir(exist_ok=True)
    for name in KANDIDATEN:
        sp.waehle(name)
        datei = ordner / f"{name.replace(' ', '-')}.opus"
        wav = np.concatenate([sp.sprich(sprechtext(s), 1) for s in re.split(r"(?<=\.) ", TESTSATZ)])
        als_opus(wav, datei)
        print(f"{name:20s} {len(wav) / RATE:5.2f} s → {datei}")


def erzeuge(sp: Sprecher, neu: bool, nur: set[str] | None, aufraeumen: bool) -> None:
    texte = texte_laden()
    ZIEL.mkdir(parents=True, exist_ok=True)
    auswahl = [t for t in texte if (nur is None or t["id"] in nur) and (neu or nur or not (ZIEL / f"{t['hash']}.opus").exists())]
    print(f"{len(texte)} Texte, {len(auswahl)} zu erzeugen")
    pr = Pruefer()
    bericht: list[str] = []
    schwach: list[str] = []
    for n, t in enumerate(auswahl, 1):
        t0 = time.time()
        print(f"[{n}/{len(auswahl)}] {t['id']} ({t['hash']}), {len(t['saetze'])} Sätze")
        saetze, ganz = clip_erzeugen(sp, pr, t)
        versuche = sum(s.versuche for s in saetze)
        min_satz = min(s.pruefung.ratio for s in saetze)
        zeile = (f"{t['id']:24s} ratio {ganz.ratio:.2f} (+{ganz.extra}) · Satz-min {min_satz:.2f} · "
                 f"Versuche {versuche}/{len(saetze)} Sätze · {time.time() - t0:.0f} s")
        print("   " + zeile)
        bericht.append(zeile)
        for s in saetze:
            if not s.pruefung.gut:
                schwach.append(f"{t['id']} Satz (best of {s.versuche}, ratio {s.pruefung.ratio:.2f}, "
                               f"+{s.pruefung.extra}, Lücke {s.pruefung.luecke:.1f} s)\n   SOLL: {s.satz}\n   IST:  {s.pruefung.transkript}")
        if ganz.ratio < 0.95:
            schwach.append(f"{t['id']} ganzer Clip ratio {ganz.ratio:.2f} (+{ganz.extra})\n   SOLL: {t['text']}\n   IST:  {ganz.transkript}")
    if aufraeumen:
        gueltig = {t["hash"] for t in texte}
        for datei in ZIEL.glob("*.opus"):
            if datei.stem not in gueltig:
                datei.unlink()
                print(f"verwaist, gelöscht: {datei.name}")
    vorhanden = sorted(d.stem for d in ZIEL.glob("*.opus"))
    (ZIEL / "index.json").write_text(json.dumps(vorhanden) + "\n")
    text = "\n".join(["Prüfbericht Erzählerstimme", *bericht, "", f"Auffällig (< 0.95 bzw. Satz nicht bestanden): {len(schwach)}", *schwach, "", f"index.json: {len(vorhanden)} Audios"])
    BERICHT.write_text(text + "\n")
    print("\n" + text)


def pruefen() -> None:
    """Vorhandene Audios ganz zurückhören (ohne Neu-Erzeugung) → Bericht je Clip, alles < 0.95 mit Transkript."""
    pr = Pruefer()
    zeilen: list[str] = []
    schwach: list[str] = []
    for t in texte_laden():
        datei = ZIEL / f"{t['hash']}.opus"
        if not datei.exists():
            zeilen.append(f"{t['id']:24s} fehlt")
            continue
        segs, _ = pr.m.transcribe(str(datei), language="de", beam_size=5, condition_on_previous_text=False)
        ist = " ".join(s.text.strip() for s in segs)
        ratio, extra = vergleiche(t["text"], ist)
        zeilen.append(f"{t['id']:24s} ratio {ratio:.2f} (+{extra})")
        if ratio < 0.95:
            schwach.append(f"{t['id']} ratio {ratio:.2f} (+{extra})\n   SOLL: {t['text']}\n   IST:  {ist}")
    text = "\n".join(["Prüfung vorhandener Audios", *zeilen, "", f"< 0.95: {len(schwach)}", *schwach])
    BERICHT.with_name("stimmen-pruefung.txt").write_text(text + "\n")
    print(text)


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--test", action="store_true", help="nur Sprecher-Vergleich an einem Satz (→ /tmp/stimme-test)")
    p.add_argument("--neu", action="store_true", help="vorhandene Audios neu erzeugen")
    p.add_argument("--pruefen", action="store_true", help="nur vorhandene Audios zurückhören (→ /tmp/stimmen-pruefung.txt)")
    p.add_argument("--nur", help="nur diese Ids (Komma-Liste), immer neu")
    p.add_argument("--aufraeumen", action="store_true", help="Audios ohne passenden Text löschen")
    p.add_argument("--sprecher", default=SPRECHER, help=f"eingebauter XTTS-Sprecher (Standard: {SPRECHER})")
    p.add_argument("--geraet", default="cpu", help="cpu (Standard) | mps")
    a = p.parse_args()
    if a.pruefen:
        pruefen()
        return
    sp = Sprecher(a.sprecher, a.geraet)
    if a.test:
        test(sp)
    else:
        erzeuge(sp, a.neu, set(a.nur.split(",")) if a.nur else None, a.aufraeumen)


if __name__ == "__main__":
    main()
