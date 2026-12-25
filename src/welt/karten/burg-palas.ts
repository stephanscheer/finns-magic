import type { KarteDef } from "../../typen";
import { auftrag, auftragsGespraeche } from "../auftraege";

/** V137: Kanten-Flag der Schatzkammertür (4,1)→(5,1); Aurelia schließt sie auf, wenn ihre Krone zurück ist */
const SCHATZKAMMER_OFFEN = "offen:burg-palas:5,1,W";

/**
 * V137: Palas von Sturmwacht – Obergeschoss der Burg (Stockwerk 1, Marmor & rote Fahnen).
 * Treppenhalle im Süden (8,10) ↔ große Halle der Burg (9,0). Thronsaal mit Säulen (Königin Aurelia in der
 * Thronnische 8,0), daneben die Schatzkammer hinter einer verschlossenen Tür (Aurelia öffnet sie, Diebe knacken sie).
 * Westen: Rittersaal mit langer Tafel (Hofnarr Pips), Turmaufgang (0,0) ↔ Mauer & Türme, Ahnengalerie, Gästezimmer.
 * Osten: königliche Gemächer, Bibliothek mit Rätselstein (Eule Anselm), Kartenzimmer.
 */
export const BURG_PALAS: KarteDef = {
  id: "burg-palas",
  name: "Palas von Sturmwacht",
  satz: "palast",
  ebene: 0,
  stockwerk: 1,
  /** V125: Gebietsstufe wie die Burg */
  stufe: 8,
  raster: [
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
    "|. .|#|. .|#|#|#|.|#|#|#|. . .|#|",
    "+ + +-+ + +-+-+-+ +-+-+-+ + + +-+",
    "|. .|#|. .L. . . . . . .D. . .|#|",
    "+-+ +-+-+-+ +-+ + + +-+ +-+ + +-+",
    "|#|.|#|#|#|.|#|. . .|#|.|#|. .|#|",
    "+-+D+-+-+-+ +-+ + + +-+ +-+-+-+-+",
    "|. . . .|#|. . . . . . .|#|. . .|",
    "+ +-+-+ +-+ +-+ + + +-+ +-+ +-+ +",
    "|.|#|#|.|#|.|#|. . .|#|.|#|.|#|.|",
    "+ +-+-+ +-+ +-+ + + +-+ +-+ +-+ +",
    "|. . . .|#|. . . . . . .|#|. . .|",
    "+-+-+ + +-+-+-+-+D+-+-+-+-+ +-+ +",
    "|#|#|. .|#|#|. . . . .|#|#|.|#|.|",
    "+-+-+D+-+-+-+ + + + + +-+-+ +-+ +",
    "|. . . . . .D. . . . .D. .D. . .|",
    "+-+D+-+-+-+-+-+ + + +-+-+-+D+-+-+",
    "|#|.|#|.|#|#|#|. . .|#|#|#|.|#|#|",
    "+-+ +-+ +-+-+-+ + + +-+-+-+ +-+-+",
    "|#|. . .|#|#|. . . . .|#|. . .|#|",
    "+-+ + + +-+-+ + + + + +-+ + + +-+",
    "|#|. . .|#|#|. . . . .|#|. . .|#|",
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
  ],
  ereignisse: {
    // ── Treppenhalle ─────────────────────────────────────────────────
    "8,10": [{ art: "treppe", ziel: { karte: "burg", x: 9, y: 1, blick: "S" }, text: "Ihr steigt die breite Treppe hinab in die große Halle." }],
    "8,8": [
      {
        art: "text",
        einmal: true,
        text: ["Der Palas von Sturmwacht! Rote Fahnen hängen an den Wänden.", "Im Norden liegt der Thronsaal der Königin."],
      },
    ],
    // ── Thronsaal: Königin Aurelia (Krone aus der Koboldhöhle) ───────
    "8,5": [{ art: "text", einmal: true, text: ["Der Thronsaal! Ganz hinten sitzt Königin Aurelia auf ihrem Thron."] }],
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
        abgabe: [
          "Meine Krone! Ihr seid wahre Helden.",
          "Nehmt dieses Amulett und Gold.",
          "Und meine Schatzkammer neben dem Thron steht euch jetzt offen!",
        ],
        dank: ["Mit meiner Krone fühle ich mich wieder wie eine Königin.", "Die Burg steht euch immer offen."],
      },
      [{ gold: 400 }, { ep: 200 }, { gib: [{ gegenstand: "sonnenamulett" }] }, { setze: SCHATZKAMMER_OFFEN }],
      [],
      // ohne Krone, bis ihr sie zurückbringt
      "aurelia-krone",
    ),
    // Schatzkammer hinter der verschlossenen Tür
    "5,1": [{ art: "tuer", seite: "W", schloss: 6 }],
    "4,0": [{ art: "inschrift", seite: "N", text: ["Die Schatzkammer von Sturmwacht.", "Gold, Edelsteine und alte Schätze der Könige."] }],
    "3,0": [{ art: "truhe", schloss: 9, inhalt: [{ tabelle: "truhe-land", anzahl: 2 }, { gold: [150, 250] }], flag: "burg-palas-truhe-schatz" }],
    "3,1": [{ art: "truhe", inhalt: [{ edelsteine: 3 }, { gegenstand: "grosser-heiltrank" }], flag: "burg-palas-truhe-edelsteine" }],
    // Königliche Gemächer
    "13,0": [{ art: "inschrift", seite: "N", text: ["Das Bett der Königin.", "Auf dem Kissen sitzt ein kleiner Teddy aus Samt."] }],
    "14,2": [{ art: "truhe", inhalt: [{ gegenstand: "zaubertrank" }, { gold: [30, 60] }], flag: "burg-palas-truhe-gemach" }],
    // ── Westflügel: Turmaufgang, Rittersaal, Ahnengalerie, Gästezimmer ──
    "0,0": [{ art: "treppe", ziel: { karte: "burg-turm", x: 1, y: 1, blick: "O" }, text: "Ihr steigt die Turmtreppe hinauf. Oben pfeift der Wind." }],
    "0,3": [
      {
        art: "gespraech",
        npc: "Hofnarr Pips",
        bild: "pips",
        text: [
          "Hallo! Ich bin Pips, der Hofnarr.",
          "Warum tragen Ritter eine Rüstung? Weil ein Schlafanzug nicht so gut schützt! Hihi!",
          "Oben auf dem Turm wohnt Selma. Sie weiß fast alles.",
        ],
      },
    ],
    "1,3": [{ art: "inschrift", seite: "S", text: ["Die lange Tafel der Ritter.", "Hier wird gefeiert, wenn ein Abenteuer gut ausgeht."] }],
    "3,5": [{ art: "inschrift", seite: "O", text: ["Ein Wandteppich: Ritter Sturm kämpft mit einem Drachen.", "Der Drache sieht eher müde aus."] }],
    "0,7": [{ art: "inschrift", seite: "W", text: ["Ein Bild: König Hartmut der Gütige.", "Er war Aurelias Vater und lächelt freundlich."] }],
    "4,7": [{ art: "inschrift", seite: "S", text: ["Ein Bild: Aurelia als kleines Mädchen.", "Sie hält ein Holzschwert und lacht."] }],
    "3,8": [{ art: "truhe", schloss: 6, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [40, 80] }], flag: "burg-palas-truhe-gast" }],
    // ── Ostflügel: Bibliothek mit Rätselstein, Kartenzimmer ──────────
    "15,7": [
      {
        art: "gespraech",
        npc: "Eule Anselm",
        bild: "anselm",
        text: [
          "Schuhu! Pst, hier ist eine Bibliothek. Ich bin Anselm, die Bücher-Eule.",
          "Zwischen den Regalen steht ein alter Rätselstein. Er lacht gern.",
          "Wer sein Rätsel löst, bekommt Gold und einen Edelstein.",
        ],
      },
    ],
    "14,5": [{ art: "raetsel", raetsel: "scherz-wuerfel", flag: "burg-scherz-wuerfel", belohnung: [{ gold: [20, 30] }, { edelsteine: 1 }] }],
    "13,4": [{ art: "inschrift", seite: "O", text: ["Ein Buch über Drachen. Ein Buch über Kobolde.", "Und ein dickes Buch über Kuchen!"] }],
    "13,10": [
      {
        art: "inschrift",
        seite: "S",
        text: [
          "Eine große Karte vom Leuchtland hängt an der Wand.",
          "Im Westen liegt die Koboldhöhle. Im Süden liegt der Dämmerhain mit der Spinnenhöhle.",
          "Ganz im Westen am Meer liegt Windhafen.",
        ],
      },
    ],
  },
};
