import type { Sichtfeld } from "../typen";
import type { SlotsDatei } from "./renderer";
import slotsJson from "./slots.json";

/**
 * V101: Außenwelt im Sichtfenster – Boden je Zelle nach Gelände (Wiese, Wasser, Straße …) und Gelände-Figuren
 * (Bäume, Büsche, Hügel, Berge) als Sprites. Alles in Weltmaß wie die Wände: Zellbreite 1, Boden bei y = −halbeHoehe.
 * Tageslicht: kein Fackel-Abfall wie im Dungeon, nur Dunst zum Horizont.
 */
type Rgb = [number, number, number];
/** slots.json ist die einzige Geometrie-Quelle (V9); gleiche Typisierung wie `SLOTS` im Renderer */
const SLOTS_DATEI = slotsJson as unknown as SlotsDatei;
const K = SLOTS_DATEI.kamera;
const BREITE = SLOTS_DATEI.breite;
const HOEHE = SLOTS_DATEI.hoehe;

/** Höchstens so viele Gelände-Sprites je Bild (zusätzlich zu V8; die nächsten bleiben) */
export const MAX_GELAENDE = 60;

/** Dunst am Horizont am Tag; nachts dunkelblau (`dunstFarbe`) */
export const DUNST: Rgb = [176, 194, 212];
const NACHT_DUNST: Rgb = [40, 48, 78];

/** V86/V101: Dunstfarbe je Dunkelheit 0 (Tag) – 1 (Nacht) */
export function dunstFarbe(nacht: number): Rgb {
  const n = Math.min(1, Math.max(0, nacht));
  return [0, 1, 2].map((i) => DUNST[i]! * (1 - n) + NACHT_DUNST[i]! * n) as Rgb;
}
const WIESE: Rgb = [104, 150, 62];

/** Bodenfarbe je Geländezeichen */
const BODEN: Record<string, Rgb> = {
  ".": WIESE,
  ";": [152, 126, 72],
  '"': [74, 116, 50],
  "&": [56, 92, 42],
  n: [122, 138, 70],
  "^": [116, 108, 96],
  M: [176, 174, 170],
  A: [96, 88, 82],
  "*": [228, 234, 240],
  _: [198, 224, 238],
  "-": [62, 120, 188],
  ",": [86, 142, 202],
  "~": [36, 82, 132],
  "%": [84, 96, 56],
  ":": [218, 192, 122],
  s: [228, 210, 158],
  v: [76, 60, 54],
  "#": [156, 124, 88],
  H: [122, 88, 56],
};

function rgb(c: Rgb, a = 1): string {
  return a < 1
    ? `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`
    : `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
}

/** Anteil Dunst in Tiefe z (0 nah – 0,85 am Horizont) */
export function dunstAnteil(z: number): number {
  const t = Math.min(1, Math.max(0, (z - 2.2) / (9 - 2.2)));
  return t * t * (3 - 2 * t) * 0.85;
}

function imDunst(f: Rgb, z: number, dunst: Rgb = DUNST): Rgb {
  const a = dunstAnteil(z);
  return [0, 1, 2].map((i) => f[i]! * (1 - a) + dunst[i]! * a) as Rgb;
}

function projiziere(x: number, y: number, z: number): [number, number] {
  return [K.mitteX + (K.brennweite * x) / z, K.mitteY - (K.brennweite * y) / z];
}

/** Kleiner fester Zufallsgenerator je Zelle (gleiche Zelle → gleiche Bäume) */
function folge(start: number): () => number {
  let h = Math.floor(start * 2 ** 31) | 1;
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** Mauerfelder (Stadt, Haus): Wände zeichnet nah der Renderer, fern als Block */
function istMauerZeichen(g: string): boolean {
  return g === "S" || g === "h";
}

/** Fester Sternenhimmel für die Nacht (Anteil der Bildbreite/-höhe) */
const STERNE = Array.from({ length: 70 }, (_, i) => {
  const r = folge(i / 70 + 0.123);
  return [r(), r() * 0.85, 0.6 + r() * 1.4] as const;
});

/** V101: Taghimmel (blau → hell am Horizont) mit weichen Wolken (abgedunkelt wird danach im Renderer, Sterne darüber) */
export function zeichneHimmel(ctx: CanvasRenderingContext2D, nacht: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, K.mitteY);
  g.addColorStop(0, "#4f86cc");
  g.addColorStop(0.7, "#9cc0e4");
  g.addColorStop(1, rgb(dunstFarbe(nacht)));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, BREITE, K.mitteY);
  for (const [x, y, r] of [[0.18, 0.22, 1], [0.55, 0.14, 1.3], [0.82, 0.3, 0.9], [0.38, 0.4, 0.7]] as const) {
    for (const [dx, dy, f] of [[0, 0, 1], [0.05, -0.03, 0.8], [-0.05, -0.02, 0.75], [0.09, 0.01, 0.6]] as const) {
      ctx.beginPath();
      ctx.ellipse((x + dx * r) * BREITE, (y + dy * r) * K.mitteY, 70 * r * f, 28 * r * f, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fill();
    }
  }
}

/** V86: nachts Sterne über dem abgedunkelten Himmel */
export function zeichneSterne(ctx: CanvasRenderingContext2D, nacht: number): void {
  if (nacht <= 0.3) return;
  ctx.fillStyle = `rgba(255,250,230,${Math.min(1, (nacht - 0.3) * 1.6)})`;
  for (const [x, y, r] of STERNE) ctx.fillRect(x * BREITE, y * K.mitteY * 0.8, r, r);
}

/** Boden aller Geländezellen der Fernsicht (fern → nah), darunter ein Verlauf zum Horizont für den Rand des Bildes */
export function zeichneDraussenBoden(ctx: CanvasRenderingContext2D, sicht: Sichtfeld): void {
  const boden = -K.halbeHoehe;
  const dunst = dunstFarbe(sicht.nacht ?? 0);
  const g = ctx.createLinearGradient(0, K.mitteY, 0, HOEHE);
  g.addColorStop(0, rgb(dunst));
  g.addColorStop(0.08, rgb(imDunst(WIESE, 10, dunst)));
  g.addColorStop(1, rgb(WIESE));
  ctx.fillStyle = g;
  ctx.fillRect(0, K.mitteY, BREITE, HOEHE - K.mitteY);
  const zellen = [...(sicht.fern ?? [])].sort((a, b) => b.t - a.t);
  for (const zelle of zellen) {
    const art = zelle.gelaende;
    if (istMauerZeichen(art)) continue;
    const { t, s } = zelle;
    const zA = Math.max(K.zNah, K.z0 + t - 1);
    const zB = K.z0 + t;
    const punkt = (u: number, v: number): [number, number] => projiziere(s - 0.5 + u, boden, zA + (zB - zA) * v);
    const farbe = imDunst(BODEN[art] ?? WIESE, (zA + zB) / 2, dunst);
    ctx.beginPath();
    ctx.moveTo(...punkt(0, 0));
    ctx.lineTo(...punkt(1, 0));
    ctx.lineTo(...punkt(1, 1));
    ctx.lineTo(...punkt(0, 1));
    ctx.closePath();
    ctx.fillStyle = rgb(farbe);
    ctx.fill();
    // Fuge zwischen Zellen schließen
    ctx.strokeStyle = rgb(farbe);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (t <= 5) muster(ctx, art, zelle.zufall, punkt, (zA + zB) / 2);
  }
}

/**
 * Mauerfeld als Block (fern oder seitlich, wo der Renderer keine Wand-Textur hat): Vorderseite & zur Mitte gewandte
 * Seite, Fachwerk-Farben, im Dunst; Haus (`dach`) mit rotem Satteldach – das auch nah über der Wand-Textur.
 */
export function zeichneMauer(ctx: CanvasRenderingContext2D, p: GelaendeSprite, dunst: Rgb): void {
  const s = p.x;
  const zv = Math.max(K.zNah, p.z);
  const zh = zv + 1;
  const unten = -K.halbeHoehe;
  const oben = K.halbeHoehe;
  const flaeche = (ecken: [number, number, number][], farbe: Rgb, z: number) => {
    ctx.beginPath();
    ecken.forEach(([x, y, zz], i) => (i ? ctx.lineTo(...projiziere(x, y, zz)) : ctx.moveTo(...projiziere(x, y, zz))));
    ctx.closePath();
    ctx.fillStyle = rgb(imDunst(farbe, z, dunst));
    ctx.fill();
  };
  if (p.art === "mauer") {
    // Seite zur Bildmitte (links stehende Blöcke zeigen ihre rechte Seite)
    if (s < 0) flaeche([[s + 0.5, unten, zv], [s + 0.5, unten, zh], [s + 0.5, oben, zh], [s + 0.5, oben, zv]], [150, 128, 98], zv + 0.5);
    if (s > 0) flaeche([[s - 0.5, unten, zv], [s - 0.5, unten, zh], [s - 0.5, oben, zh], [s - 0.5, oben, zv]], [150, 128, 98], zv + 0.5);
    flaeche([[s - 0.5, unten, zv], [s + 0.5, unten, zv], [s + 0.5, oben, zv], [s - 0.5, oben, zv]], [206, 184, 146], zv);
    // Balken & Sockel
    flaeche([[s - 0.5, unten, zv], [s + 0.5, unten, zv], [s + 0.5, unten + 0.18, zv], [s - 0.5, unten + 0.18, zv]], [112, 104, 96], zv);
    for (const y of [0.05, oben - 0.04]) flaeche([[s - 0.5, y - 0.03, zv], [s + 0.5, y - 0.03, zv], [s + 0.5, y + 0.03, zv], [s - 0.5, y + 0.03, zv]], [70, 48, 30], zv);
  } else {
    // Satteldach: First quer über der Zellmitte, Giebel an der zur Bildmitte gewandten Seite
    const zm = zv + 0.5;
    const first = oben + 0.42;
    if (s !== 0) {
      const x = s > 0 ? s - 0.5 : s + 0.5;
      flaeche([[x, oben, zv], [x, first, zm], [x, oben, zh]], [196, 172, 134], zm);
    }
    flaeche([[s - 0.55, oben - 0.03, zv - 0.06], [s + 0.55, oben - 0.03, zv - 0.06], [s + 0.55, first, zm], [s - 0.55, first, zm]], [168, 64, 46], zv);
  }
}

/** Kleines Muster auf dem Boden: Wellen, Furchen, Planken, Grasbüschel, Pfützen */
function muster(ctx: CanvasRenderingContext2D, art: string, zufall: number, punkt: (u: number, v: number) => [number, number], z: number): void {
  const r = folge(zufall + 0.37);
  const breite = Math.max(1, (K.brennweite / z) * 0.012);
  const linie = (u0: number, v0: number, u1: number, v1: number, farbe: string, b = breite) => {
    ctx.beginPath();
    ctx.moveTo(...punkt(u0, v0));
    ctx.lineTo(...punkt(u1, v1));
    ctx.strokeStyle = farbe;
    ctx.lineWidth = b;
    ctx.stroke();
  };
  ctx.lineCap = "round";
  const dunst = 1 - dunstAnteil(z);
  if (art === "-" || art === "," || art === "~") {
    for (let i = 0; i < 3; i++) {
      const v = (i + 0.3 + r() * 0.4) / 3;
      const u = 0.1 + r() * 0.4;
      linie(u, v, u + 0.3, v, `rgba(225,240,255,${0.35 * dunst})`);
    }
  } else if (art === ";") {
    for (let i = 1; i < 6; i++) linie(0.04, i / 6, 0.96, i / 6, `rgba(90,62,30,${0.45 * dunst})`, breite * 1.4);
  } else if (art === "H") {
    for (let i = 1; i < 8; i++) linie(0.02, i / 8, 0.98, i / 8, `rgba(60,38,20,${0.55 * dunst})`);
  } else if (art === "#") {
    for (let i = 0; i < 5; i++) {
      const u = r();
      const v = r();
      linie(u, v, u + 0.02, v, `rgba(110,88,60,${0.5 * dunst})`, breite * 2);
    }
  } else if (art === "%") {
    const [x, y] = punkt(0.3 + r() * 0.4, 0.3 + r() * 0.4);
    ctx.beginPath();
    ctx.ellipse(x, y, (K.brennweite / z) * 0.16, (K.brennweite / z) * 0.04, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(40,70,60,${0.6 * dunst})`;
    ctx.fill();
  } else if (art === "." || art === '"' || art === "&" || art === "n") {
    for (let i = 0; i < 6; i++) {
      const u = r();
      const v = r();
      const [x, y] = punkt(u, v);
      const h = (K.brennweite / z) * 0.035;
      ctx.beginPath();
      ctx.moveTo(x - h * 0.4, y);
      ctx.lineTo(x, y - h);
      ctx.lineTo(x + h * 0.4, y);
      ctx.strokeStyle = `rgba(40,80,26,${0.55 * dunst})`;
      ctx.lineWidth = breite;
      ctx.stroke();
      if (art === "." && r() < 0.25) {
        ctx.beginPath();
        ctx.arc(x + h, y - h * 0.3, Math.max(1, h * 0.18), 0, Math.PI * 2);
        ctx.fillStyle = r() < 0.5 ? `rgba(250,245,200,${dunst})` : `rgba(240,200,60,${dunst})`;
        ctx.fill();
      }
    }
  }
}

// ── Gelände-Figuren ──────────────────────────────────────────────────────

export type SpriteArt = "baum" | "tanne" | "busch" | "huegel" | "berg" | "schneeberg" | "gipfel" | "mauer" | "dach";
/** Standpunkt einer Figur: x quer, z Tiefe (Weltmaß), `hoehe` in Welteinheiten über dem Boden */
export type GelaendeSprite = { art: SpriteArt; tiefe: number; x: number; z: number; hoehe: number; spiegeln: boolean };

/** Seitenverhältnis (Breite / Höhe) der gezeichneten Form */
export const FORM_SEITE: Record<SpriteArt, number> = { baum: 0.8, tanne: 0.55, busch: 1.5, huegel: 3.6, berg: 1.3, schneeberg: 1.3, gipfel: 1.05, mauer: 1, dach: 1 };
/** Bild je Figur (`public/objekte/<id>.webp`); Hügel nur gezeichnet */
export const SPRITE_BILD: Partial<Record<SpriteArt, string>> = {
  baum: "gelaende-baum",
  tanne: "gelaende-tanne",
  busch: "gelaende-busch",
  berg: "gelaende-berg",
  schneeberg: "gelaende-berg",
  gipfel: "gelaende-berg",
};

/**
 * Figuren aller Zellen der Fernsicht: Wald → Bäume (in der eigenen Spalte bleibt die Mitte frei), Hügel → flache Kuppe,
 * Berg/Schneeberg/Gipfel → großer Berg, Wiese → ab und zu ein Busch, Mauer → Block (fern/seitlich), Haus → Dach.
 * Eigene Zelle (Tiefe 0) nur Bäume am Rand. Budget `MAX_GELAENDE` für Bild-Figuren: die nächsten bleiben.
 * Ergebnis fern → nah sortiert.
 */
export function gelaendeSprites(sicht: Sichtfeld): GelaendeSprite[] {
  const aus: GelaendeSprite[] = [];
  const bloecke: GelaendeSprite[] = [];
  for (const zelle of sicht.fern ?? []) {
    const { t, s, gelaende: g } = zelle;
    const r = folge(zelle.zufall);
    const zc = K.z0 + t - 0.5;
    if (istMauerZeichen(g)) {
      if (t > 3 || Math.abs(s) > 2) bloecke.push({ art: "mauer", tiefe: t, x: s, z: K.z0 + t - 1, hoehe: 0.8, spiegeln: false });
      if (g === "h" && t > 0) bloecke.push({ art: "dach", tiefe: t, x: s, z: K.z0 + t - 1, hoehe: 0.4, spiegeln: false });
    } else if (g === '"' || g === "&") {
      const n = t > 4 ? 2 : g === "&" ? 4 : 3;
      for (let i = 0; i < n; i++) {
        const u = r();
        const v = r();
        let dx = (u - 0.5) * 0.9;
        let dz = (v - 0.5) * 0.8;
        // eigene Spalte: Weg in der Mitte frei
        if (s === 0) dx = (i % 2 ? 1 : -1) * (0.34 + u * 0.12);
        if (t === 0) {
          if (s !== 0) continue;
          dz = 0.38 + v * 0.1;
        }
        const tanne = g === "&" || r() < 0.4;
        aus.push({ art: tanne ? "tanne" : "baum", tiefe: t, x: s + dx, z: zc + dz, hoehe: (tanne ? 1.25 : 1.1) * (0.85 + r() * 0.3), spiegeln: r() < 0.5 });
      }
    } else if (t > 0 && g === "n") {
      aus.push({ art: "huegel", tiefe: t, x: s + (r() - 0.5) * 0.3, z: zc + 0.15, hoehe: 0.22 + r() * 0.08, spiegeln: r() < 0.5 });
    } else if (t > 0 && (g === "^" || g === "M" || g === "A")) {
      const art: SpriteArt = g === "A" ? "gipfel" : g === "M" ? "schneeberg" : "berg";
      aus.push({ art, tiefe: t, x: s + (r() - 0.5) * 0.15, z: zc, hoehe: (g === "A" ? 1.9 : 1.35) * (0.9 + r() * 0.2), spiegeln: r() < 0.5 });
    } else if (t > 0 && g === "." && zelle.zufall < 0.12) {
      const u = r();
      aus.push({ art: "busch", tiefe: t, x: s + (u < 0.5 ? -1 : 1) * (0.25 + r() * 0.15), z: zc + (r() - 0.5) * 0.5, hoehe: 0.2, spiegeln: r() < 0.5 });
    }
  }
  aus.sort((a, b) => a.z - b.z);
  return [...aus.slice(0, MAX_GELAENDE), ...bloecke].sort((a, b) => b.z - a.z);
}

/** Bildschirm-Rechteck einer Figur (Unterkante auf dem Boden) bei Seitenverhältnis `seite` */
export function spriteRechteck(p: GelaendeSprite, seite: number): { x: number; y: number; w: number; h: number } {
  const z = Math.max(K.zNah, p.z);
  const px = K.brennweite / z;
  const h = p.hoehe * px;
  const w = h * seite;
  const [x, unten] = projiziere(p.x, -K.halbeHoehe, z);
  return { x: x - w / 2, y: unten - h, w, h };
}

function kreis(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, innen: string, aussen: string): void {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, innen);
  g.addColorStop(1, aussen);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
}

/** Ersatzform (solange das Bild fehlt) in ein Rechteck w × h, Fuß unten */
export function zeichneForm(ctx: CanvasRenderingContext2D, art: SpriteArt, w: number, h: number): void {
  if (art === "baum") {
    ctx.fillStyle = "#5a3d22";
    ctx.fillRect(w * 0.44, h * 0.55, w * 0.12, h * 0.45);
    for (const [x, y, r] of [[0.5, 0.3, 0.3], [0.3, 0.42, 0.22], [0.7, 0.42, 0.22], [0.5, 0.18, 0.2]] as const) {
      kreis(ctx, w * x, h * y, w * r, "#6fa84a", "#2d5a22");
    }
  } else if (art === "tanne") {
    ctx.fillStyle = "#4a3420";
    ctx.fillRect(w * 0.45, h * 0.8, w * 0.1, h * 0.2);
    for (const [oben, unten, breite] of [[0, 0.4, 0.55], [0.2, 0.62, 0.8], [0.4, 0.84, 1]] as const) {
      const g = ctx.createLinearGradient(0, h * oben, 0, h * unten);
      g.addColorStop(0, "#3c7040");
      g.addColorStop(1, "#1d3f22");
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * oben);
      ctx.lineTo(w * (0.5 + breite / 2), h * unten);
      ctx.lineTo(w * (0.5 - breite / 2), h * unten);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
    }
  } else if (art === "busch") {
    for (const [x, y, r] of [[0.3, 0.6, 0.22], [0.7, 0.6, 0.22], [0.5, 0.45, 0.28]] as const) kreis(ctx, w * x, h * y, w * r * 0.7, "#79ad4e", "#2f5a24");
  } else if (art === "huegel") {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#8fae58");
    g.addColorStop(1, "#5e7a38");
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.bezierCurveTo(w * 0.2, h * 0.1, w * 0.8, h * 0.1, w, h);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
  } else {
    // Berg: zackiger Grat, rechte Seite im Schatten, Schnee oben (Schneeberg & Gipfel mehr)
    const grat: [number, number][] = [[0, 1], [0.18, 0.62], [0.3, 0.55], [0.42, 0.22], [0.5, 0.02], [0.6, 0.2], [0.72, 0.42], [0.84, 0.5], [1, 1]];
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, art === "gipfel" ? "#6a625c" : "#9a9088");
    g.addColorStop(1, art === "gipfel" ? "#3a3430" : "#5e564e");
    ctx.beginPath();
    grat.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h)));
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.02);
    ctx.lineTo(w * 0.6, h * 0.2);
    ctx.lineTo(w * 0.72, h * 0.42);
    ctx.lineTo(w * 0.84, h * 0.5);
    ctx.lineTo(w, h);
    ctx.lineTo(w * 0.55, h);
    ctx.closePath();
    ctx.fillStyle = "rgba(20,16,30,0.25)";
    ctx.fill();
    const schnee = art === "berg" ? 0.2 : 0.38;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.02);
    ctx.lineTo(w * (0.5 + schnee * 0.45), h * schnee);
    ctx.lineTo(w * 0.52, h * (schnee * 0.8));
    ctx.lineTo(w * (0.5 - schnee * 0.4), h * schnee);
    ctx.closePath();
    ctx.fillStyle = "#f2f4f8";
    ctx.fill();
  }
}
