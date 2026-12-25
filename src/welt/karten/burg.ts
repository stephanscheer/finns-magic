import type { KarteDef } from "../../typen";
import { auftrag, auftragsGespraeche } from "../auftraege";

/**
 * V106: Burg Sturmwacht (Sektor F3) – zweite Stadt. Burgtor im Südrand (8,15) ↔ Außenwelt (88,48).
 * Vorburg (unten), Innenhof mit Brunnen, Turnierplatz (Mitte, eingezäunt), Thronsaal im Norden,
 * Kerker-Vorraum (Nordwest, Treppe ins Burgverlies), Wachturm (Nordost, Scherzfrage),
 * Kapelle (Tempel), Waffenkammer (Schmiede), Ritterschule (Training), Burgküche.
 */
export const BURG: KarteDef = {
  id: "burg",
  name: "Burg Sturmwacht",
  satz: "burg",
  ebene: 0,
  /** V125: Gebietsstufe */
  stufe: 8,
  raster: [
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
    "|. . .|#|. . . . . . . .|#|. . .|",
    "+ + + +-+ + + + + + + + +-+ + + +",
    "|. . .|#|. . . . . . . .|#|. . .|",
    "+ + + +-+ + + + + + + + +-+ + + +",
    "|. . .|#|. . . . . . . .|#|. . .|",
    "+-+ +-+-+ + + + + + + + +-+-+ +-+",
    "|#|.|#|#|. . . . . . . .|#|#|.|#|",
    "+-+D+-+-+-+-+-+-+D+-+-+-+-+-+D+-+",
    "|#|. . . . . . . . . . . . . .|#|",
    "+-+ + + + + + + + + + + + + + +-+",
    "|#|. . . . . . . . . . . . . .|#|",
    "+-+D+-+ + + + + + + + + + +-+D+-+",
    "|#|.|#|. . . . . . . . . .|#|.|#|",
    "+-+-+-+ + + + + + + + + + +-+-+-+",
    "|#|. . . . . . . . . . . . . .|#|",
    "+-+ + + +-+-+-+-+-+-+-+-+ + + +-+",
    "|#|. . .|. . . . . . . .|. . .|#|",
    "+-+D+-+ + + + + + + + + + +-+D+-+",
    "|#|.|#|. . . . . . . . . .|#|.|#|",
    "+-+-+-+ + + + + + + + + + +-+-+-+",
    "|#|. . .|. . . . . . . .|. . .|#|",
    "+-+ + + +-+-+-+-+-+-+-+-+ + + +-+",
    "|#|. . . . . . . . . . . . . .|#|",
    "+-+-+-+-+-+-+-+ + +-+-+-+-+-+-+-+",
    "|#|#|#|#|. . . . . . . .|#|#|#|#|",
    "+-+-+-+-+ + + + + + + + +-+-+-+-+",
    "|#|#|#|#|. . . . . . . .|#|#|#|#|",
    "+-+-+-+-+ + + + + + + + +-+-+-+-+",
    "|#|#|#|#|. . . . . . . .|#|#|#|#|",
    "+-+-+-+-+-+-+-+-+ +-+-+-+-+-+-+-+",
    "|#|#|#|#|#|#|#|#|.|#|#|#|#|#|#|#|",
    "+-+-+-+-+-+-+-+-+T+-+-+-+-+-+-+-+",
  ],
  tore: [{ x: 8, y: 15, seite: "S", ziel: { karte: "welt", x: 88, y: 48, blick: "S" } }],
  // V114: Waffenkammer der Burg führt bessere Ware als Sonnendorf
  ladenStufe: 2,
  ereignisse: {
    "8,14": [
      {
        art: "text",
        einmal: true,
        text: [
          "Ihr seid in der Burg Sturmwacht!",
          "Hier wohnt Königin Aurelia. Ihr Thronsaal liegt ganz im Norden.",
          "Im Hof üben die Ritter. Die Kapelle, die Waffenkammer und die Ritterschule stehen euch offen.",
        ],
      },
    ],
    // Gebäude (V94: hinaus zur Hofseite)
    "1,6": [{ art: "laden", gebaeude: "tempel" }],
    "14,6": [{ art: "laden", gebaeude: "schmiede" }],
    "14,9": [{ art: "laden", gebaeude: "training" }],
    "8,6": [
      {
        art: "brunnen",
        wert: "kraft",
        bonus: 2,
        schritte: 120,
        text: ["Der Burgbrunnen ist tief und kalt.", "Ihr trinkt. Ihr fühlt euch stark wie ein Ritter."],
      },
    ],
    // Thronsaal: Königin Aurelia (Krone aus der Koboldhöhle)
    "8,0": auftragsGespraeche(
      auftrag("krone-aurelia"),
      "aurelia",
      {
        geben: [
          "Willkommen, ihr Helden von Sonnendorf! Ich bin Königin Aurelia.",
          "Kobolde haben meine Krone gestohlen. Sie wohnen in einer Höhle im Westen, hinter den Kornfeldern.",
          "Bringt ihr mir meine Krone zurück?",
        ],
        erinnerung: ["Die Koboldhöhle liegt im Westen, hinter Sonnendorf.", "Folgt der Straße und sucht in den Hügeln."],
        abgabe: ["Meine Krone! Ihr seid wahre Helden.", "Nehmt dieses Amulett und Gold aus meiner Schatzkammer."],
        dank: ["Mit meiner Krone fühle ich mich wieder wie eine Königin.", "Die Burg steht euch immer offen."],
      },
      [{ gold: 400 }, { ep: 200 }, { gib: [{ gegenstand: "sonnenamulett" }] }],
      [],
      // ohne Krone, bis ihr sie zurückbringt
      "aurelia-krone",
    ),
    // Turnierplatz: Ritter Bertram (Riesenspinne in der Spinnenhöhle)
    "8,8": auftragsGespraeche(
      auftrag("spinne-bertram"),
      "bertram",
      {
        geben: [
          "Ich bin Ritter Bertram. Im Dämmerhain wohnt eine riesige Spinne in einer Höhle.",
          "Sie fängt jeden, der durch den Wald geht.",
          "Wagt ihr euch hinein und besiegt sie?",
        ],
        erinnerung: ["Der Dämmerhain ist der dunkle Wald südlich von Sonnendorf.", "Die Höhle liegt mitten im Wald."],
        abgabe: ["Ihr habt die Riesenspinne besiegt? Großartig!", "Nehmt dieses Mithrilhemd. Es hat mich oft beschützt."],
        dank: ["Jetzt ist der Weg durch den Wald wieder sicher."],
      },
      [{ gold: 350 }, { ep: 200 }, { gib: [{ gegenstand: "mithrilhemd" }] }],
    ),
    // Kerker-Vorraum: Kerkermeister Grimm (Schlüsselbund im Verlies), Treppe hinab
    "2,0": auftragsGespraeche(
      auftrag("schluessel-grimm"),
      "grimm",
      {
        geben: [
          "Ich bin Grimm, der Kerkermeister. Unten im Verlies sind die Ratten frech geworden.",
          "Sie haben meinen Schlüsselbund in eine Zelle geschleppt.",
          "Holt ihr ihn mir?",
        ],
        erinnerung: ["Die Treppe hinab ist gleich neben mir.", "Der Bund liegt in einer Zelle mit Tür."],
        abgabe: ["Da ist ja mein Schlüsselbund! Danke!", "Hier, nehmt ein paar Münzen."],
        dank: ["Jetzt kann ich alle Türen wieder abschließen."],
      },
      [{ gold: 300 }, { ep: 180 }],
    ),
    "0,0": [{ art: "treppe", ziel: { karte: "verlies", x: 0, y: 1, blick: "S" }, text: "Ihr steigt hinab ins Burgverlies." }],
    // Burgküche: Koch Kuno nimmt das Mehl von Müllerin Mia an (V103); Reihenfolge: je Ansprechen genau ein Zustand
    "1,9": [
      {
        art: "gespraech",
        npc: "Koch Kuno",
        bild: "kuno",
        text: ["Riecht ihr das frische Brot? Das ist aus Mias Mehl!"],
        wenn: { flag: "mehl-geliefert" },
      },
      {
        art: "gespraech",
        npc: "Koch Kuno",
        bild: "kuno",
        text: ["Ich bin Kuno, der Burgkoch.", "Mir ist das Mehl ausgegangen. Die Mühle liegt am Fluss, südlich von Sonnendorf."],
        wenn: { alle: [{ nicht: { hat: "mehlsack" } }, { nicht: { flag: "mehl-geliefert" } }] },
      },
      {
        art: "gespraech",
        npc: "Koch Kuno",
        bild: "kuno",
        text: ["Mehl von der Mühle? Endlich! Jetzt backe ich Brot für die ganze Burg.", "Sagt Mia vielen Dank von mir!"],
        wenn: { alle: [{ hat: "mehlsack" }, { nicht: { flag: "mehl-geliefert" } }] },
        effekte: [{ nimm: "mehlsack" }, { setze: "mehl-geliefert" }],
      },
    ],
    // Wachturm: Scherzfrage
    "15,0": [{ art: "raetsel", raetsel: "scherz-wuerfel", flag: "burg-scherz-wuerfel", belohnung: [{ gold: [20, 30] }, { edelsteine: 1 }] }],
  },
};
