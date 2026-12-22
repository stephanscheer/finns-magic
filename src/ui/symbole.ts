/**
 * Gegenstand-Symbole als selbst gezeichnete SVGs (⊥ FLUX). Raster 48×48, kräftige Farben & dunkle Kontur → gut lesbar auf dunklem Grund.
 * Die ids stehen in `GegenstandDef.icon`; dazu `gold` & `edelstein` für Funde.
 */

const METALL = `fill="#dfe4ea" stroke="#5d6670" stroke-width="1.5" stroke-linejoin="round"`;
const HOLZ = `fill="#b5793a" stroke="#5a3616" stroke-width="1.5" stroke-linejoin="round"`;
const GOLD = `fill="#e8b94f" stroke="#7a5714" stroke-width="1.5" stroke-linejoin="round"`;
const LINIE = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;
/** Bewegungs-Striche für Wurfwaffen */
const WURF = `<path d="M3 30h9M5 36h8M3 42h7" ${LINIE} stroke="#f1e6cc" stroke-width="2" opacity="0.7"/>`;

function klinge(oben: number, unten: number): string {
  // senkrechte Klinge mit Spitze, Parierstange, Griff, Knauf – Mitte x = 24
  return `<path d="M24 ${oben}L26.8 ${oben + 5}V${unten}H21.2V${oben + 5}Z" ${METALL}/>
<path d="M24 ${oben + 5}V${unten - 1}" stroke="#9aa5b1" stroke-width="1"/>
<rect x="15" y="${unten}" width="18" height="4" rx="2" ${GOLD}/>
<rect x="22.2" y="${unten + 4}" width="3.6" height="${44 - unten - 8}" fill="#6e4520" stroke="#3a220c" stroke-width="1"/>
<circle cx="24" cy="${44 - 2}" r="3" ${GOLD}/>`;
}

function axt(): string {
  return `<rect x="22" y="5" width="4" height="40" rx="1.5" ${HOLZ}/>
<path d="M26 8C34 5 42 10 43 22C37 19 31 20 26 23Z" ${METALL}/>
<path d="M22 10L15 12.5L15 17.5L22 20Z" ${METALL}/>`;
}

function trank(farbe: string): string {
  return `<rect x="19" y="3" width="10" height="5" rx="1.5" fill="#8a5a2b" stroke="#3a220c" stroke-width="1.2"/>
<path d="M20.5 8H27.5V17A13 13 0 1 1 20.5 17Z" fill="#2a3440" stroke="#cfe3ef" stroke-width="2" stroke-linejoin="round"/>
<path d="M11.6 30A12.4 12.4 0 0 0 36.4 30C36.4 28 33 26 24 27C15 28 11.6 28 11.6 30Z" fill="${farbe}"/>
<circle cx="18" cy="24" r="2.2" fill="#ffffff" opacity="0.6"/>`;
}

const ZEICHNUNG: Record<string, string> = {
  schwert: `<g transform="rotate(45 24 24)">${klinge(2, 30)}</g>`,
  dolch: `<g transform="rotate(45 24 24)">${klinge(10, 30)}</g>`,
  axt: `<g transform="rotate(25 24 24)">${axt()}</g>`,
  wurfaxt: `<g transform="translate(10 4) scale(0.78) rotate(35 24 24)">${axt()}</g>${WURF}`,
  wurfdolch: `<g transform="translate(10 2) scale(0.78) rotate(45 24 24)">${klinge(10, 30)}</g>${WURF}`,
  keule: `<g transform="rotate(30 24 24)">
<path d="M22 45L21 24C15 18 17 4 24 4C31 4 33 18 27 24L26 45Z" ${HOLZ}/>
<circle cx="20" cy="12" r="1.8" fill="#dfe4ea"/><circle cx="28" cy="12" r="1.8" fill="#dfe4ea"/><circle cx="24" cy="18" r="1.8" fill="#dfe4ea"/></g>`,
  hammer: `<g transform="rotate(25 24 24)">
<rect x="22" y="10" width="4" height="36" rx="1.5" ${HOLZ}/>
<rect x="11" y="4" width="26" height="11" rx="2" ${METALL}/>
<path d="M14 6V13M34 6V13" stroke="#9aa5b1" stroke-width="1.2"/></g>`,
  stab: `<circle cx="33" cy="10" r="8" fill="#7fd3ff" opacity="0.25"/>
<path d="M12 45L31 13" ${LINIE} stroke="#5a3616" stroke-width="6"/>
<path d="M12 45L31 13" ${LINIE} stroke="#b5793a" stroke-width="3.5"/>
<circle cx="33" cy="10" r="5" fill="#7fd3ff" stroke="#e8f7ff" stroke-width="1.5"/>`,
  bogen: `<path d="M16 4Q46 24 16 44" ${LINIE} stroke="#5a3616" stroke-width="6"/>
<path d="M16 4Q46 24 16 44" ${LINIE} stroke="#b5793a" stroke-width="3.5"/>
<path d="M16 4V44" stroke="#f1e6cc" stroke-width="1.2"/>
<path d="M6 24H38" stroke="#dfe4ea" stroke-width="2.2"/>
<path d="M44 24L37 20V28Z" ${METALL}/>
<path d="M6 24L3 20M6 24L3 28M10 24L7 20M10 24L7 28" ${LINIE} stroke="#e06048" stroke-width="2"/>`,
  armbrust: `<rect x="4" y="21" width="34" height="6" rx="2" ${HOLZ}/>
<path d="M34 6Q42 24 34 42" ${LINIE} stroke="#5d6670" stroke-width="5"/>
<path d="M34 6Q42 24 34 42" ${LINIE} stroke="#dfe4ea" stroke-width="3"/>
<path d="M34 7L22 24L34 41" ${LINIE} stroke="#f1e6cc" stroke-width="1.2"/>
<path d="M22 24H44" stroke="#dfe4ea" stroke-width="2"/>
<rect x="12" y="27" width="4" height="7" rx="1" fill="#6e4520"/>`,
  schleuder: `<path d="M24 45V27M24 27L13 9M24 27L35 9" ${LINIE} stroke="#5a3616" stroke-width="6.5"/>
<path d="M24 45V27M24 27L13 9M24 27L35 9" ${LINIE} stroke="#b5793a" stroke-width="4"/>
<path d="M13 10Q24 22 35 10" ${LINIE} stroke="#e06048" stroke-width="1.8"/>
<circle cx="24" cy="16" r="4" fill="#9aa5b1" stroke="#3d454d" stroke-width="1.2"/>`,
  ruestung: `<path d="M12 8L19 5Q24 10 29 5L36 8L42 18L36 21L35 40Q24 45 13 40L12 21L6 18Z" ${METALL}/>
<path d="M24 12V40M15 24Q24 28 33 24M15 32Q24 36 33 32" ${LINIE} stroke="#8a949e" stroke-width="1.5"/>`,
  robe: `<path d="M24 4C16 4 14 12 15.5 16L8 42Q24 47 40 42L32.5 16C34 12 32 4 24 4Z" fill="#6a5bc4" stroke="#2d2466" stroke-width="1.5" stroke-linejoin="round"/>
<ellipse cx="24" cy="12" rx="5" ry="6" fill="#1c1640"/>
<path d="M14 26Q24 29 34 26" ${LINIE} stroke="#e8b94f" stroke-width="2.5"/>`,
  schild: `<path d="M24 4L40 9Q40 32 24 45Q8 32 8 9Z" fill="#8b5a2b" stroke="#dfe4ea" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M24 10V38M14 19H34" ${LINIE} stroke="#e8b94f" stroke-width="4"/>`,
  helm: `<path d="M9 34Q8 8 24 7Q40 8 39 34L31 38V26H17V38Z" ${METALL}/>
<rect x="22.2" y="22" width="3.6" height="14" rx="1" fill="#9aa5b1" stroke="#5d6670" stroke-width="1"/>
<path d="M10 20H38" stroke="#8a949e" stroke-width="1.5"/>`,
  hut: `<path d="M26 3L35 34H13Z" fill="#6a5bc4" stroke="#2d2466" stroke-width="1.5" stroke-linejoin="round"/>
<ellipse cx="24" cy="36" rx="19" ry="5" fill="#4c3f9a" stroke="#2d2466" stroke-width="1.5"/>
<path d="M24 18L25.4 21.4L29 21.6L26.2 23.8L27.2 27.2L24 25.2L20.8 27.2L21.8 23.8L19 21.6L22.6 21.4Z" fill="#ffe08a"/>`,
  ring: `<circle cx="24" cy="29" r="12" fill="none" stroke="#7a5714" stroke-width="6.5"/>
<circle cx="24" cy="29" r="12" fill="none" stroke="#e8b94f" stroke-width="4"/>
<path d="M24 7L30 13.5L24 20L18 13.5Z" fill="#e05a8a" stroke="#6e1f3d" stroke-width="1.5" stroke-linejoin="round"/>`,
  amulett: `<path d="M9 4Q24 30 39 4" ${LINIE} stroke="#e8b94f" stroke-width="2" stroke-dasharray="3 2"/>
<circle cx="24" cy="32" r="10" ${GOLD}/>
<circle cx="24" cy="32" r="5" fill="#4fb3e8" stroke="#1c4f73" stroke-width="1.2"/>`,
  trank: trank("#d0383a"),
  "trank-blau": trank("#3b7dd8"),
  "trank-gruen": trank("#4fb04a"),
  rolle: `<rect x="11" y="11" width="26" height="26" fill="#f1e6cc" stroke="#9c7a4a" stroke-width="1.2"/>
<rect x="8" y="7" width="32" height="7" rx="3.5" fill="#d9c79f" stroke="#7d6440" stroke-width="1.5"/>
<rect x="8" y="34" width="32" height="7" rx="3.5" fill="#d9c79f" stroke="#7d6440" stroke-width="1.5"/>
<path d="M15 19H33M15 24H30M15 29H26" ${LINIE} stroke="#7d6440" stroke-width="1.6"/>
<circle cx="32" cy="31" r="3.2" fill="#c0392b"/>`,
  schluessel: `<circle cx="13" cy="24" r="7.5" fill="none" stroke="#7a5714" stroke-width="6"/>
<circle cx="13" cy="24" r="7.5" fill="none" stroke="#e8b94f" stroke-width="3.5"/>
<path d="M20.5 22H44V26H20.5Z" ${GOLD}/>
<path d="M34 26H38V32H34ZM40 26H44V30H40Z" ${GOLD}/>`,
  kristall: `<circle cx="24" cy="24" r="21" fill="#ffe08a" opacity="0.18"/>
<path d="M24 3L35 16L24 45L13 16Z" fill="#ffe08a" stroke="#b9860f" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M13 16H35M24 3L20 16L24 45L28 16Z" ${LINIE} stroke="#fff6d0" stroke-width="1.2"/>`,
  fackel: `<circle cx="24" cy="13" r="11" fill="#ffb347" opacity="0.22"/>
<path d="M21 22L27 22L25.5 45H22.5Z" ${HOLZ}/>
<path d="M19.5 19H28.5L27 24H21Z" fill="#6e4520" stroke="#3a220c" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M24 3C29 9 31 13 28.5 18C27.5 20 20.5 20 19.5 18C17 13 20 10 22 7C22.5 10 24 11 25 11C25.5 8 25 6 24 3Z" fill="#ff8c2a" stroke="#c4421a" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M24 9C26.5 12 26.5 15 25 17.5C24 18.5 22.5 18 22 16.5C21.5 14 23 12 24 9Z" fill="#ffe08a"/>`,
  beutel: `<path d="M15 16Q9 30 12 40Q24 46 36 40Q39 30 33 16Z" fill="#e6d6b0" stroke="#8a6d3f" stroke-width="1.8" stroke-linejoin="round"/>
<path d="M15 16Q24 11 33 16" ${LINIE} stroke="#8a6d3f" stroke-width="2"/>
<path d="M17 13L24 8L31 13" fill="#e6d6b0" stroke="#8a6d3f" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M14 17H34" ${LINIE} stroke="#b5651d" stroke-width="2.5"/>
<path d="M19 30Q24 27 29 30" ${LINIE} stroke="#f7f1e2" stroke-width="2"/>`,
  kraut: `<path d="M24 44V14" ${LINIE} stroke="#3d6b2a" stroke-width="3"/>
<path d="M24 36C14 36 9 29 8 22C16 22 22 27 24 34Z" fill="#5fae3c" stroke="#2c5419" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M24 30C34 30 39 23 40 16C32 16 26 21 24 28Z" fill="#6cbf5a" stroke="#2c5419" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M24 22C18 20 15 15 16 9C21 11 24 15 24 20Z" fill="#5fae3c" stroke="#2c5419" stroke-width="1.5" stroke-linejoin="round"/>
<circle cx="24" cy="11" r="4" fill="#e8d9ff" stroke="#7a5fb0" stroke-width="1.2"/>
<circle cx="24" cy="11" r="1.6" fill="#e8b94f"/>`,
  splitter: `<circle cx="24" cy="28" r="18" fill="#7fd3ff" opacity="0.15"/>
<path d="M20 6L27 18L22 42L14 20Z" fill="#9fe0ff" stroke="#2a6f96" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M32 18L39 28L33 42L27 30Z" fill="#7fd3ff" stroke="#2a6f96" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M11 30L16 34L14 43L8 38Z" fill="#b9ecff" stroke="#2a6f96" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M20 6L21 24L22 42M32 18L33 42" ${LINIE} stroke="#e8f7ff" stroke-width="1"/>`,
  gold: `<circle cx="16" cy="29" r="9" ${GOLD}/><circle cx="16" cy="29" r="5.5" fill="none" stroke="#7a5714" stroke-width="1.2"/>
<circle cx="32" cy="31" r="9" ${GOLD}/><circle cx="32" cy="31" r="5.5" fill="none" stroke="#7a5714" stroke-width="1.2"/>
<circle cx="24" cy="16" r="9" ${GOLD}/><circle cx="24" cy="16" r="5.5" fill="none" stroke="#7a5714" stroke-width="1.2"/>`,
  edelstein: `<path d="M14 13H34L43 22L24 43L5 22Z" fill="#5aa9e6" stroke="#1c4f73" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M5 22H43M14 13L19 22L24 43L29 22L34 13M19 22L24 13L29 22" ${LINIE} stroke="#d6efff" stroke-width="1.2"/>`,
};

/** alle Symbol-ids (für Tests und Vorschau) */
export const SYMBOL_IDS: readonly string[] = Object.keys(ZEICHNUNG);

/** Gegenstand-Icon als SVG-Markup (eigene Zeichnungen, ⊥ FLUX). */
export function symbol(id: string): string {
  const inhalt = ZEICHNUNG[id];
  if (inhalt === undefined) throw new Error(`Symbol fehlt: ${id}`);
  return `<svg class="symbol" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${inhalt}</svg>`;
}
