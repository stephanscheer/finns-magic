import type { KarteDef } from "../../typen";
import { auftrag, auftragNurWenn, auftragsGespraeche, botengangAbgabe } from "../auftraege";

/**
 * T106: Windhafen – zweite Stadt an der Bucht im Westen (Außenwelt-Feld 24,88, Sektor B6), nur mit Hellas Brief.
 * Die Stadt klettert vom Hafenbecken (Südwesten) den Hügel hinauf nach Nordosten:
 * - Hafen: Nordkai mit Hafenmeisterei (Wiebke) und Kanal-Treppe (T107), Ostkai, Werft (Tilda) an der Bucht,
 *   Fischersteg (Jan) und Kapitänssteg (Hinnerk), Mole mit Leuchtturm; Boote im Becken (V136 `deko`).
 * - Fischmarkt am Ostkai mit Ständen (Merle) und Gasthaus; Torgasse zum Osttor `T`, Schmiede am Weg.
 * - Möwenviertel: krumme Gasse zum Brunnenplatz (Hafenbrunnen, Rätsel-Stein, Gilde), Training, Wäschegarten,
 *   Schmugglerversteck hinter einer Geheimtür.
 * - Tempelberg mit Kräutergärten ganz oben; Tempelstiege und Seilergasse führen steil hinab.
 * - Ankergasse: Sackgasse am Tor mit Seebär Klaas.
 * Alle fünf Läden mit besserer Ware (`ladenStufe` 3).
 */
const BRIEF = auftrag("brief-hella");
const KANAL = auftrag("kanal-wiebke");
/** Kapitel „Schatten von Nox“: nach dem Kanal schickt Wiebke den Schattenstein zur Hexe Hilde */
const SCHATTEN = auftrag("schatten-wiebke");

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
    "##############################+-+-+#+-+#+-+-+####",
    "##############################|* ,|#|.|#|, *|####",
    "######+-+-+-+#################+ + +-+D+-+ + +####",
    "######|* , ,|#################|, , . . . , ,|####",
    "######+ + + +-+-+-+#+-+#######+-+ + + +-+-+-+####",
    "######|* , , . . .|#|.|#########|. . .|##########",
    "######+-+-+-+-+-+ +#+D+-+###+-+-+ +-+ +-+########",
    "################|.|#|. .|###|. . .|#|. .|########",
    "+-+-+#######+-+-+ +-+ + +-+-+ +-+-+#+-+ +-+######",
    "|= =|#######|.D. . . . . . . .|#######|. .|######",
    "+ + +#####+-+-+ +-+-+ + +-+-+-+#######+-+ +######",
    "|= =|#####|.S. .|###|. .|###############|.|######",
    "+ + +-+-+#+-+ +-+###+-+ +###########+-+-+ +######",
    "|= = . .|#|. .|#######|.|###########|. . .|######",
    "+ + + + +#+ +-+#######+ +-+#######+-+ +-+ +-+####",
    "|= = . .|#|.|#########|. .|#######|. .|#|. .|####",
    "+ + + + +#+ +#+-+###+-+-+ +#####+-+ +-+#+-+ +####",
    "|= = . .|#|.|#|W|###|.|#|.|#####|. .|#####|.|####",
    "+ + + + +-+ +-+D+-+-+ +-+ +###+-+ +-+#####+ +####",
    "|= = . . . . . . . . . . .|###|. .|#######|.|####",
    "+ + + + + + + + + + + + + +#+-+ +-+#######+ +####",
    "|= = = = % = = = % = = = .|#|. .|#########|.|####",
    "+ + + + + + + + + + + + + +-+ +-+#########+ +-+##",
    "|= = = = % = = = % = = = . . .|###########|. .|##",
    "+ + + + + + + + + + + + + + + +###########+ + +-+",
    "|= = = = % = = = % = = = . . .|###########|. . .T",
    "+ + + + + + + + + + + + + + + +-+-+#+-+-+-+ + +-+",
    "|= = = = % = = = % = = = . . . . .|#|. . . . .|##",
    "+ + + + +-+ + + + + + + + + + + + +-+ +D+-+-+ +##",
    "|= = = =|#|= = = % = = = . . . . . . .|.|###|.|##",
    "+ + + + +-+ + + + + +-+ + + + + +-+-+-+-+#+-+ +##",
    "|= = = = = = % % % %|#|= . . . .|#########|. .|##",
    "+ + + + + + + + + + +-+ + + + +-+#######+-+ +-+##",
    "|= = = = = = = = = = = = . . .|#########|KD.|####",
    "+ + + + + + + + + + + + + +-+D+#########+-+-+####",
    "|= = = = = = = = = = = = .|#|.|##################",
    "+ + + + + + + + + + + + + +#+-+##################",
    "|= = = . . . . . . . . . .|######################",
    "+ + + + + + + + + + + + + +######################",
    "|= = = = = = = = = = = = =|######################",
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+######################",
  ],
  tore: [{ x: 23, y: 12, seite: "O", ziel: { karte: "welt", x: 24, y: 88, blick: "O" } }],
  ereignisse: {
    // V139: Wohnhäuser – drinnen warten die Leute (Innenbild, sie sprechen sofort)
    W: [{ art: "haus", name: "Hafenamt", innen: "hafenamt" }],
    K: [{ art: "haus", name: "Haus von Klaas", innen: "stube" }],
    // Läden
    "18,0": [{ art: "laden", gebaeude: "tempel" }],
    "14,17": [{ art: "laden", gebaeude: "gasthaus" }],
    "10,2": [{ art: "laden", gebaeude: "gilde" }],
    "6,4": [{ art: "laden", gebaeude: "training" }],
    "19,14": [{ art: "laden", gebaeude: "schmiede" }],
    // Osttor
    "23,12": [
      {
        art: "text",
        einmal: true,
        text: [
          "Willkommen in Windhafen! Hier gibt es bessere Waren als in Sonnendorf.",
          "Hafenmeisterin Wiebke wartet unten am Hafen.",
        ],
      },
    ],
    // Nordkai, Hafenmeisterei: Wiebke liest Hellas Brief (V135: Lohn hier), danach ihr Auftrag „Ungeziefer im Kanal“.
    // Brief-Abgabe steht hinten: so kommt pro Antippen nur ein Fenster.
    "7,8": [
      // nach dem Kanal: der Schattenstein des Rattenkönigs (steht vorn – beim Abgabe-Tippen des Kanals noch nicht dran)
      ...auftragNurWenn(
        auftragsGespraeche(
          SCHATTEN,
          "wiebke",
          {
            geben: [
              "Im Kanal lag noch etwas. Der Rattenkönig hatte diesen schwarzen Stein.",
              "Seht ihr die Schatten darin? Mir wird ganz kalt davon.",
              "Die Hexe Hilde kennt sich mit Zauberdingen aus. Ihr Turm steht im Moor südlich der Bienenwiese.",
              "Bringt ihr den Stein zu ihr?",
            ],
            erinnerung: ["Hildes Turm steht im Moor südlich der Bienenwiese.", "Geht von Sonnendorf aus nach Süden und dann nach Westen."],
            dank: ["Hat Hilde etwas über den Stein gesagt?", "Passt gut auf euch auf, ihr Helden!"],
          },
          [],
          [{ gib: [{ gegenstand: "schattenstein" }] }],
        ),
        { flag: KANAL.erledigt },
        "N",
      ),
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
            erinnerung: ["Die Treppe zum Kanal ist gleich hier am Kai.", "Der Rattenkönig wohnt ganz hinten im Osten."],
            abgabe: ["Der Rattenkönig ist weg? Hurra!", "Hier ist euer Lohn. Die Zwergenarmbrust schießt sehr weit."],
            dank: ["Danke! Im Kanal ist es jetzt ruhig.", "Bald baut unsere Werft wieder Schiffe."],
          },
          [{ gold: 600 }, { ep: 350 }, { gib: [{ gegenstand: "zwergenarmbrust" }] }],
        ),
        // erledigt → ab jetzt spricht Wiebke über den Schattenstein (oben)
        { alle: [{ flag: BRIEF.erledigt }, { nicht: { flag: KANAL.erledigt } }] },
        "N",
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
        "N",
      ),
    ],
    // Kanal-Treppe in der Nische am Nordkai (T107)
    "10,9": [{ art: "text", einmal: true, text: ["Neben dem Kai führt eine Treppe hinab in den Kanal.", "Von unten riecht es modrig."] }],
    "10,8": [{ art: "treppe", ziel: { karte: "kanal", x: 1, y: 0, blick: "O" }, text: "Ihr steigt hinab in den Kanal." }],
    // Kapitänssteg: Hinnerk am Kranhaus, sein Schiff liegt neben ihm
    "9,15": [
      {
        art: "gespraech",
        npc: "Kapitän Hinnerk",
        bild: "hinnerk",
        wand: "O",
        text: ["Ahoi! Ich bin Kapitän Hinnerk.", "Mein Schiff liegt im Hafen. Aber die Ratten fressen meine Segel!"],
        wenn: { nicht: { flag: KANAL.beweis! } },
      },
      {
        art: "gespraech",
        npc: "Kapitän Hinnerk",
        bild: "hinnerk",
        wand: "O",
        text: ["Danke, ihr Helden! Meine Segel sind wieder heil.", "Bald fahre ich wieder hinaus aufs Meer."],
        wenn: { flag: KANAL.beweis! },
      },
    ],
    // Fischersteg: Jan angelt vor der Netzhütte
    "4,13": [
      {
        art: "gespraech",
        npc: "Fischerjunge Jan",
        bild: "jan",
        wand: "S",
        text: ["Hallo! Ich bin Jan. Ich angle gern am Hafen.", "Im Kanal habe ich einen riesigen Krebs gesehen!"],
        wenn: { nicht: { flag: KANAL.beweis! } },
      },
      {
        art: "gespraech",
        npc: "Fischerjunge Jan",
        bild: "jan",
        wand: "S",
        text: ["Ihr habt den Rattenkönig verjagt? Toll!", "Jetzt traue ich mich wieder an den Kanal."],
        wenn: { flag: KANAL.beweis! },
      },
    ],
    // Werft an der Bucht
    "2,6": [{ art: "inschrift", seite: "N", text: ["Werft von Windhafen", "Hier baute man die Seestern, das schnellste Schiff am Meer."] }],
    "3,6": [
      {
        art: "gespraech",
        npc: "Werftmeisterin Tilda",
        bild: "tilda",
        wand: "N",
        text: ["Ich bin Tilda, die Meisterin der Werft.", "Die Ratten aus dem Kanal nagen an meinem Holz.", "So kann ich kein Schiff bauen!"],
        wenn: { nicht: { flag: KANAL.beweis! } },
      },
      {
        art: "gespraech",
        npc: "Werftmeisterin Tilda",
        bild: "tilda",
        wand: "N",
        text: ["Die Ratten sind weg. Jetzt bauen wir wieder!", "Seht ihr das Boot dort im Wasser? Das ist mein neuestes."],
        wenn: { flag: KANAL.beweis! },
      },
    ],
    // Boote im Hafenbecken
    "1,7": [{ art: "deko", objekt: "boot" }],
    "3,11": [{ art: "deko", objekt: "boot" }],
    "6,12": [{ art: "deko", objekt: "boot" }],
    "11,13": [{ art: "deko", objekt: "boot" }],
    "9,16": [{ art: "deko", objekt: "boot" }],
    // Mole: Leuchtturm am Ende, dort liegt Strandgut
    "2,18": [{ art: "deko", objekt: "leuchtturm" }],
    "3,18": [
      { art: "text", einmal: true, text: ["Vor euch steht der Leuchtturm von Windhafen.", "Sein Licht bringt jedes Schiff sicher heim."] },
      { art: "truhe", inhalt: [{ gegenstand: "grosser-heiltrank" }, { gold: [50, 90] }], flag: "windhafen-strandgut" },
    ],
    // Fischmarkt
    "14,14": [{ art: "text", einmal: true, text: ["Auf dem Fischmarkt riecht es nach Salz und Fisch.", "Die Händler rufen laut ihre Preise."] }],
    "13,11": [{ art: "deko", objekt: "marktstand", wand: "N" }],
    "16,13": [{ art: "deko", objekt: "marktstand", wand: "N" }],
    "15,15": [{ art: "deko", objekt: "marktstand", wand: "S" }],
    "13,16": [{ art: "deko", objekt: "marktstand", wand: "S" }],
    "15,13": [
      {
        art: "gespraech",
        npc: "Fischfrau Merle",
        bild: "merle",
        wand: "N",
        text: [
          "Frischer Fisch! Heute früh gefangen!",
          "Psst! Früher hatten Schmuggler ein Versteck im Möwenviertel.",
          "Es lag hinter einer Mauer an der krummen Gasse.",
        ],
      },
    ],
    // Möwenviertel: Schmugglerversteck hinter der Geheimtür
    "6,5": [{ art: "geheim", seite: "W", finden: 4 }],
    "5,5": [
      { art: "text", einmal: true, text: ["Ein enges Versteck! Hier lagerten einst die Schmuggler.", "In der Ecke steht noch eine Kiste."] },
      { art: "truhe", schloss: 9, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [80, 140] }, { edelsteine: 1 }], flag: "windhafen-versteck" },
    ],
    // Wäschegarten
    "4,1": [{ art: "text", einmal: true, text: ["Im kleinen Garten flattert Wäsche im Wind.", "Möwen sitzen auf der Mauer und schauen euch an."] }],
    "5,1": [{ art: "deko", objekt: "busch" }],
    // Brunnenplatz: Hafenbrunnen & Rätsel-Stein
    "10,4": [
      {
        art: "brunnen",
        wert: "geschick",
        bonus: 2,
        schritte: 120,
        text: ["Der Hafenbrunnen ist klar und kühl.", "Ihr trinkt. Ihr fühlt euch flink wie ein Fisch."],
      },
    ],
    "10,5": [{ art: "inschrift", seite: "W", text: ["Hafenbrunnen", "Sein Wasser ist süß, obwohl das Meer so nah ist."] }],
    "11,3": [{ art: "raetsel", raetsel: "scherz-bruecke", flag: "windhafen-scherz-bruecke", belohnung: [{ gold: [60, 90] }, { edelsteine: 1 }] }],
    // Tempelberg: Kräutergärten neben dem Tempel
    "16,0": [{ art: "deko", objekt: "busch" }],
    "20,0": [{ art: "deko", objekt: "busch" }],
    // Ankergasse: Seebär Klaas erzählt vom Meer
    "20,16": [
      {
        art: "gespraech",
        npc: "Seebär Klaas",
        bild: "klaas",
        wand: "W",
        text: [
          "Brumm! Ich bin Klaas, ein echter Bär und ein echter Seebär.",
          "Ich war fünfzig Jahre auf dem Meer.",
          "Einmal sah ich eine Seeschlange. Sie war so lang wie zehn Schiffe!",
          "Aber sie war ganz freundlich. Sie wollte nur spielen.",
        ],
      },
    ],
  },
};
