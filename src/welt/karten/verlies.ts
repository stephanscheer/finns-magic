import type { KarteDef } from "../../typen";

/**
 * V106: Burgverlies unter Burg Sturmwacht (Treppe im Kerker-Vorraum). Kleine Höhle (Stufe 1):
 * Gänge mit Ratten, zwei Zellen mit Tür (Grimms Schlüsselbund, Vorräte), Schatzkammer hinter Schleimen.
 */
export const VERLIES: KarteDef = {
  id: "verlies",
  name: "Burgverlies",
  satz: "stein",
  ebene: 1,
  stufe: 8,
  raster: [
    "+-+-+-+-+-+-+-+-+-+-+",
    "|. . . .|#|. .|#|. .|",
    "+ +-+-+ +-+ + +-+ + +",
    "|.|#|#|.|#|. .|#|. .|",
    "+ +-+-+ +-+D+-+-+ + +",
    "|.|#|#|. . . .|#|. .|",
    "+ +-+-+-+-+-+ +-+D+-+",
    "|. .|#|#|#|#|.|#|.|#|",
    "+-+ +-+-+-+-+ +-+ +-+",
    "|#|.|#|. .|#|. . . .|",
    "+-+ +-+ + +-+-+ +-+ +",
    "|#|.|#|. .|#|#|.|#|.|",
    "+-+ +-+D+-+-+-+ +-+ +",
    "|#|. . . . . . .|#|.|",
    "+-+-+-+-+-+-+ + +-+ +",
    "|#|#|#|#|#|#|. . . .|",
    "+-+-+-+-+-+-+-+-+-+-+",
  ],
  begegnungen: [
    { monster: "riesenratte", anzahl: [3, 5] },
    { monster: "schleim", anzahl: [2, 3] },
  ],
  ereignisse: {
    "0,0": [{ art: "treppe", ziel: { karte: "burg", x: 1, y: 1, blick: "S" }, text: "Ihr steigt hinauf in die Burg." }],
    "0,1": [
      {
        art: "text",
        einmal: true,
        text: ["Es ist feucht und kalt hier unten. Irgendwo quiekt es.", "Grimms Schlüsselbund liegt in einer Zelle mit Tür."],
      },
    ],
    "3,2": [{ art: "kampf", gruppe: [{ monster: "riesenratte", anzahl: 5 }], flag: "verlies-ratten" }],
    "5,1": [{ art: "kampf", gruppe: [{ monster: "riesenratte", anzahl: 3 }, { monster: "schleim", anzahl: 1 }], flag: "verlies-ratten-zelle" }],
    "6,0": [{ art: "truhe", inhalt: [{ gegenstand: "schluesselbund" }, { gold: [10, 20] }], flag: "verlies-truhe-schluessel" }],
    "4,4": [{ art: "truhe", inhalt: [{ gegenstand: "heiltrank" }, { gold: [15, 30] }], flag: "verlies-truhe-zelle" }],
    "8,2": [{ art: "kampf", gruppe: [{ monster: "schleim", anzahl: 3 }], flag: "verlies-schleime" }],
    "9,0": [{ art: "truhe", inhalt: [{ tabelle: "truhe-land", anzahl: 2 }, { gold: [90, 150] }], flag: "verlies-truhe-schatz" }],
  },
};
