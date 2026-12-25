import type { KarteDef } from "../../typen";

/**
 * V106/V137: Burgverlies unter Burg Sturmwacht (Treppe 0,0 ↔ Kerkerturm der Burg 0,0), Kerker-Kacheln.
 * Treppenraum → Zellengang mit Gittertür; nördlich Wachstube (Hebel fürs Gitter) und Vorratskammer, südlich
 * vier Zellen: Kobold Kaspar (Gefangener mit Hinweis), Grimms Schlüsselbund hinter Ratten, gekritzelte Katze, verschlossene Zelle.
 * Am Ende des Gangs ein Gitter (Hebel) → alter Gang mit Schleimen → vergessene Schatzkammer.
 */
export const VERLIES: KarteDef = {
  id: "verlies",
  name: "Burgverlies",
  satz: "kerker",
  ebene: 1,
  stufe: 8,
  raster: [
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
    "|. .|#|. . . .|#|. . .|#|. .|",
    "+ + +-+ + + + +-+ + + +-+ + +",
    "|. .|#|. . . .|#|. . .|#|. .|",
    "+-+ +-+-+-+ +-+-+-+ +-+-+ +-+",
    "|#|.|#|#|#|.|#|#|#|.|#|#|.|#|",
    "+-+D+-+-+-+D+-+-+-+D+-+-+ +-+",
    "|#|. . . . .D. . . .|#|#|.|#|",
    "+-+D+-+D+-+D+-+L+-+ +-+-+ +-+",
    "|#|.|#|.|#|.|#|.|#|.|#|#|.|#|",
    "+-+ +-+ +-+ +-+ +-+ +-+-+ +-+",
    "|#|.|#|.|#|.|#|.|#|.|#|. .|#|",
    "+-+-+-+-+-+-+-+-+-+ +-+ +-+-+",
    "|#|#|#|#|#|#|#|#|#|.T. .|#|#|",
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
  ],
  begegnungen: [
    { monster: "riesenratte", anzahl: [3, 5] },
    { monster: "schleim", anzahl: [2, 3] },
  ],
  ereignisse: {
    // Treppenraum
    "0,0": [{ art: "treppe", ziel: { karte: "burg", x: 1, y: 1, blick: "N" }, text: "Ihr steigt hinauf in die Burg." }],
    "1,2": [
      {
        art: "text",
        einmal: true,
        text: ["Es ist feucht und kalt hier unten. Irgendwo quiekt es.", "Grimms Schlüsselbund liegt in einer der Zellen."],
      },
    ],
    // Wachstube: Hebel zieht das Gitter am Ende des Gangs hoch
    "3,0": [
      {
        art: "hebel",
        seite: "N",
        flag: "verlies-hebel-gitter",
        schaltet: [{ x: 9, y: 6, seite: "O" }],
        text: "Ihr legt den Hebel um. Hinten im Gang rasselt ein Gitter nach oben.",
      },
    ],
    "6,0": [{ art: "inschrift", seite: "N", text: ["Der Wachplan: Montag Grimm. Dienstag Grimm.", "Mittwoch auch Grimm. Armer Grimm!"] }],
    // Vorratskammer
    "9,0": [{ art: "text", text: ["Fässer voller Äpfel und Rüben. Hier lagern die Vorräte."] }],
    "10,0": [{ art: "truhe", inhalt: [{ gegenstand: "heiltrank" }, { gold: [15, 30] }], flag: "verlies-truhe-zelle" }],
    // Zellengang
    "3,3": [{ art: "kampf", gruppe: [{ monster: "riesenratte", anzahl: 5 }], flag: "verlies-ratten" }],
    // Zelle 1: Kobold Kaspar
    "1,5": [
      {
        art: "gespraech",
        npc: "Kobold Kaspar",
        bild: "kaspar",
        text: [
          "Hallo! Ich bin Kaspar, ein lieber Kobold. Ich habe Kuchen aus der Burgküche genascht.",
          "Jetzt muss ich drei Tage hier sitzen. Aber die Suppe ist lecker!",
          "Psst: Der Hebel in der Wachstube öffnet das Gitter hinten im Gang.",
        ],
      },
    ],
    // Zelle 2: Grimms Schlüsselbund hinter den Ratten
    "3,4": [{ art: "kampf", gruppe: [{ monster: "riesenratte", anzahl: 3 }, { monster: "schleim", anzahl: 1 }], flag: "verlies-ratten-zelle" }],
    "3,5": [{ art: "truhe", inhalt: [{ gegenstand: "schluesselbund" }, { gold: [10, 20] }], flag: "verlies-truhe-schluessel" }],
    // Zelle 3: gekritzelte Katze
    "5,5": [{ art: "inschrift", seite: "S", text: ["An die Wand ist eine Katze gemalt.", "Darunter steht: Mimi, ich komme bald nach Hause!"] }],
    // Zelle 4: verschlossen
    "7,4": [{ art: "tuer", seite: "N", schloss: 4 }],
    "7,5": [{ art: "truhe", schloss: 6, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [40, 70] }], flag: "verlies-truhe-zelle-zu" }],
    // Gitter & alter Gang zur vergessenen Schatzkammer
    "9,5": [{ art: "text", text: ["Hinten im Gang ist ein schweres Eisengitter."] }],
    "10,6": [{ art: "text", einmal: true, text: ["Hinter dem Gitter beginnt ein alter Gang.", "Hier war schon lange keiner mehr."] }],
    "12,4": [{ art: "kampf", gruppe: [{ monster: "schleim", anzahl: 3 }], flag: "verlies-schleime" }],
    "12,0": [{ art: "inschrift", seite: "N", text: ["Die alte Schatzkammer der ersten Burgherren.", "Alle haben sie vergessen. Nur ihr nicht!"] }],
    "13,0": [{ art: "truhe", schloss: 8, inhalt: [{ tabelle: "truhe-land", anzahl: 2 }, { gold: [90, 150] }], flag: "verlies-truhe-schatz" }],
  },
};
