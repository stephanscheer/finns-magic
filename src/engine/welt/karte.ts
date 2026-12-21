import type { Karte, KarteDef, Richtung, Spielstand, WandArt } from "../../typen";
import { nichtUmgesetzt } from "../../ui/nicht-umgesetzt";

/** Autorenformat → geparste Karte. Wirft bei Formfehlern (V2). */
export function parseKarte(_def: KarteDef): Karte { return nichtUmgesetzt("parseKarte"); }
/** Statische Kantenart laut Raster. Außerhalb der Karte → "wand". */
export function kante(_k: Karte, _x: number, _y: number, _seite: Richtung): WandArt { return nichtUmgesetzt("kante"); }
/**
 * Kante mit Spielzustand: Flags `offen:<karte>:<x>,<y>,<seite>` (aufgeschlossen/geknackt/Zauber „Öffnen“),
 * `geheim:<karte>:<x>,<y>,<seite>` (gefunden → wie Tür), Tor-Flags aus `hebel`. Flag-Namen erzeugt `kantenFlag()`.
 */
export function kanteAktuell(_s: Spielstand, _k: Karte, _x: number, _y: number, _seite: Richtung): WandArt { return nichtUmgesetzt("kanteAktuell"); }
/** Normierter Flag-Name je Kante (beide Seiten einer Kante → gleicher Name). */
export function kantenFlag(_art: "offen" | "geheim" | "tor", _karte: string, _x: number, _y: number, _seite: Richtung): string { return nichtUmgesetzt("kantenFlag"); }
export function schritt(x: number, y: number, r: Richtung): { x: number; y: number } {
  return r === "N" ? { x, y: y - 1 } : r === "S" ? { x, y: y + 1 } : r === "O" ? { x: x + 1, y } : { x: x - 1, y };
}
