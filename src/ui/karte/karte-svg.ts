import type { Karte, Spielstand } from "../../typen";
import { spaltenName } from "../../regeln/feld";
import { automapDaten, type MapSymbol } from "./automap-daten";
import "./karte.css";

/** Zellgröße in SVG-Einheiten */
const Z = 32;
const SYMBOL: Record<MapSymbol, { zeichen: string; name: string }> = {
  runter: { zeichen: "▼", name: "Treppe hinab" },
  rauf: { zeichen: "▲", name: "Treppe hinauf" },
  teleport: { zeichen: "✦", name: "Teleporter" },
  brunnen: { zeichen: "◎", name: "Brunnen" },
  truhe: { zeichen: "▣", name: "Truhe" },
  schmiede: { zeichen: "⚒", name: "Schmiede" },
  gilde: { zeichen: "★", name: "Magiergilde" },
  tempel: { zeichen: "✚", name: "Tempel" },
  training: { zeichen: "⚔", name: "Trainingshalle" },
  gasthaus: { zeichen: "♨", name: "Gasthaus" },
  arena: { zeichen: "🏆", name: "Arena" },
};
const DREHUNG = { N: 0, O: 90, S: 180, W: 270 } as const;
/** Platz links/oben für die Koordinaten-Beschriftung der großen Karte */
const RAND_KOORD = 26;

/**
 * Karte als SVG (gemeinsam für Automap & Minikarte, V10/V42): nur gesehene Zellen & Wände, Türen, Symbole, Pfeil = Blick.
 * `umkreis`: nur Ausschnitt von (2·umkreis+1)² Zellen um die Gruppe (Minikarte), sonst ganze Karte.
 */
export function karteSvg(s: Spielstand, k: Karte, umkreis?: number): string {
  const d = automapDaten(s, k);
  const teile: string[] = [];
  for (const z of d.zellen) {
    teile.push(`<rect class="map-boden${z.dunkel ? " dunkel" : ""}" x="${z.x * Z}" y="${z.y * Z}" width="${Z}" height="${Z}"/>`);
  }
  for (const z of d.zellen) {
    if (!z.symbol) continue;
    const sym = SYMBOL[z.symbol];
    teile.push(
      `<text class="map-symbol ${z.symbol}" x="${z.x * Z + Z / 2}" y="${z.y * Z + Z / 2}"><title>${sym.name}</title>${sym.zeichen}</text>`,
    );
  }
  for (const kt of d.kanten) {
    const linie = `x1="${kt.x1 * Z}" y1="${kt.y1 * Z}" x2="${kt.x2 * Z}" y2="${kt.y2 * Z}"`;
    if (kt.art === "wand") teile.push(`<line class="map-wand" ${linie}/>`);
    else if (kt.art === "tor") teile.push(`<line class="map-tor" ${linie}/>`);
    else {
      // Tür: Wandstück mit Türblatt in der Mitte
      const mx = ((kt.x1 + kt.x2) / 2) * Z;
      const my = ((kt.y1 + kt.y2) / 2) * Z;
      const waag = kt.y1 === kt.y2;
      const w = waag ? Z * 0.5 : Z * 0.22;
      const h = waag ? Z * 0.22 : Z * 0.5;
      teile.push(
        `<line class="map-wand" ${linie}/>`,
        `<rect class="map-tuer${kt.art === "verschlossen" ? " zu" : ""}" x="${mx - w / 2}" y="${my - h / 2}" width="${w}" height="${h}"/>`,
      );
    }
  }
  // V64: Auftraggeber angenommener Aufträge – auch auf ungesehenen Zellen; Gegenstand dabei → leuchtet; erledigt → grau (V82)
  for (const g of d.auftraggeber) {
    const klasse = g.erledigt ? " erledigt" : g.gefunden ? " gefunden" : "";
    const titel = g.erledigt ? `${g.geber} (erledigt)` : g.geber;
    teile.push(`<text class="map-auftrag${klasse}" x="${g.x * Z + Z / 2}" y="${g.y * Z + Z / 2}"><title>${titel}</title>📜</text>`);
    if (g.erledigt) teile.push(`<text class="map-auftrag-haken" x="${g.x * Z + Z * 0.78}" y="${g.y * Z + Z * 0.72}">✓</text>`);
  }
  // V65: große Karte mit Spalten A, B, C … oben und Zeilen 1, 2, 3 … links
  if (umkreis === undefined) {
    for (let x = 0; x < d.breite; x++) teile.push(`<text class="map-koord" x="${x * Z + Z / 2}" y="${-RAND_KOORD / 2}">${spaltenName(x)}</text>`);
    for (let y = 0; y < d.hoehe; y++) teile.push(`<text class="map-koord" x="${-RAND_KOORD / 2}" y="${y * Z + Z / 2}">${y + 1}</text>`);
  }
  const p = d.pfeil;
  teile.push(
    `<g transform="translate(${p.x * Z + Z / 2} ${p.y * Z + Z / 2}) rotate(${DREHUNG[p.blick]})"><polygon class="map-pfeil" points="0,-12 10,10 0,4 -10,10"/></g>`,
  );
  const rand = 6;
  const box =
    umkreis === undefined
      ? [-RAND_KOORD, -RAND_KOORD, d.breite * Z + RAND_KOORD + rand, d.hoehe * Z + RAND_KOORD + rand]
      : [(p.x - umkreis) * Z, (p.y - umkreis) * Z, (2 * umkreis + 1) * Z, (2 * umkreis + 1) * Z];
  return `<svg class="map-svg" viewBox="${box.join(" ")}" role="img" aria-label="Karte">${teile.join("")}</svg>`;
}
