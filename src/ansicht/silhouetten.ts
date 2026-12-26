import type { MonsterBild } from "../typen";

/**
 * Prozedurale Monster-Platzhalter (V34), solange public/monster/<bild>.webp fehlt.
 * Nur Vektor-Zeichnung (Pfade, Verläufe), einmal je Bild in ein Offscreen-Canvas, danach drawImage.
 * Freundlich-gruselig, ⊥ Horror-Fratzen.
 */
export type Silhouette = { breite: number; hoehe: number; zeichne(ctx: CanvasRenderingContext2D): void };

type Ctx = CanvasRenderingContext2D;

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fuellung: string | CanvasGradient, drehung = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, drehung, 0, Math.PI * 2);
  ctx.fillStyle = fuellung;
  ctx.fill();
}

function radial(ctx: Ctx, x: number, y: number, r: number, innen: string, aussen: string): CanvasGradient {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, innen);
  g.addColorStop(1, aussen);
  return g;
}

function linie(ctx: Ctx, punkte: [number, number][], breite: number, farbe: string): void {
  ctx.beginPath();
  ctx.moveTo(...punkte[0]!);
  for (const p of punkte.slice(1)) ctx.lineTo(...p);
  ctx.lineWidth = breite;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = farbe;
  ctx.stroke();
}

function auge(ctx: Ctx, x: number, y: number, r: number, iris: string): void {
  ellipse(ctx, x, y, r, r, iris);
  ellipse(ctx, x - r * 0.3, y - r * 0.35, r * 0.32, r * 0.32, "rgba(255,255,255,0.9)");
}

function vieleck(ctx: Ctx, punkte: [number, number][], fuellung: string | CanvasGradient): void {
  ctx.beginPath();
  ctx.moveTo(...punkte[0]!);
  for (const p of punkte.slice(1)) ctx.lineTo(...p);
  ctx.closePath();
  ctx.fillStyle = fuellung;
  ctx.fill();
}

const ratte: Silhouette = {
  breite: 360,
  hoehe: 260,
  zeichne(ctx) {
    // Schwanz
    ctx.beginPath();
    ctx.moveTo(270, 215);
    ctx.bezierCurveTo(350, 210, 345, 120, 310, 70);
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#a07a78";
    ctx.stroke();
    ellipse(ctx, 180, 170, 135, 82, radial(ctx, 180, 170, 140, "#8a7a6c", "#3e342c"));
    // Ohren
    for (const x of [118, 242]) {
      ellipse(ctx, x, 92, 36, 34, "#5a4a40");
      ellipse(ctx, x, 95, 22, 21, "#c08a86");
    }
    ellipse(ctx, 180, 150, 76, 62, radial(ctx, 180, 150, 80, "#a39383", "#54473c"));
    ellipse(ctx, 180, 192, 34, 26, "#b3a393");
    ellipse(ctx, 180, 178, 10, 8, "#d48c8c");
    auge(ctx, 152, 140, 10, "#5a0d0d");
    auge(ctx, 208, 140, 10, "#5a0d0d");
    for (const s of [-1, 1]) {
      linie(ctx, [[180 + s * 26, 192], [180 + s * 82, 178]], 2, "rgba(230,220,210,0.7)");
      linie(ctx, [[180 + s * 26, 198], [180 + s * 84, 200]], 2, "rgba(230,220,210,0.7)");
    }
    // Zähnchen & Pfoten
    vieleck(ctx, [[172, 210], [188, 210], [184, 224], [176, 224]], "#efe6d0");
    ellipse(ctx, 128, 244, 26, 13, "#6a5a4c");
    ellipse(ctx, 232, 244, 26, 13, "#6a5a4c");
  },
};

const schleim: Silhouette = {
  breite: 320,
  hoehe: 280,
  zeichne(ctx) {
    ctx.beginPath();
    ctx.moveTo(18, 268);
    ctx.bezierCurveTo(10, 200, 40, 160, 80, 130);
    ctx.bezierCurveTo(90, 40, 230, 30, 245, 120);
    ctx.bezierCurveTo(300, 150, 315, 220, 302, 268);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 40, 0, 270);
    g.addColorStop(0, "rgba(150,230,110,0.95)");
    g.addColorStop(1, "rgba(40,120,40,0.95)");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(20,70,20,0.9)";
    ctx.stroke();
    // Bläschen & Glanz
    for (const [x, y, r] of [[90, 210, 12], [220, 230, 9], [250, 180, 7], [120, 160, 6]] as const) {
      ellipse(ctx, x, y, r, r, "rgba(210,255,190,0.45)");
    }
    ellipse(ctx, 140, 85, 34, 16, "rgba(255,255,255,0.45)", -0.4);
    for (const x of [130, 200]) {
      ellipse(ctx, x, 150, 22, 26, "#f4ffe8");
      ellipse(ctx, x + 4, 156, 10, 12, "#132a10");
      ellipse(ctx, x, 150, 4, 4, "#fff");
    }
    ctx.beginPath();
    ctx.arc(165, 200, 28, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#1e4d18";
    ctx.stroke();
  },
};

const kobold: Silhouette = {
  breite: 300,
  hoehe: 400,
  zeichne(ctx) {
    const haut = "#6f8f3a";
    // Beine
    linie(ctx, [[125, 290], [115, 385]], 26, "#4a3424");
    linie(ctx, [[175, 290], [185, 385]], 26, "#4a3424");
    ellipse(ctx, 110, 388, 24, 11, "#2c2018");
    ellipse(ctx, 190, 388, 24, 11, "#2c2018");
    // Kittel
    vieleck(ctx, [[95, 170], [205, 170], [225, 310], [75, 310]], radial(ctx, 150, 230, 120, "#8a6440", "#3e2a18"));
    linie(ctx, [[85, 300], [215, 300]], 8, "#5a3c20");
    // Arme & Keule
    linie(ctx, [[100, 185], [60, 260]], 20, haut);
    linie(ctx, [[200, 185], [240, 240]], 20, haut);
    linie(ctx, [[245, 245], [272, 120]], 14, "#6a4a2a");
    ellipse(ctx, 274, 118, 20, 30, "#7a5634", -0.2);
    // Kopf mit Spitzohren
    vieleck(ctx, [[95, 110], [20, 70], [100, 135]], haut);
    vieleck(ctx, [[205, 110], [280, 70], [200, 135]], haut);
    ellipse(ctx, 150, 115, 62, 66, radial(ctx, 150, 115, 70, "#93b552", "#4a6424"));
    auge(ctx, 128, 108, 11, "#e8c020");
    auge(ctx, 172, 108, 11, "#e8c020");
    linie(ctx, [[112, 92], [140, 98]], 5, "#2c3a14");
    linie(ctx, [[188, 92], [160, 98]], 5, "#2c3a14");
    ellipse(ctx, 150, 130, 9, 12, "#5e7c2c");
    ctx.beginPath();
    ctx.arc(150, 145, 22, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#2c3a14";
    ctx.stroke();
  },
};

const spinne: Silhouette = {
  breite: 440,
  hoehe: 300,
  zeichne(ctx) {
    // 8 Beine, je Seite 4, geknickt
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const ax = 220 + s * 40;
        const ay = 170 + i * 14;
        const kx = 220 + s * (110 + i * 18);
        const ky = 70 + i * 30;
        const fx = 220 + s * (150 + i * 20);
        const fy = 290 - (3 - i) * 6;
        linie(ctx, [[ax, ay], [kx, ky], [fx, fy]], 12, "#2a2030");
        linie(ctx, [[ax, ay], [kx, ky]], 5, "rgba(140,120,160,0.5)");
      }
    }
    ellipse(ctx, 220, 130, 95, 80, radial(ctx, 220, 130, 100, "#5c4a6a", "#1c1424"));
    // Muster auf dem Hinterleib
    vieleck(ctx, [[220, 80], [240, 120], [220, 160], [200, 120]], "rgba(190,150,60,0.7)");
    ellipse(ctx, 220, 205, 62, 48, radial(ctx, 220, 205, 65, "#4e3e5a", "#1a1220"));
    for (const [x, y, r] of [[200, 195, 10], [240, 195, 10], [185, 180, 6], [255, 180, 6]] as const) auge(ctx, x, y, r, "#b02020");
    linie(ctx, [[208, 240], [200, 262]], 7, "#1a1220");
    linie(ctx, [[232, 240], [240, 262]], 7, "#1a1220");
  },
};

const golem: Silhouette = {
  breite: 360,
  hoehe: 440,
  zeichne(ctx) {
    const stein = (x: number, y: number, r: number) => radial(ctx, x, y, r, "#a09a90", "#4a4640");
    vieleck(ctx, [[110, 300], [165, 300], [160, 432], [100, 432]], stein(130, 360, 90));
    vieleck(ctx, [[195, 300], [250, 300], [260, 432], [200, 432]], stein(230, 360, 90));
    vieleck(ctx, [[70, 120], [290, 120], [265, 310], [95, 310]], stein(180, 200, 170));
    vieleck(ctx, [[20, 130], [80, 115], [85, 290], [35, 300]], stein(50, 200, 110));
    vieleck(ctx, [[280, 115], [340, 130], [325, 300], [275, 290]], stein(310, 200, 110));
    vieleck(ctx, [[30, 290], [90, 285], [95, 340], [25, 345]], stein(60, 310, 60));
    vieleck(ctx, [[270, 285], [330, 290], [335, 345], [265, 340]], stein(300, 310, 60));
    vieleck(ctx, [[135, 40], [225, 40], [235, 125], [125, 125]], stein(180, 80, 90));
    // Risse
    for (const p of [
      [[120, 150], [150, 190], [140, 230]],
      [[240, 140], [215, 200], [235, 260]],
      [[160, 55], [175, 90]],
    ] as [number, number][][]) linie(ctx, p, 3, "rgba(30,28,24,0.8)");
    // leuchtende Augen & Herzstein
    ctx.shadowColor = "#ffb040";
    ctx.shadowBlur = 18;
    ellipse(ctx, 160, 82, 11, 7, "#ffcf60");
    ellipse(ctx, 200, 82, 11, 7, "#ffcf60");
    vieleck(ctx, [[180, 175], [198, 200], [180, 225], [162, 200]], "#ff9a30");
    ctx.shadowBlur = 0;
  },
};

const skelett: Silhouette = {
  breite: 260,
  hoehe: 460,
  zeichne(ctx) {
    const knochen = "#e6dcc2";
    const rand = "#6e6450";
    const glied = (p: [number, number][], b: number) => {
      linie(ctx, p, b + 5, rand);
      linie(ctx, p, b, knochen);
    };
    glied([[110, 300], [100, 375], [95, 448]], 12);
    glied([[150, 300], [160, 375], [165, 448]], 12);
    ellipse(ctx, 130, 300, 40, 18, rand);
    ellipse(ctx, 130, 298, 35, 14, knochen);
    glied([[130, 130], [130, 290]], 10);
    // Rippen
    for (let i = 0; i < 5; i++) {
      const y = 150 + i * 24;
      const w = 52 - i * 5;
      ctx.beginPath();
      ctx.ellipse(130, y, w, 12, 0, Math.PI * 0.05, Math.PI * 0.95);
      ctx.lineWidth = 9;
      ctx.strokeStyle = rand;
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.strokeStyle = knochen;
      ctx.stroke();
    }
    glied([[80, 135], [180, 135]], 9);
    glied([[80, 138], [55, 215], [45, 290]], 9);
    glied([[180, 138], [205, 210], [215, 270]], 9);
    // Schwert (rostig, Klinge nach oben)
    linie(ctx, [[215, 275], [235, 70]], 12, "#8a8c90");
    linie(ctx, [[195, 262], [240, 268]], 8, "#5a4a30");
    // Schädel
    ellipse(ctx, 130, 75, 46, 50, rand);
    ellipse(ctx, 130, 73, 42, 46, radial(ctx, 130, 73, 46, "#f4ecd6", "#bfb49a"));
    vieleck(ctx, [[105, 100], [155, 100], [150, 125], [110, 125]], knochen);
    ellipse(ctx, 112, 72, 13, 15, "#1c1810");
    ellipse(ctx, 148, 72, 13, 15, "#1c1810");
    ctx.shadowColor = "#60c0ff";
    ctx.shadowBlur = 12;
    ellipse(ctx, 112, 74, 4, 4, "#9adcff");
    ellipse(ctx, 148, 74, 4, 4, "#9adcff");
    ctx.shadowBlur = 0;
    vieleck(ctx, [[130, 86], [124, 98], [136, 98]], "#3a3020");
    for (let i = 0; i < 5; i++) linie(ctx, [[114 + i * 8, 106], [114 + i * 8, 118]], 2, rand);
  },
};

const morvan: Silhouette = {
  breite: 340,
  hoehe: 460,
  zeichne(ctx) {
    // Aura
    const aura = ctx.createRadialGradient(170, 230, 20, 170, 230, 160);
    aura.addColorStop(0, "rgba(150,60,220,0.45)");
    aura.addColorStop(1, "rgba(150,60,220,0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 340, 460);
    // Stab mit Kugel
    linie(ctx, [[270, 455], [280, 90]], 10, "#3a2a1c");
    ctx.shadowColor = "#c070ff";
    ctx.shadowBlur = 30;
    ellipse(ctx, 281, 78, 24, 24, radial(ctx, 281, 78, 24, "#f4d8ff", "#8a30d0"));
    ctx.shadowBlur = 0;
    // Umhang
    ctx.beginPath();
    ctx.moveTo(170, 60);
    ctx.bezierCurveTo(110, 90, 70, 250, 40, 455);
    ctx.lineTo(300, 455);
    ctx.bezierCurveTo(270, 250, 230, 90, 170, 60);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 60, 0, 455);
    g.addColorStop(0, "#3c2456");
    g.addColorStop(1, "#140a20");
    ctx.fillStyle = g;
    ctx.fill();
    // Goldene Säume
    linie(ctx, [[170, 150], [170, 450]], 4, "rgba(220,180,90,0.7)");
    linie(ctx, [[60, 440], [282, 440]], 5, "rgba(220,180,90,0.7)");
    // Arm zum Stab
    linie(ctx, [[200, 200], [268, 250]], 24, "#2a1840");
    ellipse(ctx, 270, 250, 13, 11, "#b8a8c8");
    // Kapuze mit Schatten-Gesicht
    ctx.beginPath();
    ctx.moveTo(170, 12);
    ctx.bezierCurveTo(105, 30, 100, 130, 115, 160);
    ctx.lineTo(225, 160);
    ctx.bezierCurveTo(240, 130, 235, 30, 170, 12);
    ctx.closePath();
    ctx.fillStyle = "#4a2c68";
    ctx.fill();
    ellipse(ctx, 170, 105, 40, 48, "#0c0612");
    ctx.shadowColor = "#d070ff";
    ctx.shadowBlur = 16;
    ellipse(ctx, 155, 100, 8, 4, "#f0c0ff");
    ellipse(ctx, 185, 100, 8, 4, "#f0c0ff");
    ctx.shadowBlur = 0;
  },
};

// V101: Tiere der Außenwelt (Platzhalter, bis die FLUX-Bilder da sind)
const wolf: Silhouette = {
  breite: 380,
  hoehe: 300,
  zeichne(ctx) {
    // Beine & Schwanz
    for (const x of [110, 150, 230, 270]) ellipse(ctx, x, 262, 15, 34, "#4d4a48");
    ctx.beginPath();
    ctx.moveTo(300, 170);
    ctx.bezierCurveTo(360, 150, 365, 90, 340, 70);
    ctx.lineWidth = 24;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#6b6764";
    ctx.stroke();
    ellipse(ctx, 200, 185, 120, 62, radial(ctx, 200, 185, 130, "#9a9590", "#45413e"));
    // Kopf mit Ohren & Schnauze
    vieleck(ctx, [[118, 78], [132, 30], [152, 84]], "#5a5653");
    vieleck(ctx, [[198, 84], [218, 30], [232, 78]], "#5a5653");
    ellipse(ctx, 175, 120, 70, 60, radial(ctx, 175, 120, 75, "#b0aaa4", "#5d5955"));
    ellipse(ctx, 175, 162, 36, 28, "#c9c2ba");
    ellipse(ctx, 175, 148, 12, 9, "#221e1c");
    auge(ctx, 148, 110, 9, "#d79a1c");
    auge(ctx, 202, 110, 9, "#d79a1c");
    vieleck(ctx, [[160, 180], [166, 180], [163, 192]], "#f3eee2");
    vieleck(ctx, [[184, 180], [190, 180], [187, 192]], "#f3eee2");
  },
};

const keiler: Silhouette = {
  breite: 380,
  hoehe: 280,
  zeichne(ctx) {
    for (const x of [110, 150, 230, 270]) ellipse(ctx, x, 246, 16, 30, "#3c2c22");
    ellipse(ctx, 200, 165, 140, 80, radial(ctx, 200, 165, 150, "#7a5a44", "#2e2018"));
    // Borstenkamm
    for (let i = 0; i < 7; i++) vieleck(ctx, [[110 + i * 30, 92], [124 + i * 30, 62], [138 + i * 30, 92]], "#2a1c14");
    ellipse(ctx, 150, 150, 72, 60, radial(ctx, 150, 150, 80, "#8a6a52", "#3a2a20"));
    ellipse(ctx, 150, 188, 40, 28, "#c08c7a");
    ellipse(ctx, 138, 188, 7, 9, "#3a2020");
    ellipse(ctx, 162, 188, 7, 9, "#3a2020");
    auge(ctx, 124, 138, 8, "#8a1010");
    auge(ctx, 176, 138, 8, "#8a1010");
    // Hauer
    linie(ctx, [[118, 200], [104, 176]], 8, "#f4efe2");
    linie(ctx, [[182, 200], [196, 176]], 8, "#f4efe2");
  },
};

const hornisse: Silhouette = {
  breite: 340,
  hoehe: 300,
  zeichne(ctx) {
    // Flügel
    ellipse(ctx, 110, 90, 90, 40, "rgba(220,235,255,0.55)", -0.5);
    ellipse(ctx, 230, 90, 90, 40, "rgba(220,235,255,0.55)", 0.5);
    // Hinterleib mit Streifen
    ellipse(ctx, 170, 205, 62, 80, "#e2b422");
    for (const y of [170, 205, 240]) ellipse(ctx, 170, y, 60, 9, "#1e1a14");
    vieleck(ctx, [[160, 280], [180, 280], [170, 298]], "#1e1a14");
    // Brust & Kopf
    ellipse(ctx, 170, 125, 44, 36, "#5a3a1a");
    ellipse(ctx, 170, 80, 40, 34, "#e2b422");
    ellipse(ctx, 148, 78, 15, 19, "#1a1410");
    ellipse(ctx, 192, 78, 15, 19, "#1a1410");
    linie(ctx, [[160, 52], [140, 20]], 4, "#1e1a14");
    linie(ctx, [[180, 52], [200, 20]], 4, "#1e1a14");
  },
};

const krebs: Silhouette = {
  breite: 400,
  hoehe: 280,
  zeichne(ctx) {
    // Beine
    for (const s of [-1, 1]) for (const i of [0, 1, 2]) linie(ctx, [[200 + s * 80, 190 + i * 14], [200 + s * (150 + i * 12), 250 + i * 8]], 10, "#8a3a22");
    ellipse(ctx, 200, 185, 115, 70, radial(ctx, 200, 185, 120, "#d2683e", "#6a2414"));
    // Scheren
    for (const s of [-1, 1]) {
      linie(ctx, [[200 + s * 90, 160], [200 + s * 140, 110]], 16, "#a2462a");
      ellipse(ctx, 200 + s * 150, 82, 40, 32, radial(ctx, 200 + s * 150, 82, 45, "#e07a48", "#7a2a16"));
      vieleck(ctx, [[200 + s * 130, 60], [200 + s * 160, 30], [200 + s * 175, 70]], "#16100c");
    }
    // Stielaugen
    for (const s of [-1, 1]) {
      linie(ctx, [[200 + s * 22, 130], [200 + s * 30, 100]], 6, "#8a3a22");
      auge(ctx, 200 + s * 30, 96, 9, "#141010");
    }
  },
};

/** V108: großer, moosgrüner Troll mit Knubbelnase und Keule */
const troll: Silhouette = {
  breite: 360,
  hoehe: 520,
  zeichne(ctx) {
    // Beine & Füße
    for (const x of [130, 230]) {
      ellipse(ctx, x, 430, 34, 70, "#4d5e3a");
      ellipse(ctx, x, 500, 48, 18, "#3a4a2c");
    }
    // Bauch & Lendenschurz
    ellipse(ctx, 180, 300, 120, 130, radial(ctx, 180, 300, 140, "#7d9459", "#3e4d2c"));
    vieleck(ctx, [[90, 360], [270, 360], [250, 420], [110, 420]], "#6b4a2a");
    // Arme, Keule
    linie(ctx, [[70, 240], [40, 380]], 44, "#5d7244");
    linie(ctx, [[290, 240], [320, 330]], 44, "#5d7244");
    linie(ctx, [[320, 340], [340, 200]], 22, "#7a5530");
    ellipse(ctx, 342, 180, 30, 46, "#6a4626");
    // Kopf mit Ohren, Nase, Hauern
    ellipse(ctx, 70, 150, 26, 16, "#6d8450", -0.4);
    ellipse(ctx, 290, 150, 26, 16, "#6d8450", 0.4);
    ellipse(ctx, 180, 150, 95, 85, radial(ctx, 180, 150, 100, "#8aa264", "#4a5c34"));
    ellipse(ctx, 180, 168, 28, 24, "#738a50");
    auge(ctx, 145, 130, 10, "#c9a227");
    auge(ctx, 215, 130, 10, "#c9a227");
    vieleck(ctx, [[150, 205], [158, 205], [154, 186]], "#f3eee2");
    vieleck(ctx, [[202, 205], [210, 205], [206, 186]], "#f3eee2");
    // Haarbüschel
    vieleck(ctx, [[150, 72], [180, 40], [210, 72]], "#3a3020");
  },
};

/** T107: graue Riesenassel aus dem Kanal – gewölbter Panzer aus Ringen, viele kurze Beine, lange Fühler */
const assel: Silhouette = {
  breite: 420,
  hoehe: 260,
  zeichne(ctx) {
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) linie(ctx, [[150 + i * 26, 190], [140 + i * 26 + s * 6, 240]], 7, "#4a4c52");
    ellipse(ctx, 220, 170, 160, 70, radial(ctx, 220, 160, 170, "#9a9ca4", "#3c3e46"));
    for (let i = 0; i < 6; i++) linie(ctx, [[110 + i * 40, 112], [104 + i * 40, 232]], 4, "#2e3036");
    ellipse(ctx, 70, 180, 42, 36, radial(ctx, 70, 176, 44, "#8a8c94", "#34363e"));
    linie(ctx, [[48, 160], [10, 90], [30, 40]], 5, "#5a5c64");
    linie(ctx, [[58, 154], [60, 80], [96, 36]], 5, "#5a5c64");
    auge(ctx, 52, 176, 8, "#141418");
    auge(ctx, 80, 176, 8, "#141418");
  },
};

/** T107: Rattenkönig – dicke Ratte auf den Hinterbeinen mit Blechkrone, rotem Umhang und Gabel-Zepter */
const rattenkoenig: Silhouette = {
  breite: 380,
  hoehe: 520,
  zeichne(ctx) {
    vieleck(ctx, [[110, 200], [270, 200], [320, 500], [60, 500]], "#8a2a24");
    linie(ctx, [[180, 470], [260, 500], [340, 470]], 14, "#6b4e3a");
    for (const x of [140, 230]) ellipse(ctx, x, 480, 40, 22, "#5a3e2c");
    ellipse(ctx, 185, 340, 105, 135, radial(ctx, 185, 330, 140, "#9a7656", "#4a3424"));
    ellipse(ctx, 185, 360, 60, 85, "#b8977a");
    linie(ctx, [[95, 280], [60, 360]], 30, "#7a5a40");
    linie(ctx, [[275, 280], [320, 250]], 30, "#7a5a40");
    linie(ctx, [[330, 300], [330, 90]], 8, "#9a9ca4");
    for (const dx of [-14, 0, 14]) linie(ctx, [[330 + dx, 100], [330 + dx, 60]], 5, "#9a9ca4");
    for (const s of [-1, 1]) ellipse(ctx, 185 + s * 62, 105, 30, 34, "#b07a6a");
    ellipse(ctx, 185, 160, 74, 70, radial(ctx, 185, 150, 80, "#a07c5c", "#4e3828"));
    ellipse(ctx, 185, 205, 30, 22, "#c09a80");
    ellipse(ctx, 185, 198, 11, 8, "#2a1a14");
    auge(ctx, 158, 150, 10, "#141010");
    auge(ctx, 212, 150, 10, "#141010");
    vieleck(ctx, [[135, 100], [145, 52], [165, 80], [185, 44], [205, 80], [225, 52], [235, 100]], "#b8b4a4");
  },
};

/** Kapitel „Schatten von Nox“: Irrlicht – grün leuchtende Kugel mit Nebelschweif */
const irrlicht: Silhouette = {
  breite: 260,
  hoehe: 320,
  zeichne(ctx) {
    vieleck(ctx, [[100, 170], [160, 170], [150, 310], [130, 250], [110, 300]], "rgba(150,230,200,0.35)");
    ellipse(ctx, 130, 130, 110, 110, radial(ctx, 130, 130, 120, "rgba(230,255,230,0.95)", "rgba(80,200,150,0.1)"));
    ellipse(ctx, 130, 130, 55, 55, radial(ctx, 130, 125, 60, "#f4fff4", "#7ee0b0"));
    auge(ctx, 112, 122, 7, "#1c5a44");
    auge(ctx, 148, 122, 7, "#1c5a44");
  },
};

/** Moorkröte – breite warzige Kröte, sitzend */
const moorkroete: Silhouette = {
  breite: 420,
  hoehe: 300,
  zeichne(ctx) {
    for (const s of [-1, 1]) ellipse(ctx, 210 + s * 130, 250, 70, 40, "#4e5a2c");
    ellipse(ctx, 210, 190, 170, 100, radial(ctx, 210, 170, 180, "#8a9a4a", "#3a4420"));
    for (const [x, y] of [[150, 150], [260, 140], [200, 220], [300, 200], [120, 210]] as [number, number][]) ellipse(ctx, x, y, 12, 10, "#6a7a36");
    linie(ctx, [[130, 230], [210, 250], [290, 230]], 6, "#2a3014");
    for (const s of [-1, 1]) {
      ellipse(ctx, 210 + s * 70, 110, 34, 32, "#7a8a40");
      auge(ctx, 210 + s * 70, 106, 18, "#c9a227");
    }
  },
};

/** Schattenwolf – dunkler Wolf mit violetten Augen */
const schattenwolf: Silhouette = {
  breite: 460,
  hoehe: 320,
  zeichne(ctx) {
    for (const x of [130, 190, 300, 350]) linie(ctx, [[x, 200], [x, 300]], 26, "#1e1626");
    ellipse(ctx, 250, 180, 150, 70, radial(ctx, 250, 170, 160, "#4a3a5e", "#120c1a"));
    linie(ctx, [[390, 170], [440, 110]], 22, "#2a2036");
    ellipse(ctx, 110, 150, 70, 58, radial(ctx, 110, 140, 70, "#4a3a5e", "#140e1c"));
    vieleck(ctx, [[70, 110], [80, 60], [100, 100]], "#2a2036");
    vieleck(ctx, [[120, 100], [140, 55], [150, 100]], "#2a2036");
    auge(ctx, 90, 145, 9, "#c07aff");
    auge(ctx, 130, 145, 9, "#c07aff");
  },
};

/** Verhexter Besen – Stiel mit Strohbündel und Augen */
const besen: Silhouette = {
  breite: 240,
  hoehe: 520,
  zeichne(ctx) {
    linie(ctx, [[120, 20], [120, 300]], 20, "#6b4a2a");
    vieleck(ctx, [[80, 290], [160, 290], [210, 500], [30, 500]], "#c9a24a");
    for (let i = 0; i < 9; i++) linie(ctx, [[90 + i * 8, 300], [40 + i * 20, 495]], 3, "#8a6a2a");
    linie(ctx, [[78, 300], [162, 300]], 12, "#5a3a1a");
    auge(ctx, 100, 360, 10, "#e8d040");
    auge(ctx, 140, 360, 10, "#e8d040");
  },
};

/** Muschelgolem – Steinriese mit Muscheln und Algen */
const muschelgolem: Silhouette = {
  breite: 420,
  hoehe: 560,
  zeichne(ctx) {
    for (const x of [150, 270]) vieleck(ctx, [[x - 45, 360], [x + 45, 360], [x + 50, 550], [x - 50, 550]], "#5a6e62");
    vieleck(ctx, [[90, 140], [330, 140], [360, 380], [60, 380]], radial(ctx, 210, 230, 220, "#8aa294", "#3a4a42"));
    for (const s of [-1, 1]) vieleck(ctx, [[210 + s * 120, 160], [210 + s * 190, 180], [210 + s * 200, 420], [210 + s * 130, 420]], "#6a8274");
    ellipse(ctx, 210, 100, 80, 64, radial(ctx, 210, 90, 80, "#9ab0a2", "#44564c"));
    for (const [x, y] of [[150, 200], [260, 250], [190, 320], [300, 180]] as [number, number][]) ellipse(ctx, x, y, 18, 14, "#e8dcc8");
    auge(ctx, 185, 100, 10, "#4ae0e0");
    auge(ctx, 235, 100, 10, "#4ae0e0");
  },
};

/** Schattenaal – dunkler Aal in S-Form mit violetten Streifen */
const schattenaal: Silhouette = {
  breite: 420,
  hoehe: 420,
  zeichne(ctx) {
    linie(ctx, [[60, 360], [140, 300], [260, 320], [330, 240], [280, 150], [170, 130], [140, 70]], 46, "#1a1a2e");
    linie(ctx, [[60, 360], [140, 300], [260, 320], [330, 240], [280, 150], [170, 130], [140, 70]], 8, "#9a5ae0");
    ellipse(ctx, 140, 70, 40, 30, "#22223a");
    auge(ctx, 128, 64, 7, "#c07aff");
  },
};

/** Schattenwächter – hoher Ritter aus Schatten mit Dreizack */
const schattenwaechter: Silhouette = {
  breite: 400,
  hoehe: 600,
  zeichne(ctx) {
    vieleck(ctx, [[120, 160], [280, 160], [330, 590], [70, 590]], radial(ctx, 200, 300, 280, "#3a2a4e", "#0c0814"));
    vieleck(ctx, [[130, 60], [200, 10], [270, 60], [260, 180], [140, 180]], "#1a1226");
    linie(ctx, [[340, 40], [340, 590]], 10, "#2a2036");
    for (const dx of [-22, 0, 22]) linie(ctx, [[340 + dx, 60], [340 + dx, 10]], 7, "#4a3a5e");
    linie(ctx, [[318, 60], [362, 60]], 7, "#4a3a5e");
    auge(ctx, 180, 110, 9, "#c07aff");
    auge(ctx, 220, 110, 9, "#c07aff");
  },
};

/** Kapitel „Der Waldkristall“: Steinbeißer – Wurm aus Steinplatten mit rundem Maul */
const steinbeisser: Silhouette = {
  breite: 360,
  hoehe: 460,
  zeichne(ctx) {
    for (let i = 0; i < 6; i++) ellipse(ctx, 180 + Math.sin(i) * 30, 430 - i * 62, 92 - i * 6, 46, i % 2 ? "#6e6a62" : "#8a857a");
    ellipse(ctx, 180, 90, 70, 60, radial(ctx, 180, 80, 80, "#9a948a", "#4a463e"));
    ellipse(ctx, 180, 112, 34, 26, "#1e1a16");
    auge(ctx, 150, 66, 9, "#e0a030");
    auge(ctx, 210, 66, 9, "#e0a030");
  },
};

/** Glimmerkäfer – runder Käfer mit Kristallen auf dem Panzer */
const glimmerkaefer: Silhouette = {
  breite: 420,
  hoehe: 300,
  zeichne(ctx) {
    for (const s of [-1, 1]) for (const dy of [0, 40, 80]) linie(ctx, [[210 + s * 90, 170 + dy], [210 + s * 170, 210 + dy]], 8, "#2a2436");
    ellipse(ctx, 210, 170, 130, 100, radial(ctx, 200, 150, 140, "#6a5a9a", "#241c3a"));
    for (const [x, y] of [[170, 120], [230, 110], [200, 160], [260, 170], [150, 180]] as [number, number][]) {
      vieleck(ctx, [[x, y - 26], [x + 12, y], [x, y + 10], [x - 12, y]], "#9ad0ff");
    }
    ellipse(ctx, 210, 80, 44, 34, "#2e2640");
    auge(ctx, 192, 74, 7, "#7ac8ff");
    auge(ctx, 228, 74, 7, "#7ac8ff");
  },
};

/** Schattenkrähe – schwarze Krähe mit ausgebreiteten Flügeln und violetten Augen */
const schattenkraehe: Silhouette = {
  breite: 460,
  hoehe: 300,
  zeichne(ctx) {
    vieleck(ctx, [[230, 140], [20, 60], [60, 120], [10, 150], [90, 170], [200, 190]], "#1a1622");
    vieleck(ctx, [[230, 140], [440, 60], [400, 120], [450, 150], [370, 170], [260, 190]], "#1a1622");
    ellipse(ctx, 230, 170, 60, 80, radial(ctx, 230, 150, 90, "#3a3048", "#0e0a14"));
    ellipse(ctx, 230, 100, 40, 36, "#24202e");
    vieleck(ctx, [[230, 104], [258, 116], [230, 124]], "#4a4452");
    auge(ctx, 218, 94, 7, "#c07aff");
  },
};

/** Wurzelwicht – knubbeliger Wicht aus Wurzeln mit grünen Augen */
const wurzelwicht: Silhouette = {
  breite: 340,
  hoehe: 380,
  zeichne(ctx) {
    for (const s of [-1, 1]) {
      linie(ctx, [[170 + s * 40, 260], [170 + s * 70, 370]], 16, "#4a3420");
      linie(ctx, [[170 + s * 70, 180], [170 + s * 150, 240], [170 + s * 160, 300]], 14, "#4a3420");
    }
    ellipse(ctx, 170, 190, 100, 100, radial(ctx, 160, 170, 120, "#7a5a3a", "#2e2014"));
    ellipse(ctx, 170, 100, 50, 22, "#4e7a34");
    auge(ctx, 140, 180, 12, "#8aff6a");
    auge(ctx, 200, 180, 12, "#8aff6a");
  },
};

/** Borkenkäfer – großer brauner Käfer mit Zangen */
const borkenkaefer: Silhouette = {
  breite: 440,
  hoehe: 320,
  zeichne(ctx) {
    for (const s of [-1, 1]) for (const dy of [0, 45, 90]) linie(ctx, [[220 + s * 100, 170 + dy], [220 + s * 190, 200 + dy]], 10, "#2a1e12");
    ellipse(ctx, 220, 190, 140, 110, radial(ctx, 210, 170, 150, "#7a5634", "#2a1a0c"));
    linie(ctx, [[220, 90], [220, 290]], 4, "#1e140a");
    ellipse(ctx, 220, 80, 56, 40, "#3a2816");
    for (const s of [-1, 1]) linie(ctx, [[220 + s * 30, 50], [220 + s * 60, 10], [220 + s * 20, 0]], 10, "#2a1e12");
    auge(ctx, 200, 76, 7, "#e0c060");
    auge(ctx, 240, 76, 7, "#e0c060");
  },
};

/** Dornenranke – Ranken mit Dornen und violetter Knospe */
const dornenranke: Silhouette = {
  breite: 380,
  hoehe: 520,
  zeichne(ctx) {
    ellipse(ctx, 190, 490, 120, 30, "#2e2014");
    for (const [dx, w] of [[-80, 12], [0, 18], [80, 12]] as [number, number][]) {
      linie(ctx, [[190 + dx, 490], [190 + dx * 0.4, 340], [190 + dx * 1.2, 220], [190 + dx * 0.2, 120]], w, "#24361c");
    }
    for (let i = 0; i < 10; i++) vieleck(ctx, [[120 + i * 16, 420 - i * 30], [108 + i * 16, 412 - i * 30], [120 + i * 16, 404 - i * 30]], "#5a6a3a");
    ellipse(ctx, 190, 90, 56, 74, radial(ctx, 180, 70, 80, "#a05ac8", "#3a1a4a"));
  },
};

/** Pilzling – laufender Pilz mit leuchtendem blauem Hut */
const pilzling: Silhouette = {
  breite: 320,
  hoehe: 360,
  zeichne(ctx) {
    for (const s of [-1, 1]) linie(ctx, [[160 + s * 30, 280], [160 + s * 46, 350]], 14, "#d8d4c8");
    ellipse(ctx, 160, 230, 60, 80, "#ece6d6");
    ellipse(ctx, 160, 130, 150, 90, radial(ctx, 150, 110, 150, "#9ae0ff", "#2a6aa0"));
    for (const [x, y] of [[110, 100], [190, 90], [150, 150], [230, 130]] as [number, number][]) ellipse(ctx, x, y, 14, 10, "#f4fbff");
    auge(ctx, 140, 220, 7, "#2a3a4a");
    auge(ctx, 180, 220, 7, "#2a3a4a");
  },
};

/** Schattenranke – riesige dunkle Blüte mit einem violetten Auge und Dornenranken */
const schattenranke: Silhouette = {
  breite: 560,
  hoehe: 600,
  zeichne(ctx) {
    for (const [ex, ey] of [[20, 200], [540, 220], [60, 560], [500, 560], [280, 590]] as [number, number][]) {
      linie(ctx, [[280, 320], [(280 + ex) / 2, (320 + ey) / 2 - 40], [ex, ey]], 22, "#16101e");
    }
    for (let i = 0; i < 8; i++) {
      const w = (i / 8) * Math.PI * 2;
      ellipse(ctx, 280 + Math.cos(w) * 110, 280 + Math.sin(w) * 110, 90, 50, "#2a1a3a", w);
    }
    ellipse(ctx, 280, 280, 100, 100, radial(ctx, 280, 270, 110, "#4a2a6a", "#100818"));
    auge(ctx, 280, 280, 34, "#c07aff");
  },
};

export const SILHOUETTEN: Record<MonsterBild, Silhouette> = {
  ratte, schleim, kobold, spinne, golem, skelett, morvan, wolf, keiler, hornisse, krebs, troll, assel, rattenkoenig,
  irrlicht, moorkroete, schattenwolf, besen, muschelgolem, schattenaal, schattenwaechter,
  steinbeisser, glimmerkaefer, schattenkraehe, wurzelwicht, borkenkaefer, dornenranke, pilzling, schattenranke,
};
