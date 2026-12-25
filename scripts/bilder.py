#!/usr/bin/env python3
"""Bilder für Finns Magic lokal mit FLUX.1 [schnell] erzeugen und exportieren.

  python3 scripts/bilder.py gen [id ...]     Varianten nach bilder-roh/<id>-<seed>.png (vorhandene bleiben)
  python3 scripts/bilder.py alle             Stapel: alle Motive in Reihenfolge von docs/bilder.json, danach Kontaktbögen
  python3 scripts/bilder.py sheet [art ...]  Kontaktbogen je Kategorie bilder-roh/_sheet-<art>.jpg
  python3 scripts/bilder.py export [id ...]  gewählte Varianten exportieren (ohne ids: alle):
                                               bild/portraet → public/img/<id>.webp (≤ 300 KB), titel → auch public/icons/
                                               textur        → assets-quelle/texturen/<satz>/<teil>.png
                                               monster       → scripts/freistellen.py → public/monster/<name>.webp
                                               objekt        → scripts/freistellen.py → public/objekte/<id>.webp
                                               figur         → scripts/freistellen.py → public/img/<id>.webp (Alpha)
                                               gegenstand    → scripts/freistellen.py → public/img/gegenstand/<defId>.webp
                                                               (256×256, Alpha; Feld `ziele` = mehrere defIds)
                                               karte         → public/img/karte/<kartenId>.webp (384×288, Turmduell V85)
                                               zauber        → public/img/zauber/<zauberId>.webp (256×256, Zauberbuch V87)
                                               boden         → public/img/boden/<name>.webp (512×512, Außenwelt-Boden V105)

  python3 scripts/bilder.py vergleich [id ...] Freistellen prüfen: ausgeliefert vs. Vision-Maske vor Magenta
                                               → bilder-roh/_vergleich-<n>.jpg (B15; besser → "motiv": true)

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
           "gegenstand": (512, 512), "portraet": (1216, 768), "bild": (1216, 768), "karte": (768, 576),
           "zauber": (512, 512), "boden": (768, 768), "tuer": (768, 1024), "himmel": (1344, 576)}
KATEGORIEN = ("textur", "monster", "objekt", "figur", "gegenstand", "portraet", "bild", "karte", "zauber", "boden", "tuer", "himmel")
EXPORT_GROESSE = {"karte": (384, 288), "zauber": (256, 256), "boden": (512, 512), "himmel": (1792, 576)}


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
    """Kontaktbogen je Kategorie (und je `gruppe`, falls gesetzt): Kacheln id/Seed, gewählter Seed mit *.

    Motive mit 2–3 Seeds: eine Zeile je Motiv. Nur 1 Seed je Motiv: 6 Motive je Zeile.
    """
    for art in arten or KATEGORIEN:
        bilder = [b for b in DATEN["bilder"] if b["art"] == art]
        gruppen: dict[str, list[dict]] = {}
        for b in bilder:
            gruppen.setdefault(b.get("gruppe", ""), []).append(b)
        breite, hoehe = GROESSE[art]
        w, h = breite * 300 // hoehe, 300
        for gruppe, liste in gruppen.items():
            seeds = max(len(b["seeds"]) for b in liste)
            spalten = 6 if seeds == 1 else seeds
            kacheln = [(b, s) for b in liste for s in b["seeds"]]
            if seeds > 1:  # jedes Motiv beginnt eine neue Zeile
                kacheln = [k for b in liste for k in ([(b, s) for s in b["seeds"]] + [None] * (seeds - len(b["seeds"])))]
            zeilen = -(-len(kacheln) // spalten)
            bogen = Image.new("RGB", (w * spalten, (h + 20) * zeilen), (40, 40, 40))
            zeichnen = ImageDraw.Draw(bogen)
            for i, kachel in enumerate(kacheln):
                if kachel is None:
                    continue
                bild, seed = kachel
                x, y = (i % spalten) * w, (i // spalten) * (h + 20)
                markiert = "*" if seed == bild["gewaehlt"] else ""
                zeichnen.text((x + 4, y + 4), f"{bild['id']} {seed}{markiert}", fill="white")
                datei = ROH / f"{bild['id']}-{seed}.png"
                if datei.exists():
                    bogen.paste(Image.open(datei).convert("RGB").resize((w, h)), (x, y + 20))
            ziel = ROH / (f"_sheet-{art}-{gruppe}.jpg" if gruppe else f"_sheet-{art}.jpg")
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


def nahtloser_boden(bild: Image.Image) -> Image.Image:
    """V106: Boden-Textur kachelbar: Lichtflecken ausgleichen, dann in beide Richtungen nahtlos (wie die Wände)."""
    import numpy as np
    from waende import beleuchtung_ausgleichen, luminanz, nahtlos

    roh = np.asarray(bild, np.float32) / 255
    roh = nahtlos(beleuchtung_ausgleichen(roh, float(luminanz(roh).mean())), (0, 1))
    return Image.fromarray((np.clip(roh, 0, 1) * 255 + 0.5).astype(np.uint8))


def nahtloser_himmel(bild: Image.Image) -> Image.Image:
    """
    V119: Himmels-Rundblick waagrecht kachelbar (dreht sich mit dem Blick): erst den Blauverlauf von links nach
    rechts ausgleichen (FLUX-Himmel sind links oft heller), dann das Ende breit über den Anfang blenden.
    """
    import numpy as np
    from waende import glatt

    # FLUX lässt an den Bildrändern oft einen hellen Streifen → Ränder abschneiden
    rand = round(bild.width * 0.04)
    roh = np.asarray(bild.crop((rand, 0, bild.width - rand, bild.height)), np.float32) / 255
    spalten = roh.mean(axis=0, keepdims=True)  # Farbe je Spalte
    breit = max(1, roh.shape[1] // 6)
    kern = np.ones(breit, np.float32) / breit
    weich = np.stack([np.convolve(np.pad(spalten[0, :, k], breit, mode="edge"), kern, "same")[breit:-breit] for k in range(3)], axis=1)[None]
    roh = np.clip(roh * (roh.mean(axis=(0, 1), keepdims=True) / np.maximum(weich, 1e-3)), 0, 1)
    # breit überblenden: das letzte Viertel läuft weich in den Anfang → Ende geht nahtlos in den Anfang über
    band = roh.shape[1] // 4
    w = glatt(np.arange(band, dtype=np.float32) / band)[None, :, None]
    aus = roh[:, : roh.shape[1] - band].copy()
    aus[:, :band] = w * roh[:, :band] + (1 - w) * roh[:, roh.shape[1] - band :]
    return Image.fromarray((np.clip(aus, 0, 1) * 255 + 0.5).astype(np.uint8))


def loecher_fuellen(pfad: Path) -> None:
    """V106: Freistellen macht dunkle Öffnungen (Höhleneingang) durchsichtig → ringsum geschlossene Löcher dunkel füllen."""
    import numpy as np
    from PIL import ImageDraw, ImageFilter

    bild = Image.open(pfad).convert("RGBA")
    w, h = bild.size
    maske = Image.fromarray(np.where(np.array(bild)[..., 3] < 200, 255, 0).astype(np.uint8)).copy()  # copy: floodfill braucht eigenen Puffer
    rand = [(x, y) for x in range(0, w, 4) for y in (0, h - 1)] + [(x, y) for y in range(0, h, 4) for x in (0, w - 1)]
    for p in rand:
        if maske.getpixel(p) == 255:
            ImageDraw.floodfill(maske, p, 128)
    loch = Image.fromarray(np.where(np.array(maske) == 255, 255, 0).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
    loch = loch.filter(ImageFilter.GaussianBlur(3))
    dunkel = Image.new("RGBA", (w, h), (12, 10, 8, 255))
    unten = np.linspace(0, 1, h, dtype=np.float32)[:, None] * np.ones((1, w), np.float32)
    farbe = np.array(dunkel, np.float32)
    farbe[..., :3] += (unten[..., None] * np.array([22, 18, 14], np.float32))
    dunkel = Image.fromarray(farbe.astype(np.uint8))
    dunkel.putalpha(loch)
    hinten = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    hinten.alpha_composite(dunkel)
    hinten.alpha_composite(bild)
    hinten.save(pfad, "WEBP", quality=86, method=6)
    print(f"Löcher gefüllt {pfad.name}", flush=True)


def export(ids: list[str]) -> None:
    IMG.mkdir(parents=True, exist_ok=True)
    offen, monster, objekte, figuren, gegenstaende, tueren = [], [], [], [], [], []
    for bild in auswahl(ids):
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
        elif art in EXPORT_GROESSE:
            ziel = IMG / art / f"{bild['id'].removeprefix(f'{art}-')}.webp"
            ziel.parent.mkdir(parents=True, exist_ok=True)
            roh = Image.open(quelle).convert("RGB")
            if art == "boden":
                roh = nahtloser_boden(roh)
            roh = roh.resize(EXPORT_GROESSE[art], Image.LANCZOS)
            if art == "himmel":
                roh = nahtloser_himmel(roh)
            roh.save(ziel, "WEBP", quality=78, method=6)
        elif art == "tuer":
            # Tür samt Rahmen (V112): freigestellt → assets-quelle/texturen/tueren/<name>.webp, waende.py setzt sie in die Mauer
            tueren.append(f"{quelle}={bild['id'].removeprefix('tuer-')}:{bild.get('schwelle', '')}".rstrip(":"))
        elif art in ("monster", "objekt", "figur", "gegenstand"):
            # Schlüssel-Einstellungen je Motiv: name:schwelle:kalt:leuchten:motiv (leer = Standard; motiv=1 → Vision-Maske)
            werte = ":".join("1" if k == "motiv" and bild.get(k) else str(bild.get(k, "")) for k in ("schwelle", "kalt", "leuchten", "motiv")).rstrip(":")
            werte = f":{werte}" if werte else ""
            if art == "monster":
                monster.append(f"{quelle}={bild['id'].removeprefix('monster-')}{werte}")
            elif art == "gegenstand":
                # ein Bild kann mehrere Grundtypen bedienen (z. B. alle arkanen Rollen): Feld `ziele`
                for def_id in bild.get("ziele", [bild["id"].removeprefix("gegenstand-")]):
                    gegenstaende.append(f"{quelle}={def_id}{werte}")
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
        for bild in auswahl(ids):
            if bild.get("loecher_fuellen") and bild["gewaehlt"] is not None:
                loecher_fuellen(ROOT / "public" / "objekte" / f"{bild['id']}.webp")
    if figuren:
        subprocess.run([sys.executable, str(ROOT / "scripts" / "freistellen.py"), "--figuren", *figuren], check=True)
    if gegenstaende:
        subprocess.run([sys.executable, str(ROOT / "scripts" / "freistellen.py"), "--gegenstaende", *gegenstaende],
                       check=True)
    if tueren:
        subprocess.run([sys.executable, str(ROOT / "scripts" / "freistellen.py"), "--tueren", *tueren], check=True)
    if offen:
        print("noch nicht gewählt:", ", ".join(offen))


def ausgabe_pfad(bild: dict) -> Path:
    """Ausgelieferte freigestellte Datei eines Monster-/Objekt-/Gegenstandsbildes."""
    if bild["art"] == "monster":
        return ROOT / "public" / "monster" / f"{bild['id'].removeprefix('monster-')}.webp"
    if bild["art"] == "objekt":
        return ROOT / "public" / "objekte" / f"{bild['id']}.webp"
    return IMG / "gegenstand" / f"{bild.get('ziele', [bild['id'].removeprefix('gegenstand-')])[0]}.webp"


def vergleich(ids: list[str]) -> None:
    """
    B15: Freistellen prüfen – je Motiv oben die ausgelieferte Datei, unten dieselbe Quelle mit Vision-Maske, vor Magenta
    (Löcher fallen sofort auf). Besser unten → `"motiv": true` in docs/bilder.json, dann `export <id>`.
    → bilder-roh/_vergleich-<n>.jpg
    """
    import tempfile

    sys.path.insert(0, str(ROOT / "scripts"))
    import freistellen as f

    arten = {"monster": "", "objekt": "--objekte", "gegenstand": "--gegenstaende"}
    paare = [(b, ROH / f"{b['id']}-{b['gewaehlt']}.png") for b in auswahl(ids)
             if b["art"] in arten and b["gewaehlt"] is not None and ausgabe_pfad(b).exists()]
    paare = [(b, q) for b, q in paare if q.exists()]
    with tempfile.TemporaryDirectory() as tmp:
        masken = f.vision_masken([q for _, q in paare], Path(tmp))
        kante, je_bogen = 190, 16
        for n in range(0, len(paare), je_bogen):
            bogen = Image.new("RGB", (8 * kante, 2 * (2 * kante + 20)), (200, 40, 200))
            stift = ImageDraw.Draw(bogen)
            for i, (b, q) in enumerate(paare[n:n + je_bogen]):
                _, groesse, laengste, quadrat, max_bytes = f.MODI[arten[b["art"]]]
                vision = f.freistellen(q, b["id"], b.get("schwelle") or f.SCHWARZ, Path(tmp), groesse, laengste,
                                       b.get("kalt", 0), b.get("leuchten", 0), b["art"] != "monster", quadrat,
                                       max_bytes, masken.get(q)) if q in masken else None
                x, y = (i % 8) * kante, (i // 8) * (2 * kante + 20)
                stift.text((x + 3, y + 2), b["id"][:28] + (" (motiv)" if b.get("motiv") else ""), fill="white")
                for reihe, pfad in enumerate((ausgabe_pfad(b), vision)):
                    if pfad is None:
                        continue
                    teil = Image.open(pfad).convert("RGBA")
                    teil.thumbnail((kante - 6, kante - 6))
                    bogen.paste(teil, (x + 3, y + 18 + reihe * kante), teil)
            ziel = ROH / f"_vergleich-{n // je_bogen}.jpg"
            bogen.save(ziel, quality=88)
            print("Vergleich:", ziel, flush=True)


if __name__ == "__main__":
    befehl, *args = sys.argv[1:] or ["help"]
    {"gen": gen, "sheet": sheet, "alle": alle, "export": export, "vergleich": vergleich}.get(befehl, lambda _: print(__doc__))(args)
