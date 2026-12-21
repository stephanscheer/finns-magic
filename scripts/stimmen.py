"""Erzählerstimme erzeugen (SPEC V70, T71): XTTS-v2 lokal → public/stimme/<hash>.opus + public/stimme/index.json.

Aufruf (siehe docs/stimme.md), immer mit niedriger Priorität und nie parallel zu FLUX:
    taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py                 # alle fehlenden Audios
    taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py --aufraeumen    # + verwaiste Audios löschen
    taskpolicy -b .venv-stimmen/bin/python scripts/stimmen.py --test          # Sprecher-Vergleich an einem Satz → /tmp

Texte kommen aus `npx tsx scripts/vorlesetexte.ts` (gleicher Hash wie der Vorleser im Browser, src/ui/stimme.ts).
Vorhandene Hashes werden übersprungen; index.json = alle vorhandenen Audios.
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
ZIEL = WURZEL / "public" / "stimme"
MODELL = "tts_models/multilingual/multi-dataset/xtts_v2"
# Sprecher-Vergleich 2026-12-21 (docs/stimme.md): ruhigster, wärmster männlicher Erzähler
SPRECHER = "Damien Black"
KANDIDATEN = ["Viktor Menelaos", "Damien Black", "Ludvig Milivoj", "Torcull Diarmuid"]
TESTSATZ = "Es war einmal das Land Dämmerau. Mitten darin liegt die kleine Stadt Eschenfurt."
# etwas langsamer als normal: Finn liest mit
TEMPO = 0.9
BITRATE = "28k"


def texte_laden() -> list[dict[str, str]]:
    aus = subprocess.run(
        ["npx", "tsx", "scripts/vorlesetexte.ts"], cwd=WURZEL, check=True, capture_output=True, text=True
    )
    sys.stderr.write(aus.stderr)
    return json.loads(aus.stdout)


def modell_laden(geraet: str):
    os.environ["COQUI_TOS_AGREED"] = "1"  # CPML akzeptiert (privat, docs/lizenzen.md)
    import torch
    from TTS.api import TTS

    torch.set_num_threads(max(1, (os.cpu_count() or 4) // 2))  # Mac-Hitze: halbe Kerne
    return TTS(MODELL).to(geraet)


def sprich(tts, text: str, sprecher: str, ziel: Path) -> float:
    """Text → WAV → Opus mono (`ziel`). Liefert die Audiodauer in Sekunden."""
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "a.wav"
        tts.tts_to_file(text=text, speaker=sprecher, language="de", file_path=str(wav), speed=TEMPO)
        halb = ziel.with_name(ziel.name + ".tmp.opus")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-ac", "1", "-c:a", "libopus", "-b:a", BITRATE,
             "-application", "voip", str(halb)],
            check=True,
        )
        halb.replace(ziel)
        import soundfile

        return soundfile.info(str(wav)).duration


def test(tts) -> None:
    """Sprecher-Vergleich: ein kurzer Satz je Kandidat → /tmp/stimme-test/<sprecher>.opus + Tonhöhe/Tempo."""
    import librosa
    import numpy as np

    ordner = Path("/tmp/stimme-test")
    ordner.mkdir(exist_ok=True)
    for name in KANDIDATEN:
        datei = ordner / f"{name.replace(' ', '-')}.opus"
        t0 = time.time()
        dauer = sprich(tts, TESTSATZ, name, datei)
        y, sr = librosa.load(str(datei), sr=16000)
        f0, stimmhaft, _ = librosa.pyin(y, fmin=60, fmax=300, sr=sr)
        f0 = f0[stimmhaft & ~np.isnan(f0)]
        print(
            f"{name:20s} {dauer:5.2f} s Audio, Grundton Median {np.median(f0):5.1f} Hz, "
            f"Streuung {np.std(f0):4.1f} Hz, Rechenzeit {time.time() - t0:5.1f} s → {datei}"
        )


def erzeuge(tts, sprecher: str, aufraeumen: bool) -> None:
    texte = texte_laden()
    ZIEL.mkdir(parents=True, exist_ok=True)
    fehlen = [t for t in texte if not (ZIEL / f"{t['hash']}.opus").exists()]
    print(f"{len(texte) - len(fehlen)} vorhanden, {len(fehlen)} zu erzeugen (Sprecher {sprecher})")
    for n, t in enumerate(fehlen, 1):
        t0 = time.time()
        dauer = sprich(tts, t["text"], sprecher, ZIEL / f"{t['hash']}.opus")
        print(f"[{n}/{len(fehlen)}] {t['id']} ({t['hash']}): {dauer:.1f} s Audio in {time.time() - t0:.0f} s")
    if aufraeumen:
        gueltig = {t["hash"] for t in texte}
        for datei in ZIEL.glob("*.opus"):
            if datei.stem not in gueltig:
                datei.unlink()
                print(f"verwaist, gelöscht: {datei.name}")
    vorhanden = sorted(d.stem for d in ZIEL.glob("*.opus"))
    (ZIEL / "index.json").write_text(json.dumps(vorhanden) + "\n")
    print(f"index.json: {len(vorhanden)} Audios")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--test", action="store_true", help="nur Sprecher-Vergleich an einem Satz (→ /tmp/stimme-test)")
    p.add_argument("--aufraeumen", action="store_true", help="Audios ohne passenden Text löschen")
    p.add_argument("--sprecher", default=SPRECHER, help=f"eingebauter XTTS-Sprecher (Standard: {SPRECHER})")
    p.add_argument("--geraet", default="cpu", help="cpu (Standard) | mps")
    a = p.parse_args()
    tts = modell_laden(a.geraet)
    if a.test:
        test(tts)
    else:
        erzeuge(tts, a.sprecher, a.aufraeumen)


if __name__ == "__main__":
    main()
