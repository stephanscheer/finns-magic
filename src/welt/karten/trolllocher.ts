import type { Beute, KarteDef, MonsterGruppe, Pos } from "../../typen";

/**
 * V108: Trolllöcher – winzige Höhlen in den Hügeln (Stufe 2): Gang hinein, in der Kammer wartet ein Troll
 * (bzw. Troll mit Begleitung) vor seiner Schatzkiste. Eingang draußen wie jede Höhle (`hoehle`, V106).
 */
const RASTER = [
  "+-+-+-+-+",
  "|. . .|#|",
  "+-+ +-+-+",
  "|#|. . .|",
  "+-+ + + +",
  "|#|.|. .|",
  "+-+-+-+-+",
];

/** `schloss`: V145 Schloss der Schatzkiste */
function trollloch(id: string, name: string, ausgang: Pos, ankunft: string[], gruppe: MonsterGruppe, schatz: Beute[], schloss: number): KarteDef {
  return {
    id,
    name,
    satz: "stein",
    ebene: 1,
    /** V121: Höhlen sind immer dunkel → Licht-Zauber oder Fackel */
    dunkel: true,
    stufe: 8,
    raster: RASTER,
    ereignisse: {
      "0,0": [{ art: "treppe", ziel: ausgang, text: "Ihr klettert hinaus ins Freie." }],
      "1,0": [{ art: "text", einmal: true, text: ankunft }],
      "2,1": [{ art: "kampf", gruppe, flag: `${id}-troll` }],
      "3,2": [{ art: "truhe", schloss, inhalt: schatz, flag: `${id}-truhe` }],
      "1,2": [{ art: "truhe", inhalt: [{ gegenstand: "heiltrank" }, { gold: [10, 20] }], flag: `${id}-truhe-ecke` }],
    },
  };
}

export const TROLLLOCH_KORN = trollloch(
  "trollloch-korn",
  "Trollloch",
  { karte: "welt", x: 33, y: 65, blick: "W" },
  ["Hier riecht es nach nassem Fell.", "Jemand schnarcht laut. Das muss ein Troll sein!"],
  [{ monster: "riesenratte", anzahl: 1 }, { monster: "troll", anzahl: 1 }],
  [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [150, 240] }, { edelsteine: 1 }],
  7,
);

export const TROLLLOCH_WEIDE = trollloch(
  "trollloch-weide",
  "Trollloch",
  { karte: "welt", x: 75, y: 49, blick: "S" },
  ["Überall liegen abgenagte Rübenblätter.", "Hinten brummt ein Troll. Ratten huschen um ihn herum."],
  [{ monster: "riesenratte", anzahl: 1 }, { monster: "troll", anzahl: 1 }],
  [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [180, 270] }, { edelsteine: 1 }],
  8,
);

export const TROLLLOCH_MUEHLE = trollloch(
  "trollloch-muehle",
  "Trollloch",
  { karte: "welt", x: 81, y: 90, blick: "O" },
  ["Im Fels hängt ein Schild: Troll-Höhle. Betreten verboten!", "Dahinter grummelt jemand."],
  [{ monster: "riesenratte", anzahl: 1 }, { monster: "troll", anzahl: 1 }],
  [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [180, 270] }, { edelsteine: 2 }],
  8,
);
