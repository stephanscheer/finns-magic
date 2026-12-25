import type { Schwierigkeit, Spielstand } from "../../src/typen";
import { testHelden } from "../kampf/hilfe";

export const TORVIK = 0;
export const LYSA = 1;
export const HAGEN = 2;
export const MIRA = 3;

/** Spielstand ohne Karten-Abhängigkeit: 4 Helden mit Test-Ausrüstung, viel Gold. */
export function stand(rng = 1, schwierigkeit: Schwierigkeit = "normal"): Spielstand {
  return {
    v: 1, platz: 1, schwierigkeit, gruppe: testHelden(), pos: { karte: "stadt", x: 1, y: 1, blick: "N" },
    rucksack: [], gold: 1000, edelsteine: 0, proviant: 10, flags: [], gesehen: {}, rng, licht: 0, gildeMitglied: false,
    statistik: { spielzeitSek: 0, kaempfe: 0, siege: 0, schritte: 0, funde: 0 },
  };
}
