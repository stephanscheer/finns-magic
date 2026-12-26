import type { KarteDef, Pos } from "../../typen";
import { auftrag, auftragNurWenn, auftragsGespraeche } from "../auftraege";

/**
 * Kapitel „Der Waldkristall“: Blattheim – Elfendorf auf einer Lichtung zwischen Riesenbäumen (Außenwelt-Feld 119,56),
 * nur mit der Blattbrosche. Die Häuser sind in die Stämme gewachsen, Moospfade winden sich zwischen den Bäumen:
 * - Torweg im Süden (Tor 11,17), dahinter verwinkelte Pfade zu Gasthaus (Westen) und Schmiede (Osten).
 * - Südwesten: Training, Kiste in der Sackgasse hinter dem Wurzelstamm.
 * - Marktwiese am Bach mit Marktständen, Elfenjunge Lio an einem Riesenstamm, Baumhaus von Eichhörnchen Flitz im Osten.
 * - Der Bach fließt quer durchs Dorf, drei Holzbrücken führen hinüber.
 * - Norden: Tempel, Elfenhalle (Elfenälteste Ylva) mit Elfenpost und Elfenbrunnen, Gilde; Mooskiste und Rätselstein
 *   in den Sackgassen an den Ecken.
 * Alle fünf Läden mit besserer Ware (`ladenStufe` 3).
 */
const FLOETE = auftrag("floete-ylva");
const WALDKRISTALL = auftrag("waldkristall-ylva");
const NUESSE = auftrag("nuesse-flitz");
const GLUEHWUERMCHEN = auftrag("gluehwuermchen-lio");
/** Ylvas Geschichte vom kranken Baum – beim ersten Besuch */
const ELFEN_BAUM = "elfen-baum";
/** Ylvas Geschichte nach dem Waldkristall */
const NOX_WALD = "nox-waldkristall";

/**
 * Ylva: Reihenfolge so, dass je Antippen genau eins passt (auch wenn Effekte sofort wirken):
 * Dank Waldkristall (erst nach der Geschichte) → Geschichte Waldkristall → Waldkristall-Auftrag → Flöten-Auftrag →
 * Geschichte vom kranken Baum. Der Dank (erstes Gespräch, s. `auftragsGespraeche`) steht vor der Geschichte und wartet
 * auf ihr Flag, damit Abgabe, Geschichte und Dank je ein eigenes Antippen sind.
 */
const WALDKRISTALL_GESPRAECHE = auftragsGespraeche(
  WALDKRISTALL,
  "ylva",
  {
    geben: [
      "Der Uralte Baum steht im dichten Wald südlich von Blattheim.",
      "Geht von der Straße nach Osten zwischen die Bäume.",
      "Holt ihr den Waldkristall aus seiner Krone?",
    ],
    erinnerung: ["Der Uralte Baum steht im dichten Wald südlich von hier.", "Spielt dort das Baumlied. Dann öffnet sich die Tür im Stamm."],
    abgabe: ["Der Waldkristall! Seht nur, wie er leuchtet!", "Nehmt meinen besten Bogen. Er gehört jetzt euch."],
    dank: ["Der Waldkristall leuchtet über ganz Blattheim.", "Bald holen wir die letzten zwei zurück!"],
  },
  [{ gold: 900 }, { ep: 700 }, { gib: [{ gegenstand: "elfenbogen" }, { edelsteine: 3 }] }],
);

export const BLATTHEIM: KarteDef = {
  id: "blattheim",
  name: "Blattheim",
  satz: "elfen",
  ebene: 0,
  /** V125: Gebietsstufe – nach Moorbach */
  stufe: 11,
  ladenStufe: 3,
  raster: [
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
    "|###|*|###|* * * * *|#####|* * * * *|###|* *|",
    "+-+-+-+-+#+ + + + +-+-+#+-+ + + + +-+-+#+ + +",
    "|, *|#|.|#|, * * *|#|.|#|, * * * *|#|.|#|* ,|",
    "+ + +-+D+-+ + + + +-+D+-+ + + + + +-+D+-+ + +",
    "|, , , . * , , , , * . . . * , , * * , . , ,|",
    "+ + + + + + + + + + + + + + + + + + + + + + +",
    "|, * * . . * , , , . . * . . . . . * * . * ,|",
    "+ + + + + + + + + + + + + + + + + + + + + + +",
    "|* * * * . * * * * . * * * , , * . . . . * *|",
    "+ + + + + + + + + + + + + + + + + + + + + + +",
    "|* * * * . . * * , . * * , , * * , * , * * *|",
    "+ + + + + + + + + + + + + + + + + + + + + + +",
    "|, , , * * . * * , . . * * , , * , , * * * *|",
    "+ + + + + + + + + + + + + + + + + + + + + + +",
    "|= = , . . . * * , * . . * , * * , * , , = =|",
    "+ + + + + + + + + + + + + + + + + + + + + + +",
    "|= = = % = = = = = = = % = = = = = = % = = =|",
    "+ + + + + + + + + + + + + + + + + + + + + +-+",
    "|, , . . . * . . . * * . . . , , * . . . *|#|",
    "+ + + + + + + + + + + + + + + + + + + + + +-+",
    "|, * . * . . . * . . . * * . * * . . * . .D.|",
    "+-+ + + + + + + + + + + + + +-+ + + + + + +-+",
    "|.D. . , * , , * , , . * , .|#|. . * , * * *|",
    "+-+ + + + + + + + + + + + + +-+ + + + + + + +",
    "|, , * , , * * . . . . * * . . . . * . . . *|",
    "+ + + + + + + + + + + + + + + + + + + + + + +",
    "|* * * * * , , . * * . . * * * * . . . * . ,|",
    "+ + + + + + +-+D+-+ + + + + + + +-+D+-+ + + +",
    "|* * , * * *|#|.|#|* * . . * * ,|#|.|#|. . ,|",
    "+ + + + + + +-+-+-+ + + + + + + +-+-+-+ + + +",
    "|, , , * , , * * * , * * . . * , , * * . * *|",
    "+ + + + + + + + + + + + + + + + + + + + + + +",
    "|, * , , * , * , , , , , * . . . . * . . , ,|",
    "+ +-+ + + + + + + + + + + + + + + + + + + + +",
    "|,|#|* , , , , , * , * . . . * * . . . * * *|",
    "+-+-+-+-+-+-+-+-+-+-+-+T+-+-+-+-+-+-+-+-+-+-+",
  ],
  tore: [{ x: 11, y: 17, seite: "S", ziel: { karte: "welt", x: 119, y: 56, blick: "S" } }],
  ereignisse: {
    // Läden
    "3,1": [{ art: "laden", gebaeude: "tempel" }],
    "18,1": [{ art: "laden", gebaeude: "gilde" }],
    "0,11": [{ art: "laden", gebaeude: "training" }],
    "7,14": [{ art: "laden", gebaeude: "gasthaus" }],
    "17,14": [{ art: "laden", gebaeude: "schmiede" }],
    // Südtor
    "11,17": [
      {
        art: "text",
        einmal: true,
        text: ["Willkommen in Blattheim, dem Dorf der Elfen!", "Die Häuser sind in riesige Bäume gewachsen. Kleine Laternen leuchten in den Zweigen."],
      },
    ],
    // Elfenhalle: Elfenälteste Ylva – kranker Baum, Silberflöte, Waldkristall
    "10,1": [
      { art: "haus", name: "Elfenhalle", innen: "elfenhalle" },
      ...auftragNurWenn(WALDKRISTALL_GESPRAECHE.slice(0, 1), { flag: NOX_WALD }),
      {
        art: "geschichte",
        flag: NOX_WALD,
        wenn: { flag: WALDKRISTALL.erledigt },
        folien: [
          {
            bild: "waldkristall-heim",
            text: [
              "Ylva hebt den Kristall hoch. Grünes Licht strömt über den ganzen Wald.",
              "Die grauen Blätter werden wieder grün. Überall öffnen sich Blumen.",
              "Die Elfen singen, und die Vögel singen mit.",
            ],
          },
          {
            text: [
              "„Zwei Kristalle sind wieder frei“, sagt Ylva. „Nox hat nur noch zwei.“",
              "„Der Waldkristall bleibt bei uns. Oma Eiche passt jetzt auf ihn auf.“",
            ],
          },
          {
            bild: "sandkristall-ausblick",
            text: [
              "„Der Sandkristall liegt in der Sonnenpyramide, tief in der Wüste im Süden.“",
              "„Ohne viel Wasser kommt dort niemand hin. Fragt in Sandquell nach Wasserschläuchen.“",
              "„Ruht euch aus, ihr Helden. Bald geht die Reise weiter!“",
            ],
          },
        ],
      },
      ...auftragNurWenn(WALDKRISTALL_GESPRAECHE.slice(1), { flag: FLOETE.erledigt }),
      ...auftragNurWenn(
        auftragsGespraeche(
          FLOETE,
          "ylva",
          {
            geben: [
              "Ella wohnt am Fluss im Flüsterwald, südöstlich von hier.",
              "Der Wald dort ist sehr dicht. Nur wer die Waldwege kennt, kommt hin.",
              "Holt ihr mir die Flöte zurück?",
            ],
            erinnerung: ["Elster Ella wohnt am Fluss im Flüsterwald.", "Elstern lieben alles, was glitzert."],
            abgabe: [
              "Meine Silberflöte! Jetzt bringe ich euch das Baumlied bei.",
              "Hört gut zu: tü-tü-ta, tü-tü-ta!",
              "Behaltet die Flöte. Spielt das Lied vor dem Uralten Baum.",
            ],
            // nie zu sehen (danach spricht Ylva über den Waldkristall)
            dank: ["Spielt das Baumlied vor dem Uralten Baum."],
          },
          [{ gold: 300 }, { ep: 400 }, { gib: [{ gegenstand: "silberfloete" }] }],
        ),
        { alle: [{ flag: ELFEN_BAUM }, { nicht: { flag: FLOETE.erledigt } }] },
      ),
      {
        art: "geschichte",
        flag: ELFEN_BAUM,
        folien: [
          {
            bild: "baum-krank",
            text: [
              "Ylva führt euch an ein rundes Fenster. Weit im Süden ragt ein riesiger Baum über den Wald.",
              "„Das ist der Uralte Baum“, sagt sie. „Er ist älter als alle Elfen.“",
              "„Seit Nox hier war, wird er grau. Schwarze Ranken wachsen um seinen Stamm.“",
            ],
          },
          {
            text: [
              "„Nox hat den Waldkristall in der Krone versteckt. Seine Schatten bewachen ihn.“",
              "„Die Tür im Stamm öffnet sich nur für das Baumlied.“",
              "„Man spielt es auf meiner Silberflöte. Aber die hat Elster Ella stibitzt!“",
            ],
          },
        ],
      },
    ],
    "10,2": [{ art: "text", einmal: true, text: ["Vor euch ist die Elfenhalle in einen uralten Stamm gewachsen.", "Hier wohnt Ylva, die Älteste der Elfen."] }],
    // Hallenplatz: Elfenpost und Elfenbrunnen
    "11,2": [
      {
        art: "inschrift",
        seite: "N",
        text: [
          "Elfenpost",
          "Gesucht: eine glänzende Silberflöte. Wer eine Elster sieht, sagt es Ylva!",
          "Achtung! Eichhörnchen Flitz versteckt Nüsse in fremden Schuhen.",
          "Morgen ist Laternenfest. Alle Glühwürmchen bitte pünktlich kommen!",
        ],
      },
    ],
    "13,4": [
      {
        art: "brunnen",
        wert: "geschick",
        bonus: 2,
        schritte: 120,
        text: ["Das Wasser im Elfenbrunnen glitzert grün wie junge Blätter.", "Ihr trinkt. Eure Finger werden flink wie Elfenfinger."],
      },
    ],
    // Baumhaus: Eichhörnchen Flitz und seine Nüsse (Käfernest im Flüsterwald)
    "21,10": [
      { art: "haus", name: "Baumhaus", innen: "baumhaus" },
      ...auftragsGespraeche(
        NUESSE,
        "flitz",
        {
          geben: [
            "Hallo! Ich bin Flitz, das Eichhörnchen.",
            "Ich hatte einen ganzen Beutel voller Nüsse für den Winter.",
            "Aber Borkenkäfer haben ihn geklaut! Ihr Nest ist im Flüsterwald.",
            "Holt ihr mir meine Nüsse zurück?",
          ],
          erinnerung: ["Das Käfernest ist im Flüsterwald, südöstlich von Blattheim.", "Passt auf, Borkenkäfer beißen fest zu!"],
          abgabe: ["Meine Nüsse! Und keine einzige fehlt!", "Danke! Hier ist euer Lohn. Die Heiltränke sind sehr stark."],
          dank: ["Mein Vorrat reicht jetzt für den ganzen Winter.", "Wollt ihr eine Nuss? Nein? Dann esse ich sie selbst!"],
        },
        [{ gold: 350 }, { ep: 350 }, { gib: [{ gegenstand: "grosser-heiltrank" }, { gegenstand: "grosser-heiltrank" }] }],
      ),
    ],
    "20,10": [{ art: "text", einmal: true, text: ["Eine Strickleiter führt hinauf in ein Baumhaus.", "Oben raschelt etwas. Hier wohnt bestimmt ein Eichhörnchen."] }],
    // Marktwiese: Elfenjunge Lio am Riesenstamm (Glühwürmchen in den Wurzeln des Uralten Baums)
    "15,11": [
      ...auftragsGespraeche(
        GLUEHWUERMCHEN,
        "lio",
        {
          geben: [
            "Hallo, ich bin Lio!",
            "Ich hatte ein Glas voller Glühwürmchen. Das war meine Laterne.",
            "Aber eine Krähe hat es geschnappt. Sie ließ es in die Wurzeln des Uralten Baums fallen.",
            "Bringt ihr mir das Glas zurück?",
          ],
          erinnerung: ["Meine Glühwürmchen sind in den Wurzeln des Uralten Baums.", "Ohne sie ist es nachts so dunkel."],
          abgabe: ["Mein Glühwürmchenglas! Es leuchtet wieder!", "Danke! Nehmt dieses Amulett. Es funkelt wie die Sterne."],
          dank: ["Heute Nacht ist mein Glas die hellste Laterne in Blattheim!"],
        },
        [{ gold: 350 }, { ep: 400 }, { gib: [{ gegenstand: "kristallamulett" }] }],
      ).map((e) => (e.art === "gespraech" ? { ...e, wand: "W" as const } : e)),
    ],
    // Mittlere Holzbrücke
    "11,8": [{ art: "text", einmal: true, text: ["Unter der Holzbrücke plätschert der Bach.", "Kleine Fische schwimmen zwischen den Steinen."] }],
    // Sackgassen: Rätselstein bei der Gilde, Mooskiste im Nordwesten, Nusskiste im Südwesten
    "21,1": [{ art: "raetsel", raetsel: "stein-baum", flag: "blattheim-raetsel-baum", belohnung: [{ gold: [80, 120] }, { edelsteine: 2 }] }],
    "0,1": [
      { art: "text", einmal: true, text: ["Zwischen den Wurzeln steht eine alte Kiste.", "Auf dem Deckel wächst weiches Moos."] },
      { art: "truhe", schloss: 10, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [90, 150] }, { edelsteine: 1 }], flag: "blattheim-mooskiste" },
    ],
    "0,17": [
      { art: "text", einmal: true, text: ["Hinter dem Wurzelstamm versteckt liegt eine Kiste.", "Jemand hat Nüsse auf den Deckel gelegt."] },
      { art: "truhe", schloss: 12, inhalt: [{ gegenstand: "grosser-heiltrank" }, { gold: [80, 130] }], flag: "blattheim-nusskiste" },
    ],
    // Schmuck: Marktstände und Büsche
    "15,9": [{ art: "deko", objekt: "marktstand" }],
    "9,11": [{ art: "deko", objekt: "marktstand" }],
    "5,1": [{ art: "deko", objekt: "busch" }],
    "12,1": [{ art: "deko", objekt: "busch" }],
    "8,5": [{ art: "deko", objekt: "busch" }],
    "3,12": [{ art: "deko", objekt: "busch" }],
    "21,16": [{ art: "deko", objekt: "busch" }],
  },
};

/** Ankunft in Blattheim durchs Südtor, Blick ins Dorf (Gegenstück: Weltfeld 119,56) */
export const BLATTHEIM_TOR: Pos = { karte: "blattheim", x: 11, y: 17, blick: "N" };
/** K.O. in Blattheim & Umgebung → vor der Tempeltür von Blattheim */
export const TEMPEL_BLATTHEIM: Pos = { karte: "blattheim", x: 3, y: 2, blick: "N" };
