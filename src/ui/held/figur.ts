import type { Platz } from "../../typen";

/**
 * Selbst gezeichnete Helden-Silhouette für den Held-Bogen (V53): heroische Gestalt mit Umhang, dunkel mit warmem Randlicht.
 * Gleiche Figur für alle Helden. Raster 200×240; die Plätze liegen in Prozent darüber (`PLATZ_ORT`).
 */
export const FIGUR_SVG = `<svg class="hb-figur-svg" viewBox="0 0 200 240" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
<defs>
  <linearGradient id="hb-figur-koerper" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#4a3d30"/><stop offset="1" stop-color="#1c1713"/>
  </linearGradient>
  <radialGradient id="hb-figur-licht" cx="0.5" cy="0.35" r="0.6">
    <stop offset="0" stop-color="#e8b94f" stop-opacity="0.22"/><stop offset="1" stop-color="#e8b94f" stop-opacity="0"/>
  </radialGradient>
</defs>
<ellipse cx="100" cy="110" rx="96" ry="118" fill="url(#hb-figur-licht)"/>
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

/** Mitte jedes Platzes in Prozent der Figur (x von links, y von oben). Rechte Hand der Figur = links im Bild. */
export const PLATZ_ORT: Record<Platz, { x: number; y: number }> = {
  helm: { x: 50, y: 11 },
  amulett: { x: 50, y: 28 },
  koerper: { x: 50, y: 46 },
  fern: { x: 85, y: 17 },
  nah: { x: 14, y: 55 },
  schild: { x: 86, y: 55 },
  ring: { x: 14, y: 77 },
};

/** Symbol für leere Plätze (gedimmt im gestrichelten Umriss) */
export const PLATZ_SYMBOL: Record<Platz, string> = {
  nah: "schwert", fern: "bogen", koerper: "ruestung", schild: "schild", helm: "helm", ring: "ring", amulett: "amulett",
};
