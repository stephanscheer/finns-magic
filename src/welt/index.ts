import type { Folie, KarteDef, Pos } from "../typen";

/** Alle Karten (Stadt + E1–E3). Inhalt setzt Slice Inhalt. */
export const KARTEN: Record<string, KarteDef> = {};
/** Start eines neuen Spiels (Stadt) */
export const START: Pos = { karte: "stadt", x: 1, y: 1, blick: "N" };
/** Hier erwacht die Gruppe nach K.O. (V15) */
export const TEMPEL: Pos = { karte: "stadt", x: 1, y: 1, blick: "N" };
export const INTRO: Folie[] = [];
export const ENDE: Folie[] = [];
