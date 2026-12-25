import type { Karte, Marke, Spielstand } from "../../typen";
import { spaltenName } from "../../regeln/feld";
import { SEKTOR_GROESSE, SEKTOREN } from "../../welt/aussen/sektoren";
import { automapDaten, standardBereich, weltBereich, type AutomapDaten, type Bereich, type MapSymbol } from "./automap-daten";
import "./karte.css";

/** V101: CSS-Klasse je Geländezeichen der Außenwelt (Farben in karte.css) */
export const GELAENDE_KLASSE: Record<string, string> = {
  "~": "meer", ",": "wasser", "-": "wasser", _: "eis", ".": "wiese", ";": "acker", '"': "wald", "&": "urwald",
  n: "huegel", "^": "berg", M: "schneeberg", A: "gipfel", "*": "schnee", "%": "sumpf", ":": "wueste", s: "strand",
  v: "vulkan", "#": "strasse", H: "bruecke", S: "mauer", h: "mauer",
};

/** Zellgröße in SVG-Einheiten */
export const Z = 32;

/** V146: eigene Markierungen – Zeichen und Name */
export const MARKEN: Record<Marke, { zeichen: string; name: string }> = {
  truhe: { zeichen: "🧰", name: "Truhe" },
  stern: { zeichen: "⭐", name: "Stern" },
  frage: { zeichen: "❓", name: "Frage" },
  achtung: { zeichen: "❗", name: "Achtung" },
};
/** Stern als Polygon-Punkte (Spitze oben) um (cx, cy) */
function stern(cx: number, cy: number, aussen: number, innen: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? innen : aussen;
    const w = (Math.PI / 5) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(w)).toFixed(1)},${(cy + r * Math.sin(w)).toFixed(1)}`;
  }).join(" ");
}

/**
 * Gezeichnete Symbole (eindeutiger als Schriftzeichen, Stephan: „richtiges Kreuz“, „Zauberstab“, „Schmiede größer“,
 * „Gasthaus besser“), um (0,0) in einer 32er-Zelle (V90): Tempel = lateinisches Kreuz, Magiergilde = Zauberstab mit Stern,
 * Schmiede = Amboss mit Hammer, Gasthaus = Bierkrug mit Schaum.
 */
const KREUZ = `<path class="map-form-gold" d="M-2.6,-12 H2.6 V-6.5 H8 V-1.5 H2.6 V12 H-2.6 V-1.5 H-8 V-6.5 H-2.6 Z"/>`;
const ZAUBERSTAB =
  `<line class="map-form-stab" x1="-11" y1="12" x2="3" y2="-2"/>` +
  `<line class="map-form-spitze" x1="-11" y1="12" x2="-8" y2="9"/>` +
  `<polygon class="map-form-gold" points="${stern(5, -5, 8.5, 3.6)}"/>` +
  `<circle class="map-form-funke" cx="-5" cy="-9" r="1.6"/><circle class="map-form-funke" cx="11" cy="6" r="1.4"/>`;

const AMBOSS =
  `<polygon class="map-form-metall" points="-13,0 7,0 13,-3 13,2 6,4 3,4 3,8 8,12 -8,12 -3,8 -3,4 -9,4"/>` +
  `<g transform="rotate(-40 2 -6)">` +
  `<rect class="map-form-holz" x="0.5" y="-10" width="3" height="13" rx="1"/>` +
  `<rect class="map-form-metall" x="-4.5" y="-14" width="13" height="5.5" rx="1"/></g>`;
const BIERKRUG =
  `<path class="map-form-henkel" d="M6,-3 H9 A3.5,3.5 0 0 1 12.5,0.5 V4.5 A3.5,3.5 0 0 1 9,8 H6"/>` +
  `<path class="map-form-henkel innen" d="M6,-3 H9 A3.5,3.5 0 0 1 12.5,0.5 V4.5 A3.5,3.5 0 0 1 9,8 H6"/>` +
  `<rect class="map-form-bier" x="-9" y="-5" width="15" height="17" rx="2"/>` +
  `<line class="map-form-reif" x1="-9" y1="0" x2="6" y2="0"/><line class="map-form-reif" x1="-9" y1="7" x2="6" y2="7"/>` +
  `<path class="map-form-schaum" d="M-10,-4 A3.6,3.6 0 0 1 -6,-10 A4.2,4.2 0 0 1 2,-11 A3.6,3.6 0 0 1 7,-4 Z"/>`;

/** Kleines gezeichnetes Symbol für die Legende */
export function symbolBild(art: "tempel" | "gilde" | "schmiede" | "gasthaus"): string {
  return `<svg class="map-legende-form" viewBox="-14 -14 28 28" aria-hidden="true">${SYMBOL[art].form}</svg>`;
}

/** Schriftzeichen oder gezeichnete Form (`form`, SVG um (0,0)) */
const SYMBOL: Record<MapSymbol, { name: string } & ({ zeichen: string; form?: never } | { form: string; zeichen?: never })> = {
  runter: { zeichen: "▼", name: "Treppe hinab" },
  rauf: { zeichen: "▲", name: "Treppe hinauf" },
  teleport: { zeichen: "✦", name: "Teleporter" },
  brunnen: { zeichen: "◎", name: "Brunnen" },
  schmiede: { form: AMBOSS, name: "Schmiede" },
  gilde: { form: ZAUBERSTAB, name: "Magiergilde" },
  tempel: { form: KREUZ, name: "Tempel" },
  training: { zeichen: "⚔", name: "Trainingshalle" },
  gasthaus: { form: BIERKRUG, name: "Gasthaus" },
  arena: { zeichen: "🏆", name: "Arena" },
  ort: { zeichen: "🏰", name: "Stadt" },
};
const DREHUNG = { N: 0, O: 90, S: 180, W: 270 } as const;
/** Platz links/oben für die Koordinaten-Beschriftung der großen Karte */
const RAND_KOORD = 26;

/**
 * Karte als SVG (gemeinsam für Automap & Minikarte, V10/V42): nur gesehene Zellen & Wände, Türen, Symbole, Pfeil = Blick.
 * `umkreis`: nur Ausschnitt von (2·umkreis+1)² Zellen um die Gruppe (Minikarte), sonst ganze Karte.
 */
export function karteSvg(s: Spielstand, k: Karte, umkreis?: number): string {
  const p0 = s.pos;
  const bereich: Bereich =
    umkreis === undefined
      ? standardBereich(k)
      : { x0: p0.x - umkreis, y0: p0.y - umkreis, breite: 2 * umkreis + 1, hoehe: 2 * umkreis + 1 };
  const d = automapDaten(s, k, bereich);
  const teile = inhalt(d);
  // V65: große Karte mit Spalten A, B, C … oben und Zeilen 1, 2, 3 … links
  if (umkreis === undefined) teile.push(...koordinaten(d.x0, d.y0, d.breite, d.hoehe, false));
  teile.push(pfeil(d));
  const rand = 6;
  const box =
    umkreis === undefined
      ? [d.x0 * Z - RAND_KOORD, d.y0 * Z - RAND_KOORD, d.breite * Z + RAND_KOORD + rand, d.hoehe * Z + RAND_KOORD + rand]
      : [(p0.x - umkreis) * Z, (p0.y - umkreis) * Z, (2 * umkreis + 1) * Z, (2 * umkreis + 1) * Z];
  return `<svg class="map-svg" viewBox="${box.join(" ")}" role="img" aria-label="Karte">${teile.join("")}</svg>`;
}

/** V107: Pixel je SVG-Einheit der Weltkarte (Zelle = 32 Einheiten → 18 px) */
export const WELT_MASSSTAB = 0.55;

/**
 * V107: Weltkarte draußen – alles Erkundete aller offenen Sektoren in einem großen Bild (zum Scrollen),
 * Sektorgrenzen gestrichelt, Sektornamen (sobald dort etwas gesehen ist), im eigenen Sektor Spalten & Zeilen (V65).
 * `breite`/`hoehe` = Pixelgröße für den Scroll-Bereich, `mitte` = Pixel der Gruppe (dorthin scrollen).
 */
export function weltkarteSvg(s: Spielstand, k: Karte): { svg: string; breite: number; hoehe: number; mitte: { x: number; y: number } } {
  const b = weltBereich(k);
  const d = automapDaten(s, k, b);
  const g = SEKTOR_GROESSE;
  const teile = inhalt(d);
  const gesehen = new Set(d.zellen.map((z) => `${Math.floor(z.x / g)},${Math.floor(z.y / g)}`));
  for (let sy = b.y0 / g; sy < (b.y0 + b.hoehe) / g; sy++) {
    for (let sx = b.x0 / g; sx < (b.x0 + b.breite) / g; sx++) {
      teile.push(`<rect class="map-sektor" x="${sx * g * Z}" y="${sy * g * Z}" width="${g * Z}" height="${g * Z}"/>`);
      const id = `${String.fromCharCode(65 + sx)}${sy + 1}`;
      const sektor = SEKTOREN[id];
      if (sektor && gesehen.has(`${sx},${sy}`)) {
        teile.push(`<text class="map-sektor-name" x="${sx * g * Z + 10}" y="${sy * g * Z + 10}">${sektor.name} (${id})</text>`);
      }
    }
  }
  const sx0 = Math.floor(s.pos.x / g) * g;
  const sy0 = Math.floor(s.pos.y / g) * g;
  teile.push(...koordinaten(sx0, sy0, g, g, true), pfeil(d));
  const box = [b.x0 * Z, b.y0 * Z, b.breite * Z, b.hoehe * Z];
  const breite = Math.round(b.breite * Z * WELT_MASSSTAB);
  const hoehe = Math.round(b.hoehe * Z * WELT_MASSSTAB);
  const mitte = { x: ((s.pos.x - b.x0 + 0.5) * Z) * WELT_MASSSTAB, y: ((s.pos.y - b.y0 + 0.5) * Z) * WELT_MASSSTAB };
  const svg = `<svg class="map-svg map-welt" viewBox="${box.join(" ")}" width="${breite}" height="${hoehe}" role="img" aria-label="Weltkarte">${teile.join("")}</svg>`;
  return { svg, breite, hoehe, mitte };
}

/** Spalten A, B, C … und Zeilen 1, 2, 3 … am Rand des Ausschnitts; `innen` = in die erste Zeile/Spalte gesetzt (Weltkarte) */
function koordinaten(x0: number, y0: number, breite: number, hoehe: number, innen: boolean): string[] {
  const aus: string[] = [];
  const klasse = innen ? "map-koord innen" : "map-koord";
  const versatz = innen ? -10 : RAND_KOORD / 2;
  for (let i = 0; i < breite; i++) aus.push(`<text class="${klasse}" x="${(x0 + i) * Z + Z / 2}" y="${y0 * Z - versatz}">${spaltenName(i)}</text>`);
  for (let i = 0; i < hoehe; i++) aus.push(`<text class="${klasse}" x="${x0 * Z - versatz}" y="${(y0 + i) * Z + Z / 2}">${i + 1}</text>`);
  return aus;
}

function pfeil(d: AutomapDaten): string {
  const p = d.pfeil;
  return `<g transform="translate(${p.x * Z + Z / 2} ${p.y * Z + Z / 2}) rotate(${DREHUNG[p.blick]})"><polygon class="map-pfeil" points="0,-12 10,10 0,4 -10,10"/></g>`;
}

/** Zellen, Symbole, Wände & Türen, Auftraggeber */
function inhalt(d: AutomapDaten): string[] {
  const teile: string[] = [];
  // V124: nur gesehen (nie dort gewesen) → blass
  const blass = (besucht: boolean) => (besucht ? "" : " blass");
  for (const z of d.zellen) {
    const klasse = z.gelaende !== undefined ? `map-gelaende g-${GELAENDE_KLASSE[z.gelaende] ?? "wiese"}` : `map-boden${z.dunkel ? " dunkel" : ""}`;
    teile.push(`<rect class="${klasse}${blass(z.besucht)}" x="${z.x * Z}" y="${z.y * Z}" width="${Z}" height="${Z}"/>`);
  }
  for (const z of d.zellen) {
    if (!z.symbol) continue;
    const sym = SYMBOL[z.symbol];
    teile.push(
      sym.form
        ? `<g class="map-form${blass(z.besucht)}" transform="translate(${z.x * Z + Z / 2} ${z.y * Z + Z / 2})"><title>${sym.name}</title>${sym.form}</g>`
        : `<text class="map-symbol ${z.symbol}${blass(z.besucht)}" x="${z.x * Z + Z / 2}" y="${z.y * Z + Z / 2}"><title>${sym.name}</title>${sym.zeichen}</text>`,
    );
  }
  for (const kt of d.kanten) {
    const linie = `x1="${kt.x1 * Z}" y1="${kt.y1 * Z}" x2="${kt.x2 * Z}" y2="${kt.y2 * Z}"`;
    if (kt.art === "wand") teile.push(`<line class="map-wand${blass(kt.besucht)}" ${linie}/>`);
    else if (kt.art === "tor") teile.push(`<line class="map-tor${blass(kt.besucht)}" ${linie}/>`);
    else {
      // Tür: Wandstück mit Türblatt in der Mitte
      const mx = ((kt.x1 + kt.x2) / 2) * Z;
      const my = ((kt.y1 + kt.y2) / 2) * Z;
      const waag = kt.y1 === kt.y2;
      const w = waag ? Z * 0.5 : Z * 0.22;
      const h = waag ? Z * 0.22 : Z * 0.5;
      teile.push(
        `<line class="map-wand${blass(kt.besucht)}" ${linie}/>`,
        `<rect class="map-tuer${kt.art === "verschlossen" ? " zu" : ""}${blass(kt.besucht)}" x="${mx - w / 2}" y="${my - h / 2}" width="${w}" height="${h}"/>`,
      );
    }
  }
  // V64: Auftraggeber angenommener Aufträge – auch auf ungesehenen Zellen; Gegenstand dabei → leuchtet; erledigt → grau (V82)
  for (const g of d.auftraggeber) {
    const klasse = g.erledigt ? " erledigt" : g.gefunden ? " gefunden" : "";
    const titel = g.erledigt ? `${g.geber} (erledigt)` : g.geber;
    // Safari kann `filter` an SVG-Kindern nicht → Leuchten als eigener, pulsierender Kreis hinter der Rolle
    if (g.gefunden) {
      teile.push(
        `<circle class="map-auftrag-glanz" cx="${g.x * Z + Z / 2}" cy="${g.y * Z + Z / 2}" r="${Z * 0.62}"/>`,
        `<circle class="map-auftrag-ring" cx="${g.x * Z + Z / 2}" cy="${g.y * Z + Z / 2}" r="${Z * 0.5}"/>`,
      );
    }
    teile.push(`<text class="map-auftrag${klasse}" x="${g.x * Z + Z / 2}" y="${g.y * Z + Z / 2}"><title>${titel}</title>📜</text>`);
    if (g.erledigt) teile.push(`<text class="map-auftrag-haken" x="${g.x * Z + Z * 0.78}" y="${g.y * Z + Z * 0.72}">✓</text>`);
  }
  // V146: eigene Markierungen obenauf, gut sichtbar mit dunklem Rand
  // steht die Gruppe darauf, rückt das Zeichen klein in die Ecke (Pfeil bleibt sichtbar)
  for (const m of d.marken) {
    const ecke = m.x === d.pfeil.x && m.y === d.pfeil.y;
    const [x, y] = ecke ? [m.x * Z + Z * 0.8, m.y * Z + Z * 0.2] : [m.x * Z + Z / 2, m.y * Z + Z / 2];
    teile.push(`<text class="map-marke${ecke ? " ecke" : ""}" x="${x}" y="${y}"><title>${MARKEN[m.marke].name}</title>${MARKEN[m.marke].zeichen}</text>`);
  }
  return teile;
}
