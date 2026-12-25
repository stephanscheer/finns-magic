import type { KarteDef } from "../../typen";

/**
 * V106: Spinnenhöhle mitten im Dämmerhain (Sektor E6, Eingang 70,90). Kleine Höhle (Stufe 2):
 * Waldspinnen im Gang, Höhlenspinnen hinten, im Nest die Riesenspinne (Auftrag von Ritter Bertram).
 */
export const SPINNENHOEHLE: KarteDef = {
  id: "spinnenhoehle",
  name: "Spinnenhöhle",
  satz: "stein",
  ebene: 1,
  /** V121: Höhlen sind immer dunkel → Licht-Zauber oder Fackel */
  dunkel: true,
  stufe: 7,
  raster: [
    "+-+-+-+-+-+-+-+-+",
    "|. . . .|#|. . .|",
    "+ +-+-+ +-+ + + +",
    "|.|#|#|.|#|. . .|",
    "+ +-+-+ +-+-+ + +",
    "|.|#|#|. . . . .|",
    "+ +-+-+ + +-+-+-+",
    "|. .|#|. .|#|#|#|",
    "+-+ +-+ +-+-+-+-+",
    "|#|.|#|.|#|. . .|",
    "+-+ +-+ +-+ +-+ +",
    "|#|. . .|#|.|#|.|",
    "+-+-+-+ +-+ +-+ +",
    "|#|#|#|.|#|.|#|.|",
    "+-+-+-+ +-+ +-+ +",
    "|#|#|. . . . . .|",
    "+-+-+-+-+-+-+-+-+",
  ],
  begegnungen: [
    { monster: "waldspinne", anzahl: [2, 5] },
    { monster: "hoehlenspinne", anzahl: [1, 2] },
  ],
  ereignisse: {
    "0,0": [{ art: "treppe", ziel: { karte: "welt", x: 70, y: 89, blick: "N" }, text: "Ihr klettert hinaus in den Wald." }],
    "1,0": [
      {
        art: "text",
        einmal: true,
        text: ["Überall hängen klebrige Spinnennetze.", "Tief drinnen raschelt etwas Großes."],
      },
    ],
    "3,3": [{ art: "kampf", gruppe: [{ monster: "hoehlenspinne", anzahl: 2 }, { monster: "waldspinne", anzahl: 1 }], flag: "spinnenhoehle-gang" }],
    "6,4": [{ art: "kampf", gruppe: [{ monster: "hoehlenspinne", anzahl: 2 }], flag: "spinnenhoehle-hinten" }],
    "7,6": [{ art: "truhe", inhalt: [{ gegenstand: "heiltrank" }, { gegenstand: "gegengift" }, { gold: [15, 30] }], flag: "spinnenhoehle-truhe-gang" }],
    "6,1": [{ art: "kampf", gruppe: [{ monster: "riesenspinne", anzahl: 1 }, { monster: "waldspinne", anzahl: 1 }], flag: "spinnenhoehle-riesenspinne" }],
    "7,0": [{ art: "truhe", schloss: 7, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [120, 180] }, { edelsteine: 1 }], flag: "spinnenhoehle-truhe-nest" }],
  },
};
