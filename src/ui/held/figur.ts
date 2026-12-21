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
 * Ganzkörperbilder: Mitte jedes Platzes in Prozent des Bildes (x von links, y von oben), je Held nach seiner Pose
 * (Kopf, Hals, Brust, Hände, Schulter). Die Umrechnung in den 3:4-Rahmen macht CSS über `--k` (Bildbreite/Rahmenbreite).
 */
const BILD_ORT: Record<HeldId, Orte> = {
  torvik: {
    helm: { x: 50, y: 8 }, amulett: { x: 50, y: 21.5 }, koerper: { x: 50, y: 35 }, fern: { x: 84, y: 22 },
    nah: { x: 9, y: 54 }, schild: { x: 91, y: 52 }, ring: { x: 9, y: 67 },
  },
  lysa: {
    helm: { x: 50, y: 9 }, amulett: { x: 50, y: 21.5 }, koerper: { x: 50, y: 34.5 }, fern: { x: 95, y: 24 },
    nah: { x: 8, y: 52 }, schild: { x: 92, y: 52 }, ring: { x: 8, y: 65 },
  },
  hagen: {
    helm: { x: 45, y: 9 }, amulett: { x: 45, y: 22.5 }, koerper: { x: 45, y: 36 }, fern: { x: 82, y: 22 },
    nah: { x: 8, y: 56 }, schild: { x: 78, y: 48 }, ring: { x: 8, y: 69 },
  },
  mira: {
    helm: { x: 56, y: 8 }, amulett: { x: 56, y: 21.5 }, koerper: { x: 56, y: 35 }, fern: { x: 86, y: 22 },
    nah: { x: 12, y: 37 }, schild: { x: 84, y: 55 }, ring: { x: 12, y: 50 },
  },
};

/** Setzt die Lage eines Platzes für Bild & Silhouette (CSS-Variablen, siehe heldbogen.css). */
export function platziere(el: HTMLElement, id: HeldId, p: Platz): void {
  const b = BILD_ORT[id][p];
  const s = SILHOUETTE_ORT[p];
  el.style.setProperty("--bx", String(b.x));
  el.style.setProperty("--by", String(b.y));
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
    BILD_DA.set(bild.getAttribute("src")!, true);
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
