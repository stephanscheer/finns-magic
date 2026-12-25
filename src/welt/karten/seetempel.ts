import type { KarteDef } from "../../typen";

/** Sieg über den Schattenwächter: Kalles Ketten zerfallen */
const BOSS = "seetempel-schattenwaechter";
/** Kalles Geschichte ist erzählt */
const KALLE_FREI = "seetempel-kalle-frei";

/**
 * Kapitel „Schatten von Nox“: der versunkene Tempel im Tempelsee (Insel, Weltfeld 57,123; nur mit Blubbertrank).
 * Pflichtweg: Vorhalle (Treppe 7,0) → Ostflügel: Hebel (15,7) zieht das Korallengitter (7,2 S) hoch
 * → Säulenhalle; Westflügel (überflutet, dunkel `~`): Tempelschlüssel in der Truhe (0,10)
 * → verschlossene Tür (7,8 S, Schlüssel | Aufbrechen) → Gang → Halle des Wächters: Schattenwächter (7,12),
 * danach Krake Kalle (7,15, Geschichte + Dank) und die Truhe mit dem Wasserkristall (8,15).
 * Nebenwege: Geheimtür (1,10 S) zur Bonus-Truhe, Rätselstein (15,0), Muschelnische, Aalgrotte (dunkel).
 */
export const SEETEMPEL: KarteDef = {
  id: "seetempel",
  name: "Versunkener Tempel",
  satz: "tempel",
  ebene: 1,
  stufe: 11,
  raster: [
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
    "|. . . .|#|#|. . . .|#|. .|#|. .|",
    "+-+D+-+-+-+-+ + + + +-+D+-+-+ +-+",
    "|~ ~ ~ ~ ~ ~D. . . .D. . . . . .|",
    "+-+ +-+-+-+-+ + + + +-+-+-+ +-+-+",
    "|#|~|#|#|#|#|. . . .|#|#|#|.|. .|",
    "+-+ +-+-+-+-+-+T+-+-+-+-+-+ + + +",
    "|#|~|#|#|#|. . . . . .|#|#|.D. .|",
    "+-+ +-+-+-+ +-+ + +-+ +-+-+ + + +",
    "|#|~|#|#|#|.|#|. .|#|.|#|#|.|. .|",
    "+-+ +-+-+-+ +-+ + +-+ +-+-+ +-+-+",
    "|#|~|#|#|#|. . . . . .|#|#|.|#|#|",
    "+-+ +-+-+-+ + + + + + +-+-+ +-+-+",
    "|#|~|#|#|#|. . . . . .|#|#|.|#|#|",
    "+-+ +-+-+-+ +-+ + +-+ +-+-+ +-+-+",
    "|#|~|#|#|#|.|#|. .|#|.|#|. . . .|",
    "+-+ +-+-+-+ +-+ + +-+ +-+ + + + +",
    "|#|~|#|#|#|. . . . . .|#|. . . .|",
    "+-+D+-+-+-+-+-+L+-+-+-+-+-+-+ +-+",
    "|~ ~ ~ ~|#|#|#|. .|#|#|#|~ ~ ~ ~|",
    "+ + + + +-+-+-+ + +-+-+-+ + + + +",
    "|~ ~ ~ ~|#|#|#|. .|#|#|#|~ ~ ~ ~|",
    "+-+S+-+-+-+-+-+ + +-+-+-+-+ + + +",
    "|~ ~ ~|#|#|#|#|. .|#|#|#|#|~ ~ ~|",
    "+ + + +-+-+-+-+ +-+-+-+-+-+-+-+-+",
    "|~ ~ ~|#|. . . . . . . .|#|#|#|#|",
    "+-+-+-+-+ +-+ + + + +-+ +-+-+-+-+",
    "|#|#|#|#|.|#|. . . .|#|.|#|#|#|#|",
    "+-+-+-+-+ +-+ + + + +-+ +-+-+-+-+",
    "|#|#|#|#|. . . . . . . .|#|#|#|#|",
    "+-+-+-+-+ + + + + + + + +-+-+-+-+",
    "|#|#|#|#|. . . . . . . .|#|#|#|#|",
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
  ],
  /** V16: Moorkröten nur als feste Gruppe – zufällig auf schwer (3 Kröten an der Ecke) zu hart, 1 Kröte zu leicht */
  begegnungen: [
    { monster: "muschelgolem", anzahl: [1, 1] },
    { monster: "schattenaal", anzahl: [1, 2] },
    { monster: "irrlicht", anzahl: [1, 2] },
  ],
  ereignisse: {
    // ── Vorhalle ─────────────────────────────────────────────────────
    "7,0": [{ art: "treppe", ziel: { karte: "welt", x: 57, y: 123, blick: "N" }, text: "Ihr taucht auf und schwimmt ans Ufer." }],
    "7,1": [
      {
        art: "text",
        einmal: true,
        text: [
          "Blubb! Dank Hildes Trank könnt ihr unter Wasser atmen.",
          "Vor euch liegt ein alter Tempel voller Muscheln und Algen.",
          "Kleine Fische flitzen durch die Säulen.",
        ],
      },
    ],
    "7,2": [
      {
        art: "inschrift",
        seite: "S",
        text: ["Ein Gitter aus Korallen versperrt den Weg.", "Daneben steht: Der Hebel der Wächter liegt im Osten."],
      },
    ],
    // ── Westflügel (überflutet, dunkel) ──────────────────────────────
    "3,1": [{ art: "kampf", gruppe: [{ monster: "schattenaal", anzahl: 2 }], flag: "seetempel-aale" }],
    "0,0": [
      {
        art: "truhe",
        schloss: 11,
        inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [120, 200] }],
        flag: "seetempel-truhe-muscheln",
      },
    ],
    "3,0": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Ein Bild aus bunten Muscheln: Ein großer Krake hält einen blauen Kristall.", "Darunter steht: Kalle, Hüter des Wassers."],
      },
    ],
    "1,5": [{ art: "kampf", gruppe: [{ monster: "moorkroete", anzahl: 2 }], flag: "seetempel-kroeten" }],
    "1,9": [{ art: "text", einmal: true, text: ["Hier ist es stockdunkel und eiskalt.", "Etwas Hartes liegt im Schlamm."] }],
    "0,10": [{ art: "truhe", inhalt: [{ gegenstand: "schluessel-tempel" }, { gold: [60, 100] }], flag: "seetempel-truhe-schluessel" }],
    // Geheimtür zur Bonus-Truhe
    "1,10": [{ art: "geheim", seite: "S", finden: 6 }],
    "0,12": [
      {
        art: "truhe",
        inhalt: [{ tabelle: "truhe-land", anzahl: 2 }, { edelsteine: 3 }, { gold: [150, 250] }],
        flag: "seetempel-truhe-geheim",
      },
    ],
    // ── Ostflügel ────────────────────────────────────────────────────
    "12,1": [{ art: "kampf", gruppe: [{ monster: "irrlicht", anzahl: 2 }], flag: "seetempel-irrlichter" }],
    "12,0": [
      {
        art: "truhe",
        schloss: 12,
        inhalt: [{ gegenstand: "grosser-heiltrank" }, { gegenstand: "grosser-heiltrank" }, { gold: [80, 140] }],
        flag: "seetempel-truhe-nische",
      },
    ],
    // V96: Rätselstein (Nebenweg)
    "15,0": [{ art: "raetsel", raetsel: "stein-schwamm", flag: "seetempel-raetsel-schwamm", belohnung: [{ gold: [90, 140] }, { edelsteine: 2 }] }],
    "14,3": [{ art: "kampf", gruppe: [{ monster: "muschelgolem", anzahl: 1 }], flag: "seetempel-golem" }],
    "15,2": [
      {
        art: "truhe",
        schloss: 11,
        inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [100, 160] }],
        flag: "seetempel-truhe-golem",
      },
    ],
    // Hebelraum: zieht das Korallengitter hoch
    "13,7": [
      { art: "kampf", gruppe: [{ monster: "schattenaal", anzahl: 1 }, { monster: "moorkroete", anzahl: 1 }], flag: "seetempel-hebelwache" },
    ],
    "15,7": [
      {
        art: "hebel",
        seite: "O",
        flag: "seetempel-hebel",
        schaltet: [{ x: 7, y: 2, seite: "S" }],
        text: "Ihr zieht am Hebel. Im Westen rasselt das Korallengitter hoch.",
      },
    ],
    // Aalgrotte (dunkel)
    "14,10": [{ art: "kampf", gruppe: [{ monster: "schattenaal", anzahl: 2 }], flag: "seetempel-grotte" }],
    "15,9": [{ art: "truhe", inhalt: [{ gegenstand: "grosser-heiltrank" }, { gold: [70, 120] }], flag: "seetempel-truhe-grotte" }],
    // ── Säulenhalle ──────────────────────────────────────────────────
    "7,3": [
      { art: "kampf", gruppe: [{ monster: "irrlicht", anzahl: 1 }, { monster: "schattenaal", anzahl: 1 }], flag: "seetempel-saeulenhalle" },
    ],
    "7,4": [
      {
        art: "inschrift",
        seite: "W",
        text: ["Auf der Säule tanzen gemalte Fische im Kreis.", "Einer schielt. Der Maler hatte wohl Humor."],
      },
    ],
    "8,8": [
      {
        art: "inschrift",
        seite: "S",
        text: ["Tief unten wacht der Hüter des Wassers.", "Doch dunkle Schatten halten ihn gefangen."],
      },
    ],
    "7,8": [{ art: "tuer", seite: "S", schluessel: "schluessel-tempel", schloss: 8 }],
    // ── Gang & Halle des Wächters ────────────────────────────────────
    "7,9": [{ art: "text", einmal: true, text: ["Hinter der Tür wird das Wasser kalt.", "Von unten hört ihr ein tiefes Brummen."] }],
    "7,11": [
      {
        art: "text",
        einmal: true,
        text: [
          "In der Halle hängt ein riesiger Krake in schwarzen Ketten.",
          "Davor schwebt eine Gestalt aus Schatten. Das ist der Schattenwächter!",
        ],
      },
    ],
    // V16: nur 1 Aal – schwer bekommt die größte Gruppe ein Monster dazu (mit 2 Aalen → 3 Aale + Wächter, 0 %)
    "7,12": [
      { art: "kampf", gruppe: [{ monster: "schattenaal", anzahl: 1 }, { monster: "schattenwaechter", anzahl: 1 }], flag: BOSS },
    ],
    // Krake Kalle: erst nach dem Sieg zu sehen; Geschichte einmal, danach Dank
    "7,15": [
      {
        art: "geschichte",
        flag: KALLE_FREI,
        wenn: { flag: BOSS },
        folien: [
          {
            bild: "kalle-frei",
            text: [
              "Der Schattenwächter zerfällt zu grauem Staub.",
              "Da knackt es laut. Die schwarzen Ketten um den Kraken zerbröseln!",
              "Der Krake reckt seine acht Arme und blubbert fröhlich.",
            ],
          },
          {
            text: [
              "„Endlich frei!“, ruft der Krake. „Ich bin Kalle, der Hüter des Tempels.“",
              "„Nox hat mich verzaubert. Seine Schatten hielten mich hier fest.“",
              "„Sein Wächter sollte den Wasserkristall bewachen. Aber ihr wart stärker!“",
            ],
          },
          {
            text: [
              "Kalle zeigt mit einem Arm auf eine Truhe aus Perlmutt.",
              "Darin leuchtet es tiefblau. Das ist der Wasserkristall!",
              "„Er gehört nach Leuchtland zurück. Bringt ihn zu Hilde. Sie weiß, was zu tun ist.“",
            ],
          },
        ],
      },
      {
        art: "gespraech",
        npc: "Krake Kalle",
        bild: "kalle",
        wand: "S",
        text: ["Danke, ihr Helden! Ich bin so froh.", "Nehmt den Wasserkristall aus der Truhe. Grüßt Hilde von mir!"],
        wenn: { alle: [{ flag: BOSS }, { flag: KALLE_FREI }] },
      },
    ],
    "8,15": [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "wasserkristall" }, { gold: [200, 300] }, { edelsteine: 2 }],
        flag: "seetempel-truhe-kristall",
      },
    ],
  },
};
