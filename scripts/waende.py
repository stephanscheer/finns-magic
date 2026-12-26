#!/usr/bin/env python3
"""Perspektive-Prerender der Gang-Ansicht (Slice Ansicht, SPEC T19, V9).

Liest je Kachelsatz die Texturen `assets-quelle/texturen/<satz>/{wand,tuer,boden,decke}.png`
und die Slot-Geometrie aus `src/ansicht/slots.json` (einzige Quelle, V9), verzerrt jede Textur
perspektivisch in ihren Slot, dunkelt nach Entfernung ab und schreibt
`public/wand/<satz>/<datei>.webp` mit Alpha.

Türen (V112): liegt `assets-quelle/texturen/tueren/<satz>.webp` (freigestellt, scripts/bilder.py Art `tuer`) vor,
wird diese Tür samt Rahmen in die Mauer des Satzes gesetzt – die Mauer läuft ringsum durch. Geschäftstüren
`tueren/<satz>-<gebaeude>.webp` (im Stil der Mauer des Satzes gemalt) ergeben je Satz laut `ladenTueren` in slots.json
eigene Texturen `tuer-<gebaeude>`. Großflächiges Licht im Türbild wird herausgerechnet, in Steinsätzen bekommen die
Rahmensteine Farbe & Kontrast der Mauer.

Fehlt eine Textur, erzeugt das Skript einen prozeduralen Ersatz (Stein-Mauer, Holztür,
Steinboden, Gewölbe; Stadt: Fachwerk, Kopfsteinpflaster (Himmel malt der Renderer); Kristall: leuchtender
Kristallfels). Das Tor (Gitter) ist immer prozedural.

Aufruf:
  python3 scripts/waende.py            → alle Sätze rendern
  python3 scripts/waende.py stein      → nur bestimmte Sätze
  python3 scripts/waende.py --slots    → Slot-Ecken/Rahmen aus `kamera` in slots.json neu berechnen
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

WURZEL = Path(__file__).resolve().parent.parent
SLOTS = WURZEL / "src" / "ansicht" / "slots.json"
QUELLE = WURZEL / "assets-quelle" / "texturen"
TUEREN = QUELLE / "tueren"
ZIEL = WURZEL / "public" / "wand"
SAETZE = ("stadt", "stein", "kristall", "burg", "hafen", "kanal", "palast", "kerker", "moor", "tempel", "hexe", "elfen", "baum")
# Sätze unter freiem Himmel: keine Decke – der Renderer malt den Himmel wie draußen (B18)
HIMMEL_SAETZE = ("stadt", "burg", "hafen", "moor", "elfen")
TEXTUR_GROESSE = 512
UEBERABTASTUNG = 2
WEBP = {"quality": 64, "method": 6, "alpha_quality": 70}



# ── Slot-Geometrie ───────────────────────────────────────────────────────


def spalten_name(s: int) -> str:
    return "0" if s == 0 else ("p" if s > 0 else "m") + str(abs(s))


def slot_id(art: str, tiefe: int, spalte: int) -> str:
    return f"{art}-{tiefe}-{spalten_name(spalte)}"


def datei_name(slot: str, textur: str) -> str:
    """Gleiche Regel wie `dateiName` in src/ansicht/renderer.ts."""
    return slot if slot == textur else f"{slot}-{textur}"


def berechne_slots(daten: dict) -> dict:
    """Ecken & Rahmen aller Slots aus den Kamera-Werten in slots.json."""
    k = daten["kamera"]
    B, H = daten["breite"], daten["hoehe"]
    f, z0, cx, cy, hh, znah = k["brennweite"], k["z0"], k["mitteX"], k["mitteY"], k["halbeHoehe"], k["zNah"]

    def px(x: float, z: float) -> float:
        return cx + f * x / z

    def py(y: float, z: float) -> float:
        return cy - f * y / z

    def rahmen_von(ecken: list[list[float]]) -> dict | None:
        xs = [e[0] for e in ecken]
        x0, x1 = max(0, math.floor(min(xs))), min(B, math.ceil(max(xs)))
        if x1 - x0 < 1:
            return None
        # Trapez mit senkrechten Kanten: y-Ausdehnung an den geschnittenen x-Enden
        (ax, ay0), (bx, by0) = ecken[0], ecken[1]
        (_, by1), (_, ay1) = ecken[2], ecken[3]

        def lerp(a: float, b: float, x: float) -> float:
            return a if bx == ax else a + (b - a) * (x - ax) / (bx - ax)

        oben = min(lerp(ay0, by0, x0), lerp(ay0, by0, x1))
        unten = max(lerp(ay1, by1, x0), lerp(ay1, by1, x1))
        y0, y1 = max(0, math.floor(oben)), min(H, math.ceil(unten))
        return {"x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0}

    slots: dict[str, dict | None] = {}
    for t in range(4):
        zf = z0 + t
        zb = max(zf - 1, znah)
        for s in range(-2, 3):
            # Frontwand am fernen Ende der Zelle
            ecken = [[px(s - 0.5, zf), py(hh, zf)], [px(s + 0.5, zf), py(hh, zf)],
                     [px(s + 0.5, zf), py(-hh, zf)], [px(s - 0.5, zf), py(-hh, zf)]]
            r = rahmen_von(ecken)
            slots[slot_id("front", t, s)] = r and {"art": "front", "tiefe": t, "spalte": s, "ecken": runde(ecken), "rahmen": r}
            for art, xw in (("links", s - 0.5), ("rechts", s + 0.5)):
                if (art == "links" and s > 0) or (art == "rechts" and s < 0):
                    continue
                nah = [[px(xw, zb), py(hh, zb)], [px(xw, zb), py(-hh, zb)]]
                fern = [[px(xw, zf), py(hh, zf)], [px(xw, zf), py(-hh, zf)]]
                # Reihenfolge: oben-links, oben-rechts, unten-rechts, unten-links (Bildschirm)
                if art == "links":
                    ecken = [nah[0], fern[0], fern[1], nah[1]]
                else:
                    ecken = [fern[0], nah[0], nah[1], fern[1]]
                r = rahmen_von(ecken)
                slots[slot_id(art, t, s)] = r and {"art": art, "tiefe": t, "spalte": s, "ecken": runde(ecken), "rahmen": r}
    slots["decke"] = {"art": "decke", "tiefe": 0, "spalte": 0,
                      "ecken": [[0, 0], [B, 0], [B, cy], [0, cy]], "rahmen": {"x": 0, "y": 0, "w": B, "h": cy}}
    slots["boden"] = {"art": "boden", "tiefe": 0, "spalte": 0,
                      "ecken": [[0, cy], [B, cy], [B, H], [0, H]], "rahmen": {"x": 0, "y": cy, "w": B, "h": H - cy}}

    daten = dict(daten)
    daten["slots"] = slots
    return daten


def runde(ecken: list[list[float]]) -> list[list[float]]:
    return [[round(x, 1), round(y, 1)] for x, y in ecken]


# ── Rauschen & Hilfen ────────────────────────────────────────────────────


def rauschen(rng: np.random.Generator, n: int, zellen: int) -> np.ndarray:
    """Glattes Wert-Rauschen 0..1 (n×n), `zellen` Stützpunkte je Achse."""
    g = (rng.random((zellen, zellen)) * 255).astype(np.uint8)
    return np.asarray(Image.fromarray(g).resize((n, n), Image.BICUBIC), dtype=np.float32) / 255.0


def fbm(rng: np.random.Generator, n: int, start: int = 4, oktaven: int = 5) -> np.ndarray:
    summe = np.zeros((n, n), np.float32)
    gewicht = 0.0
    a = 1.0
    for o in range(oktaven):
        summe += a * rauschen(rng, n, start * 2**o)
        gewicht += a
        a *= 0.5
    return summe / gewicht


def gitter(n: int) -> tuple[np.ndarray, np.ndarray]:
    v, u = np.mgrid[0:n, 0:n].astype(np.float32) / n
    return u, v


def farbe(basis, wert: np.ndarray) -> np.ndarray:
    return np.clip(np.asarray(basis, np.float32)[None, None, :] * wert[..., None], 0, 1)


def bloecke(u, v, reihen: int, spalten: int, fuge: float, versatz: float = 0.5):
    """Blockmuster: (Block-id, lokale Koordinaten 0..1, Fugenmaske)."""
    r = np.floor(v * reihen)
    uu = u * spalten + (r % 2) * versatz
    s = np.floor(uu)
    lu, lv = uu - s, v * reihen - r
    fu = fuge * spalten
    fv = fuge * reihen
    fugen = (lu < fu) | (lu > 1 - fu) | (lv < fv) | (lv > 1 - fv)
    return r * 97 + s, lu, lv, fugen


def block_hell(ids: np.ndarray, rng: np.random.Generator, streu: float) -> np.ndarray:
    tabelle = 1 - streu + 2 * streu * rng.random(4096)
    return tabelle[(ids.astype(np.int64) % 4096)]


# ── Prozedurale Ersatz-Texturen ──────────────────────────────────────────


def steinmauer(rng, n, basis=(0.4, 0.36, 0.31), reihen=6, spalten=3) -> np.ndarray:
    u, v = gitter(n)
    ids, lu, lv, fugen = bloecke(u, v, reihen, spalten, 0.005)
    hell = block_hell(ids, rng, 0.16) * (0.6 + 0.5 * fbm(rng, n, 6)) * (0.85 + 0.25 * rauschen(rng, n, 96))
    # Kanten-Fase: oben/links heller, unten/rechts dunkler
    kante = 1 + 0.18 * np.clip(0.12 - lv, 0, 0.12) / 0.12 - 0.25 * np.clip(lv - 0.85, 0, 0.15) / 0.15
    kante -= 0.15 * np.clip(lu - 0.92, 0, 0.08) / 0.08
    hell = hell * kante
    hell = np.where(fugen, 0.28 + 0.1 * fbm(rng, n, 16, 2), hell)
    return farbe(basis, hell)


def gewoelbe(rng, n, basis=(0.36, 0.33, 0.3)) -> np.ndarray:
    t = steinmauer(rng, n, basis, reihen=8, spalten=4)
    u, _ = gitter(n)
    bogen = 0.7 + 0.3 * np.sin(np.pi * u)  # Rippe in der Mitte heller
    return np.clip(t * bogen[..., None], 0, 1)


def steinboden(rng, n, basis=(0.38, 0.35, 0.31)) -> np.ndarray:
    u, v = gitter(n)
    ids, lu, lv, fugen = bloecke(u, v, 2, 2, 0.01, versatz=0.37)
    hell = block_hell(ids, rng, 0.12) * (0.7 + 0.4 * fbm(rng, n, 8))
    risse = fbm(rng, n, 10, 3)
    hell = hell * np.where(np.abs(risse - 0.5) < 0.008, 0.6, 1.0)
    hell = np.where(fugen, 0.22, hell)
    return farbe(basis, hell)


def holztuer(rng, n, holz=(0.45, 0.28, 0.15), eisen=(0.32, 0.32, 0.34)) -> np.ndarray:
    u, v = gitter(n)
    planken = 5
    pl = np.floor(u * planken)
    lu = u * planken - pl
    maserung = rauschen(rng, n, 8)
    streifen = np.asarray(Image.fromarray((rng.random((n // 4, 12)) * 255).astype(np.uint8)).resize((n, n), Image.BICUBIC), np.float32) / 255
    hell = (0.72 + 0.3 * streifen) * (0.85 + 0.2 * maserung) * block_hell(pl, rng, 0.08)
    hell = np.where((lu < 0.04) | (lu > 0.96), 0.35, hell)
    bild = farbe(holz, hell)
    # Eisenbänder mit Nieten
    for mitte in (0.22, 0.78):
        band = np.abs(v - mitte) < 0.045
        glanz = 0.8 + 0.4 * (1 - np.abs(v - mitte) / 0.045)
        bild = np.where(band[..., None], farbe(eisen, glanz * (0.85 + 0.2 * maserung)), bild)
        for i in range(planken):
            nx = (i + 0.5) / planken
            niete = (u - nx) ** 2 + (v - mitte) ** 2 < 0.018**2
            bild = np.where(niete[..., None], farbe((0.62, 0.62, 0.64), np.ones_like(u)), bild)
    # Griff-Ring
    r = np.sqrt((u - 0.8) ** 2 + (v - 0.55) ** 2)
    ring = np.abs(r - 0.045) < 0.009
    bild = np.where(ring[..., None], farbe((0.55, 0.52, 0.45), np.ones_like(u)), bild)
    # Rand dunkel
    rand = (u < 0.015) | (u > 0.985) | (v < 0.015)
    return np.where(rand[..., None], 0.12, bild)


def fachwerk(rng, n) -> np.ndarray:
    u, v = gitter(n)
    putz = farbe((0.64, 0.58, 0.48), 0.82 + 0.22 * fbm(rng, n, 6))
    holz = farbe((0.3, 0.19, 0.11), 0.8 + 0.3 * fbm(rng, n, 12, 3))
    b = 0.035
    balken = (u < b) | (u > 1 - b) | (np.abs(u - 0.5) < b / 2) | (v < b) | (v > 1 - b) | (np.abs(v - 0.5) < b / 2)
    # Andreaskreuze unten
    for x0 in (0.0, 0.5):
        lu = (u - x0) / 0.5
        lv = (v - 0.5) / 0.5
        im = (lu >= 0) & (lu <= 1) & (lv >= 0) & (lv <= 1)
        balken |= im & ((np.abs(lu - lv) < b * 1.6) | (np.abs(lu + lv - 1) < b * 1.6))
    bild = np.where(balken[..., None], holz, putz)
    # Fenster oben mit warmem Licht
    for x0 in (0.12, 0.62):
        fenster = (u > x0) & (u < x0 + 0.26) & (v > 0.12) & (v < 0.4)
        sprosse = (np.abs(u - (x0 + 0.13)) < 0.008) | (np.abs(v - 0.26) < 0.008)
        licht = farbe((1.0, 0.78, 0.38), 0.85 + 0.3 * rauschen(rng, n, 4))
        bild = np.where(fenster[..., None], np.where(sprosse[..., None], holz * 0.6, licht), bild)
        rahmen = (u > x0 - 0.02) & (u < x0 + 0.28) & (v > 0.1) & (v < 0.42) & ~fenster
        bild = np.where(rahmen[..., None], holz, bild)
    return bild


def kopfstein(rng, n, basis=(0.42, 0.4, 0.38)) -> np.ndarray:
    u, v = gitter(n)
    zellen = 7
    punkte = rng.random((zellen, zellen, 2)) * 0.6 + 0.2
    hell_tab = 0.75 + 0.35 * rng.random((zellen, zellen))
    gu, gv = u * zellen, v * zellen
    iu, iv = np.floor(gu).astype(int), np.floor(gv).astype(int)
    d1 = np.full(u.shape, 9.0, np.float32)
    d2 = np.full(u.shape, 9.0, np.float32)
    hell = np.zeros_like(u)
    for du in (-1, 0, 1):
        for dv in (-1, 0, 1):
            cu, cv = (iu + du) % zellen, (iv + dv) % zellen
            pu = iu + du + punkte[cv, cu, 0]
            pv = iv + dv + punkte[cv, cu, 1]
            d = np.sqrt((gu - pu) ** 2 + (gv - pv) ** 2)
            naeher = d < d1
            d2 = np.where(naeher, d1, np.minimum(d2, d))
            hell = np.where(naeher, hell_tab[cv, cu], hell)
            d1 = np.where(naeher, d, d1)
    rand = np.clip((d2 - d1) / 0.12, 0, 1)
    wolbung = 0.75 + 0.35 * np.clip(1 - d1 / 0.7, 0, 1)
    wert = hell * wolbung * rand * (0.85 + 0.2 * fbm(rng, n, 16, 2)) + 0.08 * (1 - rand)
    return farbe(basis, wert)


def kristallfels(rng, n, kristalle=14, leuchten=1.0) -> np.ndarray:
    fels = farbe((0.2, 0.2, 0.32), 0.6 + 0.6 * fbm(rng, n, 5))
    schicht = Image.new("RGB", (n, n), (0, 0, 0))
    zeichner = ImageDraw.Draw(schicht)
    for _ in range(kristalle):
        x, y = rng.random() * n, rng.random() * n
        laenge = n * (0.08 + rng.random() * 0.2)
        breite = laenge * (0.18 + rng.random() * 0.15)
        winkel = rng.random() * math.pi
        dx, dy = math.cos(winkel), math.sin(winkel)
        nx, ny = -dy, dx
        spitze = (x + dx * laenge, y + dy * laenge)
        fuss = (x - dx * laenge * 0.3, y - dy * laenge * 0.3)
        poly = [fuss, (x + nx * breite, y + ny * breite), spitze, (x - nx * breite, y - ny * breite)]
        ton = rng.random()
        hell = (int(90 + 60 * ton), int(190 + 50 * ton), 255)
        dunkel = (int(30 + 30 * ton), int(80 + 40 * ton), 170)
        zeichner.polygon(poly, fill=dunkel)
        zeichner.polygon([fuss, (x + nx * breite, y + ny * breite), spitze], fill=hell)
        zeichner.line([fuss, spitze], fill=(220, 250, 255), width=max(1, n // 256))
    k = np.asarray(schicht, np.float32) / 255
    glanz = np.asarray(schicht.filter(ImageFilter.GaussianBlur(n / 40)), np.float32) / 255
    maske = (k.sum(axis=2) > 0)[..., None]
    bild = np.where(maske, k, fels + glanz * 0.9 * leuchten)
    return np.clip(bild, 0, 1)


def gitter_tor(n) -> np.ndarray:
    """Eisengitter mit Alpha (RGBA)."""
    u, v = gitter(n)
    staebe = 6
    su = (u * staebe) % 1
    senk = np.abs(su - 0.5) < 0.09
    quer = (np.abs(v - 0.28) < 0.02) | (np.abs(v - 0.62) < 0.02)
    rand = (u < 0.03) | (u > 0.97) | (v < 0.03)
    an = senk | quer | rand
    rund = np.where(senk, 0.55 + 0.6 * (1 - np.abs(su - 0.5) / 0.09), 0.6)
    spitzen = (v > 0.93) & (np.abs(su - 0.5) < 0.09 * (1 - (v - 0.93) / 0.07))
    an = an & ~((v > 0.93) & senk & ~spitzen)
    rgb = farbe((0.34, 0.33, 0.33), rund)
    alpha = an.astype(np.float32)
    return np.concatenate([rgb, alpha[..., None]], axis=2)


def ersatz(satz: str, name: str, rng: np.random.Generator, n: int) -> np.ndarray:
    if satz == "stein":
        return {"wand": lambda: steinmauer(rng, n), "tuer": lambda: holztuer(rng, n),
                "boden": lambda: steinboden(rng, n), "decke": lambda: gewoelbe(rng, n)}[name]()
    if satz == "stadt":
        return {"wand": lambda: fachwerk(rng, n), "tuer": lambda: holztuer(rng, n, holz=(0.38, 0.22, 0.12)),
                "boden": lambda: kopfstein(rng, n)}[name]()
    if satz in ("burg", "hafen"):
        return {"wand": lambda: steinmauer(rng, n), "tuer": lambda: holztuer(rng, n),
                "boden": lambda: kopfstein(rng, n)}[name]()
    if satz in ("palast", "kerker"):
        return {"wand": lambda: steinmauer(rng, n), "tuer": lambda: holztuer(rng, n),
                "boden": lambda: steinboden(rng, n), "decke": lambda: gewoelbe(rng, n)}[name]()
    if satz in ("moor", "elfen"):
        return {"wand": lambda: steinmauer(rng, n), "tuer": lambda: holztuer(rng, n),
                "boden": lambda: steinboden(rng, n, basis=(0.34, 0.3, 0.24))}[name]()
    if satz in ("tempel", "hexe", "baum"):
        return {"wand": lambda: steinmauer(rng, n), "tuer": lambda: holztuer(rng, n),
                "boden": lambda: steinboden(rng, n), "decke": lambda: gewoelbe(rng, n)}[name]()
    if satz == "kanal":
        return {"wand": lambda: steinmauer(rng, n), "tuer": lambda: holztuer(rng, n),
                "boden": lambda: steinboden(rng, n, basis=(0.18, 0.26, 0.24)), "decke": lambda: gewoelbe(rng, n)}[name]()
    return {"wand": lambda: kristallfels(rng, n),
            "tuer": lambda: holztuer(rng, n, holz=(0.22, 0.2, 0.3), eisen=(0.4, 0.6, 0.75)),
            "boden": lambda: np.clip(steinboden(rng, n, basis=(0.24, 0.24, 0.34)) * 0.8 + kristallfels(rng, n, 6, 0.4) * 0.3, 0, 1),
            "decke": lambda: np.clip(kristallfels(rng, n, 10, 0.7) * 0.8, 0, 1)}[name]()


# ── FLUX-Texturen vorbereiten ────────────────────────────────────────────

# Ausschnitt (x0, y0, x1, y1 relativ) je Textur: manche FLUX-Bilder sind leicht perspektivisch,
# haben dunkle Ränder oder zeigen die Tür mit viel Mauer → nur der flache, brauchbare Teil.
AUSSCHNITT: dict[str, dict[str, tuple[float, float, float, float]]] = {
    "stadt": {"wand": (0, 0, 1, 1), "tuer": (0.16, 0.1, 0.84, 0.92), "boden": (0.08, 0.45, 0.92, 1.0), "decke": (0, 0.18, 1, 0.92)},
    "stein": {"wand": (0, 0, 1, 1), "tuer": (0.12, 0.12, 0.88, 0.97), "boden": (0.12, 0.4, 0.88, 0.92), "decke": (0, 0, 1, 0.5)},
    "kristall": {"wand": (0, 0, 1, 1), "tuer": (0.32, 0.14, 0.68, 0.92), "boden": (0.1, 0.12, 0.9, 0.92), "decke": (0, 0, 1, 0.75)},
    "burg": {"wand": (0, 0, 1, 1), "tuer": (0.16, 0.08, 0.84, 0.95), "boden": (0.04, 0.22, 0.96, 0.98), "decke": (0, 0.18, 1, 0.92)},
    "hafen": {"wand": (0, 0, 1, 1), "tuer": (0.16, 0.08, 0.84, 0.95), "boden": (0.04, 0.04, 0.96, 0.96), "decke": (0, 0, 1, 1)},
    "kanal": {"wand": (0, 0, 1, 1), "tuer": (0.16, 0.08, 0.84, 0.95), "boden": (0.05, 0.05, 0.95, 0.78), "decke": (0, 0, 1, 1)},
    "palast": {"wand": (0, 0, 1, 0.9), "tuer": (0.16, 0.08, 0.84, 0.95), "boden": (0.04, 0.04, 0.96, 0.96), "decke": (0, 0, 1, 1)},
    # Kerker-Boden = Boden der Mine (FLUX malte nur Gänge in Perspektive)
    "kerker": {"wand": (0, 0, 1, 1), "tuer": (0.16, 0.08, 0.84, 0.95), "boden": (0.12, 0.4, 0.88, 0.92), "decke": (0, 0, 1, 1)},
    "moor": {"wand": (0, 0, 1, 1), "tuer": (0.16, 0.08, 0.84, 0.95), "boden": (0.04, 0.04, 0.96, 0.96), "decke": (0, 0, 1, 1)},
    # Tempel-Wand: unten Wasser im Bild → nur die Steinblöcke; Tür-Textur zeigt Boden → ohne unteren Rand
    "tempel": {"wand": (0, 0, 1, 0.68), "tuer": (0.1, 0.06, 0.9, 0.84), "boden": (0.04, 0.04, 0.96, 0.96), "decke": (0, 0, 1, 1)},
    "hexe": {"wand": (0, 0, 1, 1), "tuer": (0.16, 0.06, 0.84, 0.9), "boden": (0.04, 0.04, 0.96, 0.96), "decke": (0, 0, 1, 1)},
    "elfen": {"wand": (0, 0, 1, 1), "tuer": (0.16, 0.08, 0.84, 0.95), "boden": (0.04, 0.04, 0.96, 0.96), "decke": (0, 0, 1, 1)},
    "baum": {"wand": (0, 0, 1, 1), "tuer": (0.16, 0.06, 0.84, 0.9), "boden": (0.04, 0.04, 0.96, 0.96), "decke": (0, 0, 1, 1)},
}
# mittlere Helligkeit nach dem Beleuchtungs-Ausgleich
ZIEL_HELL = {
    "stadt": {"wand": 0.3, "boden": 0.24},
    "stein": {"wand": 0.3, "boden": 0.24, "decke": 0.2},
    "kristall": {"wand": 0.24, "boden": 0.2, "decke": 0.18},
    "burg": {"wand": 0.32, "boden": 0.26},
    "hafen": {"wand": 0.36, "boden": 0.27},
    "kanal": {"wand": 0.26, "boden": 0.22, "decke": 0.18},
    "palast": {"wand": 0.34, "boden": 0.26, "decke": 0.2},
    "kerker": {"wand": 0.24, "boden": 0.2, "decke": 0.16},
    "moor": {"wand": 0.3, "boden": 0.26},
    "tempel": {"wand": 0.3, "boden": 0.26, "decke": 0.22},
    "hexe": {"wand": 0.26, "boden": 0.2, "decke": 0.16},
    "elfen": {"wand": 0.34, "boden": 0.28},
    "baum": {"wand": 0.26, "boden": 0.2, "decke": 0.16},
}
# Farbton (Faktoren je Kanal auf Grau) für Texturen, deren FLUX-Farbe nicht zum Ort passt
TOENUNG: dict[tuple[str, str], tuple[float, float, float]] = {("moor", "boden"): (1.08, 0.98, 0.84)}
# Breite der Überblendung an den Kachelkanten (Anteil der Kachel)
NAHT_BAND = 0.05
# kürzeste erlaubte Kachel nach dem Schnitt (Anteil des Ausschnitts)
NAHT_MIN = 0.72
# Tür im Wandfeld (relativ): links, rechts, Oberkante; unten bis zum Boden
TUER_FELD = (0.27, 0.73, 0.18)
# Tür-Helligkeit an die Wand angleichen (Kristall-Tor soll leuchten)
TUER_ANGLEICHEN = {"stadt": True, "stein": True, "kristall": False, "burg": True, "hafen": True, "kanal": True, "palast": True, "kerker": True, "moor": True, "tempel": True, "hexe": True, "elfen": True, "baum": True}


def glatt(t: np.ndarray) -> np.ndarray:
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def luminanz(bild: np.ndarray) -> np.ndarray:
    return bild[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)


def skaliere(bild: np.ndarray, w: int, h: int) -> np.ndarray:
    kanaele = [Image.fromarray(np.ascontiguousarray(bild[..., k])).resize((w, h), Image.LANCZOS) for k in range(bild.shape[2])]
    return np.clip(np.stack([np.asarray(k, np.float32) for k in kanaele], axis=2), 0, 1)


def lade_bild(satz: str, name: str) -> np.ndarray:
    bild = Image.open(QUELLE / satz / f"{name}.png").convert("RGB")
    w, h = bild.size
    x0, y0, x1, y1 = AUSSCHNITT[satz][name]
    bild = bild.crop((round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h)))
    return np.asarray(bild, np.float32) / 255


def beleuchtung_ausgleichen(bild: np.ndarray, ziel: float) -> np.ndarray:
    """Großflächige Helligkeit (Lichtfleck, Vignette) herausrechnen → gleichmäßige Grundhelligkeit."""
    lum = luminanz(bild)
    h, w = lum.shape
    weich = np.asarray(Image.fromarray(lum).resize((6, 6), Image.BOX).resize((w, h), Image.BICUBIC), np.float32)
    weich = np.maximum(weich, lum.mean() * 0.2)
    bild = bild / (weich / weich.mean())[..., None]
    return np.clip(bild * (ziel / max(float(luminanz(bild).mean()), 1e-3)), 0, 1)


def nahtlos(bild: np.ndarray, achsen: tuple[int, ...]) -> np.ndarray:
    """
    Kachelbar machen: die Stelle m suchen, an der das Bild dem Anfang am ähnlichsten ist (Fachwerk, Steinreihen
    wiederholen sich), dort abschneiden und das Stück dahinter kurz über den Anfang blenden → Kante = Fortsetzung.
    """
    for achse in achsen:
        n = bild.shape[achse]
        band = max(4, int(n * NAHT_BAND))
        anfang_streifen = np.take(bild, np.arange(band), axis=achse)
        kandidaten = range(int(n * NAHT_MIN), n - band + 1)
        m = min(kandidaten, key=lambda i: float(np.abs(np.take(bild, np.arange(i, i + band), axis=achse) - anfang_streifen).mean()))
        rest = np.take(bild, np.arange(m, m + band), axis=achse)
        kern = np.take(bild, np.arange(m), axis=achse).copy()
        form = [1, 1, 1]
        form[achse] = band
        w = glatt(np.arange(band, dtype=np.float32) / band).reshape(form)
        anfang = np.take(kern, np.arange(band), axis=achse)
        gemischt = w * anfang + (1 - w) * rest
        if achse == 0:
            kern[:band] = gemischt
        else:
            kern[:, :band] = gemischt
        bild = kern
    return bild


def tuer_einsetzen(wand: np.ndarray, tuer: np.ndarray, angleichen: bool) -> np.ndarray:
    """Türblatt mittig unten in die Wand; weiche Kante & Schatten → sitzt in der Mauer statt aufgeklebt."""
    n = wand.shape[0]
    x0, x1, y0 = TUER_FELD
    u, v = gitter(n)
    abstand = np.hypot(np.maximum(np.maximum(x0 - u, u - x1), 0), np.maximum(y0 - v, 0))
    bild = wand * (1 - 0.6 * glatt(1 - abstand / 0.05))[..., None]
    ox, oy = round(x0 * n), round(y0 * n)
    tw, th = round(x1 * n) - ox, n - oy
    blatt = skaliere(tuer, tw, th)
    if angleichen:
        blatt = np.clip(blatt * np.clip(luminanz(wand).mean() / max(float(luminanz(blatt).mean()), 1e-3), 0.75, 1.35), 0, 1)
    rand = 0.02 * n
    kx = np.minimum(np.arange(tw), np.arange(tw)[::-1])[None, :] / rand
    ky = np.arange(th)[:, None] / rand
    alpha = glatt(np.minimum(kx, ky))[..., None]
    feld = bild[oy:, ox:ox + tw]
    bild[oy:, ox:ox + tw] = alpha * blatt + (1 - alpha) * feld
    return bild


# freigestellte Tür (mit Rahmen) in der Mauer: höchstens so breit/hoch (Anteil der Wand), unten auf dem Boden
TUER_RAHMEN = (0.62, 0.86)
# Spaltbreite (px), die beim Schließen der Löcher im Türblatt überbrückt wird
TUER_DICHT = 9
# Rahmen der Tür im Material der Mauer: Steinsätze → Gestein, Fachwerk (Stadt) → dunkle Balken
RAHMEN_ART = {"burg": "stein", "stein": "stein", "stadt": "balken", "hafen": "stein", "kanal": "stein", "palast": "stein", "kerker": "stein", "moor": "balken", "tempel": "stein", "hexe": "stein", "elfen": "balken", "baum": "balken"}
# Anteil, zu dem großflächiges Licht (Sonnenfleck, Schlagschatten) aus dem Türbild gerechnet wird
TUER_LICHT_AUSGLEICH = 0.85


def weich(bild: np.ndarray, radius: float) -> np.ndarray:
    """Großflächig weichzeichnen (verkleinern & bikubisch zurück; PIL weichzeichnet keine Gleitkommabilder)."""
    h, w = bild.shape
    klein = Image.fromarray(bild.astype(np.float32)).resize((max(1, round(w / radius)), max(1, round(h / radius))), Image.BOX)
    return np.asarray(klein.resize((w, h), Image.BICUBIC), np.float32)


def licht_ausgleichen(blatt: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Großflächige Helligkeit nur innerhalb der Tür herausrechnen (FLUX malt gern Sonne & Schlagschatten hinein)."""
    a = alpha[..., 0]
    lum = luminanz(blatt)
    r = max(blatt.shape[:2]) * 0.12
    gewicht = weich(a, r)
    lokal = weich(lum * a, r) / np.maximum(gewicht, 1e-3)
    ziel = float((lum * a).sum() / max(a.sum(), 1e-3))
    faktor = np.clip((ziel / np.maximum(lokal, 1e-3)) ** TUER_LICHT_AUSGLEICH, 0.6, 1.8)
    return np.clip(blatt * faktor[..., None], 0, 1)


def rahmen_angleichen(blatt: np.ndarray, alpha: np.ndarray, vorbild: np.ndarray, gewicht: np.ndarray) -> np.ndarray:
    """
    Rahmenpixel (`gewicht` 0–1) bekommen Farbe, mittlere Helligkeit und Kontrast der Vorbild-Pixel der Mauer
    (Steine bzw. Fachwerkbalken); die Zeichnung des Rahmens bleibt erhalten.
    """
    gewicht = gewicht * (alpha[..., 0] > 0.5)
    if gewicht.sum() < 1:
        return blatt
    lum = luminanz(blatt)
    v_lum = luminanz(vorbild)
    farbe = vorbild.mean(axis=0) / max(float(v_lum.mean()), 1e-3)
    mittel = float((lum * gewicht).sum() / gewicht.sum())
    streu = float(np.sqrt(((lum - mittel) ** 2 * gewicht).sum() / gewicht.sum()))
    neu_lum = float(v_lum.mean()) + (lum - mittel) / max(streu, 1e-3) * float(v_lum.std()) * 0.9
    neu = np.clip(farbe[None, None, :] * neu_lum[..., None], 0, 1)
    return blatt * (1 - gewicht[..., None]) + neu * gewicht[..., None]


def saettigung(blatt: np.ndarray) -> np.ndarray:
    hoch, tief = blatt.max(axis=2), blatt.min(axis=2)
    return (hoch - tief) / np.maximum(hoch, 1e-3)


def stein_angleichen(blatt: np.ndarray, alpha: np.ndarray, wand: np.ndarray) -> np.ndarray:
    """Steinsatz: Rahmensteine (wenig gesättigt, nicht eisendunkel) im Gestein der Mauer; Holz & Eisen bleiben."""
    lum = luminanz(blatt)
    gewicht = glatt((0.32 - saettigung(blatt)) / 0.14) * glatt((lum - 0.12) / 0.1)
    return rahmen_angleichen(blatt, alpha, wand.reshape(-1, 3), gewicht)


def balken_angleichen(blatt: np.ndarray, alpha: np.ndarray, wand: np.ndarray) -> np.ndarray:
    """
    Fachwerk: verwitterte, graubraune Rahmenbalken (wenig gesättigt, mittelhell) bekommen Farbe & Kontrast der
    dunklen Fachwerkbalken der Mauer; helle Teile (weißes Tempelportal), Türblatt-Holz & Schilder bleiben.
    """
    flach = wand.reshape(-1, 3)
    w_lum = luminanz(flach)
    balken = flach[w_lum < np.percentile(w_lum, 30)]
    lum = luminanz(blatt)
    # nur der Rahmen: Pfosten außen und Sturz oben, nicht das Türblatt in der Mitte (Holz wie Rahmen, aber heller)
    h, w = lum.shape
    u = np.abs(np.arange(w, dtype=np.float32) / max(w - 1, 1) - 0.5)[None, :]
    v = (np.arange(h, dtype=np.float32) / max(h - 1, 1))[:, None]
    rahmen = np.maximum(glatt((u - 0.26) / 0.05), glatt((0.24 - v) / 0.05))
    gewicht = glatt((0.42 - saettigung(blatt)) / 0.14) * glatt((lum - 0.1) / 0.08) * glatt((0.62 - lum) / 0.12) * rahmen
    return rahmen_angleichen(blatt, alpha, balken, gewicht)


def tuer_freigestellt(wand: np.ndarray, pfad: Path, rahmen: str | None = None, offen: bool = False) -> np.ndarray:
    """
    V112: Tür samt Rahmen (Alpha) mittig unten in die Mauer; weicher Schatten ringsum, Licht im Türbild ausgeglichen,
    Helligkeit an die Mauer angeglichen; `rahmen` "stein" | "balken": Rahmen im Material der Mauer.
    V115 `offen`: offene Tür – die schwarze Öffnung bleibt durchsichtig (Ergebnis RGBA, man sieht hindurch).
    """
    n = wand.shape[0]
    bild = Image.open(pfad).convert("RGBA")
    faktor = min(TUER_RAHMEN[0] * n / bild.width, TUER_RAHMEN[1] * n / bild.height)
    tw, th = max(1, round(bild.width * faktor)), max(1, round(bild.height * faktor))
    rgba = np.asarray(bild.resize((tw, th), Image.LANCZOS), np.float32) / 255
    blatt, alpha = rgba[..., :3], rgba[..., 3:].copy()
    # dunkle Fugen im Türblatt hat das Freistellen durchsichtig gemacht → Löcher schließen (dunkel): Maske dicht machen
    # (Dilatation, Außen von den Rändern fluten, Erosion zurück), was dann innen liegt und durchsichtig ist = Loch
    deckt = alpha[..., 0] > 0.5
    durchgang = np.zeros_like(deckt)
    if offen:
        # Öffnung = durchsichtig zwischen linkstem und rechtstem deckenden Pixel jeder Zeile (reicht bis zur Schwelle)
        spalten = np.arange(deckt.shape[1])[None, :]
        links = np.where(deckt.any(axis=1), deckt.argmax(axis=1), deckt.shape[1])[:, None]
        rechts = np.where(deckt.any(axis=1), deckt.shape[1] - 1 - deckt[:, ::-1].argmax(axis=1), -1)[:, None]
        kandidat = (spalten > links) & (spalten < rechts) & ~deckt
        # nur die zusammenhängende dunkle Öffnung in der Mitte (nicht dunkle Fugen im Rahmen)
        maske = Image.fromarray(kandidat.astype(np.uint8) * 255).copy()
        h, w = kandidat.shape
        saat = next(((w // 2 + dx, int(h * 0.7)) for dx in range(0, w // 4) for dx in (dx, -dx) if kandidat[int(h * 0.7), w // 2 + dx]), None)
        if saat:
            ImageDraw.floodfill(maske, saat, 128)
        durchgang = np.asarray(maske) == 128
    k = TUER_DICHT | 1
    dicht = Image.fromarray(np.pad(deckt.astype(np.uint8) * 255, k)).filter(ImageFilter.MaxFilter(k)).copy()
    ImageDraw.floodfill(dicht, (0, 0), 128)
    innen = Image.fromarray(((np.asarray(dicht) != 128) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(k))
    loch = (np.asarray(innen)[k:-k, k:-k] > 0) & ~deckt & ~durchgang
    alpha[loch] = 1.0
    blatt = np.where(loch[..., None], blatt * 0 + 0.08, blatt)
    blatt = licht_ausgleichen(blatt, alpha)
    deckend = alpha[..., 0] > 0.5
    hell = float(luminanz(blatt)[deckend].mean()) if deckend.any() else 1.0
    blatt = np.clip(blatt * np.clip(luminanz(wand).mean() / max(hell, 1e-3) * 1.1, 0.8, 1.3), 0, 1)
    # Rahmen zuletzt: seine Helligkeit kommt dann genau von der Mauer
    if rahmen == "stein":
        blatt = stein_angleichen(blatt, alpha, wand)
    elif rahmen == "balken":
        blatt = balken_angleichen(blatt, alpha, wand)
    ox, oy = (n - tw) // 2, n - th
    # Schatten: weichgezeichnete Türform dunkelt die Mauer ab
    maske = Image.new("L", (n, n), 0)
    maske.paste(Image.fromarray((alpha[..., 0] * 255).astype(np.uint8)), (ox, oy))
    schatten = np.asarray(maske.filter(ImageFilter.GaussianBlur(n * 0.012)), np.float32) / 255
    aus = wand * (1 - 0.3 * schatten)[..., None]
    feld = aus[oy:, ox:ox + tw]
    aus[oy:, ox:ox + tw] = alpha * blatt + (1 - alpha) * feld
    if not offen:
        return aus
    deck = np.ones((n, n), np.float32)
    weich_offen = np.asarray(Image.fromarray((durchgang * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0)), np.float32) / 255
    deck[oy:, ox:ox + tw] = 1 - weich_offen
    return np.concatenate([aus, deck[..., None]], axis=2)


def offene_tuer_ersatz(wand: np.ndarray) -> np.ndarray:
    """V115 ohne eigenes Bild (Kristallhalle): Mauer mit Durchgang im Türfeld, Laibung abgedunkelt."""
    n = wand.shape[0]
    x0, x1, y0 = TUER_FELD
    u, v = gitter(n)
    abstand = np.hypot(np.maximum(np.maximum(x0 - u, u - x1), 0), np.maximum(y0 - v, 0))
    aus = wand * (1 - 0.6 * glatt(1 - abstand / 0.05))[..., None]
    deck = 1 - ((u > x0) & (u < x1) & (v > y0)).astype(np.float32)
    return np.concatenate([aus, deck[..., None]], axis=2)


def mip_stufen(tex: np.ndarray) -> list[np.ndarray]:
    stufen = [tex]
    while stufen[-1].shape[0] > 4:
        t = stufen[-1]
        h = t.shape[0] // 2 * 2
        stufen.append(t[:h, :h].reshape(h // 2, 2, h // 2, 2, -1).mean(axis=(1, 3)))
    return stufen


def lade_texturen(satz: str, daten: dict) -> dict[str, list[np.ndarray]]:
    rng = np.random.default_rng({"stadt": 11, "stein": 22, "kristall": 33, "burg": 44, "hafen": 55, "kanal": 66, "palast": 77, "kerker": 88, "moor": 99, "tempel": 111, "hexe": 122, "elfen": 133, "baum": 144}[satz])
    n = TEXTUR_GROESSE
    roh: dict[str, np.ndarray] = {}
    for name in ("wand", "tuer", "boden", "decke"):
        if satz in HIMMEL_SAETZE and name == "decke":
            continue  # Himmel malt der Renderer (B18)
        if (QUELLE / satz / f"{name}.png").exists():
            bild = lade_bild(satz, name)
            if name == "tuer":
                roh[name] = bild
                continue
            if (satz, name) in TOENUNG:
                # FLUX malte den Steg blaugrau → entsättigt in warmes Holzgrau (passt zu Brücken & Dach)
                bild = np.clip(bild.mean(axis=2, keepdims=True) * np.array(TOENUNG[(satz, name)], np.float32), 0, 1)
            bild = beleuchtung_ausgleichen(bild, ZIEL_HELL[satz][name])
            # Wände reihen sich nur waagrecht aneinander, Boden & Decke in beide Richtungen
            bild = nahtlos(bild, (1,) if name == "wand" else (0, 1))
            roh[name] = skaliere(bild, n, n)
        else:
            print(f"  {satz}/{name}.png fehlt → prozeduraler Ersatz")
            roh[name] = ersatz(satz, name, rng, n).astype(np.float32)
    def voll(b: np.ndarray) -> np.ndarray:
        return np.concatenate([b, np.ones(b.shape[:2] + (1,), np.float32)], axis=2)

    eigene_tuer = TUEREN / f"{satz}.webp"
    tex = {
        "wand": voll(roh["wand"]),
        "tuer": voll(
            tuer_freigestellt(roh["wand"], eigene_tuer, RAHMEN_ART.get(satz))
            if eigene_tuer.exists()
            else tuer_einsetzen(roh["wand"], roh["tuer"], TUER_ANGLEICHEN[satz])
        ),
        "tor": gitter_tor(n),
        "boden": voll(roh["boden"]),
    }
    offene = TUEREN / f"{satz}-offen.webp"
    tex["tuer-offen"] = (
        tuer_freigestellt(roh["wand"], offene, RAHMEN_ART.get(satz), offen=True) if offene.exists() else offene_tuer_ersatz(roh["wand"])
    )
    for gebaeude in daten.get("ladenTueren", {}).get(satz, []):
        # je Ort im Stil seiner Mauer gemalt (Stadt: Fachwerkbalken, Burg: Granit)
        pfad = TUEREN / f"{satz}-{gebaeude}.webp"
        if not pfad.exists():
            sys.exit(f"Ladentür fehlt: {pfad.relative_to(WURZEL)}")
        tex[f"tuer-{gebaeude}"] = voll(tuer_freigestellt(roh["wand"], pfad, RAHMEN_ART.get(satz)))
    if "decke" in roh:
        tex["decke"] = voll(roh["decke"])
    return {k: mip_stufen(v) for k, v in tex.items()}


# ── Perspektive ──────────────────────────────────────────────────────────


def bilinear(t: np.ndarray, u: np.ndarray, v: np.ndarray, wiederholen_v: bool) -> np.ndarray:
    n = t.shape[0]
    x = u * n - 0.5
    y = v * n - 0.5
    x0 = np.floor(x).astype(np.int64)
    y0 = np.floor(y).astype(np.int64)
    fx = (x - x0)[:, None]
    fy = (y - y0)[:, None]
    x1 = (x0 + 1) % n
    x0 = x0 % n
    if wiederholen_v:
        y1, y0 = (y0 + 1) % n, y0 % n
    else:
        y1, y0 = np.clip(y0 + 1, 0, n - 1), np.clip(y0, 0, n - 1)
    return (t[y0, x0] * (1 - fx) + t[y0, x1] * fx) * (1 - fy) + (t[y1, x0] * (1 - fx) + t[y1, x1] * fx) * fy


def abtasten(stufen: list[np.ndarray], u: np.ndarray, v: np.ndarray, fuss: np.ndarray, wiederholen_v: bool) -> np.ndarray:
    """Trilinear (Mipmaps) → keine Moiré-Muster und kein Flimmern in der Ferne."""
    stufe = np.clip(np.log2(np.maximum(fuss, 1e-6)), 0, len(stufen) - 1)
    l0 = np.floor(stufe).astype(np.int64)
    t = (stufe - l0)[:, None]
    aus = np.zeros((u.size, stufen[0].shape[2]), np.float32)
    for k in np.unique(l0):
        m = l0 == k
        a = bilinear(stufen[k], u[m], v[m], wiederholen_v)
        b = bilinear(stufen[min(k + 1, len(stufen) - 1)], u[m], v[m], wiederholen_v)
        aus[m] = a * (1 - t[m]) + b * t[m]
    return aus


def licht_und_nebel(rgb: np.ndarray, z: np.ndarray, daten: dict, satz: str) -> np.ndarray:
    """Abdunklung stetig nach echter Tiefe je Pixel, Fackellicht nah, Nebel/Dunkel in der Ferne."""
    d = daten["abdunklung"]
    at = daten["atmosphaere"][satz]
    hell = np.minimum(1.0, (d["a"] / (z + d["b"])) ** d["exponent"])[:, None]
    warm = np.clip(1.6 - z * 0.4, 0, 1)[:, None]
    licht = np.array(at["licht"], np.float32)[None, :] * warm + (1 - warm)
    f = glatt((z - at["nebelAb"]) / (at["nebelBis"] - at["nebelAb"]))[:, None]
    nebel = np.array(at["nebel"], np.float32)[None, :] / 255
    return rgb * hell * licht * (1 - f) + nebel * f


def rendere_slot(slot: dict, stufen: list[np.ndarray], daten: dict, satz: str) -> Image.Image:
    k = daten["kamera"]
    f, z0, cx, cy, hh = k["brennweite"], k["z0"], k["mitteX"], k["mitteY"], k["halbeHoehe"]
    r = slot["rahmen"]
    s = UEBERABTASTUNG
    ys, xs = np.mgrid[0:r["h"] * s, 0:r["w"] * s].astype(np.float64)
    px = r["x"] + (xs + 0.5) / s - cx
    py = r["y"] + (ys + 0.5) / s - cy
    art, t, sp = slot["art"], slot["tiefe"], slot["spalte"]
    zf = z0 + t
    zb = zf - 1
    with np.errstate(divide="ignore", invalid="ignore"):
        if art == "front":
            z = np.full_like(px, zf)
            u = px * z / f - (sp - 0.5)
            v = (hh + py * z / f) / (2 * hh)
            innen = (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1)
        elif art in ("links", "rechts"):
            xw = sp - 0.5 if art == "links" else sp + 0.5
            z = f * xw / px
            # Textur in Weltkoordinaten: links läuft u mit der Tiefe, rechts gegen sie → Ecken passen
            u = (z - zb) if art == "links" else (zf - z)
            v = (hh + py * z / f) / (2 * hh)
            innen = (z > 0) & (z >= zb) & (z <= zf) & (v >= 0) & (v <= 1)
        else:
            tiefe = py if art == "boden" else -py
            z = f * hh / tiefe
            # eine Kachel = eine Zelle, durchgehende Ebene
            u = px * z / f + 0.5
            v = -z
            innen = tiefe > 0
        u = np.nan_to_num(u, posinf=0, neginf=0)
        v = np.nan_to_num(v, posinf=0, neginf=0)
        z = np.nan_to_num(z, nan=1e6, posinf=1e6, neginf=1e6)
        n = stufen[0].shape[0]
        uy, ux = np.gradient(u)
        vy, vx = np.gradient(v)
        fuss = n * np.maximum(np.hypot(ux, uy), np.hypot(vx, vy))
        fuss = np.nan_to_num(fuss, nan=1e6, posinf=1e6)
    flach = art in ("boden", "decke")
    farbe_ = abtasten(stufen, u.ravel(), v.ravel(), fuss.ravel(), wiederholen_v=flach)
    rgb = licht_und_nebel(farbe_[:, :3], z.ravel(), daten, satz).reshape(u.shape + (3,))
    alpha = farbe_[:, 3].reshape(u.shape) * innen
    return verkleinern(rgb, alpha, r["w"], r["h"], s)


def verkleinern(rgb: np.ndarray, alpha: np.ndarray, w: int, h: int, s: int) -> Image.Image:
    """Box-Verkleinerung der Überabtastung mit Alpha-Gewichtung."""
    gew = alpha.reshape(h, s, w, s)
    a = gew.mean(axis=(1, 3))
    rgb_s = (rgb * alpha[..., None]).reshape(h, s, w, s, 3).sum(axis=(1, 3))
    summe = gew.sum(axis=(1, 3))[..., None]
    rgb_o = np.where(summe > 0, rgb_s / np.maximum(summe, 1e-9), 0)
    rgba = np.concatenate([np.clip(rgb_o, 0, 1), a[..., None]], axis=2)
    return Image.fromarray((rgba * 255 + 0.5).astype(np.uint8))


def rendere_satz(satz: str, daten: dict) -> None:
    print(f"Satz {satz}")
    tex = lade_texturen(satz, daten)
    ordner = ZIEL / satz
    ordner.mkdir(parents=True, exist_ok=True)
    for alt in ordner.glob("*.webp"):
        alt.unlink()
    summe = 0
    anzahl = 0
    for sid, slot in daten["slots"].items():
        if slot is None:
            continue
        namen = daten["texturen"][slot["art"]]
        if "tuer" in namen:
            namen = namen + [f"tuer-{g}" for g in daten.get("ladenTueren", {}).get(satz, [])]
        for name in namen:
            if name not in tex:
                continue  # Decke unter freiem Himmel (B18)
            bild = rendere_slot(slot, tex[name], daten, satz)
            pfad = ordner / f"{datei_name(sid, name)}.webp"
            bild.save(pfad, "WEBP", **WEBP)
            summe += pfad.stat().st_size
            anzahl += 1
    print(f"  {anzahl} Dateien, {summe / 1024:.0f} KB")


def main(argumente: list[str]) -> None:
    daten = json.loads(SLOTS.read_text(encoding="utf-8"))
    if "--slots" in argumente:
        daten = berechne_slots(daten)
        SLOTS.write_text(json.dumps(daten, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"{SLOTS.relative_to(WURZEL)} neu berechnet")
        argumente = [a for a in argumente if a != "--slots"]
        if not argumente:
            return
    saetze = [a for a in argumente if a in SAETZE] or list(SAETZE)
    for satz in saetze:
        rendere_satz(satz, daten)


if __name__ == "__main__":
    main(sys.argv[1:])
