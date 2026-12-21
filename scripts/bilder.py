#!/usr/bin/env python3
"""Bilder für Finns Magic lokal mit FLUX.1 [schnell] erzeugen und exportieren.

  python3 scripts/bilder.py gen [id ...]     Varianten nach bilder-roh/<id>-<seed>.png (vorhandene bleiben)
  python3 scripts/bilder.py alle             Stapel: alle Motive in Reihenfolge von docs/bilder.json, danach Kontaktbögen
  python3 scripts/bilder.py sheet [art ...]  Kontaktbogen je Kategorie bilder-roh/_sheet-<art>.jpg
  python3 scripts/bilder.py export           gewählte Varianten exportieren:
                                               bild/portraet → public/img/<id>.webp (≤ 300 KB), titel → auch public/icons/
                                               textur        → assets-quelle/texturen/<satz>/<teil>.png
                                               monster       → scripts/freistellen.py → public/monster/<name>.webp
                                               objekt        → scripts/freistellen.py → public/objekte/<id>.webp
                                               figur         → scripts/freistellen.py → public/img/<id>.webp (Alpha)

  BILDER_PAUSE=60 python3 scripts/bilder.py alle   mit Abkühlpause (Sekunden) nach jedem Bild
"""
import fcntl
import json
import os
import subprocess
import sys
import time
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
DATEN = json.loads((ROOT / "docs" / "bilder.json").read_text())
ROH = ROOT / "bilder-roh"
IMG = ROOT / "public" / "img"
ICONS = ROOT / "public" / "icons"
TEXTUREN = ROOT / "assets-quelle" / "texturen"
MAX_BYTES = 300_000
MODELL = "mflux-community/flux-1-schnell-mflux-q8"
# FLUX braucht Vielfache von 64
GROESSE = {"textur": (768, 768), "monster": (768, 1024), "objekt": (768, 768), "figur": (768, 1024),
           "portraet": (1216, 768), "bild": (1216, 768)}
KATEGORIEN = ("textur", "monster", "objekt", "figur", "portraet", "bild")


def prompt(bild: dict) -> str:
    teile = [DATEN["figuren"][f] for f in bild["figuren"]]
    return f"{DATEN['stil']}. " + ", ".join(teile + [bild["szene"]])


def auswahl(ids: list[str]) -> list[dict]:
    bilder = DATEN["bilder"]
    if not ids:
        return bilder
    unbekannt = set(ids) - {b["id"] for b in bilder}
    if unbekannt:
        sys.exit(f"unbekannte Bild-ids: {', '.join(sorted(unbekannt))}")
    return [b for b in bilder if b["id"] in ids]


def gen(ids: list[str]) -> None:
    ROH.mkdir(exist_ok=True)
    # BILDER_PAUSE=<Sekunden>: Abkühlpause nach jedem erzeugten Bild (Lüfter schonen)
    pause = float(os.environ.get("BILDER_PAUSE", "0"))
    # nur ein mflux-Prozess zur Zeit (eine GPU): exklusive Sperre über alle Aufrufe
    with open(ROH / ".gpu.lock", "w") as sperre:
        fcntl.flock(sperre, fcntl.LOCK_EX)
        for bild in auswahl(ids):
            breite, hoehe = GROESSE[bild["art"]]
            for seed in bild["seeds"]:
                ziel = ROH / f"{bild['id']}-{seed}.png"
                if ziel.exists():
                    continue
                subprocess.run(
                    ["mflux-generate", "--model", MODELL, "--base-model", "schnell", "--steps", "4",
                     "--seed", str(seed), "--width", str(breite), "--height", str(hoehe),
                     "--prompt", prompt(bild), "--output", str(ziel)],
                    check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                )
                print(f"fertig {ziel.name}", flush=True)
                if pause:
                    time.sleep(pause)


def sheet(arten: list[str]) -> None:
    """Ein Kontaktbogen je Kategorie: eine Zeile je Motiv, eine Spalte je Seed, beschriftet mit id/Seed."""
    for art in arten or KATEGORIEN:
        bilder = [b for b in DATEN["bilder"] if b["art"] == art]
        breite, hoehe = GROESSE[art]
        w, h = breite * 300 // hoehe, 300
        spalten = max(len(b["seeds"]) for b in bilder)
        bogen = Image.new("RGB", (w * spalten, (h + 20) * len(bilder)), (40, 40, 40))
        zeichnen = ImageDraw.Draw(bogen)
        for zeile, bild in enumerate(bilder):
            y = zeile * (h + 20)
            for spalte, seed in enumerate(bild["seeds"]):
                datei = ROH / f"{bild['id']}-{seed}.png"
                markiert = "*" if seed == bild["gewaehlt"] else ""
                zeichnen.text((spalte * w + 4, y + 4), f"{bild['id']} {seed}{markiert}", fill="white")
                if datei.exists():
                    bogen.paste(Image.open(datei).convert("RGB").resize((w, h)), (spalte * w, y + 20))
        ziel = ROH / f"_sheet-{art}.jpg"
        bogen.save(ziel, quality=80)
        print(ziel, flush=True)


def alle(_: list[str]) -> None:
    gen([])
    sheet([])


def als_webp(quelle: Path, ziel: Path) -> None:
    bild = Image.open(quelle).convert("RGB")
    for q in (82, 75, 68, 60, 50):
        bild.save(ziel, "WEBP", quality=q, method=6)
        if ziel.stat().st_size <= MAX_BYTES:
            return
    sys.exit(f"{ziel.name} bleibt über {MAX_BYTES} Bytes")


def icons(quelle: Path) -> None:
    """App-Icons als quadratischer Ausschnitt aus der Mitte des Titelbilds."""
    ICONS.mkdir(parents=True, exist_ok=True)
    bild = Image.open(quelle).convert("RGB")
    seite = min(bild.size)
    links = (bild.width - seite) // 2
    quadrat = bild.crop((links, 0, links + seite, seite))
    for groesse in (192, 512):
        quadrat.resize((groesse, groesse), Image.LANCZOS).save(ICONS / f"icon-{groesse}.png", optimize=True)
    # maskable: Motiv in der inneren Sicherheitszone (80 %), Rand in Hintergrundfarbe
    rand = Image.new("RGB", (512, 512), quadrat.resize((1, 1)).getpixel((0, 0)))
    rand.paste(quadrat.resize((410, 410), Image.LANCZOS), (51, 51))
    rand.save(ICONS / "maskable-512.png", optimize=True)


def export() -> None:
    IMG.mkdir(parents=True, exist_ok=True)
    offen, monster, objekte, figuren = [], [], [], []
    for bild in DATEN["bilder"]:
        seed = bild["gewaehlt"]
        if seed is None:
            offen.append(bild["id"])
            continue
        quelle = ROH / f"{bild['id']}-{seed}.png"
        art = bild["art"]
        if art == "textur":
            _, satz, teil = bild["id"].split("-")
            ziel = TEXTUREN / satz / f"{teil}.png"
            ziel.parent.mkdir(parents=True, exist_ok=True)
            Image.open(quelle).convert("RGB").save(ziel, optimize=True)
        elif art in ("monster", "objekt", "figur"):
            # Schlüssel-Einstellungen je Motiv: name:schwelle:kalt:leuchten (leer = Standard)
            werte = ":".join(str(bild.get(k, "")) for k in ("schwelle", "kalt", "leuchten")).rstrip(":")
            werte = f":{werte}" if werte else ""
            if art == "monster":
                monster.append(f"{quelle}={bild['id'].removeprefix('monster-')}{werte}")
            else:
                (objekte if art == "objekt" else figuren).append(f"{quelle}={bild['id']}{werte}")
        else:
            als_webp(quelle, IMG / f"{bild['id']}.webp")
            if bild["id"] == "titel":
                icons(quelle)
        print(f"export {bild['id']} (Seed {seed})", flush=True)
    if monster:
        subprocess.run([sys.executable, str(ROOT / "scripts" / "freistellen.py"), *monster], check=True)
    if objekte:
        subprocess.run([sys.executable, str(ROOT / "scripts" / "freistellen.py"), "--objekte", *objekte], check=True)
    if figuren:
        subprocess.run([sys.executable, str(ROOT / "scripts" / "freistellen.py"), "--figuren", *figuren], check=True)
    if offen:
        print("noch nicht gewählt:", ", ".join(offen))


if __name__ == "__main__":
    befehl, *args = sys.argv[1:] or ["help"]
    {"gen": gen, "sheet": sheet, "alle": alle, "export": lambda _: export()}.get(befehl, lambda _: print(__doc__))(args)
