import type { Gebaeude, Karte, Marke, Richtung, Spielstand, WandArt } from "../../typen";
import { hatGegenstand } from "../../engine/gegenstaende";
import { hatFlag, karte } from "../../engine/spiel";
import { geberOrt } from "../../engine/welt/auftraege";
import { AUFTRAEGE } from "../../welt/auftraege";
import { ereignisseBei, flaecheBei, fuehrtHinab, imFeld, kante, kanteAktuell } from "../../engine/welt/karte";
import { istBesucht, istGesehen } from "../../engine/welt/sicht";
import { gelaendeBei, istDraussen, istMauer } from "../../engine/welt/aussen";
import { SEKTOR_GROESSE, SEKTOREN } from "../../welt/aussen/sektoren";

/** V107: Truhen erscheinen nicht auf den Karten (Stephan: „sonst findet man die zu schnell“) */
export type MapSymbol = "runter" | "rauf" | "teleport" | "brunnen" | "arena" | "ort" | Gebaeude;
/**
 * `gelaende`: V101 draußen das Geländezeichen der Zelle (Farbe auf der Karte);
 * `besucht`: V124 die Gruppe stand dort (kräftig) – sonst nur gesehen (blass)
 */
export type MapZelle = { x: number; y: number; dunkel: boolean; besucht: boolean; symbol?: MapSymbol; gelaende?: string };
/**
 * Kante als Strecke in Zellkoordinaten (Ecken), Art wie die Gruppe sie kennt (Geheimtür ungefunden = Wand);
 * `besucht`: V124 an mindestens einer Seite eine besuchte Zelle
 */
export type MapKante = { x1: number; y1: number; x2: number; y2: number; art: Exclude<WandArt, "offen" | "geheim">; besucht: boolean };
/**
 * V64: Auftraggeber eines angenommenen Auftrags (auch auf ungesehener Zelle); `gefunden` = Gegenstand dabei → hervorgehoben;
 * `erledigt` → bleibt ausgegraut auf der Karte (V82)
 */
export type MapGeber = { x: number; y: number; geber: string; gefunden: boolean; erledigt: boolean };
/** Ausschnitt in Kartenkoordinaten: links oben (x0, y0), Größe breite × hoehe */
export type Bereich = { x0: number; y0: number; breite: number; hoehe: number };
export type AutomapDaten = Bereich & {
  zellen: MapZelle[];
  kanten: MapKante[];
  pfeil: { x: number; y: number; blick: Richtung };
  auftraggeber: MapGeber[];
  /** V146: eigene Markierungen im Ausschnitt */
  marken: { x: number; y: number; marke: Marke }[];
};

function auftraggeberAuf(s: Spielstand, k: Karte): MapGeber[] {
  const aus: MapGeber[] = [];
  for (const a of AUFTRAEGE) {
    if (!hatFlag(s, a.angenommen)) continue;
    const ort = geberOrt(a);
    if (ort?.karte !== k.def.id) continue;
    const erledigt = hatFlag(s, a.erledigt);
    aus.push({ x: ort.x, y: ort.y, geber: a.geber, gefunden: !erledigt && !!a.gegenstand && hatGegenstand(s, a.gegenstand), erledigt });
  }
  return aus;
}

/** V136: Stadtfläche → Geländezeichen der Kartenfarbe (Wasser, Wald, Wiese wie draußen) */
const STADT_GELAENDE: Partial<Record<string, string>> = { "=": "-", "*": '"', ",": ".", "%": "H" };

function symbolBei(k: Karte, x: number, y: number): MapSymbol | undefined {
  for (const e of ereignisseBei(k, x, y)) {
    if (e.art === "laden") return e.gebaeude;
    if (e.art === "gespraech" && e.arena) return "arena";
    if (e.art === "teleport") return "teleport";
    if (e.art === "treppe" && e.ort) return "ort";
    if (e.art === "treppe") return fuehrtHinab(k.def, karte(e.ziel.karte).def) ? "runter" : "rauf";
    if (e.art === "brunnen") return "brunnen";
  }
  return undefined;
}

/**
 * V107: Weltkarte draußen – alle offenen Sektoren plus ein Sektor Rand ringsum (Burgmauer, Ausblick),
 * fest für die ganze Partie, damit die Karte beim Erkunden nicht springt.
 */
export function weltBereich(k: Karte): Bereich {
  const g = SEKTOR_GROESSE;
  const sx = Object.keys(SEKTOREN).map((id) => id.charCodeAt(0) - 65);
  const sy = Object.keys(SEKTOREN).map((id) => Number(id.slice(1)) - 1);
  const x0 = Math.max(0, (Math.min(...sx) - 1) * g);
  const y0 = Math.max(0, (Math.min(...sy) - 1) * g);
  const x1 = Math.min(k.breite, (Math.max(...sx) + 2) * g);
  const y1 = Math.min(k.hoehe, (Math.max(...sy) + 2) * g);
  return { x0, y0, breite: x1 - x0, hoehe: y1 - y0 };
}

function drin(b: Bereich, x: number, y: number): boolean {
  return x >= b.x0 && y >= b.y0 && x < b.x0 + b.breite && y < b.y0 + b.hoehe;
}

/** Standard-Ausschnitt: ganze Karte; draußen (V107) der feste Weltausschnitt */
export function standardBereich(k: Karte): Bereich {
  return istDraussen(k) ? weltBereich(k) : { x0: 0, y0: 0, breite: k.breite, hoehe: k.hoehe };
}

/**
 * Nur gesehene Zellen und deren Wände (V10) im Ausschnitt `bereich` (Standard: `standardBereich`); Pfeil = pos.blick.
 * V124: besuchte Zellen (dort gestanden, wie bei den Klassikern) kräftig, nur gesehene blass.
 * V101 draußen: Zellen mit Gelände; Wände nur an Mauern & Toren; Mauerfelder (Stadt, Haus) neben gesehenen Feldern
 * gelten als gesehen (neben besuchten als besucht), damit Sonnendorf auf der Karte als Block erscheint.
 */
export function automapDaten(s: Spielstand, k: Karte, bereich: Bereich = standardBereich(k)): AutomapDaten {
  const zellen: MapZelle[] = [];
  const kanten: MapKante[] = [];
  const draussen = istDraussen(k);
  /** Mauerfeld draußen: gilt als gesehen/besucht, wenn ein Nachbar es ist */
  const nebenMauer = (x: number, y: number, gilt: (x: number, y: number) => boolean): boolean =>
    draussen &&
    istMauer(gelaendeBei(k, x, y)) &&
    [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => imFeld(k, x + dx!, y + dy!) && gilt(x + dx!, y + dy!));
  const gesehen = (x: number, y: number): boolean =>
    imFeld(k, x, y) && (istGesehen(s, k, x, y) || nebenMauer(x, y, (a, b) => istGesehen(s, k, a, b)));
  const besucht = (x: number, y: number): boolean =>
    imFeld(k, x, y) && (istBesucht(s, k, x, y) || nebenMauer(x, y, (a, b) => istBesucht(s, k, a, b)));
  const kanteDazu = (x: number, y: number, seite: Richtung, x1: number, y1: number, x2: number, y2: number) => {
    const a = draussen ? kante(k, x, y, seite) : kanteAktuell(s, k, x, y, seite);
    if (a === "offen") return;
    const [nx, ny] = seite === "N" ? [x, y - 1] : seite === "S" ? [x, y + 1] : seite === "W" ? [x - 1, y] : [x + 1, y];
    kanten.push({ x1, y1, x2, y2, art: a === "geheim" ? "wand" : a, besucht: besucht(x, y) || besucht(nx, ny) });
  };
  const x1 = Math.min(k.breite, bereich.x0 + bereich.breite);
  const y1 = Math.min(k.hoehe, bereich.y0 + bereich.hoehe);
  for (let y = Math.max(0, bereich.y0); y < y1; y++) {
    for (let x = Math.max(0, bereich.x0); x < x1; x++) {
      if (!gesehen(x, y)) continue;
      const z: MapZelle = { x, y, dunkel: k.dunkel[y * k.breite + x]!, besucht: besucht(x, y) };
      const sym = symbolBei(k, x, y);
      if (sym) z.symbol = sym;
      if (draussen) z.gelaende = gelaendeBei(k, x, y);
      else {
        const g = STADT_GELAENDE[flaecheBei(k, x, y)];
        if (g) z.gelaende = g;
      }
      zellen.push(z);
      // Jede Kante genau einmal: N & W immer, S & O nur wenn der Nachbar nicht gesehen ist
      kanteDazu(x, y, "N", x, y, x + 1, y);
      kanteDazu(x, y, "W", x, y, x, y + 1);
      if (y + 1 >= y1 || !gesehen(x, y + 1)) kanteDazu(x, y, "S", x, y + 1, x + 1, y + 1);
      if (x + 1 >= x1 || !gesehen(x + 1, y)) kanteDazu(x, y, "O", x + 1, y, x + 1, y + 1);
    }
  }
  return {
    ...bereich,
    zellen,
    kanten,
    pfeil: { x: s.pos.x, y: s.pos.y, blick: s.pos.blick },
    auftraggeber: auftraggeberAuf(s, k).filter((g) => drin(bereich, g.x, g.y)),
    marken: Object.entries(s.markierungen?.[k.def.id] ?? {}).flatMap(([z, marke]) => {
      const [x, y] = z.split(",").map(Number) as [number, number];
      return drin(bereich, x, y) ? [{ x, y, marke }] : [];
    }),
  };
}
