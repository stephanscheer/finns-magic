import type { HeldId, Platz } from "../../typen";
import { BILD_DA } from "./gegenstand";

/**
 * Rückfall-Silhouette (V53/V34), falls `img/figur-<id>.webp` fehlt: heroische Gestalt mit Umhang, dunkel mit warmem Randlicht.
 * Gezeichnet im Raster 200×250 und auf das Bildformat 3:4 gestreckt, damit die Plätze (`PLATZ_ORT`) für Bild & Silhouette passen.
 */
const FIGUR_SVG = `<svg class="hb-figur-svg" viewBox="0 -5 200 250" preserveAspectRatio="none" aria-hidden="true" focusable="false">
<defs>
  <linearGradient id="hb-figur-koerper" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#4a3d30"/><stop offset="1" stop-color="#1c1713"/>
  </linearGradient>
</defs>
<ellipse cx="100" cy="233" rx="52" ry="5" fill="#000" opacity="0.5"/>
<path d="M64 54L136 54L162 228Q100 236 38 228Z" fill="#14100d" stroke="#5a4630" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M100 52C120 52 138 54 146 62L160 96L171 127L162 134L148 104L140 82L136 120L140 150L128 230L108 230L102 157L98 157L92 230L72 230L60 150L64 120L60 82L52 104L38 134L29 127L40 96L54 62C62 54 80 52 100 52Z"
  fill="url(#hb-figur-koerper)" stroke="#b08d55" stroke-opacity="0.55" stroke-width="1.5" stroke-linejoin="round"/>
<rect x="92" y="42" width="16" height="12" fill="#3a3028"/>
<circle cx="100" cy="29" r="17" fill="#4a3d30" stroke="#b08d55" stroke-opacity="0.55" stroke-width="1.5"/>
<circle cx="166" cy="131" r="7" fill="#3a3028" stroke="#b08d55" stroke-opacity="0.55" stroke-width="1.2"/>
<circle cx="34" cy="131" r="7" fill="#3a3028" stroke="#b08d55" stroke-opacity="0.55" stroke-width="1.2"/>
<path d="M64 120H136" stroke="#7d6440" stroke-width="3" opacity="0.7"/>
</svg>`;

type Orte = Record<Platz, { x: number; y: number }>;

/** Rückfall-Silhouette: Mitte jedes Platzes in Prozent des 3:4-Rahmens. Rechte Hand der Figur = links im Bild. */
const SILHOUETTE_ORT: Orte = {
  helm: { x: 50, y: 10 },
  amulett: { x: 50, y: 23.5 },
  koerper: { x: 50, y: 37.5 },
  fern: { x: 84, y: 15 },
  nah: { x: 16, y: 53 },
  schild: { x: 84, y: 53 },
  ring: { x: 16, y: 70 },
};

/**
 * Pose eines Figurbildes in Prozent des Bildes (x von links, y von oben): Kopfmitte (x), Hals & Brust (y),
 * rechte Hand der Figur (= links im Bild), linke Hand bzw. Schild (rechts im Bild), Fernwaffe an der Schulter.
 * `w` = Bildbreite in px bei 900 px Höhe (für den Helm-Abstand). Helm sitzt NEBEN dem Kopf, damit das Gesicht frei bleibt.
 */
type Pose = { w: number; kopf: number; hals: number; brust: number; links: [number, number]; rechts: [number, number]; fern: [number, number]; helmRechts?: boolean };

/** Helm-Mitte so weit neben der Kopfmitte, dass die Kachel (≈ 15 % der Rahmenbreite) das Gesicht nicht verdeckt */
const HELM_ABSTAND_RAHMEN = 17;

export function orte(p: Pose): Orte {
  const k = p.w / 900 / (3 / 4);
  return {
    helm: { x: p.kopf + (p.helmRechts ? 1 : -1) * (HELM_ABSTAND_RAHMEN / k), y: 7 },
    amulett: { x: p.kopf, y: p.hals },
    koerper: { x: p.kopf, y: p.brust },
    fern: { x: p.fern[0], y: p.fern[1] },
    nah: { x: p.links[0], y: p.links[1] },
    ring: { x: p.links[0], y: p.links[1] + 13 },
    schild: { x: p.rechts[0], y: p.rechts[1] },
  };
}

/**
 * Plätze je Figurbild (Schlüssel = Dateiname ohne `figur-`/`.webp`: Grundfigur `<held>`, Variante `<held>-<rüstung>`, V67).
 * Unbekannte Variante → Werte der Grundfigur des Helden. Die Umrechnung in den 3:4-Rahmen macht CSS über `--k`.
 */
export const FIGUR_POSEN = {
    // Torvik: Axt über der rechten Schulter (im Bild rechts), Fernwaffe daneben
    torvik: { w: 412, kopf: 50, hals: 24, brust: 37, links: [9, 54], rechts: [91, 52], fern: [88, 26] },
    "torvik-drachenschuppen": { w: 466, kopf: 44, hals: 25, brust: 38.5, links: [7, 52], rechts: [84, 50], fern: [90, 28] },
    "torvik-kettenhemd": { w: 457, kopf: 40, hals: 25, brust: 38.5, links: [8, 52], rechts: [82, 52], fern: [90, 28] },
    "torvik-lederruestung": { w: 478, kopf: 46, hals: 25, brust: 38.5, links: [7, 52], rechts: [82, 52], fern: [90, 28] },
    "torvik-mithrilhemd": { w: 452, kopf: 44, hals: 25, brust: 38.5, links: [7, 52], rechts: [84, 52], fern: [90, 28] },
    // hier liegt die Axt links im Bild → Fernwaffe links, Helm rechts vom Kopf
    "torvik-plattenpanzer": { w: 469, kopf: 54, hals: 25, brust: 38.5, links: [18, 56], rechts: [87, 56], fern: [10, 26], helmRechts: true },
    "torvik-robe": { w: 461, kopf: 42, hals: 25, brust: 38.5, links: [7, 52], rechts: [79, 52], fern: [90, 28] },
    "torvik-schuppenpanzer": { w: 458, kopf: 45, hals: 25, brust: 38.5, links: [6, 50], rechts: [80, 52], fern: [90, 28] },
    // Lysa: schmal, Hände seitlich bzw. offen nach vorn
    lysa: { w: 269, kopf: 50, hals: 21, brust: 34.5, links: [8, 52], rechts: [92, 52], fern: [95, 24] },
    "lysa-lederruestung": { w: 399, kopf: 52, hals: 21, brust: 34, links: [6, 47], rechts: [91, 47], fern: [92, 24] },
    "lysa-mithrilhemd": { w: 242, kopf: 50, hals: 21, brust: 35, links: [8, 52], rechts: [92, 52], fern: [104, 25] },
    "lysa-robe": { w: 272, kopf: 50, hals: 21, brust: 35, links: [12, 52], rechts: [88, 52], fern: [95, 24] },
    "lysa-schuppenpanzer": { w: 389, kopf: 51, hals: 22, brust: 35.5, links: [8, 45], rechts: [92, 45], fern: [92, 24] },
    // Hagen: Schild am linken Arm (im Bild rechts), Schild-Platz auf dem Schild
    hagen: { w: 421, kopf: 45, hals: 24, brust: 37, links: [8, 56], rechts: [78, 48], fern: [86, 18] },
    "hagen-drachenschuppen": { w: 445, kopf: 47, hals: 24, brust: 37.5, links: [8, 60], rechts: [80, 45], fern: [88, 18] },
    "hagen-kettenhemd": { w: 446, kopf: 48, hals: 24, brust: 37.5, links: [25, 57], rechts: [75, 47], fern: [88, 18] },
    "hagen-lederruestung": { w: 447, kopf: 46, hals: 24, brust: 37.5, links: [11, 60], rechts: [78, 49], fern: [88, 18] },
    "hagen-magierrobe": { w: 438, kopf: 45, hals: 24, brust: 37.5, links: [20, 52], rechts: [76, 49], fern: [88, 18] },
    "hagen-mithrilhemd": { w: 439, kopf: 44, hals: 24, brust: 37.5, links: [16, 52], rechts: [76, 47], fern: [88, 18] },
    "hagen-plattenpanzer": { w: 451, kopf: 47, hals: 24, brust: 37.5, links: [6, 57], rechts: [76, 49], fern: [88, 18] },
    "hagen-robe": { w: 446, kopf: 47, hals: 24, brust: 37.5, links: [11, 59], rechts: [78, 49], fern: [88, 18] },
    "hagen-runenrobe": { w: 436, kopf: 45, hals: 24, brust: 37.5, links: [21, 54], rechts: [83, 48], fern: [88, 18] },
    "hagen-schuppenpanzer": { w: 443, kopf: 45, hals: 24, brust: 37.5, links: [7, 59], rechts: [80, 48], fern: [88, 18] },
    "hagen-sternenrobe": { w: 435, kopf: 46, hals: 24, brust: 37.5, links: [23, 51], rechts: [78, 52], fern: [88, 18] },
    // Mira: Stab in der rechten Hand (im Bild links, hoch), linke Hand unten
    mira: { w: 447, kopf: 56, hals: 22, brust: 36, links: [12, 37], rechts: [84, 55], fern: [88, 22] },
    "mira-magierrobe": { w: 450, kopf: 58, hals: 22, brust: 36, links: [12, 34], rechts: [82, 56], fern: [90, 24] },
    "mira-robe": { w: 437, kopf: 52, hals: 22, brust: 36, links: [9, 32], rechts: [84, 60], fern: [90, 24] },
    "mira-runenrobe": { w: 457, kopf: 56, hals: 22, brust: 36, links: [14, 34], rechts: [83, 58], fern: [90, 24] },
    "mira-sternenrobe": { w: 444, kopf: 58, hals: 22, brust: 36, links: [12, 34], rechts: [80, 56], fern: [90, 24] },
} satisfies Record<string, Pose>;

const BILD_ORT: Record<string, Orte> = Object.fromEntries(Object.entries(FIGUR_POSEN).map(([bild, pose]) => [bild, orte(pose)]));

/** Plätze eines geladenen Figurbildes als CSS-Variablen `--x-<platz>`/`--y-<platz>` an die Figur (Rückfall: Grundfigur). */
function setzeOrte(figur: HTMLElement, id: HeldId, bild: string): void {
  const o = BILD_ORT[bild] ?? BILD_ORT[id]!;
  for (const [p, { x, y }] of Object.entries(o)) {
    figur.style.setProperty(`--x-${p}`, String(x));
    figur.style.setProperty(`--y-${p}`, String(y));
  }
}

/** Setzt die Lage eines Platzes: Silhouette direkt, Bild über die Variablen der Figur (siehe `setzeOrte`, heldbogen.css). */
export function platziere(el: HTMLElement, p: Platz): void {
  const s = SILHOUETTE_ORT[p];
  el.style.setProperty("--bx", `var(--x-${p})`);
  el.style.setProperty("--by", `var(--y-${p})`);
  el.style.setProperty("--sx", String(s.x));
  el.style.setProperty("--sy", String(s.y));
}

/** Symbol für leere Plätze (gedimmt im gestrichelten Umriss) */
export const PLATZ_SYMBOL: Record<Platz, string> = {
  nah: "schwert", fern: "bogen", koerper: "ruestung", schild: "schild", helm: "helm", ring: "ring", amulett: "amulett",
};

/**
 * Figur des Helden über warmem Lichtschein: `img/figur-<id>-<koerper>.webp` (in seiner Körperrüstung, V67),
 * sonst Grundfigur `img/figur-<id>.webp`, sonst Silhouette mit kleinem Porträt. Plätze legt der Aufrufer darüber;
 * alle Varianten haben dieselbe Pose, daher gleiche `BILD_ORT`.
 */
export function figurEl(id: HeldId, name: string, koerper?: string): HTMLElement {
  const figur = document.createElement("div");
  figur.className = "hb-figur";
  figur.innerHTML = FIGUR_SVG;

  const portraet = document.createElement("span");
  portraet.className = "hb-figur-portraet";
  portraet.textContent = name[0]!;
  const kopf = document.createElement("img");
  kopf.alt = "";
  kopf.src = `img/portraet-${id}.webp`;
  kopf.addEventListener("error", () => kopf.remove());
  portraet.append(kopf);

  // V67: zuerst Figur in der angelegten Körperrüstung, dann Grundfigur, dann Silhouette (fehlende Bilder merkt sich BILD_DA)
  const quellen = [...(koerper ? [`img/figur-${id}-${koerper}.webp`] : []), `img/figur-${id}.webp`].filter((q) => BILD_DA.get(q) !== false);
  const bild = document.createElement("img");
  bild.className = "hb-figur-bild";
  bild.alt = "";
  // Bild im 3:4-Rahmen (object-fit: contain, volle Höhe): --k = Bildbreite / Rahmenbreite
  const mitBild = () => {
    const src = bild.getAttribute("src")!;
    BILD_DA.set(src, true);
    setzeOrte(figur, id, src.slice(src.lastIndexOf("/figur-") + 7, -".webp".length));
    figur.style.setProperty("--k", String(bild.naturalWidth / bild.naturalHeight / (3 / 4)));
    figur.classList.add("mit-bild");
  };
  const naechste = () => {
    const q = quellen.shift();
    if (q) bild.src = q;
    else bild.remove();
  };
  bild.addEventListener("load", mitBild);
  bild.addEventListener("error", () => {
    BILD_DA.set(bild.getAttribute("src")!, false);
    naechste();
  });
  figur.append(bild, portraet);
  naechste();
  // aus dem Cache sofort da → kein Aufblitzen der Silhouette
  if (bild.parentNode && bild.complete && bild.naturalWidth) mitBild();
  return figur;
}
