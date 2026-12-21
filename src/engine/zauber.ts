import type { Meldung, Spielstand } from "../typen";
import { nichtUmgesetzt } from "../ui/nicht-umgesetzt";

export type ZauberPruefung = { ok: true } | { ok: false; grund: string };
/** V18: Schule, Stufe, ZP, Edelsteine, Einsatz (kampf/erkundung) prüfen. */
export function kannZaubern(_s: Spielstand, _held: number, _zauber: string, _kontext: "kampf" | "erkundung"): ZauberPruefung { return nichtUmgesetzt("kannZaubern"); }
/** Erkundungs-Zauber wirken (licht, oeffnen → Tür vor der Gruppe, heimweg, heilung …). Zieht Kosten ab. */
export function wirkeZauberErkundung(_s: Spielstand, _held: number, _zauber: string, _zielHeld?: number): Meldung[] { return nichtUmgesetzt("wirkeZauberErkundung"); }
