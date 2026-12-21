import type { KampfErgebnis, KampfStart } from "../../typen";
import type { App } from "../app";
import { nichtUmgesetzt } from "../nicht-umgesetzt";

/**
 * Kampfbildschirm. Setzt app.spiel.kampf beim Start (V11), räumt ihn am Ende weg,
 * verteilt EP, würfelt Beute & zeigt Fund (zeigeFund), setzt kampf.flag bei Sieg. Niederlage → fertig("niederlage"), Tempel macht Erkundung.
 */
export function zeigeKampf(_app: App, _kampf: KampfStart, _fertig: (e: KampfErgebnis) => void): void { nichtUmgesetzt("zeigeKampf"); }
