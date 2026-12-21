import type { Karte, Sichtfeld, Spielstand } from "../../typen";
import { nichtUmgesetzt } from "../../ui/nicht-umgesetzt";

/** Sichtfeld für die Ansicht: Tiefe 0–3 × Spalte −2..+2 relativ zu Position & Blick. */
export function sichtfeld(_s: Spielstand, _k: Karte): Sichtfeld { return nichtUmgesetzt("sichtfeld"); }
/** Automap: aktuelle Zelle + direkt sichtbare Zellen als gesehen markieren (V10). */
export function markiereGesehen(_s: Spielstand, _k: Karte): void { nichtUmgesetzt("markiereGesehen"); }
