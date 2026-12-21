#!/usr/bin/env python3
"""Monster vom schwarzen Hintergrund freistellen.

  python3 scripts/freistellen.py <quelle.png>=<name>[:schwelle[:kalt[:leuchten]]] ...  → public/monster/<name>.webp (Alpha, ~600 px hoch, ≤ 300 KB)
  python3 scripts/freistellen.py --objekte <quelle.png>=<id>[:schwelle[:kalt[:leuchten]]] ...  → public/objekte/<id>.webp (längste Seite 512 px)
  python3 scripts/freistellen.py --figuren <quelle.png>=<id>[:schwelle[:kalt[:leuchten]]] ...  → public/img/<id>.webp (~900 px hoch)
  python3 scripts/freistellen.py --pruefen <name> ...      → bilder-roh/_pruef-<name>.jpg (vor dunkelgrauem Grund)

Verfahren: rembg, falls installiert; sonst Helligkeitsschlüssel mit weicher Kante.
Nur Hintergrund, der mit dem Bildrand verbunden ist, wird transparent – dunkle Stellen
im Monster (Augen, Schatten) bleiben. Danach Rand-Säuberung (dunkle Farbsäume entfärben).

Je Motiv einstellbar (Felder in docs/bilder.json):
  schwelle  Helligkeit, unter der zusammenhängender Rand-Grund transparent wird
  kalt      zusätzlich kühl-graue Hintergrund-Lichtkegel bis zu dieser Helligkeit entfernen (blau ≥ rot)
  leuchten  leuchtende Objekte: warme Lichtschein-Pixel unter dieser Helligkeit bekommen Alpha aus der
            Helligkeit – der Schein bleibt als weiches, durchscheinendes Glühen statt als dunkler Ring
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ZIEL = ROOT / "public" / "monster"
ROH = ROOT / "bilder-roh"
OBJEKTE = ROOT / "public" / "objekte"
FIGUREN = ROOT / "public" / "img"
HOEHE = 600
OBJEKT_KANTE = 512
FIGUR_HOEHE = 900
# Ziel je Modus: (Ordner, Größe in px, Größe gilt für längste Seite statt Höhe)
MODI = {"": (ZIEL, HOEHE, False), "--objekte": (OBJEKTE, OBJEKT_KANTE, True), "--figuren": (FIGUREN, FIGUR_HOEHE, False)}
MAX_BYTES = 300_000
SCHWARZ = 12  # Standard-Schwelle: darunter Hintergrund (je Motiv änderbar, `schwelle` in bilder.json)
VOLL_ABSTAND = 45  # ab Schwelle + Abstand ganz deckend
SAUM = 7  # Breite (px) der weichen Kante am Hintergrund
SCHEIN_SAETTIGUNG = 0.55  # Lichtschein: (rot − blau) > Anteil × Helligkeit
INSEL_ANTEIL = 0.004  # deckende Inseln unter 0,4 % der größten Fläche gelten als Rest


def maske_schluessel(rgb: np.ndarray, schwelle: int, kalt: int = 0) -> np.ndarray:
    hell = rgb.max(axis=2).astype(np.float32)
    # Hintergrund = fast schwarze (oder kühl-graue) Fläche, die mit dem Rand zusammenhängt
    frei = hell < schwelle
    if kalt:
        frei |= (hell < kalt) & (rgb[..., 2] >= rgb[..., 0])
    flaeche = Image.fromarray(np.where(frei, 0, 255).astype(np.uint8)).copy()
    hoehe, breite = hell.shape
    fuellen = ImageDraw.floodfill
    for x in range(breite):
        for y in (0, hoehe - 1):
            if flaeche.getpixel((x, y)) == 0:
                fuellen(flaeche, (x, y), 128)
    for y in range(hoehe):
        for x in (0, breite - 1):
            if flaeche.getpixel((x, y)) == 0:
                fuellen(flaeche, (x, y), 128)
    hintergrund = np.asarray(flaeche) == 128
    # Weiche Kante nur im schmalen Saum neben dem Hintergrund; dunkle Stellen im Inneren bleiben deckend
    hg = Image.fromarray((hintergrund * 255).astype(np.uint8))
    saum = np.asarray(hg.filter(ImageFilter.MaxFilter(SAUM))) > 0
    weich = np.clip((hell - schwelle) / VOLL_ABSTAND, 0, 1)
    return np.where(hintergrund, 0.0, np.where(saum, weich, 1.0))


def inseln_entfernen(alpha: np.ndarray) -> np.ndarray:
    """Lose Reste (Schattenfetzen, Funken) entfernen: nur deckende Flächen ≥ INSEL_ANTEIL der größten behalten."""
    flaeche = Image.fromarray(np.where(alpha > 0.5, 255, 0).astype(np.uint8)).copy()
    inseln = []
    while True:
        offen = np.argwhere(np.asarray(flaeche) == 255)
        if not len(offen):
            break
        y, x = offen[0]
        marke = len(inseln) % 200 + 20  # Marke < 255, nie 0
        ImageDraw.floodfill(flaeche, (int(x), int(y)), marke)
        teil = np.asarray(flaeche) == marke
        inseln.append(np.flatnonzero(teil))
        flaeche = Image.fromarray(np.where(teil, 1, np.asarray(flaeche)).astype(np.uint8)).copy()
    if not inseln:
        return alpha
    groesste = max(len(t) for t in inseln)
    hoehe, breite = alpha.shape
    behalten = np.zeros(alpha.size, bool)
    for teil in inseln:
        zeile, spalte = teil // breite, teil % breite
        # Lichtschein am oberen/seitlichen Bildrand ist Hintergrund (das Motiv steht frei in der Mitte)
        am_rand = len(teil) < groesste and (zeile.min() == 0 or spalte.min() == 0 or spalte.max() == breite - 1)
        if len(teil) >= groesste * INSEL_ANTEIL and not am_rand:
            behalten[teil] = True
    behalten = behalten.reshape(alpha.shape)
    # weiche Kante der behaltenen Flächen bleibt erhalten
    rand = np.asarray(Image.fromarray((behalten * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(SAUM))) > 0
    return np.where(rand, alpha, 0.0)


def gluehen(rgb: np.ndarray, alpha: np.ndarray, schwelle: int, leuchten: int) -> np.ndarray:
    """Warmen Lichtschein (rot deutlich über blau, dunkler als `leuchten`) durchscheinend machen."""
    rgb = rgb.astype(np.float32)
    hell = rgb.max(axis=2)
    schein = (alpha > 0) & (hell < leuchten) & ((rgb[..., 0] - rgb[..., 2]) > SCHEIN_SAETTIGUNG * hell)
    return np.where(schein, np.minimum(alpha, np.clip((hell - schwelle) / leuchten, 0, 1)), alpha)


def maske(bild: Image.Image, schwelle: int, kalt: int) -> np.ndarray:
    try:
        from rembg import remove  # nur wenn bereits installiert
    except ImportError:
        return maske_schluessel(np.asarray(bild), schwelle, kalt)
    return np.asarray(remove(bild).getchannel("A"), dtype=np.float32) / 255


def freistellen(quelle: Path, name: str, schwelle: int = SCHWARZ, ordner: Path = ZIEL,
                groesse: int = HOEHE, laengste: bool = False,
                kalt: int = 0, leuchten: int = 0, inseln: bool = False) -> Path:
    bild = Image.open(quelle).convert("RGB")
    alpha = maske(bild, schwelle, kalt)
    if inseln:
        alpha = inseln_entfernen(alpha)
    if leuchten:
        alpha = gluehen(np.asarray(bild), alpha, schwelle, leuchten)
    a = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
    alpha = np.asarray(a, dtype=np.float32) / 255
    rgb = np.asarray(bild, dtype=np.float32)
    # Rand-Säuberung: halbtransparente Pixel enthalten Schwarz – herausrechnen (un-premultiply)
    # (leuchtende Objekte: tiefer Boden, damit der Schein farbig statt grau bleibt)
    boden = 0.2 if leuchten else 0.35
    rgb = np.where(alpha[..., None] > 0.02, np.clip(rgb / np.maximum(alpha[..., None], boden), 0, 255), 0)
    rgba = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    frei = Image.fromarray(rgba)
    frei = frei.crop(frei.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    # Monster & Figuren: feste Höhe; Objekte: längste Seite (breite Truhen bleiben im Rahmen)
    faktor = groesse / (max(frei.size) if laengste else frei.height)
    frei = frei.resize((round(frei.width * faktor), round(frei.height * faktor)), Image.LANCZOS)
    ordner.mkdir(parents=True, exist_ok=True)
    ziel = ordner / f"{name}.webp"
    for q in (85, 78, 70, 60, 50):
        frei.save(ziel, "WEBP", quality=q, method=6)
        if ziel.stat().st_size <= MAX_BYTES:
            print(f"freigestellt {name} ({ziel.stat().st_size // 1000} KB)", flush=True)
            return ziel
    sys.exit(f"{ziel.name} bleibt über {MAX_BYTES} Bytes")


def pruefen(name: str, ordner: Path = ZIEL) -> None:
    frei = Image.open(ordner / f"{name}.webp").convert("RGBA")
    grund = Image.new("RGBA", (frei.width + 40, frei.height + 40), (60, 60, 64, 255))
    grund.alpha_composite(frei, (20, 20))
    grund.convert("RGB").save(ROH / f"_pruef-{name}.jpg", quality=85)


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args:
        print(__doc__)
    elif args[0] == "--pruefen":
        for n in args[1:]:
            pruefen(n)
    else:
        modus = args[0] if args[0] in MODI else ""
        ordner, groesse, laengste = MODI[modus]
        for paar in args[1:] if modus else args:
            quelle, name = paar.split("=")
            name, *werte = name.split(":")
            schwelle, kalt, leuchten = (int(w) if w else 0 for w in (werte + ["", "", ""])[:3])
            # Objekte & Figuren: lose Reste entfernen (Monster unverändert, z. B. getrennte Spinnenbeine)
            freistellen(Path(quelle), name, schwelle or SCHWARZ, ordner, groesse, laengste, kalt, leuchten, bool(modus))
            pruefen(name, ordner)
