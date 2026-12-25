import type { Auftrag, KarteDef, Pos } from "../../src/typen";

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

/** Offener Raum 3×3 mit Objekten & Wand-Deko (Sichtfeld-Tests) */
export const TEST_SICHT: KarteDef = {
  id: "testsicht",
  name: "Schauraum",
  satz: "stein",
  ebene: 1,
  raster: ["+-+-+-+", "|t . h|", "+ + + +", "|. m .|", "+ + + +", "|p . u|", "+-+-+-+"],
  ereignisse: {
    t: [{ art: "truhe", inhalt: [], flag: "truhe-t" }],
    h: [
      { art: "inschrift", seite: "O", text: ["Hallo."] },
      { art: "hebel", seite: "N", flag: "hebel-h", schaltet: [] },
    ],
    m: [
      { art: "treppe", ziel: { karte: "test2", x: 0, y: 0, blick: "S" } },
      { art: "brunnen", wert: "kraft", bonus: 1, schritte: 5, text: ["Kühl."] },
    ],
    p: [{ art: "gespraech", npc: "Ida", text: ["Hallo."], wenn: { flag: "da" } }],
    u: [{ art: "treppe", ziel: { karte: "teststadt", x: 0, y: 0, blick: "O" } }],
  },
};

/** Gang 4×1 mit Lesetexten (V47): Person, leer, Brunnen, Inschrift + Text */
export const TEST_LESEN: KarteDef = {
  id: "testlesen",
  name: "Lesegang",
  satz: "stadt",
  ebene: 0,
  raster: ["+-+-+-+-+", "|g . b i|", "+-+-+-+-+"],
  ereignisse: {
    g: [{ art: "gespraech", npc: "Ole", text: ["Hier geht es in den Keller."], effekte: [{ gold: 5 }] }],
    b: [{ art: "brunnen", wert: "kraft", bonus: 2, schritte: 9, text: ["Das Wasser ist kühl."] }],
    i: [
      { art: "inschrift", seite: "N", text: ["Alte Schrift."] },
      { art: "text", text: ["Es riecht nach Staub."] },
    ],
  },
};

/** Platz 2×1: Person neben Brunnen (V48 Vorrang beim Antippen) */
export const TEST_PLATZ: KarteDef = {
  id: "testplatz",
  name: "Platz",
  satz: "stadt",
  ebene: 0,
  raster: ["+-+-+", "|p b|", "+-+-+"],
  ereignisse: {
    p: [{ art: "gespraech", npc: "Ida", text: ["Schön hier."] }],
    b: [{ art: "brunnen", wert: "kraft", bonus: 1, schritte: 5, text: ["Frisches Wasser."] }],
  },
};

/** V57: Hella (Auftrag vor Gruß) neben einem Rätselstein */
export const TEST_HELLA: KarteDef = {
  id: "testhella",
  name: "Marktplatz",
  satz: "stadt",
  ebene: 0,
  raster: ["+-+-+-+", "|. h r|", "+-+-+-+"],
  ereignisse: {
    h: [
      { art: "gespraech", npc: "Hella", text: ["Viel Glück!"], wenn: { flag: "auftrag" } },
      { art: "geschichte", flag: "auftrag", wenn: { nicht: { flag: "auftrag" } }, folien: [{ text: ["Bringt den Kristall zurück."] }] },
    ],
    r: [{ art: "raetsel", raetsel: "stein", flag: "stein-geloest" }],
  },
};

/** V57: Tor-Rätsel – Rätsel auf a (1,0) öffnet das Tor zwischen a und b */
export const TEST_TOR: KarteDef = {
  id: "testtor",
  name: "Torgang",
  satz: "stein",
  ebene: 1,
  raster: ["+-+-+-+", "|. aTb|", "+-+-+-+"],
  ereignisse: { a: [{ art: "raetsel", raetsel: "tor", flag: "tor:testtor:2,0,W" }] },
};

/** V60: Auftrag von Mia – annehmen, Gegenstand bringen, Belohnung */
export const TEST_AUFTRAG: Auftrag = {
  id: "mia-kristall",
  geber: "Mia",
  titel: "Mias Kristall",
  ziel: "Mia hat ihren Kristall verloren.",
  angenommen: "mia-an",
  erledigt: "mia-fertig",
  gegenstand: "sonnenkristall",
  belohnung: "50 Gold, Heiltrank",
};
export const TEST_MIA: KarteDef = {
  id: "testmia",
  name: "Gasse",
  satz: "stadt",
  ebene: 0,
  raster: ["+-+-+", "|. m|", "+-+-+"],
  ereignisse: {
    m: [
      {
        art: "gespraech",
        npc: "Mia",
        bild: "mia",
        text: ["Findest du meinen Kristall?"],
        wenn: { nicht: { flag: "mia-an" } },
        effekte: [{ setze: "mia-an" }],
        frage: true,
      },
      {
        art: "gespraech",
        npc: "Mia",
        text: ["Danke!"],
        wenn: { alle: [{ flag: "mia-an" }, { hat: "sonnenkristall" }, { nicht: { flag: "mia-fertig" } }] },
        effekte: [{ nimm: "sonnenkristall" }, { gold: 50 }, { ep: 30 }, { gib: [{ gegenstand: "heiltrank" }] }, { setze: "mia-fertig" }],
      },
    ],
  },
};

/** V63: hell, dann Dunkelzone */
export const TEST_DAEMMER: KarteDef = {
  id: "testdaemmer",
  name: "Dämmergang",
  satz: "stein",
  ebene: 2,
  raster: ["+-+-+-+", "|. ~ ~|", "+-+-+-+"],
  ereignisse: {},
};

/**
 * V136/V137: Hafen 4×3 mit Becken "=" (1,1)/(2,1), Holzsteg "%" (0,1), Baum "*" (3,1), Wiese "," (0,2),
 * Treppe a (3,2) ins Obergeschoss
 */
export const TEST_HAFEN: KarteDef = {
  id: "testhafen",
  name: "Testhafen",
  satz: "hafen",
  ebene: 0,
  raster: [
    "+-+-+-+-+",
    "|. . . .|",
    "+ + + + +",
    "|% = = *|",
    "+ + + + +",
    "|, . . a|",
    "+-+-+-+-+",
  ],
  ereignisse: {
    a: [{ art: "treppe", ziel: { karte: "testoben", x: 0, y: 0, blick: "S" } }],
    "0,0": [{ art: "deko", objekt: "marktstand", wand: "N" }],
  },
};

/** V137: Obergeschoss (Stockwerk 1) mit Treppe zurück hinab in den Hafen */
export const TEST_OBEN: KarteDef = {
  id: "testoben",
  name: "Testsaal",
  satz: "palast",
  ebene: 0,
  stockwerk: 1,
  raster: ["+-+-+", "|. .|", "+-+-+"],
  ereignisse: { "1,0": [{ art: "treppe", ziel: { karte: "testhafen", x: 3, y: 2, blick: "W" } }] },
};

export const KARTEN_TEST: Record<string, KarteDef> = {
  testhafen: TEST_HAFEN,
  testoben: TEST_OBEN,
  testdaemmer: TEST_DAEMMER,
  testmia: TEST_MIA,
  testhella: TEST_HELLA,
  testtor: TEST_TOR,
  testplatz: TEST_PLATZ,
  testlesen: TEST_LESEN,
  test: TEST,
  test2: TEST2,
  teststadt: TEST_STADT,
  testdunkel: TEST_DUNKEL,
  testsicht: TEST_SICHT,
};
export const START_TEST: Pos = { karte: "test", x: 1, y: 0, blick: "O" };
