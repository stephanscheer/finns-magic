import type { Held } from "../typen";
import { nichtUmgesetzt } from "../ui/nicht-umgesetzt";

/** 4 feste Helden exakt laut SPEC §C (V31), volle LP/ZP, Startausrüstung angelegt, Startzauber. */
export function startHelden(): Held[] { return nichtUmgesetzt("startHelden"); }
