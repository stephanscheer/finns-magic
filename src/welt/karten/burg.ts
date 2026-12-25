import type { KarteDef } from "../../typen";
import { auftrag, auftragsGespraeche } from "../auftraege";

/**
 * V106/V137: Burg Sturmwacht (Sektor F4), Erdgeschoss unter freiem Himmel. Burgtor im Südrand (10,19) ↔ Außenwelt (88,48).
 * Von Süd nach Nord: Torhaus mit Wachstube → Vorburg (Stall mit Pferdetränke, Waffenkammer, Rüstkammer, Krämerstand)
 * → Brücke über den Wassergraben → Innenhof mit Burgbrunnen, Denkmal, Backhaus und Linde; im Westen der Burggarten
 * (Hecke, Seerosenteich, Wichtelfrau Hedwig), im Osten der Turnierplatz (Ritter Bertram, Ritterschule).
 * Nordflügel: Kerkerturm (Grimm, Treppe hinab ins Burgverlies), Kapellenhof (Tempel), große Halle (Treppe hinauf
 * in den Palas), Burgküche (Koch Kuno) mit Vorratskammer, Nordostturm (Wendeltreppe hinauf auf die Mauer).
 * Zwinger zwischen den Mauern: West (Pforte aus der Vorburg, Geheimtür in den Garten), Ost (Schießscharte).
 */
export const BURG: KarteDef = {
  id: "burg",
  name: "Burg Sturmwacht",
  satz: "burg",
  ebene: 0,
  /** V125: Gebietsstufe */
  stufe: 8,
  raster: [
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
    "|. .|#|.|#|#|#|. . . .|#|#|. . .D.|#|. .|",
    "+ + +-+D+-+-+-+-+ + +-+-+-+ + + +-+-+ + +",
    "|. .|. . .|#|.|#|. .|#|.|#|. . .|#|#|. .|",
    "+-+ + + + +-+ +-+ + +-+ +-+-+ +-+-+-+ + +",
    "|#|.|. , .|#|. . . . . .|#|#|.|#|#|#|. .|",
    "+-+D+ + +-+-+-+-+-+D+-+-+-+-+D+-+-+-+D+-+",
    "|.|, * , , * . . . . . * . . . . . . .D.|",
    "+ + + + + + + + + + + + + + + +-+-+-+-+ +",
    "|.S, , * , , . . . . . . . . .|#|.|#|#|.|",
    "+ + + + + + + +-+ + + + + + +-+-+D+-+-+ +",
    "|.|, , , , * .|#|. . . . . .|. . . . .|.|",
    "+ + + + + + + +-+ + + + + + + + + + + +D+",
    "|.|, = = , * . . . . . . . .|. . . . .|.|",
    "+ + + + + + + + + + + + + + + + + + + + +",
    "|.|, = = , , . . . . . . . . . . . . .|.|",
    "+ + + + + + + + + + + + + + + + + + + + +",
    "|.|, , , , * . . . . . . . .|. . . . .|.|",
    "+D+ + + + + + + + + + +-+-+ + + + + + + +",
    "|.|* , , , * . . . . .|#|#|.|. . . . .|.|",
    "+ + + + + + + + + + + +-+-+ +-+-+-+-+-+-+",
    "|.|, , * , , . . . . .|#|#|.|#|#|#|#|#|#|",
    "+ + + + +-+ + + + + + +-+-+ +-+-+-+-+-+-+",
    "|.|, , ,|#|. . . . . . . . .|#|#|#|#|#|#|",
    "+ + + + +-+ + + + + + + + + +-+-+-+-+-+-+",
    "|. = = = = = = = = = % = = = = = = = =|#|",
    "+ +-+-+-+ + + + +-+ + + + +-+-+ +-+-+-+-+",
    "|.|.|.|.|. . . .|#|. . . .|#|#|.|#|#|#|#|",
    "+ + + + + + + + +-+ + + + +-+-+ +-+-+-+-+",
    "|.|. . .D. . . . . . . . . . . .D.|#|#|#|",
    "+ +-+-+-+ + + + + + + + + +-+ + +-+-+-+-+",
    "|. . . .D. . * . . . . . .|#|. .|. . .|#|",
    "+-+-+-+-+-+ + + + + + + + +-+ + + + + +-+",
    "|#|#|#|#|#|. . . . . . . .|#|. .D. . .|#|",
    "+-+-+-+-+-+-+ + + + + + + +-+-+ + + + +-+",
    "|#|#|#|#|#|#|. . . . . . .|#|#|.|. . .|#|",
    "+-+-+-+-+-+-+-+-+-+-+ +-+-+-+-+-+-+-+-+-+",
    "|#|#|#|#|#|#|#|#|#|#|.D. .|#|#|#|#|#|#|#|",
    "+-+-+-+-+-+-+-+-+-+-+ +-+-+-+-+-+-+-+-+-+",
    "|#|#|#|#|#|#|#|#|#|#|.|#|#|#|#|#|#|#|#|#|",
    "+-+-+-+-+-+-+-+-+-+-+T+-+-+-+-+-+-+-+-+-+",
  ],
  tore: [{ x: 10, y: 19, seite: "S", ziel: { karte: "welt", x: 88, y: 48, blick: "S" } }],
  // V114: Waffenkammer der Burg führt bessere Ware als Sonnendorf
  ladenStufe: 2,
  ereignisse: {
    // ── Torhaus & Vorburg ────────────────────────────────────────────
    "10,18": [
      {
        art: "text",
        einmal: true,
        text: [
          "Ihr seid in der Burg Sturmwacht!",
          "Hinter der Vorburg führt eine Brücke über den Graben in den Hof.",
          "Oben im Palas wohnt Königin Aurelia.",
        ],
      },
    ],
    "12,18": [{ art: "inschrift", seite: "O", text: ["Der Wachplan hängt an der Wand.", "Heute hat Wächter Udo Dienst draußen am Tor."] }],
    // Stall: Pferdeboxen, Stallmeisterin Frieda in der mittleren Box
    "1,13": [{ art: "text", text: ["Ein großes graues Pferd schnaubt.", "Auf dem Schild an der Box steht: Donner."] }],
    "2,13": [
      {
        art: "gespraech",
        npc: "Stallmeisterin Frieda",
        bild: "frieda",
        text: [
          "Ich bin Frieda und kümmere mich um die Pferde.",
          "Die Ritter erzählen von einer Schatzkammer oben im Palas.",
          "Den Schlüssel dazu hat nur die Königin.",
        ],
      },
    ],
    "3,13": [{ art: "text", text: ["Ein kleines braunes Pony frisst Heu.", "Auf dem Schild an der Box steht: Möhre."] }],
    "4,13": [
      {
        art: "brunnen",
        wert: "tempo",
        bonus: 2,
        schritte: 120,
        text: ["Das ist die Pferdetränke!", "Ihr trinkt trotzdem einen Schluck. Ihr fühlt euch flink wie ein Pferd."],
      },
    ],
    "15,13": [{ art: "deko", objekt: "marktstand", wand: "O" }],
    // Gebäude (V94: hinaus zur Hofseite)
    "16,14": [{ art: "laden", gebaeude: "schmiede" }],
    "18,15": [{ art: "inschrift", seite: "N", text: ["Die alte Rüstkammer: rostige Helme und stumpfe Schwerter.", "Die guten Sachen gibt es in der Waffenkammer."] }],
    "18,17": [{ art: "truhe", schloss: 6, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [40, 80] }], flag: "burg-truhe-ruestkammer" }],
    // ── Wassergraben & West-Zwinger ──────────────────────────────────
    "10,12": [{ art: "text", text: ["Ihr geht über die Brücke.", "Unten im Wassergraben schwimmen Enten."] }],
    "0,12": [{ art: "text", text: ["Der Zwinger ist ein schmaler Weg zwischen den Mauern.", "Über den Wassergraben seht ihr den Burggarten."] }],
    "0,4": [{ art: "geheim", seite: "O", finden: 2 }],
    "0,3": [{ art: "truhe", schloss: 5, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [30, 60] }], flag: "burg-truhe-zwinger" }],
    // ── Burggarten ───────────────────────────────────────────────────
    "1,4": [{ art: "geheim", seite: "W", finden: 2 }],
    "1,6": [
      {
        art: "gespraech",
        npc: "Wichtelfrau Hedwig",
        bild: "hedwig",
        text: [
          "Ich bin Hedwig, die Wichtelfrau. Ich pflege den Burggarten.",
          "Seht ihr die Seerosen im Teich?",
          "Früher gab es in der Gartenmauer eine kleine Tür.",
          "Sie war gleich neben dem Kerkerturm. Klopft doch mal an die Mauer!",
        ],
      },
    ],
    // ── Nordflügel: Kerkerturm, Kapelle, Halle, Küche, Nordostturm ──
    // Kerkerturm: Kerkermeister Grimm (Schlüsselbund im Verlies), Treppe hinab
    "1,0": auftragsGespraeche(
      auftrag("schluessel-grimm"),
      "grimm",
      {
        geben: [
          "Ich bin Grimm, der Kerkermeister. Unten im Verlies sind die Ratten frech geworden.",
          "Sie haben meinen Schlüsselbund in eine Zelle geschleppt.",
          "Holt ihr ihn mir?",
        ],
        erinnerung: ["Die Treppe hinab ist gleich neben mir.", "Der Bund liegt in einer Zelle am Zellengang."],
        abgabe: ["Da ist ja mein Schlüsselbund! Danke!", "Hier, nehmt ein paar Münzen."],
        dank: ["Jetzt kann ich alle Türen wieder abschließen."],
      },
      [{ gold: 300 }, { ep: 180 }],
    ),
    "0,0": [{ art: "treppe", ziel: { karte: "verlies", x: 1, y: 0, blick: "S" }, text: "Ihr steigt hinab ins Burgverlies." }],
    "3,0": [{ art: "laden", gebaeude: "tempel" }],
    "2,1": [{ art: "inschrift", seite: "W", text: ["Hier ruht Ritter Wendelin, der erste Burgherr.", "Er war tapfer und gut zu allen Tieren."] }],
    "4,1": [{ art: "deko", objekt: "busch" }],
    "4,2": [{ art: "deko", objekt: "busch" }],
    // Große Halle: Treppe hinauf in den Palas
    "9,2": [
      {
        art: "text",
        einmal: true,
        text: ["Die große Halle der Burg.", "Eine breite Treppe führt hinauf in den Palas. Dort ist der Thronsaal."],
      },
    ],
    "9,0": [{ art: "treppe", ziel: { karte: "burg-palas", x: 8, y: 9, blick: "N" }, text: "Ihr steigt die breite Treppe hinauf in den Palas." }],
    "6,1": [{ art: "inschrift", seite: "N", text: ["Eine alte Ritterrüstung hält hier Wache.", "Sie ist leer. Ganz sicher. Oder?"] }],
    "11,1": [{ art: "inschrift", seite: "N", text: ["Ein großes Wappen: ein silberner Turm auf blauem Grund.", "Das ist das Zeichen von Sturmwacht."] }],
    // Burgküche: Koch Kuno nimmt das Mehl von Müllerin Mia an (V103); Reihenfolge: je Ansprechen genau ein Zustand
    "14,0": [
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
    "16,0": [{ art: "truhe", inhalt: [{ gegenstand: "grosser-heiltrank" }, { gold: [20, 40] }], flag: "burg-truhe-vorrat" }],
    // Nordostturm: Wendeltreppe hinauf auf Mauer und Sternturm
    "19,0": [{ art: "treppe", ziel: { karte: "burg-turm", x: 18, y: 1, blick: "W" }, text: "Ihr steigt die enge Wendeltreppe hinauf. So viele Stufen!" }],
    // ── Innenhof ─────────────────────────────────────────────────────
    "9,7": [
      {
        art: "brunnen",
        wert: "kraft",
        bonus: 2,
        schritte: 120,
        text: ["Der Burgbrunnen ist tief und kalt.", "Ihr trinkt. Ihr fühlt euch stark wie ein Ritter."],
      },
    ],
    "7,6": [{ art: "inschrift", seite: "N", text: ["Ein Denkmal: Ritter Sturm mit erhobenem Schwert.", "Er baute diese Burg. Kein Feind kam je über den Graben."] }],
    "10,9": [{ art: "inschrift", seite: "O", text: ["Das Backhaus.", "Hier backt Koch Kuno jeden Morgen das Brot für die Burg."] }],
    // Turnierplatz: Ritter Bertram (Riesenspinne in der Spinnenhöhle), Ritterschule
    "14,7": [{ art: "text", text: ["Der Turnierplatz. Hier üben die Ritter mit Lanze und Schild."] }],
    "18,7": auftragsGespraeche(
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
    "16,4": [{ art: "laden", gebaeude: "training" }],
    // ── Ost-Zwinger ──────────────────────────────────────────────────
    "19,7": [{ art: "inschrift", seite: "O", text: ["Durch eine schmale Schießscharte seht ihr hohe Berge im Osten."] }],
    "19,9": [{ art: "truhe", schloss: 7, inhalt: [{ edelsteine: 2 }, { gold: [40, 70] }], flag: "burg-truhe-ostzwinger" }],
  },
};
