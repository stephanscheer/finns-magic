import type { HeldId, Platz } from "../../typen";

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

/**
 * Mitte jedes Platzes in Prozent der Figur (x von links, y von oben) für eine frontal stehende Ganzkörper-Figur
 * im Format 3:4 (Kopf oben, Füße unten). Rechte Hand der Figur = links im Bild.
 */
export const PLATZ_ORT: Record<Platz, { x: number; y: number }> = {
  helm: { x: 50, y: 10 },
  amulett: { x: 50, y: 23.5 },
  koerper: { x: 50, y: 37.5 },
  fern: { x: 84, y: 15 },
  nah: { x: 16, y: 53 },
  schild: { x: 84, y: 53 },
  ring: { x: 16, y: 70 },
};

/** Symbol für leere Plätze (gedimmt im gestrichelten Umriss) */
export const PLATZ_SYMBOL: Record<Platz, string> = {
  nah: "schwert", fern: "bogen", koerper: "ruestung", schild: "schild", helm: "helm", ring: "ring", amulett: "amulett",
};

/**
 * Figur des Helden: Ganzkörperbild `img/figur-<id>.webp` (freigestellt) über warmem Lichtschein.
 * Fehlt das Bild → Silhouette mit kleinem Porträt. Die Plätze legt der Aufrufer darüber (absolut, Prozent).
 */
export function figurEl(id: HeldId, name: string): HTMLElement {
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

  const bild = document.createElement("img");
  bild.className = "hb-figur-bild";
  bild.alt = "";
  bild.src = `img/figur-${id}.webp`;
  bild.addEventListener("load", () => figur.classList.add("mit-bild"));
  bild.addEventListener("error", () => bild.remove());
  // aus dem Cache sofort da → kein Aufblitzen der Silhouette
  if (bild.complete && bild.naturalWidth) figur.classList.add("mit-bild");
  figur.append(bild, portraet);
  return figur;
}
