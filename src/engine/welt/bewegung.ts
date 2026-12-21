import type { Folge, Meldung, Spielstand } from "../../typen";
import { nichtUmgesetzt } from "../../ui/nicht-umgesetzt";

export type Bewegung = "vor" | "zurueck" | "links" | "rechts" | "seitLinks" | "seitRechts";
export type Schrittergebnis = { meldungen: Meldung[]; folgen: Folge[] };
/** V7: ⊥ durch Wand/geschlossene Tür; links/rechts = drehen. Löst Ereignisse & Zufallsbegegnungen aus. */
export function bewege(_s: Spielstand, _b: Bewegung): Schrittergebnis { return nichtUmgesetzt("bewege"); }
