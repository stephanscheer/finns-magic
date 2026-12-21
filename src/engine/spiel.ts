import type { Karte, Meldung, Schwierigkeit, Spielstand } from "../typen";
import { nichtUmgesetzt } from "../ui/nicht-umgesetzt";

/** Neues Spiel: 4 feste Helden (V31), Start-Pos aus src/welt, Startgold/-proviant, RNG aus seed. */
export function neuesSpiel(_platz: 1 | 2 | 3, _schwierigkeit: Schwierigkeit, _seed: number): Spielstand { return nichtUmgesetzt("neuesSpiel"); }
/** Geparste Karte der aktuellen Position (gecacht). */
export function aktuelleKarte(_s: Spielstand): Karte { return nichtUmgesetzt("aktuelleKarte"); }
export function karte(_id: string): Karte { return nichtUmgesetzt("karte"); }
/** V15: Gruppe tot/bewusstlos → Tempel, LP 1 bzw. wiederbelebt laut Schwierigkeit, Goldverlust. */
export function gruppeImTempel(_s: Spielstand): Meldung[] { return nichtUmgesetzt("gruppeImTempel"); }
export function hatFlag(s: Spielstand, f: string): boolean { return s.flags.includes(f); }
export function setzeFlag(s: Spielstand, f: string): void { if (!s.flags.includes(f)) s.flags.push(f); }
