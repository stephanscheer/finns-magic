import type { KarteDef } from "../../typen";
import { auftrag, auftragsGespraeche } from "../auftraege";

/**
 * Kapitel „Schatten von Nox“: Hildes Hexenturm im Nebelmoor (Weltfeld 52,101; Hilde selbst wartet draußen).
 * Schatten haben den Turm besetzt. Drei Stockwerke à 8×8 (V137), Treppen jeweils hinauf:
 * - Erdgeschoss: Eingang (3,7) mit Treppe hinaus, Hexenküche (Kater Mo, Auftrag „Hildes Turm“), Bibliothek
 *   mit Hildes Zauberbüchern, Vorratskammer, Geheimnische; verhexte Besen im Ostgang vor der Treppe (7,3).
 * - 1. Stock: Trankkammer mit Irrlichtern, Schlafzimmer mit Schattenwölfen; Hebel im Schlafzimmer zieht das Gitter
 *   zur Galerie hoch, Geheimtür vom Ostgang ins Schlafzimmer; Treppe hinauf im Westen (0,5).
 * - Turmkammer unter dem Dach: Besenkammer, ganz oben der Schattenbesen (Flag `hexenturm-schattenbesen`
 *   = Beweis für Mos Auftrag), dahinter Hildes Schatz.
 */
const MO = auftrag("turm-mo");
/** Gebietsstufe (V125) aller drei Stockwerke */
const STUFE = 10;
/** Zufallsbegegnungen im ganzen Turm */
const BEGEGNUNGEN: KarteDef["begegnungen"] = [
  { monster: "besen", anzahl: [1, 2] },
  { monster: "irrlicht", anzahl: [1, 2] },
];

export const HEXENTURM: KarteDef = {
  id: "hexenturm",
  name: "Hexenturm",
  satz: "hexe",
  ebene: 1,
  stockwerk: 0,
  stufe: STUFE,
  raster: [
    "+-+-+-+-+-+-+-+-+",
    "|#|#|. . . .|#|#|",
    "+-+-+-+D+-+-+-+-+",
    "|#|. . . . . .|#|",
    "+-+ +-+-+-+-+ +-+",
    "|#|.|. . . .|.|#|",
    "+-+ + + + + + +-+",
    "|.D.D. . . .D.D.|",
    "+-+ + + + + + +-+",
    "|#|.|. . . .|.|#|",
    "+-+ + + + + + +-+",
    "|#|.|. . . .|.|#|",
    "+-+-+D+ + +S+-+-+",
    "|#|#|.|. .|.|#|#|",
    "+-+-+-+ + +-+-+-+",
    "|#|#|#|. .|#|#|#|",
    "+-+-+-+-+-+-+-+-+",
  ],
  begegnungen: BEGEGNUNGEN,
  ereignisse: {
    "3,7": [{ art: "treppe", ziel: { karte: "welt", x: 52, y: 101, blick: "S" }, text: "Ihr geht hinaus ins Moor." }],
    "3,6": [
      {
        art: "text",
        einmal: true,
        text: ["Im Hexenturm riecht es nach Kräutern und Rauch.", "Irgendwo kichert etwas. Klingt das wie ein Besen?"],
      },
    ],
    // Hexenküche (V139): Kater Mo wartet drinnen an der Rückwand (Westen)
    "0,3": [
      { art: "haus", name: "Hexenküche", innen: "hexe" },
      ...auftragsGespraeche(
        MO,
        "mo",
        {
          geben: [
            "Miau! Ich bin Mo, Hildes Kater. Ja, ich kann sprechen!",
            "Schatten sind in unseren Turm gezogen. Ganz oben tobt ein Schattenbesen.",
            "Er fegt alles kaputt. Sogar mein Kissen!",
            "Jagt ihr ihn hinaus?",
          ],
          erinnerung: ["Der Schattenbesen ist ganz oben im Turm.", "Die Treppe hinauf ist im Osten. Passt auf die Besen auf!"],
          abgabe: ["Der Schattenbesen ist weg? Schnurr!", "Hier ist euer Lohn. Hilde wird sich freuen."],
          dank: ["Danke, ihr Helden! Jetzt kann ich wieder ruhig schlafen.", "Am liebsten oben auf Hildes dickem Zauberbuch."],
        },
        [{ gold: 450 }, { ep: 400 }, { gib: [{ edelsteine: 2 }] }],
      ),
    ],
    // Bibliothek: Hildes Zauberbücher
    "2,0": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Hildes Zauberbuch, Band 3: Warzen weghexen.", "Schritt 1: Niemals eine Kröte küssen."],
      },
    ],
    "5,0": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Rezept für Wolkenpudding:", "Eine Tasse Nebel, zwei Löffel Mondlicht. Gut rühren und nicht wegfliegen!"],
      },
    ],
    // Ostgang vor der Treppe
    "6,3": [{ art: "kampf", gruppe: [{ monster: "besen", anzahl: 2 }], flag: "hexenturm-besen-flur" }],
    "7,3": [{ art: "treppe", ziel: { karte: "hexenturm-2", x: 7, y: 3, blick: "W" }, text: "Ihr steigt die Wendeltreppe hinauf." }],
    // Vorratskammer & Geheimnische
    "2,6": [{ art: "truhe", inhalt: [{ gegenstand: "grosser-heiltrank" }, { gold: [60, 100] }], flag: "hexenturm-truhe-vorrat" }],
    "5,5": [{ art: "geheim", seite: "S", finden: 5 }],
    "5,6": [
      {
        art: "truhe",
        schloss: 10,
        inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { edelsteine: 2 }, { gold: [80, 140] }],
        flag: "hexenturm-truhe-nische",
      },
    ],
  },
};

/** 1. Stock: Trankkammer, Galerie hinter dem Gitter, Schlafzimmer mit Hebel und Geheimtür */
export const HEXENTURM_2: KarteDef = {
  id: "hexenturm-2",
  name: "Hexenturm, 1. Stock",
  satz: "hexe",
  ebene: 1,
  stockwerk: 1,
  stufe: STUFE,
  raster: [
    "+-+-+-+-+-+-+-+-+",
    "|#|#|. . . .|#|#|",
    "+-+-+-+T+-+-+-+-+",
    "|#|.|. . . .|.|#|",
    "+-+ + + + + + +-+",
    "|#|.D. . . .D.|#|",
    "+-+ +-+-+-+-+ +-+",
    "|#|.|#|#|#|#|.D.|",
    "+-+ +-+-+-+-+ +-+",
    "|#|.D. . . .|.|#|",
    "+-+ + + + + + +-+",
    "|.D.|. . . .S.|#|",
    "+-+-+ + + + +-+-+",
    "|#|#|. . . .|#|#|",
    "+-+-+-+-+-+-+-+-+",
    "|#|#|#|#|#|#|#|#|",
    "+-+-+-+-+-+-+-+-+",
  ],
  begegnungen: BEGEGNUNGEN,
  ereignisse: {
    "7,3": [{ art: "treppe", ziel: { karte: "hexenturm", x: 7, y: 3, blick: "W" }, text: "Ihr steigt hinab ins Erdgeschoss." }],
    "6,3": [
      {
        art: "text",
        einmal: true,
        text: ["Hier oben flackern kleine Lichter durch die Luft.", "Sie tanzen hin und her und kichern."],
      },
    ],
    // Trankkammer
    "3,2": [{ art: "kampf", gruppe: [{ monster: "irrlicht", anzahl: 2 }], flag: "hexenturm-irrlichter" }],
    "2,1": [
      {
        art: "truhe",
        schloss: 9,
        inhalt: [{ gegenstand: "grosser-heiltrank" }, { gegenstand: "grosser-heiltrank" }, { gold: [60, 100] }],
        flag: "hexenturm-truhe-traenke",
      },
    ],
    "5,1": [
      {
        art: "inschrift",
        seite: "O",
        text: ["Ein Regal voller Flaschen. Auf einer steht: Kichertrank.", "Darunter: Nur einen Tropfen! Sonst lacht man drei Tage."],
      },
    ],
    // Galerie hinter dem Gitter (Hebel im Schlafzimmer)
    "3,1": [{ art: "text", einmal: true, text: ["Im Norden versperrt ein Gitter aus Eisen die Galerie.", "Wo ist nur der Hebel?"] }],
    "2,0": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Ein Bild von Hilde als junge Hexe.", "Ihr Hut ist so groß wie ein Regenschirm."],
      },
    ],
    "4,0": [
      {
        art: "truhe",
        schloss: 11,
        inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [120, 200] }],
        flag: "hexenturm-truhe-galerie",
      },
    ],
    // Schlafzimmer mit Hebel
    "3,4": [{ art: "kampf", gruppe: [{ monster: "besen", anzahl: 1 }, { monster: "schattenwolf", anzahl: 1 }], flag: "hexenturm-woelfe" }],
    "2,6": [
      {
        art: "inschrift",
        seite: "W",
        text: ["Hildes Tagebuch: Heute hat Mo meinen Zauberstab versteckt.", "Ich fand ihn in seinem Futternapf."],
      },
    ],
    "5,6": [
      {
        art: "hebel",
        seite: "S",
        flag: "hexenturm-hebel",
        schaltet: [{ x: 3, y: 0, seite: "S" }],
        text: "Ihr zieht am Hebel. Im Norden rasselt ein Gitter hoch.",
      },
    ],
    // Ostgang: Sackgasse mit Geheimtür ins Schlafzimmer
    "6,5": [
      { art: "inschrift", seite: "O", text: ["Jemand hat an die Wand gemalt: Klopf, klopf!", "Wer klopft, findet mehr."] },
      { art: "geheim", seite: "W", finden: 5 },
    ],
    "0,5": [{ art: "treppe", ziel: { karte: "hexenturm-3", x: 0, y: 5, blick: "O" }, text: "Ihr steigt hinauf in die Turmkammer." }],
  },
};

/** Turmkammer unter dem Dach: Besenkammer, Schattenbesen, Hildes Schatz */
export const HEXENTURM_3: KarteDef = {
  id: "hexenturm-3",
  name: "Hexenturm, Turmkammer",
  satz: "hexe",
  ebene: 1,
  stockwerk: 2,
  stufe: STUFE,
  raster: [
    "+-+-+-+-+-+-+-+-+",
    "|#|#|#|. .|#|#|#|",
    "+-+-+-+D+-+-+-+-+",
    "|#|.|. . . .|#|#|",
    "+-+ + + + + +-+-+",
    "|#|.|. . . .|#|#|",
    "+-+ + + + + +-+-+",
    "|#|.|. . . .|#|#|",
    "+-+ + + + + +-+-+",
    "|#|.D. . . .|#|#|",
    "+-+ +-+-+-+-+-+-+",
    "|.D. . . . . .|#|",
    "+-+-+-+D+-+-+ +-+",
    "|#|#|. . . .|.|#|",
    "+-+-+-+-+-+-+-+-+",
    "|#|#|#|#|#|#|#|#|",
    "+-+-+-+-+-+-+-+-+",
  ],
  begegnungen: BEGEGNUNGEN,
  ereignisse: {
    "0,5": [{ art: "treppe", ziel: { karte: "hexenturm-2", x: 0, y: 5, blick: "O" }, text: "Ihr steigt hinab in den 1. Stock." }],
    "1,5": [
      {
        art: "text",
        einmal: true,
        text: ["Unter dem Dach pfeift der Wind.", "Von oben hört ihr ein wildes Fegen und Kratzen."],
      },
    ],
    "4,5": [
      { art: "kampf", gruppe: [{ monster: "schattenwolf", anzahl: 1 }, { monster: "irrlicht", anzahl: 1 }], flag: "hexenturm-dachboden" },
    ],
    // Besenkammer
    "3,6": [{ art: "kampf", gruppe: [{ monster: "besen", anzahl: 2 }], flag: "hexenturm-besenkammer" }],
    "5,6": [
      {
        art: "truhe",
        schloss: 12,
        inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gegenstand: "grosser-heiltrank" }, { gold: [100, 160] }],
        flag: "hexenturm-truhe-besenkammer",
      },
    ],
    "6,6": [
      {
        art: "inschrift",
        seite: "S",
        text: ["Hausregel Nummer 1: Besen nicht füttern!", "Sonst werden sie frech und fegen nachts Löcher in den Teppich."],
      },
    ],
    "1,1": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Hildes Zauberbuch, Band 7: Fliegen lernen.", "Tipp: Erst über einem weichen Heuhaufen üben."],
      },
    ],
    // Turmkammer mit dem Schattenbesen, dahinter Hildes Schatz
    "2,4": [
      {
        art: "text",
        einmal: true,
        text: ["In der Turmkammer wirbelt ein großer, schwarzer Besen herum.", "Dunkle Schatten wehen von seinen Borsten. Das ist der Schattenbesen!"],
      },
    ],
    // V16: Schattenbesen allein (schwer → zwei); jeder Begleit-Besen macht schwer zu hart
    "3,1": [
      {
        art: "kampf",
        gruppe: [{ monster: "schattenbesen", anzahl: 1 }],
        flag: MO.beweis!,
      },
    ],
    "3,0": [
      {
        art: "truhe",
        inhalt: [{ tabelle: "truhe-land", anzahl: 2 }, { gold: [250, 400] }, { edelsteine: 3 }],
        flag: "hexenturm-truhe-schatz",
      },
    ],
    "4,0": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Hier steht Hildes Lieblingsbesen Fridolin.", "Er ist alt und brav und schnarcht ein bisschen."],
      },
    ],
  },
};
