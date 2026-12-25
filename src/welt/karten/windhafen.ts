import type { KarteDef } from "../../typen";
import { auftrag, auftragNurWenn, auftragsGespraeche, botengangAbgabe } from "../auftraege";

/**
 * T106: Windhafen – zweite Stadt an der Bucht im Westen (Außenwelt-Feld 24,88, Sektor B6), nur mit Hellas Brief.
 * Kai im Westen (Hafenmeisterin Wiebke, Kapitän Hinnerk), Marktplatz in der Mitte (Rätsel), alle fünf Läden
 * mit besserer Ware (`ladenStufe` 3). Treppe zum Kanal (T107) am Kai im Süden. Tor `T` im Osten → Außenwelt.
 */
const BRIEF = auftrag("brief-hella");
const KANAL = auftrag("kanal-wiebke");

export const WINDHAFEN: KarteDef = {
  id: "windhafen",
  name: "Windhafen",
  satz: "hafen",
  ebene: 0,
  /** V125: Gebietsstufe – nach Sonnendorf, Burg & Höhlen */
  stufe: 9,
  /** Läden führen bessere Ware als Sonnendorf und die Burg */
  ladenStufe: 3,
  raster: [
    "#################################",
    "#################################",
    "##########+-+#######+-+##########",
    "##########|.|#######|.|##########",
    "####+-+-+-+D+-+-+-+-+D+-+-+-+####",
    "####|. . . . . . . . . . . .|####",
    "####+ +-+-+-+-+-+-+-+-+-+-+ +####",
    "####|.|###################|.|####",
    "####+ +###################+ +-+##",
    "####|.|###################|.D.|##",
    "####+ +#####+-+-+-+-+#####+ +-+##",
    "####|.|#####|. . . .|#####|.|####",
    "####+ +#####+ + + + +#####+ +####",
    "####|.|#####|. . . .|#####|.|####",
    "####+ +-+-+-+ + + + +-+-+-+ +-+-+",
    "####|. . . . . . . . . . . . . .T",
    "####+ +-+-+-+ + + + +-+-+-+ +-+-+",
    "####|.|#####|. . . .|#####|.|####",
    "####+ +#####+ + + + +#####+ +####",
    "####|.|#####|. . . .|#####|.|####",
    "####+ +#####+-+-+-+ +#####+ +-+##",
    "####|.|###########|.|#####|.D.|##",
    "####+ +###########+ +#####+ +-+##",
    "####|.|###########|.|#####|.|####",
    "##+-+ +-+-+-+-+-+-+ +-+-+-+ +####",
    "##|. . . . . . . . . . . . .|####",
    "##+-+-+-+-+-+D+-+-+-+-+-+-+-+####",
    "############|.|##################",
    "############+-+##################",
    "#################################",
    "#################################",
    "#################################",
    "#################################",
  ],
  tore: [{ x: 15, y: 7, seite: "O", ziel: { karte: "welt", x: 24, y: 88, blick: "O" } }],
  ereignisse: {
    // Gebäude
    "5,1": [{ art: "laden", gebaeude: "tempel" }],
    "10,1": [{ art: "laden", gebaeude: "gasthaus" }],
    "14,4": [{ art: "laden", gebaeude: "gilde" }],
    "14,10": [{ art: "laden", gebaeude: "training" }],
    "6,13": [{ art: "laden", gebaeude: "schmiede" }],
    "15,7": [
      {
        art: "text",
        einmal: true,
        text: [
          "Willkommen in Windhafen! Hier gibt es bessere Waren als in Sonnendorf.",
          "Hafenmeisterin Wiebke steht am Kai im Westen.",
        ],
      },
    ],
    // Kai: Wiebke liest Hellas Brief (V135: Lohn hier), danach ihr Auftrag „Ungeziefer im Kanal“.
    // Brief-Abgabe steht hinten: so kommt pro Antippen nur ein Fenster.
    "2,4": [
      ...auftragNurWenn(
        auftragsGespraeche(
          KANAL,
          "wiebke",
          {
            geben: [
              "Unter Windhafen liegt ein alter Kanal.",
              "Dort wimmelt es von Ratten, Asseln und Schleim.",
              "Ihr Anführer ist der Rattenkönig. Er frisst unsere Vorräte!",
              "Verjagt ihr ihn?",
            ],
            erinnerung: ["Die Treppe zum Kanal ist am Kai im Süden.", "Der Rattenkönig wohnt ganz hinten im Osten."],
            abgabe: ["Der Rattenkönig ist weg? Hurra!", "Hier ist euer Lohn. Die Zwergenarmbrust schießt sehr weit."],
            dank: ["Danke! Im Kanal ist es jetzt ruhig.", "Bald baut unsere Werft wieder Schiffe."],
          },
          [{ gold: 600 }, { ep: 350 }, { gib: [{ gegenstand: "zwergenarmbrust" }] }],
        ),
        { flag: BRIEF.erledigt },
        "W",
      ),
      botengangAbgabe(
        BRIEF,
        "wiebke",
        [
          "Ein Brief von Hella aus Sonnendorf? Zeigt her!",
          "Ihr habt Morvan besiegt? Dann seid ihr die Richtigen!",
          "Behaltet den Brief. Er ist euer Pass für Windhafen.",
        ],
        [{ gold: 300 }, { ep: 250 }],
        "W",
      ),
    ],
    "2,10": [
      {
        art: "gespraech",
        npc: "Kapitän Hinnerk",
        bild: "hinnerk",
        wand: "W",
        text: ["Ahoi! Ich bin Kapitän Hinnerk.", "Mein Schiff liegt im Hafen. Aber die Ratten fressen meine Segel!"],
        wenn: { nicht: { flag: KANAL.beweis! } },
      },
      {
        art: "gespraech",
        npc: "Kapitän Hinnerk",
        bild: "hinnerk",
        wand: "W",
        text: ["Danke, ihr Helden! Meine Segel sind wieder heil.", "Bald fahre ich wieder hinaus aufs Meer."],
        wenn: { flag: KANAL.beweis! },
      },
    ],
    "9,11": [
      {
        art: "gespraech",
        npc: "Fischerjunge Jan",
        bild: "jan",
        wand: "W",
        text: ["Hallo! Ich bin Jan. Ich angle gern am Hafen.", "Im Kanal habe ich einen riesigen Krebs gesehen!"],
        wenn: { nicht: { flag: KANAL.beweis! } },
      },
      {
        art: "gespraech",
        npc: "Fischerjunge Jan",
        bild: "jan",
        wand: "W",
        text: ["Ihr habt den Rattenkönig verjagt? Toll!", "Jetzt traue ich mich wieder an den Kanal."],
        wenn: { flag: KANAL.beweis! },
      },
    ],
    // Marktplatz: Brunnen & Rätsel-Stein
    "8,8": [
      {
        art: "brunnen",
        wert: "geschick",
        bonus: 2,
        schritte: 120,
        text: ["Der Hafenbrunnen ist klar und kühl.", "Ihr trinkt. Ihr fühlt euch flink wie ein Fisch."],
      },
    ],
    "6,5": [{ art: "raetsel", raetsel: "scherz-bruecke", flag: "windhafen-scherz-bruecke", belohnung: [{ gold: [60, 90] }, { edelsteine: 1 }] }],
    // Kanal-Treppe am Kai im Süden (T107)
    "2,12": [{ art: "text", einmal: true, text: ["Neben dem Kai führt eine Treppe hinab in den Kanal.", "Von unten riecht es modrig."] }],
    "1,12": [{ art: "treppe", ziel: { karte: "kanal", x: 1, y: 0, blick: "O" }, text: "Ihr steigt hinab in den Kanal." }],
  },
};
