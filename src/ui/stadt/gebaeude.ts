import type { Gebaeude } from "../../typen";
import type { App } from "../app";
import { nichtUmgesetzt } from "../nicht-umgesetzt";

/** Schmiede, Magiergilde, Tempel, Trainingshalle, Gasthaus. */
export function zeigeGebaeude(_app: App, _g: Gebaeude, _fertig: () => void): void { nichtUmgesetzt("zeigeGebaeude"); }
