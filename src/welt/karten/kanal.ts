import type { KarteDef } from "../../typen";

/**
 * T107: Kanal unter Windhafen (Treppe am Nordkai, Karte windhafen 10,8). Flaches Wasser im Gang; vorn fällt Licht
 * durch Gitter, der Osten und die Rätsel-Ecke sind dunkel (`~`, V133) → Fackel oder Licht-Zauber.
 * Ungeziefer: Kanalratten, Kanalschleim, Riesenasseln, Schlammkrebse. Ganz im Osten der Rattenkönig
 * (Flag `kanal-rattenkoenig` = Beweis für Wiebkes Auftrag), dahinter sein Schatz. Rätsel-Stein im Südwesten.
 */
export const KANAL: KarteDef = {
  id: "kanal",
  name: "Kanal von Windhafen",
  satz: "kanal",
  /** wie die Höhlen: Dungeon-Musik; Werte & Beute kommen aus `stufe` */
  ebene: 1,
  stufe: 9,
  raster: [
    "+-+-+-+-+-+#+-+-+-+-+####",
    "|. . . . .|#|. ~ ~ ~|####",
    "+-+-+-+-+ +#+-+-+-+ +####",
    "########|.|#######|~|####",
    "##+-+-+-+ +#######+ +####",
    "##|. . . .|#######|~|####",
    "##+ +-+-+ +#######+ +####",
    "##|.|###|.|#######|~|####",
    "##+ +###+ +-+-+-+-+ +####",
    "##|.|###|. . . ~ ~ ~|####",
    "##+ +###+-+-+-+-+-+ +#+-+",
    "##|.|#############|~|#|~|",
    "##+ +-+-+-+-+-+###+ +#+ +",
    "##|. . . . . .|###|~|#|~|",
    "##+-+-+ +-+-+ +###+ +#+ +",
    "######|.|###|.|###|~|#|~|",
    "######+ +###+ +-+-+ +-+ +",
    "######|.|###|. ~ ~ ~ ~ ~|",
    "+-+-+-+ +###+-+-+-+-+-+-+",
    "|~ ~ ~ ~|################",
    "+-+-+-+-+################",
  ],
  begegnungen: [
    { monster: "kanalratte", anzahl: [2, 3] },
    { monster: "kanalschleim", anzahl: [1, 2] },
    { monster: "riesenassel", anzahl: [1, 2] },
  ],
  ereignisse: {
    "0,0": [{ art: "treppe", ziel: { karte: "windhafen", x: 10, y: 9, blick: "S" }, text: "Ihr steigt hinauf nach Windhafen." }],
    "1,0": [
      {
        art: "text",
        einmal: true,
        text: ["Im Kanal tropft es von der Decke. Das Wasser geht euch bis an die Knöchel.", "Überall quiekt und raschelt es."],
      },
    ],
    "4,1": [{ art: "kampf", gruppe: [{ monster: "kanalratte", anzahl: 3 }], flag: "kanal-ratten-eingang" }],
    "1,4": [{ art: "kampf", gruppe: [{ monster: "kanalschleim", anzahl: 2 }], flag: "kanal-schleim" }],
    "6,0": [{ art: "truhe", schloss: 8, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [90, 150] }], flag: "kanal-truhe-nord" }],
    "9,2": [{ art: "kampf", gruppe: [{ monster: "riesenassel", anzahl: 2 }], flag: "kanal-asseln" }],
    "7,4": [{ art: "kampf", gruppe: [{ monster: "kanalratte", anzahl: 2 }, { monster: "kanalschleim", anzahl: 1 }], flag: "kanal-hauptgang" }],
    "3,8": [{ art: "kampf", gruppe: [{ monster: "schlammkrebs", anzahl: 2 }], flag: "kanal-krebse" }],
    "0,9": [{ art: "raetsel", raetsel: "scherz-nagel", flag: "kanal-scherz-nagel", belohnung: [{ gold: [60, 90] }, { edelsteine: 1 }] }],
    "6,7": [{ art: "truhe", inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gegenstand: "grosser-heiltrank" }], flag: "kanal-truhe-mitte" }],
    "9,7": [{ art: "kampf", gruppe: [{ monster: "riesenassel", anzahl: 1 }, { monster: "kanalratte", anzahl: 2 }], flag: "kanal-ostgang" }],
    "11,7": [
      {
        art: "text",
        einmal: true,
        text: ["Vor euch quiekt es laut. Ganz viele Ratten!", "Dahinter sitzt eine riesige Ratte mit einer Krone."],
      },
    ],
    "11,6": [{ art: "kampf", gruppe: [{ monster: "rattenkoenig", anzahl: 1 }, { monster: "kanalratte", anzahl: 2 }], flag: "kanal-rattenkoenig" }],
    "11,5": [
      {
        art: "truhe",
        schloss: 10,
        inhalt: [{ tabelle: "truhe-land", anzahl: 2 }, { gold: [200, 300] }, { edelsteine: 2 }],
        flag: "kanal-truhe-koenig",
      },
    ],
  },
};
