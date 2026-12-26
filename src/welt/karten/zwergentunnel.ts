import type { Ereignis, KarteDef, Pos } from "../../typen";
import { auftrag, auftragNurWenn, botengangAbgabe } from "../auftraege";

/** Brotdose von Zwerg Brom (Sonnendorf) → Bolli im Tunnel */
const BROTDOSE = auftrag("brotdose-brom");
/** Sieg über die Steinbeißer vor dem Einsturz: erst danach kann man mit Bolli sprechen */
const STEINBEISSER = "tunnel-steinbeisser";
const BOLLI = { npc: "Zwerg Bolli", bild: "bolli" } as const;

/** Bolli am Einsturz: erst nach dem Kampf; je Zustand genau ein Gespräch (Dank → Abgabe → ohne Auftrag) */
const BOLLI_GESPRAECHE: Ereignis[] = auftragNurWenn(
  [
    {
      art: "gespraech",
      ...BOLLI,
      text: [
        "Danke, ihr Helden! Mein Bauch ist voll und der Weg ist frei.",
        "Hinter dem Tunnel liegt der Flüsterwald.",
        "Die Elfe Fenja bewacht den Weg nach Blattheim. Grüßt sie schön von mir!",
      ],
      wenn: { flag: BROTDOSE.erledigt },
    },
    botengangAbgabe(
      BROTDOSE,
      BOLLI.bild,
      [
        "Uff, ich habe so Hunger! Was habt ihr da?",
        "Meine Brotdose von Vetter Brom! Käsebrot und Apfelkuchen, lecker!",
        "Jetzt habe ich wieder Kraft. Passt auf!",
        "Bolli schwingt seine Spitzhacke. Klong, klong! Das Geröll ist weg.",
      ],
      [{ nimm: "brotdose" }, { gold: 400 }, { ep: 400 }],
    ),
    {
      art: "gespraech",
      ...BOLLI,
      text: [
        "Ich habe so Hunger …",
        "Mein Vetter Brom in Sonnendorf wollte mir Essen schicken.",
        "Ohne Essen habe ich keine Kraft für das Geröll.",
      ],
      wenn: { alle: [{ nicht: { flag: BROTDOSE.angenommen } }, { nicht: { flag: BROTDOSE.erledigt } }] },
    },
  ],
  { flag: STEINBEISSER },
);

/**
 * Kapitel „Der Waldkristall“: Zwergentunnel unter dem Graukamm (Tore draußen 102,66 West und 110,65 Ost).
 * Pflichtweg: Westtor (0,5) → Hauptgang nach Osten → Einsturz: Steinbeißer (6,5) → Zwerg Bolli (7,5) bekommt die
 * Brotdose von Brom und räumt das Geröll (8,5) weg → Hauptgang → Osttor (15,5). Der Einsturz (Spalten 7/8) ist sonst Fels.
 * Nebenwege: Glitzergrotte (dunkel `~`, Glimmerkäfer, Truhe 1,0), Werkzeugnische (Truhe 6,0), Echo-Kammer mit
 * Rätselstein (3,9), Zwergenschatz hinter der Tür (Truhe 12,0), Sackgasse mit Geheimtür (13,8 O) zur Bonus-Truhe (14,8).
 */
export const ZWERGENTUNNEL: KarteDef = {
  id: "zwergentunnel",
  name: "Zwergentunnel",
  satz: "stein",
  ebene: 1,
  stufe: 11,
  raster: [
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
    "|#|~ ~ ~|#|. .|#|#|#|. . .|#|#|#|",
    "+-+ + + +-+ +-+-+-+-+ + + +-+-+-+",
    "|#|~ ~ ~|#|.|#|#|#|#|. . .|#|#|#|",
    "+-+-+ +-+-+ +-+-+-+-+-+D+-+-+-+-+",
    "|#|#|~|#|#|.|#|#|#|#|#|.|#|#|#|#|",
    "+-+-+ +-+-+ +-+-+-+-+-+ +-+-+-+-+",
    "|#|#|~|#|#|.|#|#|#|#|#|.|#|#|#|#|",
    "+-+-+ +-+-+ +-+-+-+-+-+ +-+-+-+-+",
    "|#|#|~|#|#|.|#|#|#|#|#|.|#|#|#|#|",
    "+-+-+ +-+-+ +-+-+-+-+-+ +-+-+-+-+",
    "|. . . . . . . . . . . . . . . .|",
    "+-+-+-+ +-+-+-+-+-+-+-+-+-+ +-+-+",
    "|#|#|#|.|#|#|#|#|#|#|#|#|#|.|#|#|",
    "+-+-+-+ +-+-+-+-+-+-+-+-+-+ +-+-+",
    "|#|#|#|.|#|#|#|#|#|#|#|#|#|.|#|#|",
    "+-+-+-+ +-+-+-+-+-+-+-+-+-+ +-+-+",
    "|#|#|. . .|#|#|#|#|#|#|#|#|.S.|#|",
    "+-+-+ + + +-+-+-+-+-+-+-+-+-+-+-+",
    "|#|#|. . .|#|#|#|#|#|#|#|#|#|#|#|",
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
  ],
  begegnungen: [
    { monster: "glimmerkaefer", anzahl: [1, 2] },
  ],
  ereignisse: {
    // ── Westtor & Hauptgang ──────────────────────────────────────────
    "0,5": [{ art: "treppe", ziel: { karte: "welt", x: 102, y: 66, blick: "W" }, text: "Ihr geht durch das Westtor hinaus." }],
    "1,5": [
      {
        art: "text",
        einmal: true,
        text: [
          "Der Zwergentunnel ist lang. Nur ein paar alte Laternen brennen.",
          "Von weit vorne hört ihr ein Knurren.",
          "Ist das ein Monster? Oder ein hungriger Bauch?",
        ],
      },
    ],
    "4,5": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Ein Schild aus Holz: Zum Osttor immer geradeaus.", "Darunter hat jemand gekritzelt: Fast immer."],
      },
    ],
    // ── Glitzergrotte (dunkel) ───────────────────────────────────────
    "2,4": [
      {
        art: "text",
        einmal: true,
        text: ["Im Dunkeln glitzert der Fels wie tausend Sterne.", "Das ist die Glitzergrotte. Irgendwo summt etwas."],
      },
    ],
    "2,1": [{ art: "kampf", gruppe: [{ monster: "glimmerkaefer", anzahl: 2 }], flag: "tunnel-glimmerkaefer" }],
    "1,0": [
      {
        art: "truhe",
        schloss: 11,
        inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { edelsteine: 2 }, { gold: [100, 160] }],
        flag: "tunnel-truhe-grotte",
      },
    ],
    "3,0": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Hier hat Zwerg Bolli den größten Glitzerstein der Welt gefunden.", "Dann hat er ihn verloren. Typisch Bolli!"],
      },
    ],
    // ── Werkzeugnische ───────────────────────────────────────────────
    "5,0": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Zwergenregel Nummer 7: Nie ohne Brotdose in den Tunnel!", "Zwergenregel Nummer 8: Siehe Regel Nummer 7."],
      },
    ],
    "6,0": [
      {
        art: "truhe",
        schloss: 10,
        inhalt: [{ gegenstand: "grosser-heiltrank" }, { gegenstand: "grosser-heiltrank" }, { gold: [80, 130] }],
        flag: "tunnel-truhe-werkzeug",
      },
    ],
    // ── Echo-Kammer ──────────────────────────────────────────────────
    "3,7": [
      { art: "kampf", gruppe: [{ monster: "steinbeisser", anzahl: 1 }, { monster: "glimmerkaefer", anzahl: 1 }], flag: "tunnel-echogang" },
    ],
    "2,8": [
      {
        art: "inschrift",
        seite: "W",
        text: ["Ein Zwerg hat hier gekritzelt: Ich rufe Hallo. Das Echo ruft Hallo.", "Ich rufe Tschüss. Das Echo ruft auch Tschüss. Frech!"],
      },
    ],
    "3,9": [{ art: "raetsel", raetsel: "stein-echo", flag: "tunnel-raetsel-echo", belohnung: [{ gold: [90, 140] }, { edelsteine: 2 }] }],
    // ── Einsturz: Steinbeißer, Zwerg Bolli, Geröll ───────────────────
    "5,5": [
      {
        art: "text",
        einmal: true,
        text: [
          "Vor euch ist die Decke eingestürzt. Überall liegen Steine.",
          "Hinter einem Felsen seufzt jemand.",
          "Da knirscht es laut. Etwas knabbert an den Steinen!",
        ],
      },
    ],
    "6,5": [{ art: "kampf", gruppe: [{ monster: "steinbeisser", anzahl: 2 }], flag: STEINBEISSER }],
    "7,5": BOLLI_GESPRAECHE,
    "8,5": [
      { art: "sperre", text: "Ein Haufen Geröll versperrt den Gang.", wenn: { nicht: { flag: BROTDOSE.erledigt } } },
      { art: "text", einmal: true, text: ["Wo das Geröll lag, ist jetzt ein freier Weg.", "Bolli winkt euch mit seiner Spitzhacke nach."] },
    ],
    // ── Ostteil ──────────────────────────────────────────────────────
    "9,5": [{ art: "text", einmal: true, text: ["Der Gang führt weiter nach Osten.", "Die Luft riecht schon nach Wald und Blättern."] }],
    "11,3": [{ art: "text", einmal: true, text: ["Im Norden ist eine kleine Holztür.", "Darauf steht: Zwergenschatz. Finger weg!"] }],
    "11,1": [
      { art: "kampf", gruppe: [{ monster: "glimmerkaefer", anzahl: 2 }], flag: "tunnel-schatzkammer" },
    ],
    "10,0": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Zwergenschatz. Finger weg!", "Außer ihr seid nett. Dann dürft ihr etwas nehmen."],
      },
    ],
    "12,0": [
      {
        art: "truhe",
        schloss: 12,
        inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [150, 250] }],
        flag: "tunnel-truhe-schatz",
      },
    ],
    // Sackgasse mit Geheimtür zur Bonus-Truhe
    "13,8": [
      {
        art: "inschrift",
        seite: "S",
        text: ["Hier ist nichts. Wirklich gar nichts.", "Klopft bloß nicht an die Wand im Osten!"],
      },
      { art: "geheim", seite: "O", finden: 6 },
    ],
    "14,8": [
      {
        art: "truhe",
        inhalt: [{ tabelle: "truhe-land", anzahl: 2 }, { edelsteine: 3 }, { gold: [150, 250] }],
        flag: "tunnel-truhe-geheim",
      },
    ],
    // ── Osttor ───────────────────────────────────────────────────────
    "14,5": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Osttor. Bitte die Stiefel abklopfen.", "Draußen beginnt der Flüsterwald."],
      },
    ],
    "15,5": [{ art: "treppe", ziel: { karte: "welt", x: 110, y: 65, blick: "O" }, text: "Ihr geht durch das Osttor hinaus." }],
  },
};

/** Ankunft im Tunnel durchs Westtor (draußen 102,66) bzw. Osttor (draußen 110,65) */
export const TUNNEL_WEST: Pos = { karte: "zwergentunnel", x: 0, y: 5, blick: "O" };
export const TUNNEL_OST: Pos = { karte: "zwergentunnel", x: 15, y: 5, blick: "W" };
