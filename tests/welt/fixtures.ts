import type { KarteDef, Pos } from "../../src/typen";

/**
 * Testkarte 4×3:
 *  (0,0) a  (1,0) .  (2,0) .  D (3,0) b
 *  (0,1) c |(1,1) t  (2,1) .    (3,1) .      L zwischen (2,0)/(2,1), Wand zwischen (1,0)/(1,1)
 *  (0,2) .  (1,2) .  (2,2) .    (3,2) e      S zwischen (1,1)/(1,2), T zwischen (3,1)/(3,2)
 */
export const TEST: KarteDef = {
  id: "test",
  name: "Testkeller",
  satz: "stein",
  ebene: 1,
  raster: [
    "+-+-+-+-+",
    "|a . .Db|",
    "+ +-+L+ +",
    "|c|t . .|",
    "+ +S+-+T+",
    "|. . . e|",
    "+-+-+-+-+",
  ],
  ereignisse: {
    a: [{ art: "text", text: ["Nur einmal."], einmal: true }],
    b: [{ art: "text", text: ["Mit Flag."], wenn: { flag: "darf" } }],
    c: [{ art: "hebel", seite: "O", flag: "hebel-c", schaltet: [{ x: 3, y: 1, seite: "S" }] }],
    t: [{ art: "geheim", seite: "S", finden: 1 }],
    "2,0": [{ art: "tuer", seite: "S", schloss: 2 }],
    e: [{ art: "treppe", ziel: { karte: "test2", x: 0, y: 0, blick: "S" } }],
  },
};

/** Zweite Ebene 1×2 mit Zufallsbegegnungen */
export const TEST2: KarteDef = {
  id: "test2",
  name: "Testgang",
  satz: "stein",
  ebene: 2,
  raster: ["+-+", "|.|", "+ +", "|.|", "+-+"],
  ereignisse: {},
  begegnungen: [{ monster: "riesenratte", anzahl: [1, 3] }],
};

/** Stadt 2×1 ohne Zufallsbegegnungen */
export const TEST_STADT: KarteDef = {
  id: "teststadt",
  name: "Teststadt",
  satz: "stadt",
  ebene: 0,
  raster: ["+-+-+", "|. .|", "+-+-+"],
  ereignisse: {},
  begegnungen: [{ monster: "riesenratte", anzahl: [1, 1] }],
};

/** Dunkler Gang 5×1 (Dunkelzone) */
export const TEST_DUNKEL: KarteDef = {
  id: "testdunkel",
  name: "Dunkelgang",
  satz: "stein",
  ebene: 1,
  raster: ["+-+-+-+-+-+", "|~ ~ ~ ~ ~|", "+-+-+-+-+-+"],
  ereignisse: {},
};

export const KARTEN_TEST: Record<string, KarteDef> = { test: TEST, test2: TEST2, teststadt: TEST_STADT, testdunkel: TEST_DUNKEL };
export const START_TEST: Pos = { karte: "test", x: 1, y: 0, blick: "O" };
