import type { Geschoss, TodArt, ZauberEffekt } from "../typen";
import { BREITE, HOEHE, type Rechteck } from "../ansicht/renderer";
import { ton } from "../ton/ton";

/** Grenzen laut SPEC §C / V37 */
export const MAX_PARTIKEL = 300;
export const BLUT_MAX = 40;
export const BLUT_LEBEN_S = 0.6;
export const MAX_DAUER_S = 1.5;
export const MAX_DAUER_ENDGEGNER_S = 3;
/** Anteil der Partikel im Modus „reduziert“ */
const REDUZIERT_ANTEIL = 0.4;

type Form = "kreis" | "tropfen" | "funke" | "splitter" | "brocken" | "rauch" | "stern" | "muenze" | "edelstein" | "text" | "ring";

type Partikel = {
  form: Form;
  x: number;
  y: number;
  vx: number;
  vy: number;
  schwerkraft: number;
  reibung: number;
  alter: number;
  leben: number;
  groesse: number;
  groesseEnde: number;
  farbe: string;
  alpha: number;
  drehung: number;
  drehV: number;
  additiv: boolean;
  boden: number;
  text: string;
  /** altert in Echtzeit (Blut: ≤ 0,6 s sichtbar auch in Zeitlupe) */
  echt: boolean;
};

/** Zeitgesteuerte Zeichnung (Leuchten, Strahl, Geschoss …), p = Fortschritt 0–1 */
type Schicht = { start: number; dauer: number; oben: boolean; zeichne(ctx: CanvasRenderingContext2D, p: number): void };
type Plan = { zeit: number; tun(): void };
type Auftrag = { ende: number; start: number; fertig(): void; verlauf?: (p: number) => void };

type Wolke = {
  form: Form;
  farben: string[];
  /** px/s */
  tempo: [number, number];
  /** Richtung in Bogenmaß (0 = rechts, −π/2 = oben); Standard: rundum */
  winkel?: [number, number];
  groesse: [number, number];
  /** Endgröße als Faktor */
  wachsen?: number;
  leben: [number, number];
  schwerkraft?: number;
  reibung?: number;
  additiv?: boolean;
  /** Startstreuung um den Punkt (px) */
  streu?: number;
  drehV?: number;
  boden?: number;
  alpha?: number;
  text?: string;
  /** Blut: ≤ BLUT_MAX Partikel, ≤ BLUT_LEBEN_S sichtbar (V37) */
  blut?: boolean;
};

/** Ziel-Mitte & Maßstab (nah = 1) */
type Ziel = { x: number; y: number; k: number; r: Rechteck };

const zufall = (a: number, b: number) => a + Math.random() * (b - a);
const wahl = <T>(liste: T[]): T => liste[Math.floor(Math.random() * liste.length)]!;

function zielVon(r: Rechteck): Ziel {
  return { x: r.x + r.w / 2, y: r.y + r.h / 2, k: Math.max(0.4, r.h / 416), r };
}
const GRUPPE: Ziel = zielVon({ x: 240, y: 520, w: 800, h: 300 });
const MITTE: Ziel = zielVon({ x: 440, y: 200, w: 400, h: 400 });
/** Abschusspunkt der Helden (unten Mitte, außerhalb des Bildes) */
const ABSCHUSS = { x: BREITE / 2, y: HOEHE + 30 };

const GOLD = ["#ffd75a", "#ffe9a0", "#f0b030"];
const FEUER = ["#ffd060", "#ff9a30", "#ff6020", "#ffe8a0"];
const EIS = ["#bff4ff", "#7fd8ff", "#e8fdff"];
const BLUT = ["#7a0b0b", "#5e0808", "#8e1410"];

/**
 * Bauhelfer für einen Effekt: Zeiten relativ zum Effektstart, Lebensdauer wird auf das Effekt-Ende gekappt.
 */
class Szene {
  constructor(
    private readonly fx: Effekte,
    readonly t0: number,
    readonly ende: number,
  ) {}

  bei(t: number, tun: () => void): void {
    this.fx.plaene.push({ zeit: this.t0 + t, tun });
  }

  schicht(t: number, dauer: number, zeichne: Schicht["zeichne"], oben = false): void {
    const start = this.t0 + t;
    this.fx.schichten.push({ start, dauer: Math.max(0.01, Math.min(dauer, this.ende - start)), oben, zeichne });
  }

  wolke(x: number, y: number, anzahl: number, w: Wolke): void {
    let n = this.fx.reduziert ? Math.ceil(anzahl * REDUZIERT_ANTEIL) : anzahl;
    if (w.blut) n = Math.min(n, BLUT_MAX);
    const rest = this.ende - this.fx.uhr;
    for (let i = 0; i < n && this.fx.partikel.length < MAX_PARTIKEL; i++) {
      const winkel = w.winkel ? zufall(w.winkel[0], w.winkel[1]) : zufall(0, Math.PI * 2);
      const tempo = zufall(w.tempo[0], w.tempo[1]);
      const groesse = zufall(w.groesse[0], w.groesse[1]);
      let leben = Math.min(zufall(w.leben[0], w.leben[1]), rest);
      if (w.blut) leben = Math.min(leben, BLUT_LEBEN_S);
      if (leben <= 0) return;
      const streu = w.streu ?? 0;
      this.fx.partikel.push({
        form: w.form,
        x: x + zufall(-streu, streu),
        y: y + zufall(-streu, streu),
        vx: Math.cos(winkel) * tempo,
        vy: Math.sin(winkel) * tempo,
        schwerkraft: w.schwerkraft ?? 0,
        reibung: w.reibung ?? 0,
        alter: 0,
        leben,
        groesse,
        groesseEnde: groesse * (w.wachsen ?? 1),
        farbe: wahl(w.farben),
        alpha: w.alpha ?? 1,
        drehung: zufall(0, Math.PI * 2),
        drehV: (w.drehV ?? 0) * zufall(-1, 1),
        additiv: w.additiv ?? false,
        boden: w.boden ?? Infinity,
        text: w.text ?? "",
        echt: w.blut ?? false,
      });
    }
  }

  wackeln(staerke: number, dauer: number, t = 0): void {
    if (this.fx.reduziert) return;
    this.bei(t, () => this.fx.wackle(staerke, Math.min(dauer, this.ende - this.fx.uhr)));
  }

  /** Bildschirm-Blitz (ganzes Bild) */
  blitz(farbe: string, alpha: number, dauer: number, t = 0): void {
    const a = this.fx.reduziert ? alpha * 0.5 : alpha;
    this.schicht(t, dauer, (ctx, p) => {
      ctx.globalAlpha = a * (1 - p) * (1 - p);
      ctx.fillStyle = farbe;
      ctx.fillRect(0, 0, BREITE, HOEHE);
    }, true);
  }

  /** Weiches Leuchten (radial) */
  glanz(x: number, y: number, radius: number, farbe: string, alpha: number, dauer: number, t = 0, wachsen = 1): void {
    this.schicht(t, dauer, (ctx, p) => {
      const r = radius * (1 + (wachsen - 1) * p);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, farbe);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = alpha * Math.sin(Math.PI * Math.min(1, p * 1.15 + 0.08));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
  }

  /** Geschoss/Kugel fliegt vom Abschuss zum Ziel; Spur aus Partikeln; `form` zeichnet am Ort */
  flug(z: Ziel, dauer: number, form: (ctx: CanvasRenderingContext2D, x: number, y: number, winkel: number, p: number) => void, spur?: Wolke, bogen = 0): void {
    const pos = (p: number) => ({
      x: ABSCHUSS.x + (z.x - ABSCHUSS.x) * p,
      y: ABSCHUSS.y + (z.y - ABSCHUSS.y) * p - Math.sin(Math.PI * p) * bogen,
    });
    this.schicht(0, dauer, (ctx, p) => {
      const a = pos(p);
      const b = pos(Math.min(1, p + 0.02));
      ctx.globalAlpha = 1;
      form(ctx, a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), p);
    });
    if (!spur) return;
    for (let t = 0; t < dauer; t += 0.03) {
      const p = t / dauer;
      this.bei(t, () => {
        const a = pos(p);
        this.wolke(a.x, a.y, 2, spur);
      });
    }
  }
}

// ── Formen der Geschosse ─────────────────────────────────────────────────

type FormZeichner = (ctx: CanvasRenderingContext2D, x: number, y: number, winkel: number, p: number) => void;

function gedreht(ctx: CanvasRenderingContext2D, x: number, y: number, winkel: number, skala: number, zeichne: () => void): void {
  ctx.setTransform(Math.cos(winkel) * skala, Math.sin(winkel) * skala, -Math.sin(winkel) * skala, Math.cos(winkel) * skala, x, y);
  zeichne();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** Geschosse werden zum Ziel hin kleiner (Tiefe) */
const flugSkala = (p: number) => 1.6 - p * 0.9;

const GESCHOSSE: Record<Geschoss, FormZeichner> = {
  pfeil: (ctx, x, y, w, p) =>
    gedreht(ctx, x, y, w, flugSkala(p), () => {
      ctx.fillStyle = "#8a6a40";
      ctx.fillRect(-34, -2, 52, 4);
      ctx.fillStyle = "#cfd4da";
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(16, -6);
      ctx.lineTo(16, 6);
      ctx.fill();
      ctx.fillStyle = "#e8e0d0";
      ctx.fillRect(-36, -7, 12, 5);
      ctx.fillRect(-36, 2, 12, 5);
    }),
  bolzen: (ctx, x, y, w, p) =>
    gedreht(ctx, x, y, w, flugSkala(p), () => {
      ctx.fillStyle = "#5a4630";
      ctx.fillRect(-22, -3, 34, 6);
      ctx.fillStyle = "#b8bec6";
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(10, -8);
      ctx.lineTo(10, 8);
      ctx.fill();
    }),
  stein: (ctx, x, y, _w, p) =>
    gedreht(ctx, x, y, p * 20, flugSkala(p), () => {
      ctx.fillStyle = "#8a847a";
      ctx.beginPath();
      ctx.moveTo(-8, -6);
      ctx.lineTo(6, -8);
      ctx.lineTo(9, 4);
      ctx.lineTo(-2, 9);
      ctx.lineTo(-9, 3);
      ctx.fill();
    }),
  dolch: (ctx, x, y, _w, p) =>
    gedreht(ctx, x, y, p * 26, flugSkala(p), () => {
      ctx.fillStyle = "#dfe4ea";
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(2, -5);
      ctx.lineTo(2, 5);
      ctx.fill();
      ctx.fillStyle = "#6a4a2a";
      ctx.fillRect(-14, -3, 14, 6);
      ctx.fillStyle = "#c8a040";
      ctx.fillRect(-2, -9, 4, 18);
    }),
  axt: (ctx, x, y, _w, p) =>
    gedreht(ctx, x, y, p * 22, flugSkala(p), () => {
      ctx.fillStyle = "#7a5634";
      ctx.fillRect(-24, -3, 44, 6);
      ctx.fillStyle = "#c4cad2";
      ctx.beginPath();
      ctx.moveTo(10, -3);
      ctx.quadraticCurveTo(30, -22, 22, -20);
      ctx.lineTo(22, 20);
      ctx.quadraticCurveTo(30, 22, 10, 3);
      ctx.fill();
    }),
};

function kugel(farbeInnen: string, farbeAussen: string, radius: number): FormZeichner {
  return (ctx, x, y, _w, p) => {
    const r = radius * flugSkala(p);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
    g.addColorStop(0, farbeInnen);
    g.addColorStop(0.45, farbeAussen);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  };
}

// ── Treffer & Tod je Art ─────────────────────────────────────────────────

/** Kleine Treffer-Partikel je Monster-Art; Blut sparsam (V37) */
const TREFFER_TEILE: Record<TodArt, (s: Szene, z: Ziel, krit: boolean) => void> = {
  blut: (s, z, krit) =>
    s.wolke(z.x, z.y - z.r.h * 0.1, krit ? 22 : 10, {
      form: "tropfen", farben: BLUT, tempo: [120 * z.k, 300 * z.k], winkel: [-Math.PI * 0.95, -Math.PI * 0.05],
      groesse: [2.5 * z.k, 5 * z.k], leben: [0.3, 0.55], schwerkraft: 900 * z.k, blut: true,
    }),
  knochen: (s, z, krit) =>
    s.wolke(z.x, z.y, krit ? 14 : 7, {
      form: "splitter", farben: ["#efe6cc", "#d8cca8"], tempo: [150 * z.k, 320 * z.k], groesse: [2 * z.k, 4 * z.k],
      leben: [0.35, 0.6], schwerkraft: 800 * z.k, drehV: 14,
    }),
  stein: (s, z, krit) => {
    s.wolke(z.x, z.y, krit ? 16 : 8, {
      form: "rauch", farben: ["#9a948a", "#7a756e"], tempo: [30 * z.k, 90 * z.k], groesse: [10 * z.k, 18 * z.k], wachsen: 2.2,
      leben: [0.4, 0.7], alpha: 0.5,
    });
    s.wolke(z.x, z.y, krit ? 8 : 3, {
      form: "brocken", farben: ["#8a847a", "#6a655e"], tempo: [150 * z.k, 280 * z.k], groesse: [4 * z.k, 7 * z.k],
      leben: [0.4, 0.6], schwerkraft: 900 * z.k, drehV: 10,
    });
  },
  schleim: (s, z, krit) =>
    s.wolke(z.x, z.y, krit ? 18 : 9, {
      form: "tropfen", farben: ["#7ee05a", "#4fb83a", "#a8f080"], tempo: [120 * z.k, 280 * z.k], winkel: [-Math.PI, 0],
      groesse: [3 * z.k, 6 * z.k], leben: [0.35, 0.6], schwerkraft: 800 * z.k,
    }),
  rauch: (s, z, krit) =>
    s.wolke(z.x, z.y, krit ? 22 : 11, {
      form: "funke", farben: ["#c070ff", "#ff9a40", "#ffd080"], tempo: [160 * z.k, 360 * z.k], groesse: [1.5, 3],
      leben: [0.25, 0.5], additiv: true, reibung: 2,
    }),
  kristall: (s, z, krit) =>
    s.wolke(z.x, z.y, krit ? 22 : 11, {
      form: "stern", farben: EIS, tempo: [80 * z.k, 260 * z.k], groesse: [3 * z.k, 7 * z.k], leben: [0.3, 0.6],
      additiv: true, reibung: 3,
    }),
};

/** Tod je Art: Partikel + Deckkraft-Verlauf des Monsters (Renderer blendet aus) */
export const TOD_EFFEKTE: Record<TodArt, (s: Szene, z: Ziel) => (p: number) => number> = {
  blut(s, z) {
    TREFFER_TEILE.blut(s, z, false);
    s.bei(0.45, () =>
      s.wolke(z.x, z.r.y + z.r.h, 10, {
        form: "rauch", farben: ["#6a625a", "#544c46"], tempo: [20 * z.k, 70 * z.k], winkel: [-Math.PI, 0],
        groesse: [8 * z.k, 14 * z.k], wachsen: 2.5, leben: [0.4, 0.55], alpha: 0.45, streu: z.r.w * 0.3,
      }),
    );
    // sackt zusammen & verblasst
    return (p) => 1 - Math.min(1, p / 0.85) ** 1.5;
  },
  knochen(s, z) {
    s.glanz(z.x, z.y, z.r.h * 0.6, "rgba(220,230,255,0.9)", 0.5, 0.35);
    s.wolke(z.x, z.y, 30, {
      form: "splitter", farben: ["#efe6cc", "#d8cca8", "#bfb391"], tempo: [120 * z.k, 380 * z.k], winkel: [-Math.PI, 0.2],
      groesse: [3 * z.k, 6 * z.k], leben: [0.8, 1.1], schwerkraft: 900 * z.k, drehV: 16, streu: z.r.w * 0.25,
      boden: z.r.y + z.r.h,
    });
    return (p) => (p < 0.08 ? 1 - p / 0.08 : 0);
  },
  stein(s, z) {
    s.wackeln(8, 0.35);
    s.wolke(z.x, z.y, 20, {
      form: "brocken", farben: ["#8a847a", "#6a655e", "#a39d92"], tempo: [100 * z.k, 340 * z.k], winkel: [-Math.PI, 0],
      groesse: [6 * z.k, 13 * z.k], leben: [0.8, 1.1], schwerkraft: 1000 * z.k, drehV: 8, streu: z.r.w * 0.3,
      boden: z.r.y + z.r.h,
    });
    s.wolke(z.x, z.y + z.r.h * 0.2, 22, {
      form: "rauch", farben: ["#9a948a", "#7a756e", "#b0a99c"], tempo: [30 * z.k, 120 * z.k], groesse: [14 * z.k, 26 * z.k],
      wachsen: 2.4, leben: [0.7, 1.1], alpha: 0.5, streu: z.r.w * 0.3, reibung: 1.5,
    });
    return (p) => (p < 0.1 ? 1 - p / 0.1 : 0);
  },
  schleim(s, z) {
    s.wolke(z.x, z.y + z.r.h * 0.2, 32, {
      form: "tropfen", farben: ["#7ee05a", "#4fb83a", "#a8f080", "#3a9a2a"], tempo: [150 * z.k, 420 * z.k],
      winkel: [-Math.PI, 0], groesse: [4 * z.k, 9 * z.k], leben: [0.6, 1.0], schwerkraft: 900 * z.k,
      streu: z.r.w * 0.2, boden: z.r.y + z.r.h,
    });
    s.wolke(z.x, z.y + z.r.h * 0.2, 6, {
      form: "ring", farben: ["#b8ff98"], tempo: [10, 40], groesse: [10 * z.k, 20 * z.k], wachsen: 3, leben: [0.3, 0.5],
      streu: z.r.w * 0.3, alpha: 0.8,
    });
    return (p) => (p < 0.06 ? 1 - p / 0.06 : 0);
  },
  rauch(s, z) {
    s.wolke(z.x, z.y, 26, {
      form: "rauch", farben: ["#3a2850", "#4e3466", "#2a1c3a"], tempo: [20 * z.k, 90 * z.k], winkel: [-Math.PI, 0],
      groesse: [18 * z.k, 34 * z.k], wachsen: 2.6, leben: [0.9, 1.3], alpha: 0.6, streu: z.r.w * 0.35, schwerkraft: -60,
    });
    s.wolke(z.x, z.y, 34, {
      form: "funke", farben: ["#c070ff", "#ff9a40", "#ffd080", "#e0a0ff"], tempo: [120 * z.k, 380 * z.k],
      groesse: [1.5, 3.5], leben: [0.5, 1.0], additiv: true, reibung: 1.5, schwerkraft: -120, streu: z.r.w * 0.3,
    });
    s.glanz(z.x, z.y, z.r.h * 0.7, "rgba(190,110,255,0.9)", 0.6, 0.8);
    return (p) => Math.max(0, 1 - p / 0.45);
  },
  kristall(s, z) {
    s.glanz(z.x, z.y, z.r.h * 0.8, "rgba(170,240,255,1)", 0.8, 0.5);
    s.wolke(z.x, z.y, 28, {
      form: "splitter", farben: EIS, tempo: [160 * z.k, 460 * z.k], groesse: [4 * z.k, 9 * z.k], leben: [0.6, 1.0],
      schwerkraft: 700 * z.k, drehV: 18, additiv: true, streu: z.r.w * 0.25, boden: z.r.y + z.r.h,
    });
    s.wolke(z.x, z.y, 24, {
      form: "stern", farben: ["#ffffff", ...EIS], tempo: [20 * z.k, 160 * z.k], groesse: [4 * z.k, 9 * z.k],
      leben: [0.6, 1.1], additiv: true, reibung: 2, streu: z.r.w * 0.4,
    });
    return (p) => (p < 0.05 ? 1 - p / 0.05 : 0);
  },
};

// ── Zauber ───────────────────────────────────────────────────────────────

type ZauberUmsetzung = { dauer: number; ohneZiel: "gruppe" | "mitte"; los(s: Szene, z: Ziel): void };

function aufsteigend(s: Szene, z: Ziel, n: number, farben: string[], breite: number): void {
  s.wolke(z.x, z.r.y + z.r.h, n, {
    form: "stern", farben, tempo: [60, 180], winkel: [-Math.PI * 0.6, -Math.PI * 0.4], groesse: [3, 7], leben: [0.6, 1.1],
    additiv: true, streu: breite, schwerkraft: -60,
  });
}

function explosion(s: Szene, z: Ziel, farben: string[], n: number, krach: number): void {
  s.glanz(z.x, z.y, z.r.h * 0.9, "rgba(255,200,120,1)", 0.9, 0.5, 0, 1.5);
  s.wolke(z.x, z.y, 6, { form: "ring", farben: [farben[0]!], tempo: [0, 10], groesse: [20 * z.k, 30 * z.k], wachsen: 6, leben: [0.35, 0.45], alpha: 0.9 });
  s.wolke(z.x, z.y, n, {
    form: "kreis", farben, tempo: [80 * z.k, 420 * z.k], groesse: [6 * z.k, 14 * z.k], wachsen: 0.2, leben: [0.4, 0.8],
    additiv: true, reibung: 2.5,
  });
  s.wackeln(krach, 0.35);
}

export const ZAUBER_EFFEKTE: Record<ZauberEffekt, ZauberUmsetzung> = {
  funken: {
    dauer: 0.9, ohneZiel: "mitte",
    los(s, z) {
      s.flug(z, 0.35, kugel("#fff4c0", "rgba(255,170,40,0.8)", 10), { form: "funke", farben: FEUER, tempo: [30, 120], groesse: [1.5, 2.5], leben: [0.2, 0.35], additiv: true });
      s.bei(0.35, () => {
        s.glanz(z.x, z.y, z.r.h * 0.5, "rgba(255,200,90,1)", 0.7, 0.4);
        s.wolke(z.x, z.y, 40, { form: "funke", farben: FEUER, tempo: [150 * z.k, 480 * z.k], groesse: [1.5, 3], leben: [0.25, 0.5], additiv: true, reibung: 2, schwerkraft: 300 });
      });
    },
  },
  licht: {
    dauer: 1.3, ohneZiel: "mitte",
    los(s, z) {
      s.glanz(z.x, z.y, 300, "rgba(255,240,190,1)", 0.7, 1.3, 0, 1.8);
      s.blitz("#fff6d8", 0.35, 0.6, 0.15);
      s.wolke(z.x, z.y, 40, { form: "stern", farben: ["#fff8e0", ...GOLD], tempo: [20, 140], groesse: [2, 5], leben: [0.7, 1.2], additiv: true, streu: 200, schwerkraft: -40 });
    },
  },
  schlaf: {
    dauer: 1.4, ohneZiel: "mitte",
    los(s, z) {
      s.glanz(z.x, z.y, z.r.h * 0.7, "rgba(150,120,255,1)", 0.5, 1.3);
      for (let t = 0; t < 1.0; t += 0.2) {
        s.bei(t, () => s.wolke(z.x, z.y, 6, { form: "kreis", farben: ["#b8a8ff", "#d8ccff", "#9a88f0"], tempo: [20, 60], winkel: [-Math.PI * 0.75, -Math.PI * 0.25], groesse: [4 * z.k, 9 * z.k], wachsen: 1.6, leben: [0.6, 0.9], alpha: 0.7, streu: z.r.w * 0.4, additiv: true }));
      }
      s.wolke(z.x, z.y - z.r.h * 0.4, 14, { form: "stern", farben: ["#e8e0ff", "#ffffff"], tempo: [10, 50], groesse: [3, 6], leben: [0.8, 1.3], additiv: true, streu: z.r.w * 0.5 });
    },
  },
  schild: {
    dauer: 1.3, ohneZiel: "gruppe",
    los(s, z) {
      s.schicht(0, 1.3, (ctx, p) => {
        ctx.globalCompositeOperation = "lighter";
        const r = z.r.w * 0.55;
        for (let i = 0; i < 3; i++) {
          ctx.globalAlpha = 0.5 * Math.sin(Math.PI * p) * (1 - i * 0.25);
          ctx.strokeStyle = i === 0 ? "#bfe8ff" : "#5aa8ff";
          ctx.lineWidth = 8 - i * 2;
          ctx.beginPath();
          ctx.ellipse(z.x, z.r.y + z.r.h, r + i * 18 + p * 30, z.r.h * (0.9 + i * 0.08), 0, Math.PI, Math.PI * 2);
          ctx.stroke();
        }
      });
      s.wolke(z.x, z.y, 30, { form: "stern", farben: ["#bfe8ff", "#7fc0ff"], tempo: [20, 80], groesse: [2, 5], leben: [0.6, 1.2], additiv: true, streu: z.r.w * 0.45 });
    },
  },
  oeffnen: {
    dauer: 1.1, ohneZiel: "mitte",
    los(s, z) {
      s.glanz(z.x, z.y, 180, "rgba(255,220,120,1)", 0.6, 1.0);
      for (const t of [0, 0.2, 0.4]) s.bei(t, () => s.wolke(z.x, z.y, 1, { form: "ring", farben: ["#ffe08a"], tempo: [0, 1], groesse: [20, 30], wachsen: 8, leben: [0.6, 0.6], alpha: 0.9 }));
      s.wolke(z.x, z.y, 36, { form: "stern", farben: GOLD, tempo: [60, 260], groesse: [2, 5], leben: [0.5, 1.0], additiv: true, reibung: 1.5 });
    },
  },
  eis: {
    dauer: 1.0, ohneZiel: "mitte",
    los(s, z) {
      s.flug(z, 0.35, kugel("#ffffff", "rgba(120,220,255,0.85)", 9), { form: "stern", farben: EIS, tempo: [10, 60], groesse: [2, 4], leben: [0.2, 0.35], additiv: true });
      s.bei(0.35, () => {
        s.glanz(z.x, z.y, z.r.h * 0.7, "rgba(170,235,255,1)", 0.8, 0.5);
        s.wolke(z.x, z.y, 34, { form: "splitter", farben: EIS, tempo: [120 * z.k, 380 * z.k], groesse: [3 * z.k, 7 * z.k], leben: [0.4, 0.6], additiv: true, drehV: 12, reibung: 2 });
        s.wolke(z.x, z.y, 20, { form: "rauch", farben: ["#dff8ff", "#a8e4ff"], tempo: [10, 60], groesse: [12 * z.k, 20 * z.k], wachsen: 2, leben: [0.4, 0.6], alpha: 0.35, streu: z.r.w * 0.3 });
      });
    },
  },
  blitz: {
    dauer: 0.9, ohneZiel: "mitte",
    los(s, z) {
      const punkte: [number, number][] = [];
      const schritte = 9;
      for (let i = 0; i <= schritte; i++) {
        const p = i / schritte;
        const versatz = i === 0 || i === schritte ? 0 : zufall(-40, 40);
        punkte.push([z.x + versatz + (1 - p) * 60, -20 + (z.y + 20) * p]);
      }
      s.schicht(0, 0.45, (ctx, p) => {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = (1 - p) * (p < 0.3 && Math.floor(p * 30) % 2 ? 0.4 : 1);
        for (const [breite, farbe] of [[16, "rgba(120,160,255,0.35)"], [7, "rgba(180,210,255,0.8)"], [2.5, "#ffffff"]] as const) {
          ctx.beginPath();
          ctx.moveTo(...punkte[0]!);
          for (const pt of punkte.slice(1)) ctx.lineTo(...pt);
          ctx.lineWidth = breite;
          ctx.lineJoin = "round";
          ctx.strokeStyle = farbe;
          ctx.stroke();
        }
      }, true);
      s.blitz("#dfe8ff", 0.6, 0.35);
      s.wackeln(9, 0.3);
      s.wolke(z.x, z.y, 40, { form: "funke", farben: ["#ffffff", "#bcd4ff", "#8ab0ff"], tempo: [150 * z.k, 450 * z.k], groesse: [1.5, 3], leben: [0.2, 0.45], additiv: true, reibung: 2 });
    },
  },
  feuerball: {
    dauer: 1.3, ohneZiel: "mitte",
    los(s, z) {
      s.flug(z, 0.45, kugel("#fff0b0", "rgba(255,110,20,0.9)", 18), { form: "kreis", farben: FEUER, tempo: [10, 60], groesse: [5, 10], wachsen: 0.2, leben: [0.2, 0.35], additiv: true }, 40);
      s.bei(0.45, () => {
        s.blitz("#ffb060", 0.5, 0.4);
        explosion(s, z, FEUER, 70, 12);
        s.wolke(z.x, z.y, 14, { form: "rauch", farben: ["#3a302a", "#4a3e34"], tempo: [20, 90], winkel: [-Math.PI, 0], groesse: [16 * z.k, 28 * z.k], wachsen: 2.2, leben: [0.6, 0.85], alpha: 0.5, schwerkraft: -60, streu: 20 });
      });
    },
  },
  heimweg: {
    dauer: 1.4, ohneZiel: "mitte",
    los(s, z) {
      s.schicht(0, 1.3, (ctx, p) => {
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 48; i++) {
          const w = i * 0.55 + p * 14;
          const r = (1 - p) * 320 * (0.3 + (i % 8) / 10);
          ctx.globalAlpha = Math.sin(Math.PI * p) * 0.9;
          ctx.fillStyle = i % 3 ? "#9ad8ff" : "#ffffff";
          ctx.beginPath();
          ctx.arc(z.x + Math.cos(w) * r, z.y + Math.sin(w) * r * 0.6, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      s.glanz(z.x, z.y, 260, "rgba(160,220,255,1)", 0.7, 1.4, 0, 1.6);
      s.blitz("#ffffff", 0.8, 0.5, 1.0);
    },
  },
  heilung: {
    dauer: 1.3, ohneZiel: "gruppe",
    los(s, z) {
      s.glanz(z.x, z.r.y + z.r.h, z.r.w * 0.6, "rgba(140,255,160,1)", 0.5, 1.2);
      for (const t of [0, 0.25, 0.5]) s.bei(t, () => aufsteigend(s, z, 16, ["#b8ffb0", "#ffe9a0", "#ffffff"], z.r.w * 0.45));
    },
  },
  segen: {
    dauer: 1.3, ohneZiel: "gruppe",
    los(s, z) {
      s.schicht(0, 1.2, (ctx, p) => {
        ctx.globalCompositeOperation = "lighter";
        for (let i = -3; i <= 3; i++) {
          const g = ctx.createLinearGradient(0, 0, 0, z.r.y + z.r.h);
          g.addColorStop(0, "rgba(255,225,140,0.5)");
          g.addColorStop(1, "rgba(255,225,140,0)");
          ctx.globalAlpha = Math.sin(Math.PI * p) * 0.8;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(z.x + i * 30 - 10, 0);
          ctx.lineTo(z.x + i * 30 + 10, 0);
          ctx.lineTo(z.x + i * 140 + 40, z.r.y + z.r.h);
          ctx.lineTo(z.x + i * 140 - 40, z.r.y + z.r.h);
          ctx.fill();
        }
      });
      s.wolke(z.x, 0, 40, { form: "stern", farben: GOLD, tempo: [80, 220], winkel: [Math.PI * 0.3, Math.PI * 0.7], groesse: [2, 5], leben: [0.8, 1.2], additiv: true, streu: 300 });
    },
  },
  entgiften: {
    dauer: 1.2, ohneZiel: "gruppe",
    los(s, z) {
      for (const t of [0, 0.2, 0.4]) {
        s.bei(t, () => s.wolke(z.x, z.r.y + z.r.h, 12, { form: "ring", farben: ["#9aff7a", "#d8ffcc", "#ffffff"], tempo: [60, 160], winkel: [-Math.PI * 0.6, -Math.PI * 0.4], groesse: [4, 9], wachsen: 1.5, leben: [0.5, 0.8], streu: z.r.w * 0.45 }));
      }
      s.glanz(z.x, z.y, z.r.w * 0.5, "rgba(170,255,170,1)", 0.4, 1.1);
    },
  },
  aufwecken: {
    dauer: 1.0, ohneZiel: "gruppe",
    los(s, z) {
      for (const t of [0, 0.15]) s.bei(t, () => s.wolke(z.x, z.y, 1, { form: "ring", farben: ["#fff2a0"], tempo: [0, 1], groesse: [30, 40], wachsen: 9, leben: [0.6, 0.6], alpha: 0.9 }));
      s.wolke(z.x, z.y, 30, { form: "stern", farben: ["#ffffff", ...GOLD], tempo: [100, 300], groesse: [3, 6], leben: [0.4, 0.8], additiv: true, reibung: 2 });
      s.blitz("#fff8d0", 0.3, 0.3);
    },
  },
  sonnenstrahl: {
    dauer: 1.3, ohneZiel: "mitte",
    los(s, z) {
      s.schicht(0, 1.1, (ctx, p) => {
        const breite = z.r.w * (0.5 + 0.4 * Math.sin(Math.PI * p));
        const g = ctx.createLinearGradient(z.x - breite, 0, z.x + breite, 0);
        g.addColorStop(0, "rgba(255,220,120,0)");
        g.addColorStop(0.5, "rgba(255,245,200,0.95)");
        g.addColorStop(1, "rgba(255,220,120,0)");
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, p * 1.3));
        ctx.fillStyle = g;
        ctx.fillRect(z.x - breite, 0, breite * 2, z.r.y + z.r.h);
      });
      s.blitz("#fff4c8", 0.45, 0.5, 0.15);
      s.bei(0.2, () => s.wolke(z.x, z.y, 40, { form: "funke", farben: GOLD, tempo: [150 * z.k, 420 * z.k], groesse: [1.5, 3], leben: [0.3, 0.6], additiv: true, reibung: 2 }));
    },
  },
  erwecken: {
    dauer: 1.4, ohneZiel: "gruppe",
    los(s, z) {
      s.schicht(0, 1.4, (ctx, p) => {
        const breite = 90 + 60 * Math.sin(Math.PI * p);
        const g = ctx.createLinearGradient(z.x - breite, 0, z.x + breite, 0);
        g.addColorStop(0, "rgba(255,230,150,0)");
        g.addColorStop(0.5, "rgba(255,250,220,1)");
        g.addColorStop(1, "rgba(255,230,150,0)");
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.sin(Math.PI * p);
        ctx.fillStyle = g;
        const hoch = HOEHE * Math.min(1, p * 2.5);
        ctx.fillRect(z.x - breite, HOEHE - hoch, breite * 2, hoch);
      });
      for (const t of [0, 0.3, 0.6]) s.bei(t, () => aufsteigend(s, z, 18, ["#ffffff", ...GOLD], 120));
      s.blitz("#fffbe8", 0.6, 0.6, 0.7);
    },
  },
};

// ── Effekte ──────────────────────────────────────────────────────────────

/**
 * Partikel-Effekte auf einem Overlay-Canvas (gleiche Koordinaten wie Renderer). Nur Darstellung (V37).
 * Jede Methode löst `Promise` auf, wenn der Effekt fertig oder übersprungen ist. Spielt passende Geräusche über `ton`.
 */
export class Effekte {
  modus: "voll" | "reduziert" = "voll";
  /** Faktor auf die Effekt-Dauer (Kampftempo): 1 normal, 0,5 doppelt so schnell, 0,25 viermal so schnell */
  tempo = 1;
  /** @internal Effekt-Uhr in s (läuft in Zeitlupe langsamer) */
  uhr = 0;
  /** @internal */
  partikel: Partikel[] = [];
  /** @internal */
  schichten: Schicht[] = [];
  /** @internal */
  plaene: Plan[] = [];
  private auftraege: Auftrag[] = [];
  private readonly ctx: CanvasRenderingContext2D;
  private bild = 0;
  private letzteZeit: number | null = null;
  private zeitlupeBis = 0;
  private echtZeit = 0;
  private wackelnBis = 0;
  private wackelnDauer = 0;
  private wackelnStaerke = 0;
  private zerstoert = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    canvas.width = BREITE;
    canvas.height = HOEHE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
    this.ctx = ctx;
  }

  /** reduziert: Einstellung oder `prefers-reduced-motion` */
  get reduziert(): boolean {
    return this.modus === "reduziert" || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  }
  /** läuft gerade ein Effekt? */
  get laeuft(): boolean {
    return this.auftraege.length > 0 || this.partikel.length > 0;
  }
  get partikelAnzahl(): number {
    return this.partikel.length;
  }

  treffer(ziel: Rechteck, art: TodArt, schaden: number, krit: boolean): Promise<void> {
    ton.spiele(krit ? "krit" : "treffer");
    const z = zielVon(ziel);
    return this.starte(krit ? 1.0 : 0.75, (s) => {
      if (krit && !this.reduziert) this.zeitlupeBis = this.echtZeit + 0.28;
      s.glanz(z.x, z.y, z.r.h * 0.55, "rgba(255,60,40,1)", 0.45, 0.25);
      if (krit) {
        s.blitz("#ffffff", 0.55, 0.25);
        s.glanz(z.x, z.y, z.r.h * 0.9, "rgba(255,240,200,1)", 0.8, 0.4);
        s.wolke(z.x, z.y, 30, { form: "funke", farben: ["#ffffff", "#ffe9a0", "#ffd060"], tempo: [200 * z.k, 520 * z.k], groesse: [2, 3.5], leben: [0.25, 0.5], additiv: true, reibung: 2 });
      }
      TREFFER_TEILE[art](s, z, krit);
      s.wolke(z.x, z.r.y + z.r.h * 0.15, 1, {
        form: "text", text: String(schaden), farben: [krit ? "#ffd75a" : "#ffffff"], tempo: [110, 110],
        winkel: [-Math.PI / 2, -Math.PI / 2], groesse: [krit ? 64 : 46, krit ? 64 : 46], leben: [0.7, 0.7], reibung: 1.2,
      });
      s.wackeln(krit ? 10 : 4, krit ? 0.3 : 0.15);
    });
  }

  daneben(ziel: Rechteck): Promise<void> {
    ton.spiele("daneben");
    const z = zielVon(ziel);
    return this.starte(0.5, (s) => {
      const seite = Math.random() < 0.5 ? -1 : 1;
      s.schicht(0, 0.3, (ctx, p) => {
        const x = z.x + seite * z.r.w * (0.3 + p * 0.8);
        ctx.globalAlpha = 0.6 * (1 - p);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - seite * 50, z.y + 10);
        ctx.lineTo(x, z.y - 10);
        ctx.stroke();
      });
      s.wolke(z.x + seite * z.r.w * 0.6, z.r.y + z.r.h, 6, {
        form: "rauch", farben: ["#8a847a"], tempo: [10, 40], winkel: [-Math.PI, 0], groesse: [6 * z.k, 10 * z.k], wachsen: 2,
        leben: [0.3, 0.45], alpha: 0.4,
      });
    });
  }

  /** `verlauf(deckkraft)` je Bild → Kampf zeichnet das Monster mit dieser Deckkraft (sackt zusammen & verblasst) */
  tod(ziel: Rechteck, art: TodArt, verlauf?: (deckkraft: number) => void): Promise<void> {
    ton.spiele(`tod-${art}`);
    const z = zielVon(ziel);
    let kurve: (p: number) => number = () => 0;
    return this.starte(art === "blut" ? 1.0 : 1.2, (s) => {
      kurve = TOD_EFFEKTE[art](s, z);
    }, verlauf && ((p) => verlauf(Math.max(0, Math.min(1, kurve(p))))));
  }

  schuss(geschoss: Geschoss, ziel: Rechteck): Promise<void> {
    ton.spiele("schuss");
    const z = zielVon(ziel);
    return this.starte(0.4, (s) => {
      s.flug(z, 0.35, GESCHOSSE[geschoss], undefined, geschoss === "stein" || geschoss === "axt" ? 50 : 15);
      s.bei(0.34, () => s.wolke(z.x, z.y, 6, { form: "funke", farben: ["#ffffff", "#ffe9a0"], tempo: [80, 200], groesse: [1.5, 2.5], leben: [0.05, 0.06], additiv: true }));
    });
  }

  zauber(effekt: ZauberEffekt, ziel?: Rechteck): Promise<void> {
    ton.spiele(`zauber-${effekt}`);
    const u = ZAUBER_EFFEKTE[effekt];
    const z = ziel ? zielVon(ziel) : u.ohneZiel === "gruppe" ? GRUPPE : MITTE;
    return this.starte(u.dauer, (s) => u.los(s, z));
  }

  /** Monster trifft Helden: rotes Aufblitzen am Rand + Wackeln */
  heldGetroffen(schaden: number): Promise<void> {
    ton.spiele("hieb");
    const staerke = Math.min(1, 0.35 + schaden / 30);
    return this.starte(0.5, (s) => {
      s.schicht(0, 0.5, (ctx, p) => {
        const g = ctx.createRadialGradient(BREITE / 2, HOEHE / 2, HOEHE * 0.35, BREITE / 2, HOEHE / 2, BREITE * 0.62);
        g.addColorStop(0, "rgba(200,0,0,0)");
        g.addColorStop(1, "rgba(200,0,0,1)");
        ctx.globalAlpha = staerke * (1 - p);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, BREITE, HOEHE);
      }, true);
      s.wackeln(5 + staerke * 8, 0.25);
    });
  }

  beute(): Promise<void> {
    ton.spiele("muenzen");
    const x = BREITE / 2;
    const y = HOEHE * 0.6;
    return this.starte(1.3, (s) => {
      s.glanz(x, y, 220, "rgba(255,220,120,1)", 0.5, 1.2);
      s.wolke(x, y, 26, {
        form: "muenze", farben: GOLD, tempo: [260, 520], winkel: [-Math.PI * 0.85, -Math.PI * 0.15], groesse: [9, 13],
        leben: [1.0, 1.25], schwerkraft: 900, drehV: 12, boden: HOEHE - 40,
      });
      s.wolke(x, y, 10, {
        form: "edelstein", farben: ["#ff4a6a", "#4ad0ff", "#5aff8a", "#c070ff"], tempo: [220, 460],
        winkel: [-Math.PI * 0.8, -Math.PI * 0.2], groesse: [9, 13], leben: [1.0, 1.25], schwerkraft: 900, boden: HOEHE - 40,
      });
      for (const t of [0.2, 0.5, 0.8]) s.bei(t, () => s.wolke(x, y - 80, 10, { form: "stern", farben: ["#ffffff", ...GOLD], tempo: [10, 50], groesse: [4, 8], leben: [0.3, 0.45], additiv: true, streu: 220 }));
    });
  }

  endgegner(ziel: Rechteck): Promise<void> {
    ton.spiele("endgegner");
    const z = zielVon(ziel);
    return this.starte(MAX_DAUER_ENDGEGNER_S - 0.1, (s) => {
      s.blitz("#ffffff", 1, 0.9);
      s.wackeln(18, 1.2);
      TOD_EFFEKTE.rauch(s, z);
      // Sonnenkristall leuchtet auf
      s.schicht(0.6, 2.4, (ctx, p) => {
        const hell = Math.sin(Math.PI * Math.min(1, p * 1.25));
        const groesse = 40 + 30 * Math.min(1, p * 3);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = hell * 0.7;
        ctx.save();
        ctx.translate(z.x, z.y);
        ctx.rotate(p * 1.5);
        for (let i = 0; i < 12; i++) {
          ctx.rotate(Math.PI / 6);
          const g = ctx.createLinearGradient(0, 0, 0, -420);
          g.addColorStop(0, "rgba(255,230,140,0.9)");
          g.addColorStop(1, "rgba(255,230,140,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.lineTo(14, 0);
          ctx.lineTo(0, -420);
          ctx.fill();
        }
        ctx.restore();
        ctx.globalAlpha = hell;
        const g = ctx.createRadialGradient(z.x, z.y, 0, z.x, z.y, groesse * 3);
        g.addColorStop(0, "rgba(255,250,220,1)");
        g.addColorStop(1, "rgba(255,200,80,0)");
        ctx.fillStyle = g;
        ctx.fillRect(z.x - groesse * 3, z.y - groesse * 3, groesse * 6, groesse * 6);
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "#ffe58a";
        ctx.strokeStyle = "#fff8d8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(z.x, z.y - groesse);
        ctx.lineTo(z.x + groesse * 0.55, z.y - groesse * 0.2);
        ctx.lineTo(z.x, z.y + groesse);
        ctx.lineTo(z.x - groesse * 0.55, z.y - groesse * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      for (const t of [0.7, 1.1, 1.5, 1.9]) s.bei(t, () => s.wolke(z.x, z.y, 22, { form: "stern", farben: ["#ffffff", ...GOLD], tempo: [60, 300], groesse: [3, 7], leben: [0.6, 1.0], additiv: true, reibung: 1 }));
      s.blitz("#fff2c0", 0.6, 0.8, 0.6);
    }, undefined, MAX_DAUER_ENDGEGNER_S);
  }

  /** laufende Effekte sofort beenden (Antippen) */
  ueberspringen(): void {
    const offen = this.auftraege;
    this.auftraege = [];
    this.partikel = [];
    this.schichten = [];
    this.plaene = [];
    this.zeitlupeBis = 0;
    this.wackelnBis = 0;
    this.setzeVersatz(0, 0);
    cancelAnimationFrame(this.bild);
    this.bild = 0;
    this.letzteZeit = null;
    this.ctx.clearRect(0, 0, BREITE, HOEHE);
    for (const a of offen) {
      a.verlauf?.(1);
      a.fertig();
    }
  }

  zerstoere(): void {
    this.zerstoert = true;
    this.ueberspringen();
  }

  /** @internal */
  wackle(staerke: number, dauer: number): void {
    if (dauer <= 0) return;
    this.wackelnStaerke = Math.max(staerke, this.wackelnBis > this.uhr ? this.wackelnStaerke : 0);
    this.wackelnDauer = dauer;
    this.wackelnBis = this.uhr + dauer;
  }

  private starte(dauer: number, aufbau: (s: Szene) => void, verlauf?: (p: number) => void, grenze = MAX_DAUER_S): Promise<void> {
    if (this.zerstoert) return Promise.resolve();
    const ende = this.uhr + Math.min(dauer, grenze);
    const szene = new Szene(this, this.uhr, ende);
    return new Promise<void>((fertig) => {
      this.auftraege.push({ start: this.uhr, ende, fertig, verlauf });
      aufbau(szene);
      if (!this.bild) this.bild = requestAnimationFrame((t) => this.schritt(t));
    });
  }

  /** Ein Bild: Uhr weiter, Pläne ausführen, Partikel bewegen, zeichnen, fertige Aufträge auflösen. */
  schritt(zeit: number): void {
    this.bild = 0;
    // Kampftempo: alles (inkl. Zeitlupe, Wackeln, Blut-Echtzeit) läuft mit 1/tempo
    const dtEcht = this.letzteZeit === null ? 0 : Math.min(0.05, (zeit - this.letzteZeit) / 1000) / this.tempo;
    this.letzteZeit = zeit;
    this.echtZeit += dtEcht;
    const dt = dtEcht * (this.echtZeit < this.zeitlupeBis ? 0.3 : 1);
    this.uhr += dt;

    const faellig = this.plaene.filter((p) => p.zeit <= this.uhr);
    this.plaene = this.plaene.filter((p) => p.zeit > this.uhr);
    for (const p of faellig) p.tun();

    this.partikel = this.partikel.filter((p) => {
      p.alter += p.echt ? dtEcht : dt;
      if (p.alter >= p.leben) return false;
      p.vy += p.schwerkraft * dt;
      const bremse = Math.max(0, 1 - p.reibung * dt);
      p.vx *= bremse;
      p.vy *= bremse;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.drehung += p.drehV * dt;
      if (p.y > p.boden) {
        p.y = p.boden;
        p.vy *= -0.3;
        p.vx *= 0.5;
        p.drehV *= 0.5;
      }
      return true;
    });
    this.schichten = this.schichten.filter((s) => this.uhr < s.start + s.dauer);

    this.zeichne();

    if (this.wackelnBis > this.uhr) {
      const rest = (this.wackelnBis - this.uhr) / this.wackelnDauer;
      const st = this.wackelnStaerke * rest;
      this.setzeVersatz(zufall(-st, st), zufall(-st, st));
    } else this.setzeVersatz(0, 0);

    const fertig = this.auftraege.filter((a) => a.ende <= this.uhr);
    this.auftraege = this.auftraege.filter((a) => a.ende > this.uhr);
    for (const a of this.auftraege) a.verlauf?.((this.uhr - a.start) / (a.ende - a.start));
    for (const a of fertig) {
      a.verlauf?.(1);
      a.fertig();
    }

    if (this.auftraege.length || this.partikel.length || this.schichten.length || this.plaene.length) {
      this.bild = requestAnimationFrame((t) => this.schritt(t));
    } else {
      this.letzteZeit = null;
      this.setzeVersatz(0, 0);
      this.ctx.clearRect(0, 0, BREITE, HOEHE);
    }
  }

  private setzeVersatz(x: number, y: number): void {
    const el = this.canvas.parentElement;
    if (el) el.style.transform = x || y ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` : "";
  }

  private zeichne(): void {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, BREITE, HOEHE);
    this.zeichneSchichten(false);
    for (const p of this.partikel) this.zeichnePartikel(p);
    this.zeichneSchichten(true);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  private zeichneSchichten(oben: boolean): void {
    const ctx = this.ctx;
    for (const s of this.schichten) {
      if (s.oben !== oben || this.uhr < s.start) continue;
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      s.zeichne(ctx, Math.min(1, (this.uhr - s.start) / s.dauer));
    }
  }

  private zeichnePartikel(p: Partikel): void {
    const ctx = this.ctx;
    const q = p.alter / p.leben;
    const g = p.groesse + (p.groesseEnde - p.groesse) * q;
    ctx.globalCompositeOperation = p.additiv ? "lighter" : "source-over";
    // schnell einblenden, gegen Ende ausblenden
    ctx.globalAlpha = p.alpha * Math.min(1, q * 12) * (q > 0.6 ? (1 - q) / 0.4 : 1);
    ctx.fillStyle = p.farbe;
    ctx.strokeStyle = p.farbe;
    switch (p.form) {
      case "kreis":
      case "rauch":
        ctx.beginPath();
        ctx.arc(p.x, p.y, g, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "tropfen": {
        const w = Math.atan2(p.vy, p.vx);
        const lang = 1 + Math.min(1.5, Math.hypot(p.vx, p.vy) / 300);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, g * lang, g, w, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "funke":
        ctx.lineWidth = g;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        ctx.stroke();
        break;
      case "splitter":
        gedreht(ctx, p.x, p.y, p.drehung, 1, () => ctx.fillRect(-g * 1.8, -g * 0.45, g * 3.6, g * 0.9));
        break;
      case "brocken":
        gedreht(ctx, p.x, p.y, p.drehung, g, () => {
          ctx.beginPath();
          ctx.moveTo(-1, -0.7);
          ctx.lineTo(0.6, -1);
          ctx.lineTo(1, 0.3);
          ctx.lineTo(0.1, 1);
          ctx.lineTo(-0.9, 0.5);
          ctx.fill();
        });
        break;
      case "stern":
        gedreht(ctx, p.x, p.y, p.drehung, g * (0.7 + 0.3 * Math.sin(p.alter * 20)), () => {
          ctx.beginPath();
          ctx.moveTo(0, -1.6);
          ctx.lineTo(0.3, -0.3);
          ctx.lineTo(1.6, 0);
          ctx.lineTo(0.3, 0.3);
          ctx.lineTo(0, 1.6);
          ctx.lineTo(-0.3, 0.3);
          ctx.lineTo(-1.6, 0);
          ctx.lineTo(-0.3, -0.3);
          ctx.fill();
        });
        break;
      case "muenze": {
        const breite = Math.max(0.15, Math.abs(Math.cos(p.drehung)));
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, g * breite, g, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#9c7420";
        ctx.stroke();
        break;
      }
      case "edelstein":
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - g);
        ctx.lineTo(p.x + g * 0.7, p.y);
        ctx.lineTo(p.x, p.y + g);
        ctx.lineTo(p.x - g * 0.7, p.y);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.fillRect(p.x - g * 0.2, p.y - g * 0.5, g * 0.25, g * 0.4);
        break;
      case "ring":
        ctx.lineWidth = Math.max(1.5, 5 * (1 - q));
        ctx.beginPath();
        ctx.arc(p.x, p.y, g, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case "text":
        ctx.font = `bold ${Math.round(g)}px Andika, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 6;
        ctx.strokeStyle = "rgba(20,10,5,0.9)";
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillText(p.text, p.x, p.y);
        break;
    }
  }
}
