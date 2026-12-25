import type { KarteDef, Pos } from "../../typen";
import { auftrag, auftragsGespraeche } from "../auftraege";

/**
 * Kapitel „Die Schatten von Nox“: Moorbach – drittes Dorf, ein Pfahldorf im Sumpf (Außenwelt-Feld 40,112),
 * nur mit Hildes Brief. Häuser stehen auf Pfählen im Wasser, Holzstege führen verwinkelt von Insel zu Insel:
 * - Torweg im Norden (Tor 8,0) mit Reiher Rudi als Wache; ein Stegkreuz verteilt die Wege.
 * - Schilfwiese im Westen: Training, Steg zur Froschhalle (Königin Quaxi).
 * - Seerosenufer im Osten: Gilde, Rätselstein, Anglersteg mit Kiste (Sackgasse).
 * - Marktplatz in der Mitte: Moorbrunnen, Gasthaus, Froschpost.
 * - Biberbau (Bruno) im Osten, dahinter Ollis Steg bis an den Dorfrand.
 * - Tempelinsel im Süden mit Tempel und Schmiede, Schilfecke im Südwesten mit Kiste (Sackgasse).
 * Alle fünf Läden mit besserer Ware (`ladenStufe` 3).
 */
const KRISTALL = auftrag("kristall-hilde");
const DAMM = auftrag("damm-bruno");
const MUSCHEL = auftrag("muschel-olli");
/** Quaxis Geschenk nach dem Wasserkristall – nur einmal */
const QUAXI_DANK = "moorbach-quaxi-dank";

export const MOORBACH: KarteDef = {
  id: "moorbach",
  name: "Moorbach",
  satz: "moor",
  ebene: 0,
  /** V125: Gebietsstufe – nach Windhafen */
  stufe: 10,
  ladenStufe: 3,
  raster: [
    "################+T+######################",
    "################|.|######################",
    "################+ +######################",
    "################|.|######################",
    "+-+-+-+-+-+-+-+-+ +-+-+-+-+-+-+-+-+-+-+-+",
    "|=|.|, , , = = = % = = = , , , , * = % =|",
    "+ +D+ + + + + + + + + + + + + + + +-+ + +",
    "|= , , , , = % % % % % = , , , , ,D.|% =|",
    "+ + + + + + + + + + + + + + + + + +-+ + +",
    "|= , * , , % % % = = % % , , * , , % % =|",
    "+ + + + + + + + + + + + + + + + + + + + +",
    "|= , , , , = = % = = = = = = = = = = = =|",
    "+ + + + + + + + + + + +-+ + + + + + + + +",
    "|= = % = = = = . . . .D.|= = = = = = = =|",
    "+ +-+D+-+-+ + + + + + +-+ + + + +-+-+-+ +",
    "|=|#|.|###|= = . . . . = = = = =|#####|=|",
    "+ +#+-+###+ + +-+ + + + + + + + +-+###+ +",
    "|=|#######|= =|#|. . . % % = = %D.|###|=|",
    "+ +#######+ + +-+ + + + + + + + +-+###+ +",
    "|=|#######|= = = % = = = % % % %|#####|=|",
    "+ +-+-+-+-+ + + + + + + + + + + +-+-+-+ +",
    "|= = = = = = = = % % % = = = = % = = = =|",
    "+ + + + + + + + + + + + + + + + + + + + +",
    "|= , , , = = = = = = % = = = = % % % % %|",
    "+ + + + + + + + + + + + + + + + + + + + +",
    "|= , , , = = = = * , , * = = = = = = = =|",
    "+ + + + + + + + + + + + +-+ + + + + + + +",
    "|= , , , = = = % , , , ,D.|= = = = = = =|",
    "+ + + + + + + + +-+D+-+ +-+ + + + + + + +",
    "|= = * , % % % %|#|.|#|= = = = = = = = =|",
    "+ + + + + + + + +-+-+-+ + + + + + + + + +",
    "|= = = = = = = = = = = = = = = = = = = =|",
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
  ],
  tore: [{ x: 8, y: 0, seite: "N", ziel: { karte: "welt", x: 40, y: 112, blick: "N" } }],
  ereignisse: {
    // Läden
    "9,14": [{ art: "laden", gebaeude: "tempel" }],
    "11,6": [{ art: "laden", gebaeude: "gasthaus" }],
    "12,13": [{ art: "laden", gebaeude: "schmiede" }],
    "17,3": [{ art: "laden", gebaeude: "gilde" }],
    "1,2": [{ art: "laden", gebaeude: "training" }],
    // Nordtor
    "8,0": [
      {
        art: "text",
        einmal: true,
        text: ["Willkommen in Moorbach, dem Dorf auf Pfählen im Moor!", "Holzstege führen von Haus zu Haus. Passt auf, dass ihr nicht ins Wasser fallt."],
      },
    ],
    // Torweg: Reiher Rudi hält Wache
    "8,1": [
      {
        art: "gespraech",
        npc: "Reiher Rudi",
        bild: "rudi",
        wand: "O",
        text: [
          "Halt! Ach, ihr habt Hildes Brief. Dann seid ihr willkommen!",
          "Ich bin Reiher Rudi, die Wache am Tor.",
          "Die Frösche haben große Angst.",
          "Im Tempelsee wohnen jetzt dunkle Schatten.",
        ],
        wenn: { nicht: { flag: KRISTALL.erledigt } },
      },
      {
        art: "gespraech",
        npc: "Reiher Rudi",
        bild: "rudi",
        wand: "O",
        text: ["Die Schatten im Tempelsee sind fort!", "Hört ihr? Die Frösche singen wieder die ganze Nacht."],
        wenn: { flag: KRISTALL.erledigt },
      },
    ],
    // Froschhalle: Königin Quaxi erzählt vom Tempelsee und dankt nach dem Wasserkristall (einmal mit Geschenk)
    "2,7": [
      { art: "haus", name: "Froschhalle", innen: "froschhalle" },
      {
        art: "gespraech",
        npc: "Froschkönigin Quaxi",
        bild: "quaxi",
        wand: "S",
        text: ["Krake Kalle ist wieder frei und spielt mit uns Fröschen.", "Quak! Ihr seid immer willkommen in Moorbach."],
        wenn: { flag: QUAXI_DANK },
      },
      {
        art: "gespraech",
        npc: "Froschkönigin Quaxi",
        bild: "quaxi",
        wand: "S",
        text: [
          "Ihr habt den Wasserkristall gerettet! Quak, quak, hurra!",
          "Hört ihr? Der Bach murmelt wieder.",
          "Die Farben kommen zurück ins Moor.",
          "Nehmt dieses Geschenk aus meiner Schatzkammer.",
        ],
        wenn: { alle: [{ flag: KRISTALL.erledigt }, { nicht: { flag: QUAXI_DANK } }] },
        effekte: [{ gib: [{ edelsteine: 3 }, { gegenstand: "grosser-heiltrank" }] }, { setze: QUAXI_DANK }],
      },
      {
        art: "gespraech",
        npc: "Froschkönigin Quaxi",
        bild: "quaxi",
        wand: "S",
        text: [
          "Quak! Ich bin Quaxi, die Königin der Frösche.",
          "Im Tempelsee wohnt Krake Kalle. Früher war er unser Freund.",
          "Doch die Schatten haben ihn verzaubert. Jetzt ist er wild.",
          "Unter Wasser atmen kann man nur mit Hildes Blubbertrank.",
        ],
        wenn: { nicht: { flag: KRISTALL.erledigt } },
      },
    ],
    "2,6": [{ art: "text", einmal: true, text: ["Vor euch steht die große Froschhalle.", "Über der Tür hängt eine kleine goldene Krone."] }],
    // Biberbau: Bruno und seine Kröten am Damm (Kampf draußen)
    "16,8": [
      { art: "haus", name: "Biberbau", innen: "biberbau" },
      ...auftragsGespraeche(
        DAMM,
        "bruno",
        {
          geben: [
            "Hallo! Ich bin Biber Bruno. Ich baue Dämme.",
            "Mein schönster Damm liegt am Bach im Nordosten.",
            "Aber jetzt sitzen dort dicke Moorkröten. Sie lassen mich nicht hin!",
            "Verjagt ihr sie?",
          ],
          erinnerung: ["Mein Damm liegt nordöstlich von Moorbach.", "Vorsicht, die Moorkröten spucken Gift!"],
          abgabe: ["Die Kröten sind weg? Toll!", "Jetzt kann ich meinen Damm fertig bauen.", "Hier ist euer Lohn. Die Heiltränke sind sehr stark."],
          dank: ["Mein Damm ist fertig! Er ist der schönste im ganzen Moor.", "Danke, ihr Helden!"],
        },
        [{ gold: 400 }, { ep: 350 }, { gib: [{ gegenstand: "grosser-heiltrank" }, { gegenstand: "grosser-heiltrank" }] }],
      ).map((e) => (e.art === "gespraech" ? { ...e, wand: "O" as const } : e)),
    ],
    "15,8": [{ art: "text", einmal: true, text: ["Ein Haus aus Ästen und Schlamm steht im Wasser.", "Hier wohnt Biber Bruno."] }],
    // Ollis Steg: Otter Olli am Dorfrand
    "19,11": [
      ...auftragsGespraeche(
        MUSCHEL,
        "olli",
        {
          geben: [
            "Hallo! Ich bin Otter Olli.",
            "Ich hatte eine wunderschöne Glitzermuschel.",
            "Aber Irrlichter haben sie ins Nebelmoor gelockt!",
            "Sie liegt jetzt in einer Kiste im Nordwesten. Holt ihr sie?",
          ],
          erinnerung: ["Meine Muschel liegt im Nebelmoor, ganz im Nordwesten.", "Passt auf die Irrlichter auf!"],
          abgabe: ["Meine Glitzermuschel! Wie schön sie funkelt!", "Danke! Hier ist euer Lohn."],
          dank: ["Schaut mal, wie meine Muschel in der Sonne glitzert!", "Ich passe jetzt gut auf sie auf."],
        },
        [{ gold: 300 }, { ep: 300 }],
      ).map((e) => (e.art === "gespraech" ? { ...e, wand: "O" as const } : e)),
    ],
    // Marktplatz: Moorbrunnen und Froschpost
    "8,7": [
      {
        art: "brunnen",
        wert: "klugheit",
        bonus: 2,
        schritte: 120,
        text: ["Das Wasser im Moorbrunnen ist grün, aber ganz klar.", "Ihr trinkt. Ihr fühlt euch klug wie eine alte Kröte."],
      },
    ],
    "8,8": [
      {
        art: "inschrift",
        seite: "W",
        text: ["Froschpost", "Wer Schatten am Tempelsee sieht, sagt es Königin Quaxi!", "Morgen ist Seerosenfest. Alle Frösche bitte zum Singen kommen."],
      },
    ],
    "9,7": [{ art: "text", einmal: true, text: ["Auf dem Marktplatz quaken die Frösche um die Wette.", "Libellen tanzen über dem Wasser."] }],
    // Seerosenufer: Rätselstein und Anglersteg
    "12,2": [{ art: "raetsel", raetsel: "scherz-frosch", flag: "moorbach-scherz-frosch", belohnung: [{ gold: [70, 100] }, { edelsteine: 1 }] }],
    "18,2": [
      { art: "text", einmal: true, text: ["Am Ende des Anglerstegs steht eine alte Kiste.", "Jemand hat hier seine Angelhaken vergessen."] },
      { art: "truhe", schloss: 10, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [90, 150] }, { edelsteine: 1 }], flag: "moorbach-anglerkiste" },
    ],
    // Schilfecke im Südwesten
    "3,14": [{ art: "text", einmal: true, text: ["Vom Steg seht ihr weit über das Moor.", "Weit im Südosten glitzert der Tempelsee."] }],
    "1,11": [
      { art: "text", einmal: true, text: ["Im hohen Schilf versteckt liegt eine Kiste."] },
      { art: "truhe", schloss: 9, inhalt: [{ gegenstand: "grosser-heiltrank" }, { gold: [60, 110] }], flag: "moorbach-schilfkiste" },
    ],
    // Schmuck: Boote und Büsche
    "5,6": [{ art: "deko", objekt: "boot" }],
    "13,6": [{ art: "deko", objekt: "boot" }],
    "3,10": [{ art: "deko", objekt: "boot" }],
    "13,11": [{ art: "deko", objekt: "boot" }],
    "17,13": [{ art: "deko", objekt: "boot" }],
    "5,15": [{ art: "deko", objekt: "boot" }],
    "4,2": [{ art: "deko", objekt: "busch" }],
    "15,2": [{ art: "deko", objekt: "busch" }],
    "3,12": [{ art: "deko", objekt: "busch" }],
    "8,13": [{ art: "deko", objekt: "busch" }],
  },
};

/** K.O. in Moorbach & Umgebung → vor der Tempeltür von Moorbach */
export const TEMPEL_MOORBACH: Pos = { karte: "moorbach", x: 9, y: 13, blick: "S" };
