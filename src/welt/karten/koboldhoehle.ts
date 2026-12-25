import type { KarteDef } from "../../typen";

/**
 * V106: Koboldhöhle in den Hügeln der Kornfelder (Sektor C5, Eingang 42,79). Kleine Höhle (Stufe 2):
 * Wache am Gang, Koboldlager mit Schützen, Häuptling mit Aurelias Krone, Scherzfragen-Stein in einer Sackgasse.
 */
export const KOBOLDHOEHLE: KarteDef = {
  id: "koboldhoehle",
  name: "Koboldhöhle",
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
    "+ +-+-+ +-+ +-+ +",
    "|.|#|. . . .|#|.|",
    "+ +-+ +-+-+ +-+-+",
    "|.|#|.|#|#|.|#|#|",
    "+ +-+ +-+-+ +-+-+",
    "|. . .|#|. . . .|",
    "+-+ +-+-+ + + + +",
    "|#|.|#|#|. . . .|",
    "+-+ +-+-+ + +-+ +",
    "|#|. . . . .|#|.|",
    "+-+-+-+ +-+-+-+ +",
    "|#|#|#|.|#|. . .|",
    "+-+-+-+-+-+-+-+-+",
  ],
  begegnungen: [
    { monster: "kobold", anzahl: [1, 2] },
  ],
  ereignisse: {
    "0,0": [{ art: "treppe", ziel: { karte: "welt", x: 42, y: 78, blick: "N" }, text: "Ihr klettert hinaus ins Freie." }],
    "0,1": [
      {
        art: "text",
        einmal: true,
        text: ["In der Höhle riecht es nach Rauch und altem Käse.", "Von weiter hinten hört ihr Kobolde kichern."],
      },
    ],
    "3,2": [{ art: "kampf", gruppe: [{ monster: "kobold", anzahl: 2 }], flag: "koboldhoehle-wache" }],
    "5,5": [{ art: "kampf", gruppe: [{ monster: "kobold", anzahl: 1 }, { monster: "koboldschuetze", anzahl: 2 }], flag: "koboldhoehle-lager" }],
    "7,4": [{ art: "truhe", schloss: 6, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [60, 120] }], flag: "koboldhoehle-truhe-lager" }],
    "6,1": [{ art: "kampf", gruppe: [{ monster: "koboldhaeuptling", anzahl: 1 }, { monster: "kobold", anzahl: 1 }], flag: "koboldhoehle-haeuptling" }],
    "7,0": [{ art: "truhe", inhalt: [{ gegenstand: "krone" }, { gold: [30, 50] }], flag: "koboldhoehle-truhe-krone" }],
    "6,7": [{ art: "truhe", inhalt: [{ edelsteine: 1 }, { gegenstand: "heiltrank" }], flag: "koboldhoehle-truhe-ecke" }],
    "3,7": [{ art: "raetsel", raetsel: "scherz-kerze", flag: "koboldhoehle-scherz-kerze", belohnung: [{ gold: [20, 30] }, { edelsteine: 1 }] }],
  },
};
