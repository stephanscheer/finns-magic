import type { KarteDef, Pos } from "../../typen";

/**
 * Kapitel „Der Waldkristall“: der Uralte Baum (draußen 124,73; nur mit Silberflöte & Baumlied). Drei Ebenen (V137):
 * - Wurzeln: Eingang (4,9) mit Treppe hinaus; Halle mit Wurzelwichten; verschlossene Wurzeltür (4,3 N) vor der Treppe
 *   hinauf (4,0). Wurzelschlüssel im dunklen Westgang (Truhe 1,0), Lios Glühwürmchenglas im dunklen Ostgang (Truhe 9,8).
 * - Stamm: hohler Ring um das Herz des Baumes; das Rindentor (3,3 N) öffnet das Rätsel `baum-blatt` (3,2);
 *   Geheimtür (5,1 W) zur Bonus-Truhe (4,1); Treppe hinauf im Herzen (4,4).
 * - Krone: Äste & Blätter; Schattenranke (4,2) vor der Lichtung, danach Oma Eiche (3,0, Geschichte + Dank)
 *   und die Truhe mit dem Waldkristall (4,0).
 */
/** Sieg über die Schattenranke: Oma Eiche ist frei */
const BOSS = "baum-schattenranke";
/** Oma Eiches Geschichte ist erzählt */
const EICHE_FREI = "baum-eiche-frei";
/** Gebietsstufe (V125) aller drei Ebenen */
const STUFE = 12;

export const URALTER_BAUM: KarteDef = {
  id: "uralter-baum",
  name: "Uralter Baum, Wurzeln",
  satz: "baum",
  ebene: 1,
  stockwerk: 0,
  stufe: STUFE,
  raster: [
    "+-+-+-+-+-+-+-+-+-+-+",
    "|~ ~|#|#|.|#|#|#|#|#|",
    "+ +-+-+-+ +-+-+-+-+-+",
    "|~|#|#|#|.|#|#|. .|#|",
    "+ +-+-+-+ +-+-+ +-+-+",
    "|~|#|#|#|.|#|#|.|#|#|",
    "+ +-+-+-+L+-+-+ +-+-+",
    "|~|#|#|. . .|#|.|#|#|",
    "+ +-+-+ + + +-+ +-+-+",
    "|~|#|#|. . .|#|.|#|#|",
    "+ +-+-+ + + +-+ +-+-+",
    "|~ . . . . . . ~ ~|#|",
    "+-+-+-+ + + +-+-+ +-+",
    "|#|#|#|. . .|#|#|~|#|",
    "+-+-+-+-+ +-+-+-+ +-+",
    "|#|.|#|#|.|#|#|#|~|#|",
    "+-+ +-+-+ +-+-+-+ +-+",
    "|#|. . . .|#|#|#|~ ~|",
    "+-+-+-+-+ +-+-+-+-+-+",
    "|#|#|#|#|.|#|#|#|#|#|",
    "+-+-+-+-+-+-+-+-+-+-+",
  ],
  begegnungen: [
    { monster: "wurzelwicht", anzahl: [1, 2] },
    { monster: "pilzling", anzahl: [1, 2] },
  ],
  ereignisse: {
    // ── Eingang ──────────────────────────────────────────────────────
    "4,9": [{ art: "treppe", ziel: { karte: "welt", x: 124, y: 73, blick: "S" }, text: "Ihr klettert durch die Wurzeln hinaus in den Wald." }],
    "4,8": [
      {
        art: "text",
        einmal: true,
        text: [
          "Das Baumlied klingt noch leise in euren Ohren.",
          "Bei seinen Tönen haben sich die Wurzeln wie eine Tür geöffnet.",
          "Hier unten riecht es nach Moos und feuchter Erde.",
          "Von oben hört ihr ein leises Ächzen. Der Baum ist krank.",
        ],
      },
    ],
    // Wurzelecke (Südwesten)
    "2,8": [
      { art: "kampf", gruppe: [{ monster: "wurzelwicht", anzahl: 1 }, { monster: "pilzling", anzahl: 1 }], flag: "baum-wurzelecke" },
    ],
    "1,8": [
      {
        art: "inschrift",
        seite: "W",
        text: ["In die Wurzel ist ein Herz geritzt.", "Darin steht: Flitz liebt Nüsse."],
      },
    ],
    "1,7": [
      {
        art: "truhe",
        schloss: 10,
        inhalt: [{ gegenstand: "grosser-heiltrank" }, { gold: [80, 130] }],
        flag: "baum-truhe-wurzelecke",
      },
    ],
    // ── Wurzelhalle & Wurzeltür ──────────────────────────────────────
    "4,6": [{ art: "kampf", gruppe: [{ monster: "wurzelwicht", anzahl: 2 }], flag: "baum-wurzelwichte" }],
    "3,3": [
      {
        art: "inschrift",
        seite: "W",
        text: ["In die Wurzel ist ein Bild geritzt: ein großer Baum mit einem freundlichen Gesicht.", "Darunter steht: Oma Eiche wohnt ganz oben."],
      },
    ],
    "5,3": [
      {
        art: "inschrift",
        seite: "O",
        text: ["Neben der runden Tür hängt ein Zettel.", "Darauf steht: Der Ersatzschlüssel liegt im dunklen Gang im Westen."],
      },
    ],
    "4,3": [{ art: "tuer", seite: "N", schluessel: "wurzelschluessel", schloss: 11 }],
    "4,1": [
      {
        art: "text",
        einmal: true,
        text: ["Hinter der Tür windet sich eine Treppe aus Wurzeln nach oben.", "Sie führt hinauf in den hohlen Stamm."],
      },
    ],
    "4,0": [{ art: "treppe", ziel: { karte: "uralter-baum-2", x: 4, y: 7, blick: "N" }, text: "Ihr steigt hinauf in den Stamm." }],
    // ── Westgang (dunkel): Wurzelschlüssel ───────────────────────────
    "1,5": [{ art: "text", einmal: true, text: ["Im Westen wird es stockdunkel.", "Zwischen den Wurzeln wachsen dicke, graue Pilze."] }],
    "0,2": [{ art: "kampf", gruppe: [{ monster: "pilzling", anzahl: 2 }], flag: "baum-pilzlinge" }],
    "1,0": [{ art: "truhe", inhalt: [{ gegenstand: "wurzelschluessel" }, { gold: [60, 100] }], flag: "baum-truhe-schluessel" }],
    // ── Wurzelnase (Nordosten) ───────────────────────────────────────
    "7,2": [
      {
        art: "inschrift",
        seite: "W",
        text: ["Eine Wurzel sieht aus wie eine lange Nase.", "Jemand hat eine Brille darauf gemalt."],
      },
    ],
    "8,1": [
      {
        art: "truhe",
        schloss: 12,
        inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { edelsteine: 2 }, { gold: [120, 200] }],
        flag: "baum-truhe-nase",
      },
    ],
    // ── Ostgang (dunkel): Lios Glühwürmchen ──────────────────────────
    "8,6": [
      { art: "kampf", gruppe: [{ monster: "pilzling", anzahl: 1 }, { monster: "wurzelwicht", anzahl: 1 }], flag: "baum-pilzgrotte" },
    ],
    "9,8": [
      {
        art: "text",
        einmal: true,
        text: ["Hier leuchtet es … Viele kleine grüne Lichter!", "In der Truhe steht ein Glas voller Glühwürmchen. Darauf steht: Lio."],
      },
      { art: "truhe", inhalt: [{ gegenstand: "gluehglas" }, { gold: [60, 100] }], flag: "baum-truhe-gluehglas" },
    ],
  },
};

/** Stamm: hohler Ring, Rindentor mit Rätsel zum Herzen des Baumes, Geheimtür zur Bonus-Truhe */
export const URALTER_BAUM_2: KarteDef = {
  id: "uralter-baum-2",
  name: "Uralter Baum, Stamm",
  satz: "baum",
  ebene: 1,
  stockwerk: 1,
  stufe: STUFE,
  raster: [
    "+-+-+-+-+-+-+-+-+",
    "|#|#|. . . .|#|#|",
    "+-+-+ + +-+ +-+-+",
    "|#|. . .|.S. .|#|",
    "+-+ +-+ +-+-+ +-+",
    "|. .|#|.|#|#|. .|",
    "+ +-+-+T+-+-+-+ +",
    "|.|#|#|. .|#|#|.|",
    "+ +-+-+ + +-+-+ +",
    "|.|#|#|. .|#|#|.|",
    "+ +-+-+-+-+-+-+ +",
    "|. .|#|#|#|#|. .|",
    "+-+ +-+-+-+-+ +-+",
    "|#|. . . . . .|#|",
    "+-+-+-+-+ +-+-+-+",
    "|#|#|#|#|.|#|#|#|",
    "+-+-+-+-+-+-+-+-+",
  ],
  begegnungen: [
    { monster: "borkenkaefer", anzahl: [1, 2] },
    { monster: "dornenranke", anzahl: [1, 2] },
  ],
  ereignisse: {
    "4,7": [{ art: "treppe", ziel: { karte: "uralter-baum", x: 4, y: 0, blick: "S" }, text: "Ihr steigt hinab in die Wurzeln." }],
    "4,6": [
      {
        art: "text",
        einmal: true,
        text: [
          "Ihr seid im hohlen Stamm. Er ist rund wie ein riesiger Turm.",
          "Käfer krabbeln über die Rinde. Dornenranken klettern die Wände hoch.",
        ],
      },
    ],
    // Westseite
    "0,3": [{ art: "kampf", gruppe: [{ monster: "borkenkaefer", anzahl: 2 }], flag: "baum-stamm-kaefer" }],
    "0,2": [
      {
        art: "truhe",
        schloss: 10,
        inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [100, 160] }],
        flag: "baum-truhe-stamm",
      },
    ],
    "1,1": [
      {
        art: "inschrift",
        seite: "N",
        text: ["In die Rinde sind viele Ringe geritzt.", "Jeder Ring ist ein Jahr. Dieser Baum ist uralt!"],
      },
    ],
    // Ostseite
    "7,3": [
      { art: "kampf", gruppe: [{ monster: "dornenranke", anzahl: 1 }, { monster: "borkenkaefer", anzahl: 1 }], flag: "baum-stamm-ranken" },
    ],
    // Specht-Nische mit Geheimtür zur Bonus-Truhe
    "5,0": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Ein Specht hat hier viele Löcher in die Rinde geklopft.", "Klopf, klopf! Die Wand im Westen klingt hohl."],
      },
    ],
    "5,1": [{ art: "geheim", seite: "W", finden: 6 }],
    "4,1": [
      {
        art: "truhe",
        inhalt: [{ tabelle: "truhe-land", anzahl: 2 }, { edelsteine: 3 }, { gold: [150, 250] }],
        flag: "baum-truhe-specht",
      },
    ],
    // ── Rindentor zum Herzen des Baumes ──────────────────────────────
    "3,1": [
      {
        art: "text",
        einmal: true,
        text: ["Mitten im Stamm ist ein Tor aus dicker Rinde.", "Hier wachsen keine Dornen. Alles ist ganz still."],
      },
    ],
    "3,2": [{ art: "raetsel", raetsel: "baum-blatt", flag: "tor:uralter-baum-2:3,3,N" }],
    "3,3": [
      {
        art: "text",
        einmal: true,
        text: ["Das Rindentor knarrt und geht auf.", "Dahinter ist das Herz des Baumes. Eine Treppe führt nach oben."],
      },
    ],
    "3,4": [
      {
        art: "inschrift",
        seite: "W",
        text: ["Das Holz ist hier ganz warm.", "Es pocht leise wie ein Herz. Bumm, bumm."],
      },
    ],
    "4,3": [{ art: "kampf", gruppe: [{ monster: "dornenranke", anzahl: 2 }], flag: "baum-stamm-herz" }],
    "4,4": [{ art: "treppe", ziel: { karte: "uralter-baum-3", x: 3, y: 6, blick: "N" }, text: "Ihr steigt hinauf in die Krone." }],
  },
};

/** Krone: Äste & Blätter, Schattenranke, Oma Eiche und der Waldkristall */
export const URALTER_BAUM_3: KarteDef = {
  id: "uralter-baum-3",
  name: "Uralter Baum, Krone",
  satz: "baum",
  ebene: 1,
  stockwerk: 2,
  stufe: STUFE,
  raster: [
    "+-+-+-+-+-+-+-+-+",
    "|#|#|. . . .|#|#|",
    "+-+-+ + + + +-+-+",
    "|#|#|. . . .|#|#|",
    "+-+-+-+-+ +-+-+-+",
    "|. .|#|#|.|#|. .|",
    "+ +-+-+-+ +-+-+ +",
    "|.|#|#|#|.|#|#|.|",
    "+ +-+-+-+ +-+-+ +",
    "|.|#|. . . .|#|.|",
    "+ +-+ + +-+ +-+ +",
    "|. . . .|#|. . .|",
    "+-+-+-+ +-+-+-+-+",
    "|#|#|#|.|#|#|#|#|",
    "+-+-+-+-+-+-+-+-+",
    "|#|#|#|#|#|#|#|#|",
    "+-+-+-+-+-+-+-+-+",
  ],
  begegnungen: [
    { monster: "borkenkaefer", anzahl: [1, 2] },
    { monster: "wurzelwicht", anzahl: [1, 2] },
  ],
  ereignisse: {
    "3,6": [{ art: "treppe", ziel: { karte: "uralter-baum-2", x: 4, y: 4, blick: "N" }, text: "Ihr steigt hinab in den Stamm." }],
    "3,5": [
      {
        art: "text",
        einmal: true,
        text: [
          "Ihr seid oben in der Krone. Überall sind Äste und Blätter.",
          "Doch viele Blätter sind grau und welk.",
          "Ganz oben raschelt etwas Dunkles.",
        ],
      },
    ],
    "2,4": [
      {
        art: "inschrift",
        seite: "W",
        text: ["Schwarze Ranken sind fest um den Ast gewickelt.", "Sie sind kalt wie Eis. Das ist ein Zauber von Nox."],
      },
    ],
    // Westast
    "0,4": [
      { art: "kampf", gruppe: [{ monster: "dornenranke", anzahl: 1 }, { monster: "borkenkaefer", anzahl: 1 }], flag: "baum-krone-west" },
    ],
    "0,2": [
      {
        art: "inschrift",
        seite: "N",
        text: ["In einem Vogelnest liegt ein Zettel.", "Darauf steht: Bin im Süden. Gruß, die Amsel."],
      },
    ],
    "1,2": [
      {
        art: "truhe",
        schloss: 11,
        inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gegenstand: "grosser-heiltrank" }, { gold: [100, 160] }],
        flag: "baum-truhe-westast",
      },
    ],
    // Ostast
    "7,4": [{ art: "kampf", gruppe: [{ monster: "schattenkraehe", anzahl: 1 }, { monster: "pilzling", anzahl: 1 }], flag: "baum-krone-kraehen" }],
    "7,2": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Hier sitzen viele schwarze Federn in der Rinde.", "Schattenkrähen sind wirklich keine guten Nachbarn."],
      },
    ],
    "6,2": [
      {
        art: "truhe",
        schloss: 12,
        inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { edelsteine: 2 }, { gold: [120, 200] }],
        flag: "baum-truhe-ostast",
      },
    ],
    // ── Lichtung: Schattenranke, Oma Eiche, Waldkristall ─────────────
    "4,3": [
      {
        art: "text",
        einmal: true,
        text: [
          "Vor euch liegt eine Lichtung aus grünen Blättern.",
          "Dort windet sich eine riesige schwarze Ranke um den Stamm.",
          "Sie zischt und schnappt nach euch. Das ist die Schattenranke!",
        ],
      },
    ],
    // V16: Boss mit höchstens einem Begleiter
    "4,2": [
      { art: "kampf", gruppe: [{ monster: "pilzling", anzahl: 1 }, { monster: "schattenranke", anzahl: 1 }], flag: BOSS },
    ],
    "5,1": [
      {
        art: "inschrift",
        seite: "O",
        text: ["In die Rinde sind vier Kristalle im Kreis geritzt.", "Der grüne Kristall gehört dem Wald."],
      },
    ],
    // Oma Eiche: erst nach dem Sieg; Geschichte einmal, danach Dank
    "3,0": [
      {
        art: "geschichte",
        flag: EICHE_FREI,
        wenn: { flag: BOSS },
        folien: [
          {
            bild: "eiche-frei",
            text: [
              "Die Schattenranke zerfällt zu grauem Staub.",
              "Da öffnet sich die Rinde. Eine alte Frau aus Holz und Blättern tritt heraus.",
              "Ihre Augen leuchten warm wie Honig.",
            ],
          },
          {
            text: [
              "„Ich bin Oma Eiche, die Seele des Baumes“, sagt sie.",
              "„Nox hat mich mit seinen Ranken gefesselt. Ich konnte mich nicht rühren.“",
              "„Danke, ihr tapferen Helden!“",
            ],
          },
          {
            text: [
              "Oma Eiche zeigt auf eine Truhe aus Wurzeln.",
              "Darin leuchtet es grün. Das ist der Waldkristall!",
              "„Bringt ihn zu Ylva nach Blattheim. Die Elfen sollen ihn behüten.“",
            ],
          },
        ],
      },
      {
        art: "gespraech",
        npc: "Oma Eiche",
        bild: "eiche",
        wand: "N",
        text: ["Danke, ihr Helden! Meine Blätter werden schon wieder grün.", "Nehmt den Waldkristall aus der Truhe. Grüßt Ylva von mir!"],
        wenn: { alle: [{ flag: BOSS }, { flag: EICHE_FREI }] },
      },
    ],
    "4,0": [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "waldkristall" }, { gold: [250, 350] }, { edelsteine: 3 }],
        flag: "baum-truhe-kristall",
      },
    ],
  },
};

/** Ankunft in den Wurzeln durch die Tür im Stamm (draußen 124,73) */
export const BAUM_EINGANG: Pos = { karte: "uralter-baum", x: 4, y: 9, blick: "N" };
