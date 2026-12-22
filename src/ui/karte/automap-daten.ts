import type { Gebaeude, Karte, Richtung, Spielstand, WandArt } from "../../typen";
import { hatGegenstand } from "../../engine/gegenstaende";
import { hatFlag, karte } from "../../engine/spiel";
import { geberOrt } from "../../engine/welt/auftraege";
import { AUFTRAEGE } from "../../welt/auftraege";
import { ereignisseBei, kanteAktuell } from "../../engine/welt/karte";
import { istGesehen } from "../../engine/welt/sicht";

export type MapSymbol = "runter" | "rauf" | "teleport" | "brunnen" | "truhe" | "arena" | Gebaeude;
export type MapZelle = { x: number; y: number; dunkel: boolean; symbol?: MapSymbol };
/** Kante als Strecke in Zellkoordinaten (Ecken), Art wie die Gruppe sie kennt (Geheimtür ungefunden = Wand). */
export type MapKante = { x1: number; y1: number; x2: number; y2: number; art: Exclude<WandArt, "offen" | "geheim"> };
/**
 * V64: Auftraggeber eines angenommenen Auftrags (auch auf ungesehener Zelle); `gefunden` = Gegenstand dabei → hervorgehoben;
 * `erledigt` → bleibt ausgegraut auf der Karte (V82)
 */
export type MapGeber = { x: number; y: number; geber: string; gefunden: boolean; erledigt: boolean };
export type AutomapDaten = {
  breite: number;
  hoehe: number;
  zellen: MapZelle[];
  kanten: MapKante[];
  pfeil: { x: number; y: number; blick: Richtung };
  auftraggeber: MapGeber[];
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

function symbolBei(s: Spielstand, k: Karte, x: number, y: number): MapSymbol | undefined {
  for (const e of ereignisseBei(k, x, y)) {
    if (e.art === "laden") return e.gebaeude;
    if (e.art === "gespraech" && e.arena) return "arena";
    if (e.art === "teleport") return "teleport";
    if (e.art === "treppe") return karte(e.ziel.karte).def.ebene > k.def.ebene ? "runter" : "rauf";
    if (e.art === "brunnen") return "brunnen";
    if (e.art === "truhe" && !hatFlag(s, e.flag)) return "truhe";
  }
  return undefined;
}

/** Nur gesehene Zellen und deren Wände (V10); Pfeil = pos.blick. */
export function automapDaten(s: Spielstand, k: Karte): AutomapDaten {
  const zellen: MapZelle[] = [];
  const kanten: MapKante[] = [];
  const kanteDazu = (x: number, y: number, seite: Richtung, x1: number, y1: number, x2: number, y2: number) => {
    const a = kanteAktuell(s, k, x, y, seite);
    if (a === "offen") return;
    kanten.push({ x1, y1, x2, y2, art: a === "geheim" ? "wand" : a });
  };
  for (let y = 0; y < k.hoehe; y++) {
    for (let x = 0; x < k.breite; x++) {
      if (!istGesehen(s, k, x, y)) continue;
      const z: MapZelle = { x, y, dunkel: k.dunkel[y * k.breite + x]! };
      const sym = symbolBei(s, k, x, y);
      if (sym) z.symbol = sym;
      zellen.push(z);
      // Jede Kante genau einmal: N & W immer, S & O nur wenn der Nachbar nicht gesehen ist
      kanteDazu(x, y, "N", x, y, x + 1, y);
      kanteDazu(x, y, "W", x, y, x, y + 1);
      if (y + 1 >= k.hoehe || !istGesehen(s, k, x, y + 1)) kanteDazu(x, y, "S", x, y + 1, x + 1, y + 1);
      if (x + 1 >= k.breite || !istGesehen(s, k, x + 1, y)) kanteDazu(x, y, "O", x + 1, y, x + 1, y + 1);
    }
  }
  return {
    breite: k.breite,
    hoehe: k.hoehe,
    zellen,
    kanten,
    pfeil: { x: s.pos.x, y: s.pos.y, blick: s.pos.blick },
    auftraggeber: auftraggeberAuf(s, k),
  };
}
