import type { Richtung, Sichtfeld } from "../typen";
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

/** Viertel des Himmels-Rundblicks je Blickrichtung (V119) */
const HIMMEL_VIERTEL: Record<Richtung, number> = { N: 0, O: 1, S: 2, W: 3 };

/**
 * V101/V119: Taghimmel – gemalter Rundblick mit Wolken (`img/himmel/tag.webp`, waagrecht kachelbar) als Muster,
 * je Blickrichtung ein Viertel weiter gedreht; unten weich in den Dunst am Horizont. Ohne Bild nur der Farbverlauf.
 * Abgedunkelt wird danach im Renderer, Sterne kommen darüber.
 */
export function zeichneHimmel(ctx: CanvasRenderingContext2D, nacht: number, bild?: HTMLImageElement | null, blick: Richtung = "N"): void {
  const g = ctx.createLinearGradient(0, 0, 0, K.mitteY);
  g.addColorStop(0, "#4f86cc");
  g.addColorStop(0.7, "#9cc0e4");
  g.addColorStop(1, rgb(dunstFarbe(nacht)));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, BREITE, K.mitteY);
  const muster = bild ? ctx.createPattern(bild, "repeat-x") : null;
  if (!bild || !muster) return;
  // etwas größer als der Himmel (oben angeschnitten): breiter als das Bild → kein Wolken-Doppel in einem Blick
  const massstab = (K.mitteY * 1.15) / bild.height;
  const breite = bild.width * massstab;
  muster.setTransform({ a: massstab, b: 0, c: 0, d: massstab, e: -(HIMMEL_VIERTEL[blick] / 4) * breite, f: K.mitteY - bild.height * massstab });
  ctx.fillStyle = muster;
  ctx.fillRect(0, 0, BREITE, K.mitteY);
  // unten in den Dunst (der Horizont verschwimmt wie das Land)
  const dunst = ctx.createLinearGradient(0, K.mitteY * 0.55, 0, K.mitteY);
  const d = dunstFarbe(nacht);
  dunst.addColorStop(0, `rgba(${d[0]},${d[1]},${d[2]},0)`);
  dunst.addColorStop(1, rgb(d));
  ctx.fillStyle = dunst;
  ctx.fillRect(0, K.mitteY * 0.55, BREITE, K.mitteY * 0.45);
}

/** V86: nachts Sterne über dem abgedunkelten Himmel */
export function zeichneSterne(ctx: CanvasRenderingContext2D, nacht: number): void {
  if (nacht <= 0.3) return;
  ctx.fillStyle = `rgba(255,250,230,${Math.min(1, (nacht - 0.3) * 1.6)})`;
  for (const [x, y, r] of STERNE) ctx.fillRect(x * BREITE, y * K.mitteY * 0.8, r, r);
}

/** V106: Boden-Texturen (FLUX, `public/img/boden/<art>.webp`, nahtlos) je Geländezeichen */
export type BodenArt = "gras" | "wasser" | "weg" | "acker" | "wald";
export const BODEN_TEXTUR: Partial<Record<string, BodenArt>> = {
  ".": "gras",
  n: "gras",
  '"': "wald",
  "&": "wald",
  "%": "wald",
  "-": "wasser",
  ",": "wasser",
  "~": "wasser",
  "#": "weg",
  H: "weg",
  ";": "acker",
};
/** Zellen je Texturkachel (Gras & Wald feiner, Acker-Furchen & Wellen groß) */
const KACHEL: Record<BodenArt, number> = { gras: 0.5, wald: 0.5, weg: 0.5, wasser: 1, acker: 1 };
/** Pixel einer Texturkachel (Exportgröße) */
const KACHEL_PX = 512;
/** Tönung der Textur (ins Muster eingebrannt): Wiese heller, Waldboden grüner, tiefes Meer dunkler, Sumpf moorig, Hügel trockener, Brücke holzbraun */
const TOENUNG: Partial<Record<string, string>> = {
  ".": "rgba(150,205,90,0.22)",
  "~": "rgba(10,30,70,0.45)",
  '"': "rgba(120,130,50,0.25)",
  "&": "rgba(70,90,30,0.3)",
  "%": "rgba(40,60,30,0.4)",
  n: "rgba(150,140,60,0.18)",
  H: "rgba(90,56,26,0.55)",
};

/**
 * Boden aller Geländezellen der Fernsicht (fern → nah). V106: mit Textur je Gelände (perspektivisch in Scheiben,
 * Kachelkanten = Zellkanten → beim Schritt nach vorn wandert der Boden genau eine Zelle), sonst Farbe + kleines Muster.
 * Der Dunst kommt zuletzt als ein Verlauf über den ganzen Boden (Dunst hängt nur von der Tiefe ab, also von der Bildzeile).
 */
export function zeichneDraussenBoden(
  ctx: CanvasRenderingContext2D, sicht: Sichtfeld, textur?: (art: BodenArt, toenung: string | undefined) => CanvasPattern | null,
): void {
  const boden = -K.halbeHoehe;
  const dunst = dunstFarbe(sicht.nacht ?? 0);
  ctx.fillStyle = rgb(WIESE);
  ctx.fillRect(0, K.mitteY, BREITE, HOEHE - K.mitteY);
  const zellen = [...(sicht.fern ?? [])].sort((a, b) => b.t - a.t);
  for (const zelle of zellen) {
    const art = zelle.gelaende;
    if (istMauerZeichen(art)) continue;
    const { t, s } = zelle;
    const zA = Math.max(K.zNah, K.z0 + t - 1);
    const zB = K.z0 + t;
    const punkt = (u: number, v: number): [number, number] => projiziere(s - 0.5 + u, boden, zA + (zB - zA) * v);
    const farbe = BODEN[art] ?? WIESE;
    viereck(ctx, punkt(0, 0), punkt(1, 0), punkt(1, 1), punkt(0, 1));
    ctx.fillStyle = rgb(farbe);
    ctx.fill();
    // Fuge zwischen Zellen schließen
    ctx.strokeStyle = rgb(farbe);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const bodenArt = BODEN_TEXTUR[art];
    const muster = bodenArt && textur?.(bodenArt, TOENUNG[art]);
    if (bodenArt && muster) texturZelle(ctx, muster, KACHEL[bodenArt], s, t, zA, zB);
    else if (t <= 5) kleinesMuster(ctx, art, zelle.zufall, punkt, (zA + zB) / 2);
  }
  dunstVerlauf(ctx, dunst);
}

function viereck(ctx: CanvasRenderingContext2D, a: [number, number], b: [number, number], c: [number, number], d: [number, number]): void {
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.lineTo(...c);
  ctx.lineTo(...d);
  ctx.closePath();
}

/**
 * Textur auf eine Bodenzelle: in Tiefenscheiben (nah mehr, damit die Perspektive stimmt), je Scheibe eine affine
 * Abbildung Kachel → Bildschirm (waagrecht Maßstab der Scheibenmitte, senkrecht linear zwischen Vorder- und Hinterkante).
 */
function texturZelle(ctx: CanvasRenderingContext2D, muster: CanvasPattern, kachel: number, s: number, t: number, zA: number, zB: number): void {
  const boden = -K.halbeHoehe;
  const scheiben = t === 0 ? 6 : t <= 2 ? 3 : 1;
  const proPx = kachel / KACHEL_PX;
  // fern → nah; jede Scheibe ragt 1,5 px über die fernere → keine hellen Fugen zwischen Scheiben & Zellen
  for (let i = scheiben - 1; i >= 0; i--) {
    const z0 = zA + ((zB - zA) * i) / scheiben;
    const z1 = zA + ((zB - zA) * (i + 1)) / scheiben;
    const k = K.brennweite / ((z0 + z1) / 2);
    const [, y0] = projiziere(0, boden, z0);
    const [, y1] = projiziere(0, boden, z1);
    const m = (y1 - y0) / (z1 - z0);
    muster.setTransform({ a: k * proPx, b: 0, c: 0, d: m * proPx, e: K.mitteX + k * (s - 0.5), f: y0 + (zA - z0) * m });
    const p = (u: number, z: number, dy = 0): [number, number] => {
      const [x, y] = projiziere(s - 0.5 + u, boden, z);
      return [x, y + dy];
    };
    // auch seitlich ~1 px Überlappung (Fugen zwischen Spalten)
    const e = 1 / k;
    viereck(ctx, p(-e, z0), p(1 + e, z0), p(1 + e, z1, -1.5), p(-e, z1, -1.5));
    ctx.fillStyle = muster;
    ctx.fill();
  }
}

/** V136: Farben & Tönung der Stadtflächen (Wasser im Hafenbecken, Wiese im Park) */
export const WASSER_FARBE: Rgb = [52, 104, 150];
export const WIESE_FARBE: Rgb = WIESE;
export const WASSER_TOENUNG = "rgba(20,50,90,0.35)";
export const WIESE_TOENUNG = "rgba(150,205,90,0.18)";
/** Kaimauer am Rand des Wassers: Steinfarbe & Breite (Weltmaß) */
const KAI: Rgb = [150, 144, 132];
const KAI_FUGE: Rgb = [70, 66, 60];
const KAI_BREITE = 0.08;

/**
 * V136: Stadtfläche einer Zelle (ohne Abdunklung – die legt der Renderer über alle Flächen zusammen):
 * Textur bzw. Farbe, beim Wasser an den Seiten `ufer` (1 fern, 2 nah, 4 links, 8 rechts) ein Streifen Kaimauer.
 */
export function zeichneStadtFlaeche(
  ctx: CanvasRenderingContext2D, f: { t: number; s: number; flaeche: string; ufer: number }, muster: CanvasPattern | null, farbe: Rgb,
): void {
  const boden = -K.halbeHoehe;
  const { t, s } = f;
  const zA = Math.max(K.zNah, K.z0 + t - 1);
  const zB = K.z0 + t;
  const punkt = (u: number, z: number): [number, number] => projiziere(s - 0.5 + u, boden, z);
  if (f.flaeche === "bruecke") {
    zeichneBruecke(ctx, f, zA, zB);
    return;
  }
  viereck(ctx, punkt(0, zA), punkt(1, zA), punkt(1, zB), punkt(0, zB));
  ctx.fillStyle = rgb(farbe);
  ctx.fill();
  ctx.strokeStyle = rgb(farbe);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (muster) texturZelle(ctx, muster, f.flaeche === "wasser" ? KACHEL.wasser : KACHEL.gras, s, t, zA, zB);
  if (!f.ufer) return;
  const b = KAI_BREITE;
  const streifen: [number, number, number, number][] = [];
  if (f.ufer & 1) streifen.push([0, 1, zB - b, zB]);
  if (f.ufer & 2 && t > 0) streifen.push([0, 1, zA, zA + b]);
  if (f.ufer & 4) streifen.push([0, b, zA, zB]);
  if (f.ufer & 8) streifen.push([1 - b, 1, zA, zB]);
  for (const [u0, u1, z0, z1] of streifen) {
    viereck(ctx, punkt(u0, z0), punkt(u1, z0), punkt(u1, z1), punkt(u0, z1));
    ctx.fillStyle = rgb(KAI);
    ctx.fill();
    ctx.strokeStyle = rgb(KAI_FUGE);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/** V136: Holzbrücke & Holzsteg – Bohlen, Fugen, Geländer */
const HOLZ: Rgb = [134, 92, 54];
const HOLZ_DUNKEL: Rgb = [112, 74, 42];
const HOLZ_FUGE: Rgb = [54, 34, 18];
const GELAENDER: Rgb = [92, 60, 32];
const BOHLEN = 7;
/** Geländerhöhe & Stärke der Pfosten (Weltmaß) */
const GELAENDER_HOEHE = 0.17;
const GELAENDER_STAERKE = 0.022;

/**
 * V136: Holzbrücke auf einer Zelle: Bohlen quer zur Laufrichtung (Laufrichtung = zwischen den Seiten ohne Wasser),
 * an den Seiten zum Wasser (`ufer`) ein Geländer aus Pfosten und zwei Latten.
 */
function zeichneBruecke(ctx: CanvasRenderingContext2D, f: { t: number; s: number; ufer: number }, zA: number, zB: number): void {
  const boden = -K.halbeHoehe;
  const x0 = f.s - 0.5;
  const p = (u: number, z: number, y = 0): [number, number] => projiziere(x0 + u, boden + y, z);
  // Wasser links/rechts (oder gar keins) → Weg führt in die Tiefe, Bohlen liegen quer (gleiche Tiefe je Fuge)
  const quer = (f.ufer & 12) !== 0 || (f.ufer & 3) === 0;
  for (let i = 0; i < BOHLEN; i++) {
    const a = i / BOHLEN;
    const b = (i + 1) / BOHLEN;
    const [u0, u1, z0, z1] = quer ? [0, 1, zA + (zB - zA) * a, zA + (zB - zA) * b] : [a, b, zA, zB];
    viereck(ctx, p(u0, z0), p(u1, z0), p(u1, z1), p(u0, z1));
    ctx.fillStyle = rgb(i % 2 ? HOLZ : HOLZ_DUNKEL);
    ctx.fill();
    ctx.strokeStyle = rgb(HOLZ_FUGE);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  const seiten: [number, [number, number, number, number]][] = [
    [1, [0, 1, zB, zB]],
    [2, [0, 1, zA, zA]],
    [4, [0, 0, zA, zB]],
    [8, [1, 1, zA, zB]],
  ];
  ctx.strokeStyle = rgb(GELAENDER);
  ctx.lineCap = "round";
  for (const [bit, [ua, ub, za, zb]] of seiten) {
    if (!(f.ufer & bit) || (bit === 2 && f.t === 0)) continue;
    const zm = Math.max(K.zNah, (za + zb) / 2);
    ctx.lineWidth = Math.max(1, (K.brennweite * GELAENDER_STAERKE) / zm);
    ctx.beginPath();
    for (const w of [0.05, 0.5, 0.95]) {
      const u = ua + (ub - ua) * w;
      const z = Math.max(K.zNah, za + (zb - za) * w);
      ctx.moveTo(...p(u, z));
      ctx.lineTo(...p(u, z, GELAENDER_HOEHE));
    }
    for (const h of [GELAENDER_HOEHE, GELAENDER_HOEHE * 0.55]) {
      ctx.moveTo(...p(ua, Math.max(K.zNah, za), h));
      ctx.lineTo(...p(ub, Math.max(K.zNah, zb), h));
    }
    ctx.stroke();
  }
  ctx.lineCap = "butt";
}

/** Dunst über dem ganzen Boden: Bildzeile y ↔ Tiefe z = Brennweite·halbeHöhe / (y − Horizont) */
function dunstVerlauf(ctx: CanvasRenderingContext2D, dunst: Rgb): void {
  const g = ctx.createLinearGradient(0, K.mitteY, 0, HOEHE);
  const stufen = 16;
  for (let i = 0; i <= stufen; i++) {
    const anteil = i / stufen;
    const y = K.mitteY + (HOEHE - K.mitteY) * anteil;
    const z = y > K.mitteY ? (K.brennweite * K.halbeHoehe) / (y - K.mitteY) : Infinity;
    g.addColorStop(anteil, rgb(dunst, i === 0 ? 1 : dunstAnteil(z)));
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, K.mitteY, BREITE, HOEHE - K.mitteY);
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

/** Kleines Muster auf dem Boden (ohne Textur): Wellen, Furchen, Planken, Grasbüschel, Pfützen */
function kleinesMuster(ctx: CanvasRenderingContext2D, art: string, zufall: number, punkt: (u: number, v: number) => [number, number], z: number): void {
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

export type SpriteArt =
  | "baum"
  | "tanne"
  | "birke"
  | "busch"
  | "blumen"
  | "schilf"
  | "fels"
  | "berg"
  | "schneeberg"
  | "gipfel"
  | "mauer"
  | "dach"
  | "ort";
/**
 * Standpunkt einer Figur: x quer, z Tiefe (Weltmaß), `hoehe` in Welteinheiten über dem Boden;
 * `bild`: eigenes Bild statt `SPRITE_BILD` (V111: Stadt/Burg `ort-<id>`)
 */
export type GelaendeSprite = { art: SpriteArt; tiefe: number; x: number; z: number; hoehe: number; spiegeln: boolean; bild?: string };

/** Seitenverhältnis (Breite / Höhe) der gezeichneten Form */
export const FORM_SEITE: Record<SpriteArt, number> = {
  baum: 0.8,
  tanne: 0.55,
  birke: 0.5,
  busch: 1.5,
  blumen: 1.6,
  schilf: 0.8,
  fels: 1.3,
  berg: 1.3,
  schneeberg: 1.3,
  gipfel: 1.05,
  mauer: 1,
  dach: 1,
  ort: 1.5,
};
/** Bild je Figur (`public/objekte/<id>.webp`) */
export const SPRITE_BILD: Partial<Record<SpriteArt, string>> = {
  baum: "gelaende-baum",
  tanne: "gelaende-tanne",
  busch: "gelaende-busch",
  birke: "gelaende-birke",
  blumen: "gelaende-blumen",
  schilf: "gelaende-schilf",
  fels: "gelaende-fels",
  berg: "gelaende-berg",
  schneeberg: "gelaende-berg",
  gipfel: "gelaende-berg",
};

/**
 * Figuren aller Zellen der Fernsicht: Wald → Bäume (in der eigenen Spalte bleibt die Mitte frei), Hügelland → Felsen & Büsche,
 * Berg/Schneeberg/Gipfel → großer Berg, Wiese → ab und zu ein Busch, Mauer → Block (fern/seitlich), Haus → Dach,
 * Stadt/Burg (V111) → ihr Bild auf dem Feld, immer gezeichnet (außerhalb des Budgets), sonst nichts auf diesem Feld.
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
    if (zelle.ort) {
      if (t > 0) bloecke.push({ art: "ort", tiefe: t, x: s, z: zc, hoehe: 1.05, spiegeln: false, bild: `ort-${zelle.ort}` });
    } else if (istMauerZeichen(g)) {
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
        // V106: Mischwald – Tannen, Laubbäume und ein paar Birken
        const w = r();
        const art: SpriteArt = g === "&" || w < 0.4 ? "tanne" : w < 0.6 ? "birke" : "baum";
        const hoehe = art === "tanne" ? 1.25 : art === "birke" ? 1.2 : 1.1;
        aus.push({ art, tiefe: t, x: s + dx, z: zc + dz, hoehe: hoehe * (0.85 + r() * 0.3), spiegeln: r() < 0.5 });
      }
    } else if (t > 0 && g === "n") {
      // V118: Hügelland – wildes Grasland mit Felsen, Büschen und mal einer Birke (⊥ Kuppen-Figuren: sahen aus wie Maulwurfshügel)
      const seite = () => (r() < 0.5 ? -1 : 1) * (0.2 + r() * 0.2);
      if (zelle.zufall < 0.3) aus.push({ art: "fels", tiefe: t, x: s + seite(), z: zc + (r() - 0.5) * 0.5, hoehe: 0.14 + r() * 0.1, spiegeln: r() < 0.5 });
      if (zelle.zufall > 0.6) aus.push({ art: "busch", tiefe: t, x: s + seite(), z: zc + (r() - 0.5) * 0.5, hoehe: 0.18 + r() * 0.06, spiegeln: r() < 0.5 });
      if (zelle.zufall > 0.9) aus.push({ art: "birke", tiefe: t, x: s + seite(), z: zc + (r() - 0.5) * 0.4, hoehe: 1.05 + r() * 0.2, spiegeln: r() < 0.5 });
    } else if (t > 0 && (g === "^" || g === "M" || g === "A")) {
      const art: SpriteArt = g === "A" ? "gipfel" : g === "M" ? "schneeberg" : "berg";
      aus.push({ art, tiefe: t, x: s + (r() - 0.5) * 0.15, z: zc, hoehe: (g === "A" ? 1.9 : 1.35) * (0.9 + r() * 0.2), spiegeln: r() < 0.5 });
    } else if (t > 0 && (g === "." || g === ";" || g === "#") && zelle.ufer) {
      // V106: Schilf am Flussufer (1–2 Büschel, Weg in der eigenen Spalte frei)
      const n = zelle.zufall < 0.5 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const seite = s === 0 ? (i % 2 ? 1 : -1) : r() < 0.5 ? -1 : 1;
        aus.push({ art: "schilf", tiefe: t, x: s + seite * (0.28 + r() * 0.15), z: zc + (r() - 0.5) * 0.6, hoehe: 0.32 + r() * 0.1, spiegeln: r() < 0.5 });
      }
    } else if (t > 0 && g === "." && zelle.zufall < 0.12) {
      const u = r();
      aus.push({ art: "busch", tiefe: t, x: s + (u < 0.5 ? -1 : 1) * (0.25 + r() * 0.15), z: zc + (r() - 0.5) * 0.5, hoehe: 0.2, spiegeln: r() < 0.5 });
    } else if (t > 0 && g === "." && zelle.zufall < 0.32) {
      // V106: Blumenwiese – kleine bunte Flecken
      aus.push({ art: "blumen", tiefe: t, x: s + (r() - 0.5) * 0.7, z: zc + (r() - 0.5) * 0.6, hoehe: 0.08 + r() * 0.03, spiegeln: r() < 0.5 });
    } else if (t > 0 && g === "." && zelle.zufall < 0.36) {
      aus.push({ art: "fels", tiefe: t, x: s + (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.15), z: zc + (r() - 0.5) * 0.5, hoehe: 0.14 + r() * 0.06, spiegeln: r() < 0.5 });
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
  } else if (art === "birke") {
    ctx.fillStyle = "#eeeae0";
    ctx.fillRect(w * 0.46, h * 0.35, w * 0.08, h * 0.65);
    ctx.fillStyle = "#2a2622";
    for (const y of [0.5, 0.62, 0.75, 0.88]) ctx.fillRect(w * 0.46, h * y, w * 0.05, h * 0.015);
    for (const [x, y, r] of [[0.5, 0.25, 0.34], [0.32, 0.38, 0.22], [0.68, 0.36, 0.22]] as const) kreis(ctx, w * x, h * y, w * r, "#a8d468", "#4f8a34");
  } else if (art === "busch") {
    for (const [x, y, r] of [[0.3, 0.6, 0.22], [0.7, 0.6, 0.22], [0.5, 0.45, 0.28]] as const) kreis(ctx, w * x, h * y, w * r * 0.7, "#79ad4e", "#2f5a24");
  } else if (art === "blumen") {
    ctx.fillStyle = "#4f8a34";
    ctx.fillRect(0, h * 0.6, w, h * 0.4);
    const farben = ["#e0433a", "#f4d03f", "#ffffff", "#4f7fd8", "#e86fb4"];
    for (let i = 0; i < 9; i++) kreis(ctx, w * (0.08 + (i * 0.37) % 0.84), h * (0.2 + ((i * 0.53) % 0.5)), w * 0.06, farben[i % farben.length]!, farben[i % farben.length]!);
  } else if (art === "schilf") {
    ctx.strokeStyle = "#5f8a3a";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1, w * 0.05);
    for (let i = 0; i < 7; i++) {
      const x = w * (0.15 + i * 0.12);
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.quadraticCurveTo(x + w * 0.04, h * 0.5, x + w * (i % 2 ? 0.08 : -0.06), h * (0.08 + (i % 3) * 0.08));
      ctx.stroke();
    }
    ctx.fillStyle = "#6b4a2a";
    for (const x of [0.3, 0.6]) ctx.fillRect(w * x, h * 0.18, w * 0.06, h * 0.2);
  } else if (art === "fels") {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#a4a094");
    g.addColorStop(1, "#5a564e");
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w * 0.1, h * 0.45);
    ctx.lineTo(w * 0.4, h * 0.08);
    ctx.lineTo(w * 0.75, h * 0.18);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
  } else if (art === "ort") {
    // Mauerring mit Tor und Dächern
    ctx.fillStyle = "#9a9284";
    ctx.fillRect(0, h * 0.55, w, h * 0.45);
    ctx.fillStyle = "#4a3420";
    ctx.fillRect(w * 0.44, h * 0.72, w * 0.12, h * 0.28);
    ctx.fillStyle = "#b5503a";
    for (const x of [0.12, 0.38, 0.64]) {
      ctx.beginPath();
      ctx.moveTo(w * x, h * 0.55);
      ctx.lineTo(w * (x + 0.12), h * 0.3);
      ctx.lineTo(w * (x + 0.24), h * 0.55);
      ctx.closePath();
      ctx.fill();
    }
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
