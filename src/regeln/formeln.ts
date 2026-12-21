import type { Held, Werte } from "../typen";
import { nichtUmgesetzt } from "../ui/nicht-umgesetzt";

/** Grundwerte + Ausrüstungs-Boni (src/engine/gegenstaende.ts `ausruestungsBoni`) + zeitweise Boni. */
export function effektiveWerte(_h: Held): Werte { return nichtUmgesetzt("effektiveWerte"); }
export function maxLp(_h: Held): number { return nichtUmgesetzt("maxLp"); }
export function maxZp(_h: Held): number { return nichtUmgesetzt("maxZp"); }
export function ruestungsklasse(_h: Held): number { return nichtUmgesetzt("ruestungsklasse"); }
/** EP-Schwelle, um von `stufe` auf `stufe+1` zu trainieren */
export function epFuerStufe(_stufe: number): number { return nichtUmgesetzt("epFuerStufe"); }
export function trainingsKosten(_stufe: number): number { return nichtUmgesetzt("trainingsKosten"); }
/** ⊥ bewusstlos, tot, schläft */
export function kannHandeln(h: Held): boolean {
  return !h.zustaende.some((z) => z === "bewusstlos" || z === "tot" || z === "schlaeft");
}
/** Chancen 0–1 für Erkundung (Dieb-Fähigkeiten, Kraft) */
export function knackChance(_h: Held, _schloss: number): number { return nichtUmgesetzt("knackChance"); }
export function aufbrechChance(_h: Held, _schloss: number): number { return nichtUmgesetzt("aufbrechChance"); }
export function entdeckChance(_h: Held, _schwierigkeit: number): number { return nichtUmgesetzt("entdeckChance"); }
