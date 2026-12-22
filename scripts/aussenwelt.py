#!/usr/bin/env python3
"""
Außenwelt-Übersicht (Planung, V101): 10 × 10 Sektoren zu je 16 × 16 Feldern = 160 × 160 Felder.

Erzeugt aus einer handgezeichneten Grobkarte (1 Zeichen je Sektor), Inseln, Seen, Flüssen, Städten und
Orten eine feste, reproduzierbare Feinkarte (gleicher Seed → gleiche Welt) und legt ab:

  docs/aussenwelt/welt.txt        160 Zeilen × 160 Zeichen Gelände (Legende in docs/aussenwelt/README.md)
  docs/aussenwelt/sektoren.json   je Sektor: Name, Gegend, Stufe, Orte, Zugang, 16 Zeilen Gelände (zum Aufteilen)
  docs/aussenwelt/welt.png        Übersichtskarte mit Gitter, Straßen, Städten, Dungeons & Orten

  python3 scripts/aussenwelt.py
"""

from __future__ import annotations

import heapq
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

WURZEL = Path(__file__).resolve().parent.parent
AUS = WURZEL / "docs" / "aussenwelt"
S = 16
N = 10
W = S * N
SPALTEN = "ABCDEFGHIJ"
SEED = 1505

# ── Gelände ────────────────────────────────────────────────────────────────
# Zeichen → (Name, Farbe, nötig zum Betreten)
GELAENDE: dict[str, tuple[str, str, str]] = {
    "~": ("Meer", "#1f4f7a", "Boot"),
    ",": ("Untiefe", "#3c7fb5", "Schwimmen"),
    "-": ("Fluss / See", "#4f95d6", "Schwimmen (Brücken frei)"),
    "_": ("Eis (gefrorener See)", "#d6ecf6", "—"),
    ".": ("Wiese", "#8fbf5a", "—"),
    ";": ("Felder", "#cdb85c", "—"),
    '"': ("Wald", "#3f7d3a", "—"),
    "&": ("Urwald", "#285a2a", "— (langsam)"),
    "n": ("Hügel", "#a8925d", "—"),
    "^": ("Berg", "#8b8178", "Bergsteigen"),
    "A": ("Gipfel", "#5c544e", "unpassierbar"),
    "*": ("Schnee", "#eef3f6", "Fellmantel"),
    "%": ("Sumpf", "#617040", "— (giftig ohne Moorstiefel)"),
    ":": ("Wüste", "#e3c77b", "Wasserschlauch"),
    "s": ("Strand", "#ecd9a4", "—"),
    "v": ("Vulkan", "#4a3a35", "Hitzeschutz"),
    "#": ("Straße", "#b8956b", "—"),
    "H": ("Brücke", "#7b5a39", "—"),
    "S": ("Stadt (eigene 16×16-Karte)", "#b9573a", "—"),
    "M": ("Schneeberg", "#c4bfba", "Bergsteigen + Fellmantel"),
}

# Grobkarte: Zeile = Sektorreihe 1–10 (Nord → Süd), Spalte = A–J (West → Ost); S = Stadt-Sektor
GROB = [
    "~*^^^^*~~~",
    '~"^S^**s~~',
    '~snnnS^&s~',
    "~.n...^S&~",
    "~s;.S.^&&~",
    '~Sn.".^.s~',
    "~s%%n.^::s",
    '~%S%".^S:~',
    '~~%"ss~:~S',
    "~~~~~~~~~~",
]
# Gelände rund um die Städte (für die Ränder der Nachbarsektoren)
STADT_UMLAND = {"D2": "^", "F3": ".", "H4": '"', "E5": ".", "B6": "s", "C8": "%", "H8": ":", "J9": "~"}

STAEDTE = {
    "E5": ("Sonnendorf", "Startstadt, Keller → Zwergenmine → Kristallhalle"),
    "F3": ("Burg Sturmwacht", "Königin Aurelia, Burgverlies, Turnierplatz"),
    "B6": ("Windhafen", "Hafen, Werft (Boot), Leuchtfeuer-Gilde"),
    "D2": ("Eisenfels", "Zwergenstadt im Berg, Bergführer (Bergsteigen), Fellmäntel"),
    "H4": ("Blattheim", "Elfendorf in den Baumkronen, Elfenseide, Bogenschule"),
    "C8": ("Moorbach", "Pfahldorf im Moor, Froschkönigin Quaxi (Schwimmen), Moorstiefel"),
    "H8": ("Sandquell", "Oasenstadt, Karawanen, Wasserschläuche"),
    "J9": ("Muschelbucht", "Inselstadt (nur mit Boot), Feuerfeste Umhänge (Hitzeschutz)"),
}
# Stadttore: Feld direkt vor dem Tor (Weltkoordinaten); Sonnendorf: Stadttor Ost (15,4) der Stadtkarte
TORE = {
    "E5": [(80, 68)],
    "F3": [(88, 48)],
    "B6": [(32, 88)],
    "D2": [(56, 32)],
    "H4": [(120, 64)],
    "C8": [(40, 111)],
    "H8": [(120, 111)],
}
# Ostausgang der Zwergenmine (Dungeon unter Sonnendorf): einziger Weg zu Fuß in den Osten
TUNNEL = (119, 74)
# Straßen: Westen (Sonnendorf, Burg, Windhafen, Eisenfels, Moorbach) und Osten (Tunnel, Blattheim, Sandquell)
STRASSEN = [
    ("E5", "F3"),
    ("E5", "B6"),
    ("F3", "D2"),
    ("E5", "C8"),
    ("B6", "C8"),
    ("TUNNEL", "H4"),
    ("H4", "H8"),
]

# Orte: (Art, Name, x, y, Hinweis); Art: D Dungeon, W Wegstein, + Schrein, B Brunnen, O Ort
ORTE = [
    ("D", "Koboldhöhle", 40, 58, "Stufe 3–5, erster Dungeon draußen"),
    ("D", "Zwergentunnel", 119, 74, "Ostausgang der Zwergenmine: Abkürzung durch den Graukamm"),
    ("D", "Uralter Baum", 124, 78, "Waldkristall, Stufe 8–10"),
    ("D", "Versunkener Tempel", 57, 123, "Wasserkristall, nur schwimmend, Stufe 7–9"),
    ("D", "Hexenturm", 60, 100, "freundliche Hexe Hilde, Tränke & Rätsel"),
    ("D", "Sonnenpyramide", 137, 122, "Sandkristall, Stufe 9–11"),
    ("D", "Leuchtturm", 151, 92, "Insel, schwimmend über Untiefen, Stufe 6–8"),
    ("D", "Schmugglergrotte", 7, 106, "Papageieninsel, Schätze, Stufe 6–8"),
    ("D", "Eishöhle", 88, 21, "unter dem Frostsee, Stufe 10–12"),
    ("D", "Drachenhorst", 72, 7, "Eiskristall, Drache Frostbart, Stufe 11–13"),
    ("D", "Nordlichtturm", 150, 22, "Insel, Sternenzauberer, Zauber „Wegstein“"),
    ("D", "Schattenfeste", 102, 152, "Feuerberg, Schattenfürst Nox, Stufe 14–16"),
    ("W", "Wegstein Sonnendorf", 83, 63, ""),
    ("W", "Wegstein Windhafen", 35, 93, ""),
    ("W", "Wegstein Eisenfels", 59, 35, ""),
    ("W", "Wegstein Sturmwacht", 86, 51, ""),
    ("W", "Wegstein Blattheim", 121, 66, ""),
    ("W", "Wegstein Moorbach", 37, 108, ""),
    ("W", "Wegstein Sandquell", 123, 109, ""),
    ("W", "Wegstein Frostgipfel", 70, 24, ""),
    ("+", "Schrein der Kraft", 103, 54, "Graukamm-Gipfel: Kraft +1 für immer"),
    ("+", "Schrein der Klugheit", 147, 19, "Nordlichtinsel: Intelligenz +1"),
    ("+", "Schrein des Glücks", 8, 40, "Möweninsel: Glück +1"),
    ("+", "Schrein der Ausdauer", 24, 26, "Eiswald: Ausdauer +1"),
    ("+", "Schrein der Schnelligkeit", 141, 106, "Glutsand-Düne: Tempo +1"),
    ("+", "Schrein der Treffsicherheit", 133, 36, "Flüsterwald: Treffen +1"),
    ("B", "Feenkreis", 92, 106, "Spiegelsee-Insel: alle geheilt, Glück"),
    ("B", "Heiße Quelle", 66, 30, "Frostgipfel: wärmt, Kälte-Schutz für eine Weile"),
    ("B", "Oase", 124, 104, "Glutsand: Wasser auffüllen"),
    ("O", "Alte Brücke", 86, 68, "erste Brücke über den Silberfluss"),
    ("O", "Wrack der Goldmöwe", 66, 150, "Südinsel: Schatzkarte"),
    ("O", "Karawane", 130, 116, "wandernde Händler"),
    ("O", "Riesenfußspur", 30, 46, "Rätsel um einen sanften Riesen"),
    ("O", "Sternwarte", 52, 52, "Turm der Sternenkundlerin"),
    ("O", "Bärenhöhle", 100, 84, "Graukamm-Fuß: Bärenmutter braucht Hilfe"),
]

# Inseln außer der Möweninsel (Sandbank zum Hinüberschwimmen) liegen in tiefem Wasser: nur mit Boot
NUR_BOOT_RING = 6
INSELN = [
    # (Name, x, y, Radius, Gelände)
    ("Möweninsel", 8, 40, 5, "."),
    ("Papageieninsel", 7, 106, 5, '"'),
    ("Nordlichtinsel", 149, 21, 6, "*"),
    ("Leuchtturminsel", 151, 92, 4, "n"),
    ("Südinsel West", 66, 150, 4, '"'),
    ("Südinsel Ost", 79, 155, 3, "."),
    ("Feuerberg", 102, 148, 8, "v"),
]
SEEN = [
    # (Name, x, y, Radius, Gelände)
    ("Frostsee", 88, 21, 6, "_"),
    ("Spiegelsee", 92, 104, 6, "-"),
    ("Tempelweiher", 57, 123, 3, "-"),
]
# Flüsse: Stützpunkte (Weltkoordinaten), Breite
FLUESSE = [
    ("Silberfluss", [(88, 28), (84, 33), (77, 40), (78, 50), (84, 60), (86, 70), (88, 84), (91, 98), (93, 110), (90, 122), (87, 134), (85, 146)], 2),
    ("Bärenbach", [(101, 60), (96, 62), (90, 64), (85, 64)], 1),
    ("Elfenbach", [(128, 60), (135, 63), (142, 66), (152, 68)], 1),
    ("Moorbach", [(58, 100), (50, 108), (44, 118), (36, 130), (30, 146)], 1),
]

REGIONEN = [
    # Sektoren → (Gegend, Stufe von–bis)
    ("Eismeer", "A1 A2 B1", (8, 12)),
    ("Frostgipfel", "C1 D1 E1 F1 C2 E2", (11, 13)),
    ("Gletscherfeld", "G1 F2 G2", (10, 12)),
    ("Nordmeer", "H1 I1 J1 H2 I2 J2", (9, 12)),
    ("Eiswald", "B2 B3", (5, 7)),
    ("Westmeer", "A3 A4 A5 A6 A7 A8 A9 B9 A10 B10", (6, 9)),
    ("Hügelland", "C3 D3 E3 C4", (3, 6)),
    ("Sonnenwiesen", "D4 E4 F4 D5 F5 C5 D6 F6", (1, 4)),
    ("Westküste", "B4 B5 C6 B7", (2, 5)),
    ("Graukamm", "G3 G4 G5 G6 G7 G8", (7, 9)),
    ("Flüsterwald", "H3 H5 I4 I5", (7, 10)),
    ("Elfenküste", "I3 J3 J4 I6", (8, 10)),
    ("Ostmeer", "J5 J6 J7 J8 I9 J10 I10", (7, 11)),
    ("Nebelmoor", "C7 D7 B8 D8 C9", (5, 8)),
    ("Dämmerhain", "E6 E7 E8 D9", (4, 7)),
    ("Silbertal", "F7 F8 E9 F9", (4, 7)),
    ("Steppe", "H6", (8, 10)),
    ("Glutsand", "H7 I7 I8 H9", (9, 12)),
    ("Südmeer", "G9 C10 D10 E10 F10 H10", (8, 12)),
    ("Feuerberg", "G10", (14, 16)),
]
SEKTOR_NAMEN = {
    "E1": "Drachenhorst", "F2": "Frostsee", "J2": "Nordlichtinsel", "A3": "Möweninsel", "C4": "Koboldhügel",
    "D4": "Sternwarte", "E4": "Schafweide", "D5": "Rübenhof", "C5": "Kornfelder", "D6": "Bienenwiese", "E6": "Dämmerhain", "F6": "Mühlenufer",
    "G4": "Graukamm Nord", "G5": "Graukamm Mitte", "G6": "Graukamm Süd", "G8": "Graukamm-Ende", "H5": "Uralter Baum", "F4": "Alte Brücke", "F5": "Silberufer",
    "J6": "Leuchtturminsel", "A7": "Papageieninsel", "F7": "Spiegelsee", "D7": "Hexenturm", "D8": "Versunkener Tempel",
    "I8": "Sonnenpyramide", "E10": "Südinseln", "G10": "Feuerberg", "F9": "Silberdelta",
}


def sektor_id(sx: int, sy: int) -> str:
    return f"{SPALTEN[sx]}{sy + 1}"


def rauschen(seed: int, skala: float, oktaven: int = 3) -> np.ndarray:
    """Wertrauschen 0–1 (glatt interpoliert, mehrere Oktaven)."""
    erg = np.zeros((W, W))
    amp, summe = 1.0, 0.0
    ys, xs = np.mgrid[0:W, 0:W].astype(float)
    for o in range(oktaven):
        n = int(W / skala) + 3
        g = np.random.default_rng(seed * 31 + o).random((n + 1, n + 1))
        fx, fy = xs / skala, ys / skala
        x0, y0 = fx.astype(int), fy.astype(int)
        tx, ty = fx - x0, fy - y0
        tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
        oben = g[y0, x0] * (1 - tx) + g[y0, x0 + 1] * tx
        unten = g[y0 + 1, x0] * (1 - tx) + g[y0 + 1, x0 + 1] * tx
        erg += (oben * (1 - ty) + unten * ty) * amp
        summe += amp
        amp /= 2
        skala /= 2
    return erg / summe


def ist_stadt(x: int, y: int) -> str | None:
    sid = sektor_id(x // S, y // S)
    return sid if sid in STADT_UMLAND else None


def grundkarte() -> list[list[str]]:
    # Grenzen der Gegenden verschoben („Domain Warp“), damit nichts nach Sektorkästchen aussieht
    warp_x = (rauschen(SEED, 16) - 0.5) * 40
    warp_y = (rauschen(SEED + 1, 16) - 0.5) * 40
    detail = rauschen(SEED + 2, 7)
    hoehe = rauschen(SEED + 3, 9)
    kalt = rauschen(SEED + 4, 12)
    karte = [["~"] * W for _ in range(W)]
    for y in range(W):
        for x in range(W):
            if ist_stadt(x, y):
                karte[y][x] = "S"
                continue
            wx = min(W - 1, max(0, x + warp_x[y, x]))
            wy = min(W - 1, max(0, y + warp_y[y, x]))
            sx, sy = int(wx // S), int(wy // S)
            g = GROB[sy][sx]
            if g == "S":
                g = STADT_UMLAND[sektor_id(sx, sy)]
            d, h = detail[y, x], hoehe[y, x]
            if g == "s":
                g = "."
            if g == ".":
                g = '"' if d > 0.73 else "n" if d < 0.16 else "."
            elif g == ";":
                g = "." if d > 0.8 else ";"
            elif g == '"':
                g = "." if d < 0.24 else "&" if d > 0.8 else '"'
            elif g == "&":
                g = '"' if d < 0.18 else "&"
            elif g == "n":
                g = "^" if d > 0.76 else '"' if d < 0.2 else "." if 0.42 < d < 0.5 else "n"
            elif g == "^":
                g = "A" if h > 0.64 else "n" if d < 0.12 else "^"
            elif g == "*":
                g = "^" if d > 0.74 else "*"
            elif g == "%":
                g = "-" if d < 0.17 else '"' if d > 0.82 else "%"
            elif g == ":":
                g = "n" if d > 0.8 else "." if d < 0.08 else ":"
            # Kälte im Norden: flaches Land wird Schnee
            if y < 26 + kalt[y, x] * 10 and g in ".;n":
                g = "*"
            elif y < 30 + kalt[y, x] * 10 and g == "^":
                g = "M"
            karte[y][x] = g
    # Meer-Splitter im Land (durch das Verschieben) → kleine Seen bzw. Land; Ringe um Städte trocken
    besucht = [[False] * W for _ in range(W)]
    for y0 in range(W):
        for x0 in range(W):
            if karte[y0][x0] != "~" or besucht[y0][x0]:
                continue
            stapel, teil = [(x0, y0)], []
            besucht[y0][x0] = True
            while stapel:
                x, y = stapel.pop()
                teil.append((x, y))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < W and 0 <= yy < W and not besucht[yy][xx] and karte[yy][xx] == "~":
                        besucht[yy][xx] = True
                        stapel.append((xx, yy))
            if len(teil) < 120:
                for x, y in teil:
                    karte[y][x] = "-" if len(teil) >= 10 else "."
    for sid, umland in STADT_UMLAND.items():
        if umland == "~":
            continue
        sx, sy = SPALTEN.index(sid[0]) * S, (int(sid[1:]) - 1) * S
        for y in range(max(0, sy - 3), min(W, sy + S + 3)):
            for x in range(max(0, sx - 3), min(W, sx + S + 3)):
                if karte[y][x] in "~-" or (umland != "^" and karte[y][x] in "A^M"):
                    karte[y][x] = umland if umland != "^" else "n"
    # Weltrand: Land am Rand wird Gipfel (kein Weg aus der Welt)
    for i in range(W):
        for x, y in ((i, 0), (i, W - 1), (0, i), (W - 1, i)):
            if karte[y][x] not in "~S":
                karte[y][x] = "A"
    return karte


def blob(karte, cx, cy, r, zeichen, seed, nur_auf=None):
    n = rauschen(seed, 4, 2)
    for y in range(max(0, cy - r - 3), min(W, cy + r + 4)):
        for x in range(max(0, cx - r - 3), min(W, cx + r + 4)):
            if ist_stadt(x, y):
                continue
            if nur_auf and karte[y][x] not in nur_auf:
                continue
            if math.hypot(x - cx, y - cy) <= r + (n[y, x] - 0.5) * 3:
                karte[y][x] = zeichen


def spline(punkte: list[tuple[float, float]], schritte: int = 12):
    aus = []
    p = [punkte[0]] + punkte + [punkte[-1]]
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for k in range(schritte):
            t = k / schritte
            t2, t3 = t * t, t * t * t
            aus.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in range(2)))
    aus.append(punkte[-1])
    return aus


def fluss(karte, punkte, breite, seed):
    mae = rauschen(seed, 6, 2)
    for x, y in spline(punkte):
        xi, yi = int(round(x)), int(round(y))
        if not (0 <= xi < W and 0 <= yi < W):
            continue
        xi = int(round(x + (mae[yi, xi] - 0.5) * 2.5))
        for dx in range(breite):
            for dy in range(breite):
                xx, yy = xi + dx, yi + dy
                if 0 <= xx < W and 0 <= yy < W and karte[yy][xx] not in "~S_":
                    karte[yy][xx] = "-"


def kuesten(karte):
    # Untiefen: Meer bis 2 Felder vor Land
    land = [[karte[y][x] not in "~," for x in range(W)] for y in range(W)]
    for y in range(W):
        for x in range(W):
            if karte[y][x] != "~":
                continue
            nah = any(land[yy][xx] for yy in range(max(0, y - 2), min(W, y + 3)) for xx in range(max(0, x - 2), min(W, x + 3)))
            if nah:
                karte[y][x] = ","
    # Strand: flaches Land direkt am Meer
    for y in range(W):
        for x in range(W):
            if karte[y][x] in ".;\":" and any(
                0 <= y + dy < W and 0 <= x + dx < W and karte[y + dy][x + dx] in "~,"
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
            ):
                karte[y][x] = "s"


KOSTEN = {".": 1, ";": 1, "s": 1.5, '"': 2, "&": 4, "n": 2, "^": 7, "M": 9, "*": 2, "%": 4, ":": 2, "_": 3, "-": 9, "#": 0.4, "H": 0.4}


def strasse(karte, start, ziel):
    """A* zwischen zwei Feldern vor Stadttoren; Wasser nur als Brücke, Gipfel & Meer nie."""
    offen = [(0.0, start)]
    kosten = {start: 0.0}
    vor: dict = {}
    while offen:
        _, p = heapq.heappop(offen)
        if p == ziel:
            break
        x, y = p
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if not (0 <= q[0] < W and 0 <= q[1] < W):
                continue
            c = KOSTEN.get(karte[q[1]][q[0]])
            if c is None:
                continue
            neu = kosten[p] + c
            if neu < kosten.get(q, 1e18):
                kosten[q] = neu
                vor[q] = p
                heapq.heappush(offen, (neu + abs(q[0] - ziel[0]) + abs(q[1] - ziel[1]), q))
    if ziel not in vor:
        raise SystemExit(f"keine Straße von {start} nach {ziel} möglich")
    p, weg = ziel, []
    while p != start:
        weg.append(p)
        p = vor[p]
    weg.append(start)
    for x, y in weg:
        karte[y][x] = "H" if karte[y][x] in "-H" else "#"
    return weg


def begehbar_nah(karte, x, y):
    """Nächstes betretbare Landfeld (für Orte)."""
    for r in range(0, 6):
        for yy in range(y - r, y + r + 1):
            for xx in range(x - r, x + r + 1):
                if 0 <= xx < W and 0 <= yy < W and karte[yy][xx] not in "~,-AS":
                    return xx, yy
    return x, y


def baue():
    karte = grundkarte()
    # tiefes Wasser rund um Boot-Inseln und die Inselstadt Muschelbucht freiräumen
    for name, x, y, r, _ in INSELN:
        if name == "Möweninsel":
            continue
        # Leuchtturminsel: schmaler Ring → Untiefen von beiden Seiten berühren sich (schwimmbar)
        ring = 4 if name == "Leuchtturminsel" else 8 if name == "Papageieninsel" else NUR_BOOT_RING
        for yy in range(max(0, y - r - ring), min(W, y + r + ring + 1)):
            for xx in range(max(0, x - r - ring), min(W, x + r + ring + 1)):
                if math.hypot(xx - x, yy - y) <= r + ring and not ist_stadt(xx, yy):
                    karte[yy][xx] = "~"
    for yy in range(S * 8 - NUR_BOOT_RING, W):
        for xx in range(S * 9 - NUR_BOOT_RING, W):
            if not ist_stadt(xx, yy):
                karte[yy][xx] = "~"
    for i, (_, x, y, r, z) in enumerate(INSELN):
        blob(karte, x, y, r, z, SEED + 10 + i)
    # Feuerberg: Krater (Gipfel) in der Mitte
    blob(karte, 102, 147, 3, "A", SEED + 30)
    for i, (_, x, y, r, z) in enumerate(SEEN):
        blob(karte, x, y, r, z, SEED + 20 + i)
    karte[123][57] = "n"  # Tempel-Insel im Weiher
    for i, (_, punkte, breite) in enumerate(FLUESSE):
        fluss(karte, punkte, breite, SEED + 50 + i)
    for x, y in ((92, 104), (93, 104), (92, 105)):  # Feeninsel im Spiegelsee (nach dem Fluss, sonst überflutet)
        karte[y][x] = '"'
    kuesten(karte)
    # Sandbank: zur Möweninsel kann man schwimmen
    for x in range(12, 22):
        for y in (40, 41):
            if karte[y][x] == "~":
                karte[y][x] = ","
    # Felder vor den Stadttoren sind immer Straße (Anschluss an die Stadtkarte)
    # Palmengarten vor Sandquells Tor: ohne Wasserschlauch erreichbar
    for y in range(105, 112):
        for x in range(116, 126):
            if karte[y][x] == ":" and math.hypot(x - 121, y - 111) <= 4.5:
                karte[y][x] = "."
    punkt = lambda k: TUNNEL if k == "TUNNEL" else TORE[k][0]
    for x, y in [TUNNEL] + [t for tore in TORE.values() for t in tore]:
        karte[y][x] = "#"
    for a, b in STRASSEN:
        strasse(karte, punkt(a), punkt(b))
    orte = []
    for art, name, x, y, hinweis in ORTE:
        if name == "Alte Brücke":  # die Brücke, die die Straße Sonnendorf–Burg wirklich nutzt
            x, y = min(((xx, yy) for yy in range(W) for xx in range(W) if karte[yy][xx] == "H"), key=lambda p: math.hypot(p[0] - x, p[1] - y))
        if art == "D" and name in ("Versunkener Tempel",):
            orte.append((art, name, x, y, hinweis))
            continue
        bx, by = begehbar_nah(karte, x, y)
        orte.append((art, name, bx, by, hinweis))
    return karte, orte


# ── Ausgabe ────────────────────────────────────────────────────────────────

def region_von():
    aus = {}
    for name, sektoren, stufe in REGIONEN:
        for s in sektoren.split():
            aus[s] = (name, stufe)
    return aus


ZUGANG_REIHENFOLGE = ["Schwimmen", "Bergsteigen", "Boot", "Fellmantel", "Wasserschlauch", "Moorstiefel", "Hitzeschutz"]


def schreibe(karte, orte):
    AUS.mkdir(parents=True, exist_ok=True)
    (AUS / "welt.txt").write_text("\n".join("".join(z) for z in karte) + "\n", encoding="utf-8")
    regionen = region_von()
    sektoren = []
    for sy in range(N):
        for sx in range(N):
            sid = sektor_id(sx, sy)
            zeilen = ["".join(karte[y][sx * S:(sx + 1) * S]) for y in range(sy * S, (sy + 1) * S)]
            alle = "".join(zeilen)
            zaehl = {GELAENDE[z][0]: alle.count(z) for z in GELAENDE if alle.count(z)}
            noetig = sorted({GELAENDE[z][2].split(" (")[0] for z in set(alle) if GELAENDE[z][2] in ZUGANG_REIHENFOLGE or GELAENDE[z][2].split(" (")[0] in ZUGANG_REIHENFOLGE})
            if sid in STAEDTE:
                name, info = STAEDTE[sid]
                eintrag = {"id": sid, "name": name, "art": "Stadt", "info": info, "tore": [list(t) for t in TORE.get(sid, [])]}
            else:
                region, stufe = regionen.get(sid, ("Meer", (8, 12)))
                eintrag = {"id": sid, "name": SEKTOR_NAMEN.get(sid, region), "art": "Gegend", "gegend": region, "stufe": list(stufe)}
            eintrag["orte"] = [
                {"art": {"D": "Dungeon", "W": "Wegstein", "+": "Schrein", "B": "Brunnen", "O": "Ort"}[a], "name": n, "feld": [x % S, y % S], "info": h}
                for a, n, x, y, h in orte
                if x // S == sx and y // S == sy
            ]
            eintrag["zugang"] = noetig
            eintrag["gelaende"] = zaehl
            eintrag["karte"] = zeilen
            sektoren.append(eintrag)
    (AUS / "sektoren.json").write_text(json.dumps({"felderJeSektor": S, "sektoren": sektoren}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return sektoren


def zeichne(karte, orte):
    F = 7
    RAND = 44
    groesse = W * F + 2 * RAND
    bild = Image.new("RGB", (groesse, groesse + 30), "#16120e")
    d = ImageDraw.Draw(bild)
    schatten = rauschen(SEED + 90, 3, 2)
    for y in range(W):
        for x in range(W):
            z = karte[y][x]
            r, g, b = Image.new("RGB", (1, 1), GELAENDE[z][1]).getpixel((0, 0))
            f = 0.9 + schatten[y, x] * 0.2
            d.rectangle([RAND + x * F, RAND + y * F, RAND + x * F + F - 1, RAND + y * F + F - 1], fill=(min(255, int(r * f)), min(255, int(g * f)), min(255, int(b * f))))
            if z == "A":
                d.polygon([(RAND + x * F + 1, RAND + y * F + F - 1), (RAND + x * F + F // 2, RAND + y * F + 1), (RAND + x * F + F - 1, RAND + y * F + F - 1)], fill="#cfc8c0")
            elif z in "^M":
                d.line([(RAND + x * F + 1, RAND + y * F + F - 2), (RAND + x * F + F // 2, RAND + y * F + 2), (RAND + x * F + F - 2, RAND + y * F + F - 2)], fill="#5e5650" if z == "^" else "#ffffff")
            elif z in '"&':
                d.ellipse([RAND + x * F + 1, RAND + y * F + 1, RAND + x * F + F - 2, RAND + y * F + F - 2], fill="#2c6128" if z == '"' else "#1c451d")
    schrift = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 15)
    klein = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 11)
    titel = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 18)
    # Sektorgitter & Beschriftung
    for i in range(N + 1):
        p = RAND + i * S * F
        d.line([(p, RAND), (p, RAND + W * F)], fill=(255, 255, 255, 60), width=1)
        d.line([(RAND, p), (RAND + W * F, p)], fill=(255, 255, 255, 60), width=1)
    for i in range(N):
        m = RAND + i * S * F + S * F // 2
        d.text((m, RAND / 2), SPALTEN[i], fill="#e8b94f", font=schrift, anchor="mm")
        d.text((RAND / 2, m), str(i + 1), fill="#e8b94f", font=schrift, anchor="mm")
    # Städte
    for sid, (name, _) in STAEDTE.items():
        sx, sy = SPALTEN.index(sid[0]), int(sid[1:]) - 1
        x0, y0 = RAND + sx * S * F, RAND + sy * S * F
        d.rectangle([x0 + 2, y0 + 2, x0 + S * F - 3, y0 + S * F - 3], outline="#ffe08a", width=3)
        for k in range(3):
            d.rectangle([x0 + 30 + k * 18, y0 + 44, x0 + 42 + k * 18, y0 + 66], fill="#e9d6b0", outline="#3a2414")
            d.polygon([(x0 + 28 + k * 18, y0 + 44), (x0 + 36 + k * 18, y0 + 34), (x0 + 44 + k * 18, y0 + 44)], fill="#8f2f20")
        d.text((x0 + S * F // 2, y0 + S * F - 22), name, fill="#fff6dc", font=klein, anchor="mm", stroke_width=3, stroke_fill="#2a1a0c")
    # Orte
    farben = {"D": "#ff5a3c", "W": "#8fd3ff", "+": "#ffd84f", "B": "#7dff9a", "O": "#ffffff"}
    for art, name, x, y, _ in orte:
        cx, cy = RAND + x * F + F / 2, RAND + y * F + F / 2
        if art == "D":
            d.rectangle([cx - 6, cy - 6, cx + 6, cy + 6], fill=farben[art], outline="#1a0f08", width=2)
        elif art == "W":
            d.polygon([(cx, cy - 7), (cx + 6, cy), (cx, cy + 7), (cx - 6, cy)], fill=farben[art], outline="#1a0f08")
        else:
            d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=farben[art], outline="#1a0f08", width=2)
        if art in "D+":
            d.text((cx + 8, cy), name, fill="#fff6dc", font=klein, anchor="lm", stroke_width=3, stroke_fill="#1a0f08")
    # Inseln & Seen beschriften
    for name, x, y, r, _ in INSELN + SEEN:
        if name in ("Tempelweiher",):
            continue
        d.text((RAND + x * F, RAND + (y + r + 2) * F), name, fill="#d8f0ff", font=klein, anchor="mm", stroke_width=2, stroke_fill="#0d2236")
    d.text((groesse / 2, groesse + 8), "Leuchtland – Außenwelt (Planung): 10 × 10 Sektoren à 16 × 16 Felder", fill="#e8b94f", font=titel, anchor="mm")
    bild.save(AUS / "welt.png", optimize=True)


# Fortschritt: was man je Fähigkeit zusätzlich betreten kann (Reihenfolge = geplanter Spielverlauf)
STUFEN = [
    ("zu Fuß (Westen)", set(".;\"&ns#H_%"), []),
    ("Zwergentunnel (nach der Zwergenmine)", set(), [TUNNEL]),
    ("Wasserschlauch (Sandquell)", set(":"), []),
    ("Schwimmen (Moorbach)", set(",-"), []),
    ("Bergsteigen (Eisenfels)", set("^"), []),
    ("Fellmantel (Eisenfels)", set("*M"), []),
    ("Boot (Windhafen)", set("~"), []),
    ("Hitzeschutz (Muschelbucht)", set("v"), []),
]


def erreichbarkeit(karte, orte):
    """Je Fähigkeits-Stufe: Anteil der Welt und erstmals erreichbare Orte & Städte (ab Sonnendorfs Stadttor)."""
    erlaubt: set[str] = set()
    vorher: set = set()
    aus = []
    tor_zu_stadt = {t: sid for sid, tore in TORE.items() for t in tore}
    starts = [TORE["E5"][0]]
    for name, neu, extra in STUFEN:
        erlaubt |= neu
        starts += extra
        gesehen = set(starts)
        stapel = list(starts)
        while stapel:
            x, y = stapel.pop()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + dx, y + dy)
                if 0 <= q[0] < W and 0 <= q[1] < W and q not in gesehen and karte[q[1]][q[0]] in erlaubt:
                    gesehen.add(q)
                    stapel.append(q)
        # Städte: ein Tor erreicht, oder (Inselstadt) direkt angrenzendes Wasser/Land erreicht
        staedte = sorted({STAEDTE[tor_zu_stadt[p]][0] for p in gesehen if p in tor_zu_stadt})
        if any(ist_stadt(x + dx, y + dy) == "J9" for x, y in gesehen for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < W and 0 <= y + dy < W):
            staedte.append("Muschelbucht")
        neue_orte = [n for a, n, x, y, _ in orte if (x, y) in gesehen and (x, y) not in vorher]
        aus.append({"stufe": name, "anteil": round(100 * len(gesehen) / (W * W)), "staedte": staedte, "neueOrte": neue_orte})
        vorher = gesehen
    return aus


def main():
    karte, orte = baue()
    schreibe(karte, orte)
    zeichne(karte, orte)
    fortschritt = erreichbarkeit(karte, orte)
    (AUS / "fortschritt.json").write_text(json.dumps(fortschritt, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for f in fortschritt:
        print(f"{f['stufe']:28} {f['anteil']:3} %  Städte: {', '.join(f['staedte'])}\n{'':34}neu: {', '.join(f['neueOrte'])}")
    print(AUS / "welt.png")


if __name__ == "__main__":
    main()
