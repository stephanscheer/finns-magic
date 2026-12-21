import type { Einstellungen, Spielstand } from "../typen";
import { nichtUmgesetzt } from "../ui/nicht-umgesetzt";

/** Teilmenge von Storage; im RAM-Fallback eine Map (V13). */
export type Ablage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type Platz = 1 | 2 | 3;
export type Ladeergebnis = { stand: Spielstand } | { fehler: "unlesbar" } | null;
/** Kurzinfo für den Startbildschirm */
export type PlatzInfo = { stufe: number; ort: string; spielzeitSek: number; beendet: boolean } | { fehler: "unlesbar" } | null;

export const STANDARD_EINSTELLUNGEN: Einstellungen = {
  schriftGroesse: "normal",
  vorlesen: true,
  effekte: "voll",
  ton: true,
  lautstaerke: 0.7,
  tastenhilfe: true,
};

/** `finns-magic.save.<platz>.v1`; Version ≠ 1 | kaputtes JSON → { fehler } (V12) */
export function ladeSpiel(_a: Ablage, _platz: Platz): Ladeergebnis { return nichtUmgesetzt("ladeSpiel"); }
export function speichereSpiel(_a: Ablage, _s: Spielstand): void { nichtUmgesetzt("speichereSpiel"); }
export function loescheSpiel(_a: Ablage, _platz: Platz): void { nichtUmgesetzt("loescheSpiel"); }
export function platzInfo(_a: Ablage, _platz: Platz): PlatzInfo { return nichtUmgesetzt("platzInfo"); }
/** `finns-magic.settings.v1`; fehlend/kaputt → STANDARD_EINSTELLUNGEN */
export function ladeEinstellungen(_a: Ablage): Einstellungen { return { ...STANDARD_EINSTELLUNGEN }; }
export function speichereEinstellungen(_a: Ablage, _e: Einstellungen): void { nichtUmgesetzt("speichereEinstellungen"); }
