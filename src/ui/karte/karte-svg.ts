import type { Karte, Spielstand } from "../../typen";
import { spaltenName } from "../../regeln/feld";
import { automapDaten, type MapSymbol } from "./automap-daten";
import "./karte.css";

/** Zellgröße in SVG-Einheiten */
const Z = 32;
/** Stern als Polygon-Punkte (Spitze oben) um (cx, cy) */
function stern(cx: number, cy: number, aussen: number, innen: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? innen : aussen;
    const w = (Math.PI / 5) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(w)).toFixed(1)},${(cy + r * Math.sin(w)).toFixed(1)}`;
  }).join(" ");
}

/**
 * Gezeichnete Symbole (eindeutiger als Schriftzeichen, Stephan: „richtiges Kreuz“, „Zauberstab“), um (0,0) in einer
 * 32er-Zelle: Tempel = lateinisches Kreuz, Magiergilde = Zauberstab mit Stern (V90).
 */
const KREUZ = `<path class="map-form-gold" d="M-2.6,-12 H2.6 V-6.5 H8 V-1.5 H2.6 V12 H-2.6 V-1.5 H-8 V-6.5 H-2.6 Z"/>`;
const ZAUBERSTAB =
  `<line class="map-form-stab" x1="-11" y1="12" x2="3" y2="-2"/>` +
  `<line class="map-form-spitze" x1="-11" y1="12" x2="-8" y2="9"/>` +
  `<polygon class="map-form-gold" points="${stern(5, -5, 8.5, 3.6)}"/>` +
  `<circle class="map-form-funke" cx="-5" cy="-9" r="1.6"/><circle class="map-form-funke" cx="11" cy="6" r="1.4"/>`;

/** Kleines gezeichnetes Symbol für die Legende */
export function symbolBild(art: "tempel" | "gilde"): string {
  return `<svg class="map-legende-form" viewBox="-14 -14 28 28" aria-hidden="true">${SYMBOL[art].form}</svg>`;
}

/** Schriftzeichen oder gezeichnete Form (`form`, SVG um (0,0)) */
const SYMBOL: Record<MapSymbol, { name: string } & ({ zeichen: string; form?: never } | { form: string; zeichen?: never })> = {
  runter: { zeichen: "▼", name: "Treppe hinab" },
  rauf: { zeichen: "▲", name: "Treppe hinauf" },
  teleport: { zeichen: "✦", name: "Teleporter" },
  brunnen: { zeichen: "◎", name: "Brunnen" },
  truhe: { zeichen: "▣", name: "Truhe" },
  schmiede: { zeichen: "⚒", name: "Schmiede" },
  gilde: { form: ZAUBERSTAB, name: "Magiergilde" },
  tempel: { form: KREUZ, name: "Tempel" },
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
      sym.form
        ? `<g class="map-form" transform="translate(${z.x * Z + Z / 2} ${z.y * Z + Z / 2})"><title>${sym.name}</title>${sym.form}</g>`
        : `<text class="map-symbol ${z.symbol}" x="${z.x * Z + Z / 2}" y="${z.y * Z + Z / 2}"><title>${sym.name}</title>${sym.zeichen}</text>`,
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
