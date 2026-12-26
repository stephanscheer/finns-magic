import type { SichtObjekt, WandDeko } from "../typen";

/**
 * Gezeichnete Formen für Objekte & Wand-Deko im Sichtfenster (V46), solange `public/objekte/<id>.webp` fehlt.
 * Stehende Objekte werden einmal in ein Offscreen-Canvas gezeichnet (gecacht, danach drawImage),
 * flache Objekte (Luke, Teleporter) und Wand-Deko als Pfade direkt in Perspektive. ⊥ Pixel-Schleifen.
 */
type Ctx = CanvasRenderingContext2D;
type Punkt = [number, number];

/** Stehendes Objekt: Seitenverhältnis = breite:hoehe aus slots.json */
export type StehendeForm = { flach: false; breite: number; hoehe: number; zeichne(ctx: Ctx): void };
/**
 * Flaches Objekt auf dem Boden: `boden(u, v, y)` → Bildschirmpunkt, u quer (0–1), v von nah (0) nach fern (1),
 * y Höhe über dem Boden in Weltmaß; `farbe` dunkelt nach Tiefe ab; `px` = Pixel je Welteinheit.
 */
export type FlacheForm = {
  flach: true;
  zeichne(ctx: Ctx, boden: (u: number, v: number, y?: number) => Punkt, farbe: (c: [number, number, number]) => string, px: number): void;
};
export type ObjektForm = StehendeForm | FlacheForm;

function pfad(ctx: Ctx, punkte: Punkt[]): void {
  ctx.beginPath();
  ctx.moveTo(...punkte[0]!);
  for (const p of punkte.slice(1)) ctx.lineTo(...p);
  ctx.closePath();
}

function verlauf(ctx: Ctx, y0: number, y1: number, oben: string, unten: string): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, oben);
  g.addColorStop(1, unten);
  return g;
}

function leuchten(ctx: Ctx, x: number, y: number, r: number, farbe: string): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, farbe);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalCompositeOperation = "source-over";
}

function niete(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "#6e6a60";
  ctx.fill();
}

/** Plastik für gezeichnete Formen: oben Streiflicht, unten Schatten (nur auf dem Gezeichneten) */
export function schattieren(ctx: Ctx, breite: number, hoehe: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, hoehe);
  g.addColorStop(0, "rgba(255,230,190,0.06)");
  g.addColorStop(0.55, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, breite, hoehe);
  const s = ctx.createLinearGradient(0, 0, breite, 0);
  s.addColorStop(0, "rgba(0,0,0,0.35)");
  s.addColorStop(0.3, "rgba(0,0,0,0)");
  s.addColorStop(0.7, "rgba(0,0,0,0)");
  s.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = s;
  ctx.fillRect(0, 0, breite, hoehe);
  ctx.globalCompositeOperation = "source-over";
}

/** Truhenkörper (Holz, Eisenbänder, Schloss), Oberkante bei y */
function truhenKoerper(ctx: Ctx, y: number, schloss: boolean): void {
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.ellipse(250, y + 205, 245, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = verlauf(ctx, y, y + 210, "#5a3820", "#26160a");
  ctx.fillRect(20, y, 460, 210);
  // Maserung & Plankenfugen
  ctx.strokeStyle = "rgba(255,220,170,0.07)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const py = y + 8 + i * 15;
    ctx.beginPath();
    ctx.moveTo(24, py);
    ctx.bezierCurveTo(160, py + 4, 320, py - 4, 476, py + 2);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(10,5,2,0.8)";
  ctx.lineWidth = 3;
  for (const py of [y + 70, y + 140]) {
    ctx.beginPath();
    ctx.moveTo(20, py);
    ctx.lineTo(480, py);
    ctx.stroke();
  }
  for (const bx of [55, 415]) {
    ctx.fillStyle = verlauf(ctx, y, y + 210, "#4a4844", "#1e1c1a");
    ctx.fillRect(bx, y, 30, 210);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(bx, y, 4, 210);
    for (const ny of [y + 20, y + 105, y + 190]) niete(ctx, bx + 15, ny, 5);
  }
  ctx.fillStyle = "#24221e";
  ctx.fillRect(20, y, 460, 14);
  if (schloss) {
    ctx.fillStyle = verlauf(ctx, y, y + 70, "#9a7a3a", "#4e3810");
    ctx.fillRect(222, y - 6, 56, 66);
    ctx.fillStyle = "#1a1208";
    ctx.beginPath();
    ctx.arc(250, y + 22, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(247, y + 22, 6, 20);
  }
  ctx.strokeStyle = "#140a04";
  ctx.lineWidth = 4;
  ctx.strokeRect(20, y, 460, 210);
}

const truhe: StehendeForm = {
  flach: false,
  breite: 500,
  hoehe: 360,
  zeichne(ctx) {
    truhenKoerper(ctx, 140, true);
    // gewölbter Deckel
    ctx.beginPath();
    ctx.moveTo(20, 140);
    ctx.lineTo(20, 85);
    ctx.quadraticCurveTo(250, -20, 480, 85);
    ctx.lineTo(480, 140);
    ctx.closePath();
    ctx.fillStyle = verlauf(ctx, 20, 140, "#6a4428", "#301c0c");
    ctx.fill();
    ctx.strokeStyle = "#140a04";
    ctx.lineWidth = 4;
    ctx.stroke();
    for (const bx of [55, 415]) {
      ctx.beginPath();
      ctx.moveTo(bx, 140);
      ctx.lineTo(bx, 62);
      ctx.lineTo(bx + 30, 52);
      ctx.lineTo(bx + 30, 140);
      ctx.closePath();
      ctx.fillStyle = "#4a4844";
      ctx.fill();
      niete(ctx, bx + 15, 100, 5);
    }
    // Lichtkante oben
    ctx.beginPath();
    ctx.moveTo(30, 80);
    ctx.quadraticCurveTo(250, -12, 470, 80);
    ctx.strokeStyle = "rgba(255,210,150,0.25)";
    ctx.lineWidth = 5;
    ctx.stroke();
  },
};

/** aufgeklappte Truhe: voll (Goldschimmer) oder leer (nur dunkler Innenraum) */
const offeneTruhe = (voll: boolean): StehendeForm => ({
  flach: false,
  breite: 500,
  hoehe: 500,
  zeichne(ctx) {
    // aufgeklappter Deckel (Innenseite)
    pfad(ctx, [[20, 290], [480, 290], [440, 110], [60, 110]]);
    ctx.fillStyle = verlauf(ctx, 110, 290, "#3e2614", "#24140a");
    ctx.fill();
    ctx.strokeStyle = "#140a04";
    ctx.lineWidth = 4;
    ctx.stroke();
    for (const bx of [70, 400]) {
      pfad(ctx, [[bx - 8, 290], [bx + 22, 290], [bx + 18, 110], [bx - 2, 110]]);
      ctx.fillStyle = "#3a3834";
      ctx.fill();
    }
    // Innenraum: voll mit Goldschimmer, leer nur dunkles Holz
    ctx.fillStyle = "#120a04";
    ctx.fillRect(30, 270, 440, 30);
    if (voll) {
      leuchten(ctx, 250, 280, 210, "rgba(255,200,90,0.7)");
      for (const [x, y] of [[180, 284], [230, 280], [280, 286], [320, 281], [210, 290]] as const) {
        ctx.beginPath();
        ctx.ellipse(x, y, 16, 6, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#e8b94f";
        ctx.fill();
      }
    }
    truhenKoerper(ctx, 290, false);
  },
});

const treppeAuf: StehendeForm = {
  flach: false,
  breite: 420,
  hoehe: 360,
  zeichne(ctx) {
    // Stufen steigen vom Betrachter weg: unten breit & nah, oben schmal & fern
    const stufen = 6;
    let unten = 360;
    for (let i = 0; i < stufen; i++) {
      const breite = 420 * (1 - i * 0.07);
      const x = (420 - breite) / 2;
      const setz = 44 - i * 3;
      const tritt = 14 - i;
      const hell = 1 - i * 0.12;
      ctx.fillStyle = `rgb(${Math.round(92 * hell)},${Math.round(86 * hell)},${Math.round(78 * hell)})`;
      ctx.fillRect(x, unten - setz, breite, setz);
      ctx.fillStyle = `rgb(${Math.round(130 * hell)},${Math.round(122 * hell)},${Math.round(110 * hell)})`;
      ctx.fillRect(x, unten - setz - tritt, breite, tritt);
      ctx.strokeStyle = "rgba(10,8,6,0.8)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, unten - setz - tritt, breite, setz + tritt);
      unten -= setz + tritt;
    }
    // Öffnung oben ins Dunkle
    ctx.fillStyle = verlauf(ctx, 0, unten, "rgba(0,0,0,0.9)", "rgba(0,0,0,0.2)");
    ctx.fillRect(420 * 0.21, 0, 420 * 0.58, unten);
  },
};

const brunnen: StehendeForm = {
  flach: false,
  breite: 400,
  hoehe: 400,
  zeichne(ctx) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(200, 385, 195, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pfosten & Dach
    for (const x of [42, 340]) {
      ctx.fillStyle = verlauf(ctx, 40, 240, "#5a3a20", "#2e1c0e");
      ctx.fillRect(x, 50, 18, 200);
    }
    pfad(ctx, [[10, 60], [390, 60], [330, 8], [70, 8]]);
    ctx.fillStyle = verlauf(ctx, 8, 60, "#4a3020", "#2a180c");
    ctx.fill();
    ctx.strokeStyle = "#5a3a20";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(50, 96);
    ctx.lineTo(350, 96);
    ctx.stroke();
    // Seil & Eimer
    ctx.strokeStyle = "#a08860";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(200, 96);
    ctx.lineTo(200, 150);
    ctx.stroke();
    pfad(ctx, [[180, 150], [220, 150], [215, 180], [185, 180]]);
    ctx.fillStyle = "#5a3a20";
    ctx.fill();
    // Steinrand
    ctx.fillStyle = verlauf(ctx, 230, 380, "#5e5a52", "#2a2824");
    ctx.fillRect(20, 230, 360, 150);
    ctx.beginPath();
    ctx.ellipse(200, 380, 180, 18, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = "rgba(20,18,14,0.7)";
    ctx.lineWidth = 3;
    for (let reihe = 0; reihe < 3; reihe++) {
      const y = 230 + reihe * 50;
      ctx.beginPath();
      ctx.moveTo(20, y + 50);
      ctx.lineTo(380, y + 50);
      ctx.stroke();
      for (let x = 20 + (reihe % 2) * 40; x < 380; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 50);
        ctx.stroke();
      }
    }
    ctx.beginPath();
    ctx.ellipse(200, 230, 180, 42, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#6a655c";
    ctx.fill();
    // Wasser mit Schimmer
    ctx.beginPath();
    ctx.ellipse(200, 232, 150, 30, 0, 0, Math.PI * 2);
    ctx.fillStyle = verlauf(ctx, 202, 262, "#1c4a6a", "#0a1a2a");
    ctx.fill();
    ctx.strokeStyle = "rgba(170,220,255,0.6)";
    ctx.lineWidth = 3;
    for (const [x, r] of [[160, 40], [240, 26], [205, 60]] as const) {
      ctx.beginPath();
      ctx.ellipse(x, 232, r, r * 0.18, 0, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    leuchten(ctx, 200, 232, 120, "rgba(90,170,255,0.35)");
  },
};

const person: StehendeForm = {
  flach: false,
  breite: 250,
  hoehe: 500,
  zeichne(ctx) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(115, 490, 100, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Umhang mit Schultern, unten weit
    ctx.beginPath();
    ctx.moveTo(80, 118);
    ctx.quadraticCurveTo(42, 130, 38, 180);
    ctx.bezierCurveTo(30, 300, 22, 420, 12, 492);
    ctx.lineTo(208, 492);
    ctx.bezierCurveTo(198, 420, 190, 300, 182, 180);
    ctx.quadraticCurveTo(178, 130, 140, 118);
    ctx.closePath();
    ctx.fillStyle = verlauf(ctx, 110, 492, "#2c241c", "#0e0b08");
    ctx.fill();
    // Faltenwurf
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = 4;
    for (const x of [70, 108, 146]) {
      ctx.beginPath();
      ctx.moveTo(x + 4, 200);
      ctx.quadraticCurveTo(x - 6, 350, x - 10, 488);
      ctx.stroke();
    }
    // Kapuze, Gesicht im Schatten
    ctx.beginPath();
    ctx.moveTo(118, 0);
    ctx.bezierCurveTo(70, 22, 60, 100, 72, 140);
    ctx.lineTo(148, 140);
    ctx.bezierCurveTo(160, 100, 156, 40, 118, 0);
    ctx.closePath();
    ctx.fillStyle = verlauf(ctx, 10, 140, "#3a3026", "#1e1812");
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(110, 92, 24, 32, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#070504";
    ctx.fill();
    // Arm mit Laterne
    ctx.strokeStyle = "#1e1812";
    ctx.lineWidth = 24;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(168, 170);
    ctx.quadraticCurveTo(190, 220, 200, 255);
    ctx.stroke();
    leuchten(ctx, 205, 300, 80, "rgba(255,160,60,0.6)");
    ctx.strokeStyle = "#1a140c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(205, 258);
    ctx.lineTo(205, 275);
    ctx.stroke();
    pfad(ctx, [[188, 275], [222, 275], [226, 325], [184, 325]]);
    ctx.fillStyle = "#ffcf7a";
    ctx.fill();
    ctx.strokeStyle = "#2a1e10";
    ctx.lineWidth = 5;
    ctx.stroke();
    // warmes Streiflicht am Umhang
    ctx.beginPath();
    ctx.moveTo(170, 160);
    ctx.bezierCurveTo(180, 300, 192, 400, 205, 490);
    ctx.strokeStyle = "rgba(255,170,80,0.35)";
    ctx.lineWidth = 6;
    ctx.stroke();
  },
};

const sockel: StehendeForm = {
  flach: false,
  breite: 240,
  hoehe: 450,
  zeichne(ctx) {
    const stein = (y0: number, y1: number) => verlauf(ctx, y0, y1, "#8a8478", "#4a463e");
    ctx.fillStyle = stein(405, 450);
    ctx.fillRect(10, 405, 220, 45);
    ctx.fillStyle = stein(190, 405);
    ctx.fillRect(55, 190, 130, 215);
    ctx.strokeStyle = "rgba(20,18,14,0.6)";
    ctx.lineWidth = 3;
    for (const x of [85, 120, 155]) {
      ctx.beginPath();
      ctx.moveTo(x, 195);
      ctx.lineTo(x, 400);
      ctx.stroke();
    }
    ctx.fillStyle = stein(160, 192);
    ctx.fillRect(30, 160, 180, 32);
    // leuchtender Kristall
    leuchten(ctx, 120, 95, 120, "rgba(255,210,110,0.8)");
    pfad(ctx, [[120, 10], [158, 90], [120, 162], [82, 90]]);
    ctx.fillStyle = verlauf(ctx, 10, 162, "#fff4c8", "#e8a830");
    ctx.fill();
    pfad(ctx, [[120, 10], [158, 90], [120, 100]]);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fill();
  },
};

const treppeAb: FlacheForm = {
  flach: true,
  zeichne(ctx, boden, farbe, px) {
    const rand: Punkt[] = [boden(0, 0), boden(1, 0), boden(1, 1), boden(0, 1)];
    pfad(ctx, rand);
    ctx.fillStyle = farbe([52, 48, 42]);
    ctx.fill();
    const a = 0.1;
    const loch: Punkt[] = [boden(a, a), boden(1 - a, a), boden(1 - a, 1 - a), boden(a, 1 - a)];
    pfad(ctx, loch);
    ctx.fillStyle = "#050403";
    ctx.fill();
    // Stufen nach unten, vom nahen Rand weg immer tiefer & dunkler
    ctx.save();
    pfad(ctx, loch);
    ctx.clip();
    // stilisiert: Stufen in der Öffnung, vom nahen Rand weg immer tiefer → dunkler, Kanten im Licht
    const n = 5;
    const innen = 1 - 2 * a;
    for (let i = 0; i < n; i++) {
      const v0 = a + (innen * i) / n;
      const v1 = a + (innen * (i + 1)) / n;
      const vs = v1 - (innen / n) * 0.3;
      const hell = (1 - i / n) ** 1.4;
      // Trittfläche, dahinter die dunkle Stirnseite der nächsten Stufe
      pfad(ctx, [boden(a, v0), boden(1 - a, v0), boden(1 - a, vs), boden(a, vs)]);
      ctx.fillStyle = farbe([Math.round(118 * hell), Math.round(110 * hell), Math.round(98 * hell)]);
      ctx.fill();
      pfad(ctx, [boden(a, vs), boden(1 - a, vs), boden(1 - a, v1), boden(a, v1)]);
      ctx.fillStyle = farbe([Math.round(40 * hell), Math.round(36 * hell), Math.round(30 * hell)]);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(...boden(a, v0));
      ctx.lineTo(...boden(1 - a, v0));
      ctx.strokeStyle = farbe([Math.round(175 * hell), Math.round(165 * hell), Math.round(145 * hell)]);
      ctx.lineWidth = Math.max(1, px * 0.008);
      ctx.stroke();
    }
    // Tiefe schluckt das Licht: zum fernen Rand hin dunkel
    const [, yNah] = boden(0.5, a);
    const [, yFern] = boden(0.5, 1 - a);
    const tief = ctx.createLinearGradient(0, yNah, 0, yFern);
    tief.addColorStop(0, "rgba(0,0,0,0)");
    tief.addColorStop(1, "rgba(0,0,0,0.5)");
    ctx.fillStyle = tief;
    pfad(ctx, loch);
    ctx.fill();
    ctx.restore();
    pfad(ctx, rand);
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = Math.max(1, px * 0.008);
    ctx.stroke();
  },
};

/** V106: Höhleneingang – bemooster Felshügel mit dunkler Öffnung */
const hoehle: StehendeForm = {
  flach: false,
  breite: 480,
  hoehe: 360,
  zeichne(ctx) {
    pfad(ctx, [[10, 360], [40, 220], [110, 110], [200, 50], [300, 60], [380, 120], [440, 210], [470, 360]]);
    ctx.fillStyle = verlauf(ctx, 50, 360, "#8d877a", "#4c473f");
    ctx.fill();
    // Moos oben
    pfad(ctx, [[110, 110], [200, 50], [300, 60], [380, 120], [330, 115], [250, 95], [170, 110]]);
    ctx.fillStyle = "rgba(80,120,50,0.75)";
    ctx.fill();
    // Felsrisse
    ctx.strokeStyle = "rgba(30,26,22,0.55)";
    ctx.lineWidth = 4;
    for (const [x0, y0, x1, y1] of [[90, 200, 130, 260], [360, 170, 400, 250], [240, 70, 230, 120]] as const) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    // dunkle Öffnung
    ctx.beginPath();
    ctx.moveTo(150, 360);
    ctx.lineTo(150, 250);
    ctx.quadraticCurveTo(240, 140, 330, 250);
    ctx.lineTo(330, 360);
    ctx.closePath();
    ctx.fillStyle = verlauf(ctx, 170, 360, "#0a0806", "#1c1712");
    ctx.fill();
  },
};

const teleport: FlacheForm = {
  flach: true,
  zeichne(ctx, boden, _farbe, px) {
    const mitte = boden(0.5, 0.5);
    const links = boden(0, 0.5);
    const nah = boden(0.5, 0);
    const fern = boden(0.5, 1);
    const rx = mitte[0] - links[0];
    const ry = (nah[1] - fern[1]) / 2;
    const cy = (nah[1] + fern[1]) / 2;
    ctx.globalCompositeOperation = "lighter";
    // Lichtsäule: seitlich weich, nach oben auslaufend (Scheiben mit abnehmender Deckkraft)
    const hoch = px * 0.75;
    const g = ctx.createLinearGradient(mitte[0] - rx * 0.8, 0, mitte[0] + rx * 0.8, 0);
    g.addColorStop(0, "rgba(120,200,255,0)");
    g.addColorStop(0.5, "rgba(140,210,255,0.4)");
    g.addColorStop(1, "rgba(120,200,255,0)");
    ctx.fillStyle = g;
    const scheiben = 8;
    for (let i = 0; i < scheiben; i++) {
      ctx.globalAlpha = (1 - i / scheiben) ** 1.5;
      ctx.fillRect(mitte[0] - rx * 0.8, cy - (hoch * (i + 1)) / scheiben, rx * 1.6, hoch / scheiben + 1);
    }
    ctx.globalAlpha = 1;
    for (const [s, farbe, breite] of [[1, "rgba(150,120,255,0.5)", 0.05], [0.82, "rgba(120,230,255,0.9)", 0.02], [0.6, "rgba(200,160,255,0.6)", 0.012]] as const) {
      ctx.beginPath();
      ctx.ellipse(mitte[0], cy, rx * s, Math.max(1, ry * s), 0, 0, Math.PI * 2);
      ctx.strokeStyle = farbe;
      ctx.lineWidth = Math.max(1.5, px * breite);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
  },
};

/** V136: Laubbaum (Ersatz, solange `objekte/gelaende-baum.webp` fehlt) */
const baum: StehendeForm = {
  flach: false,
  breite: 400,
  hoehe: 500,
  zeichne(ctx) {
    ctx.fillStyle = verlauf(ctx, 300, 500, "#5a3c22", "#2a1a0c");
    pfad(ctx, [[180, 500], [220, 500], [214, 280], [186, 280]]);
    ctx.fill();
    for (const [x, y, r] of [[200, 170, 150], [110, 240, 95], [290, 240, 95], [200, 90, 95]] as const) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = verlauf(ctx, y - r, y + r, "#5f9a3c", "#24461a");
      ctx.fill();
    }
  },
};

/** V136: Busch */
const busch: StehendeForm = {
  flach: false,
  breite: 450,
  hoehe: 300,
  zeichne(ctx) {
    for (const [x, y, r] of [[225, 170, 130], [110, 210, 90], [340, 210, 90]] as const) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = verlauf(ctx, y - r, y + r, "#5b8e38", "#22401a");
      ctx.fill();
    }
  },
};

/** V136: Ruderboot im Hafenbecken */
const boot: StehendeForm = {
  flach: false,
  breite: 600,
  hoehe: 200,
  zeichne(ctx) {
    pfad(ctx, [[10, 40], [590, 40], [520, 190], [80, 190]]);
    ctx.fillStyle = verlauf(ctx, 40, 190, "#e8e4da", "#3e5a7a");
    ctx.fill();
    ctx.fillStyle = "#6a4a2a";
    ctx.fillRect(10, 30, 580, 18);
  },
};

/** V136: Leuchtturm auf Felsen (Mole Windhafen) */
const leuchtturm: StehendeForm = {
  flach: false,
  breite: 300,
  hoehe: 900,
  zeichne(ctx) {
    pfad(ctx, [[20, 900], [280, 900], [250, 820], [50, 820]]);
    ctx.fillStyle = "#5a5650";
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const y0 = 820 - i * 110;
      const y1 = y0 - 110;
      const w0 = 90 - i * 6;
      const w1 = 90 - (i + 1) * 6;
      pfad(ctx, [[150 - w0, y0], [150 + w0, y0], [150 + w1, y1], [150 - w1, y1]]);
      ctx.fillStyle = i % 2 ? "#b8302a" : "#f2ece0";
      ctx.fill();
    }
    ctx.fillStyle = "#2a2a2a";
    ctx.fillRect(80, 90, 140, 24);
    leuchten(ctx, 150, 60, 90, "rgba(255,220,120,0.8)");
    ctx.fillStyle = "#f4d27a";
    ctx.fillRect(105, 30, 90, 60);
    pfad(ctx, [[95, 30], [205, 30], [150, 0]]);
    ctx.fillStyle = "#b8302a";
    ctx.fill();
  },
};

/** Hexenturm draußen – schiefer runder Steinturm mit grünem Spitzdach (Platzhalter, bis das Bild lädt) */
const hexenturm: StehendeForm = {
  flach: false,
  breite: 320,
  hoehe: 900,
  zeichne(ctx) {
    pfad(ctx, [[70, 900], [90, 330], [250, 320], [262, 900]]);
    ctx.fillStyle = verlauf(ctx, 70, 900, "#8a8478", "#4a463e");
    ctx.fill();
    pfad(ctx, [[50, 340], [190, 20], [280, 330]]);
    ctx.fillStyle = verlauf(ctx, 50, 340, "#3c6a48", "#1e3a26");
    ctx.fill();
    ctx.fillStyle = "#f0c060";
    for (const [x, y] of [[150, 450], [180, 640]] as const) ctx.fillRect(x, y, 34, 50);
    ctx.fillStyle = "#4a2e1a";
    pfad(ctx, [[130, 900], [130, 800], [166, 770], [202, 800], [202, 900]]);
    ctx.fill();
  },
};

/** Versunkener Tempel draußen – zwei Säulen mit Giebel über einer dunklen Treppe (Platzhalter) */
const tempelruine: StehendeForm = {
  flach: false,
  breite: 520,
  hoehe: 420,
  zeichne(ctx) {
    ctx.fillStyle = "#cfd8cc";
    for (const x of [90, 380]) ctx.fillRect(x, 120, 50, 280);
    pfad(ctx, [[60, 130], [260, 30], [460, 130]]);
    ctx.fill();
    ctx.fillStyle = "#1a2226";
    pfad(ctx, [[150, 400], [170, 180], [360, 180], [370, 400]]);
    ctx.fill();
    ctx.fillStyle = "#9aa89a";
    for (let i = 0; i < 4; i++) ctx.fillRect(120 + i * 6, 360 - i * 18, 280 - i * 12, 14);
  },
};

/** Uralter Baum draußen – dicker Stamm mit Tür zwischen den Wurzeln, große Krone (Platzhalter, bis das Bild lädt) */
const uralterBaum: StehendeForm = {
  flach: false,
  breite: 700,
  hoehe: 900,
  zeichne(ctx) {
    pfad(ctx, [[200, 900], [260, 420], [440, 420], [500, 900]]);
    ctx.fillStyle = verlauf(ctx, 420, 900, "#6a4a30", "#2e1e12");
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(350, 280, 330, 250, 0, 0, Math.PI * 2);
    ctx.fillStyle = verlauf(ctx, 30, 530, "#5a8a40", "#2a4a20");
    ctx.fill();
    ctx.fillStyle = "#3a2414";
    pfad(ctx, [[300, 900], [300, 760], [350, 710], [400, 760], [400, 900]]);
    ctx.fill();
    leuchten(ctx, 350, 780, 60, "rgba(120,255,140,0.25)");
  },
};

/** Zwergentor im Fels – runder Torbogen mit Eisenbändern (Platzhalter) */
const zwergentor: StehendeForm = {
  flach: false,
  breite: 560,
  hoehe: 520,
  zeichne(ctx) {
    pfad(ctx, [[0, 520], [40, 60], [520, 40], [560, 520]]);
    ctx.fillStyle = verlauf(ctx, 40, 520, "#8a8680", "#4a4640");
    ctx.fill();
    ctx.fillStyle = "#3a2616";
    pfad(ctx, [[160, 520], [160, 230], [280, 140], [400, 230], [400, 520]]);
    ctx.fill();
    ctx.fillStyle = "#2a2a2e";
    for (const y of [280, 380, 470]) ctx.fillRect(160, y, 240, 14);
    leuchten(ctx, 120, 260, 30, "rgba(255,200,120,0.5)");
    leuchten(ctx, 440, 260, 30, "rgba(255,200,120,0.5)");
  },
};

/** V136: Marktstand mit gestreiftem Dach */
const marktstand: StehendeForm = {
  flach: false,
  breite: 500,
  hoehe: 450,
  zeichne(ctx) {
    ctx.fillStyle = "#4a3018";
    ctx.fillRect(40, 90, 16, 360);
    ctx.fillRect(444, 90, 16, 360);
    ctx.fillStyle = verlauf(ctx, 280, 450, "#7a5430", "#3a2410");
    ctx.fillRect(20, 280, 460, 170);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? "#f2ece0" : "#b8302a";
      pfad(ctx, [[20 + i * 57.5, 120], [77.5 + i * 57.5, 120], [70 + i * 52.5, 20], [30 + i * 52.5, 20]]);
      ctx.fill();
    }
    for (const [x, c] of [[110, "#c83a2a"], [200, "#d8a040"], [300, "#9ab0b8"], [390, "#c83a2a"]] as const) {
      ctx.beginPath();
      ctx.ellipse(x, 275, 40, 18, 0, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    }
  },
};

export const OBJEKT_FORMEN: Record<SichtObjekt, ObjektForm> = {
  truhe,
  "truhe-offen": offeneTruhe(true),
  "truhe-leer": offeneTruhe(false),
  "treppe-ab": treppeAb,
  "treppe-auf": treppeAuf,
  brunnen,
  person,
  sockel,
  teleport,
  hoehle,
  baum,
  busch,
  boot,
  marktstand,
  leuchtturm,
  hexenturm,
  tempelruine,
  "uralter-baum": uralterBaum,
  zwergentor,
};

/**
 * Wand-Deko als Pfade direkt auf der Wandfläche: `punkt(u, v)` → Bildschirmpunkt (u quer 0–1, v oben→unten 0–1,
 * perspektivisch exakt), `farbe` dunkelt nach Tiefe ab, `px` = Pixel je Welteinheit.
 */
export type DekoZeichner = (
  ctx: Ctx,
  punkt: (u: number, v: number) => Punkt,
  farbe: (c: [number, number, number]) => string,
  px: number,
) => void;

function viereck(punkt: (u: number, v: number) => Punkt, u0: number, v0: number, u1: number, v1: number): Punkt[] {
  return [punkt(u0, v0), punkt(u1, v0), punkt(u1, v1), punkt(u0, v1)];
}

function hebel(oben: boolean): DekoZeichner {
  return (ctx, punkt, farbe, px) => {
    pfad(ctx, viereck(punkt, 0.44, 0.4, 0.56, 0.58));
    ctx.fillStyle = farbe([58, 56, 52]);
    ctx.fill();
    ctx.strokeStyle = farbe([20, 18, 16]);
    ctx.lineWidth = Math.max(1, px * 0.008);
    ctx.stroke();
    const dreh = punkt(0.5, 0.49);
    const ende = oben ? punkt(0.56, 0.24) : punkt(0.56, 0.74);
    ctx.strokeStyle = farbe([110, 104, 96]);
    ctx.lineWidth = Math.max(2, px * 0.022);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(...dreh);
    ctx.lineTo(...ende);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ende[0], ende[1], Math.max(2, px * 0.03), 0, Math.PI * 2);
    ctx.fillStyle = farbe([130, 40, 28]);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dreh[0], dreh[1], Math.max(1.5, px * 0.016), 0, Math.PI * 2);
    ctx.fillStyle = farbe([30, 28, 26]);
    ctx.fill();
  };
}

export const DEKO_FORMEN: Record<WandDeko, DekoZeichner> = {
  hebel: hebel(true),
  "hebel-unten": hebel(false),
  inschrift(ctx, punkt, farbe, px) {
    // blanke Steintafel ohne Schrift (Text kommt als HTML)
    pfad(ctx, viereck(punkt, 0.3, 0.22, 0.7, 0.52));
    ctx.fillStyle = farbe([112, 104, 90]);
    ctx.fill();
    ctx.strokeStyle = farbe([40, 36, 30]);
    ctx.lineWidth = Math.max(1.5, px * 0.012);
    ctx.stroke();
    pfad(ctx, viereck(punkt, 0.33, 0.255, 0.67, 0.485));
    ctx.strokeStyle = farbe([150, 142, 124]);
    ctx.lineWidth = Math.max(1, px * 0.005);
    ctx.stroke();
  },
};
