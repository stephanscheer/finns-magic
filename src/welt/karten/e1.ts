import type { KarteDef } from "../../typen";

/**
 * E1 Alte Keller. Pflichtweg: Treppe (a) → Gang → Vorratskammer (Schlüssel q) → verschlossene Tür (l)
 * → Halle → sprechende Tür (Rätsel r öffnet Tor) → Treppe nach unten (d).
 */
export const E1: KarteDef = {
  id: "e1",
  name: "Alte Keller",
  satz: "stein",
  ebene: 1,
  /** V125: Gebietsstufe */
  stufe: 1,
  raster: [
    "+-+-+-+###############+-+-+-+-+-+",
    "|a . n|###############|. . . .|y|",
    "+ + + +-+-+-+-+-+-+-+-+ + + + + +",
    "|. . . . . . k . . . .D. g . xS.|",
    "+ + + +-+-+ +-+-+-+ +-+ + + + + +",
    "|. . .|###|.|#####|.|#|. . . .|.|",
    "+-+ +-+###+ +#####+ +#+ + + + +-+",
    "##|.|#####|f|#####|.|#|. . q .|##",
    "+-+D+-+-+#+ +#####+ +#+-+-+-+-+##",
    "|. . . .|#|.|#####|.|############",
    "+ + + + +#+ +#####+ +############",
    "|. . w .|#|t|#####|.|############",
    "+ + + + +#+-+#####+ +############",
    "|. . . .|#########|l|############",
    "+ + + + +###+-+-+-+L+-+-+########",
    "|u . . .|###|. j . . . .|########",
    "+-+-+-+-+###+ + + + + + +-+-+-+-+",
    "############|. . h . . . . . . .|",
    "##+-+-+-+-+-+ + + + + + +-+-+-+ +",
    "##|. . p . .D. . . . . .|#####|.|",
    "##+ +-+-+-+-+ + + + + + +#####+ +",
    "##|.|#######|. . r . . .|#####|v|",
    "+-+D+-+-+###+-+-+T+-+-+-+-+-+-+ +",
    "|. . . .|#######|.|#####|. . .|.|",
    "+ + + + +#######+ +#####+ + + + +",
    "|. B . .|#######|.|#####|. o .|.|",
    "+ + + + +###+-+-+ +-+-+#+ + + + +",
    "|. . 2 .|###|. . e . .|#|. . .D.|",
    "+ + + + +###+ + + + + +#+ + + +-+",
    "|1 . . .|###|. . . . .|#|. . c|##",
    "+-+-+-+-+###+ + + + + +#+-+-+-+##",
    "############|. . . . d|##########",
    "############+-+-+-+-+-+##########",
  ],
  ereignisse: {
    a: [
      {
        art: "treppe",
        ziel: { karte: "stadt", x: 14, y: 13, blick: "N" },
        text: "Ihr steigt hinauf in die Stadt.",
      },
    ],
    n: [{ art: "inschrift", seite: "N", text: ["Die alten Keller von Sonnendorf.", "Vorsicht, hier wohnen Ratten!"] }],
    k: [{ art: "kampf", gruppe: [{ monster: "riesenratte", anzahl: 4 }], flag: "e1-kampf-gang" }],
    f: [
      {
        art: "falle",
        schaden: 4,
        entdecken: 3,
        text: "Klick! Kleine Pfeile fliegen aus der Wand.",
        flag: "e1-falle-gang",
      },
    ],
    t: [{ art: "truhe", schloss: 2, inhalt: [{ tabelle: "e1", anzahl: 2 }, { gold: [20, 40] }], flag: "e1-truhe-gang" }],
    // Weinkeller
    w: [
      {
        art: "kampf",
        gruppe: [
          { monster: "schleim", anzahl: 2 },
          { monster: "riesenratte", anzahl: 1 },
        ],
        flag: "e1-kampf-weinkeller",
      },
    ],
    // Sprechender Stein im Weinkeller: Rätsel mit Gold
    "3,7": [{ art: "raetsel", raetsel: "keller-stein", flag: "e1-raetsel-stein", belohnung: [{ gold: [40, 60] }] }],
    // V96: Scherzfragen-Stein in der Sackgasse im Nordosten
    "15,2": [{ art: "raetsel", raetsel: "scherz-nase", flag: "e1-scherz-nase", belohnung: [{ gold: [30, 50] }, { edelsteine: 1 }] }],
    u: [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "heiltrank" }, { gegenstand: "heiltrank" }, { gold: [10, 30] }],
        flag: "e1-truhe-weinkeller",
      },
    ],
    // Vorratskammer mit dem Kellerschlüssel
    g: [
      {
        art: "kampf",
        gruppe: [
          { monster: "pestratte", anzahl: 2 },
          { monster: "riesenratte", anzahl: 1 },
        ],
        flag: "e1-kampf-vorrat",
      },
    ],
    q: [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "schluessel-keller" }, { gold: [15, 30] }],
        flag: "e1-truhe-schluessel",
      },
    ],
    x: [{ art: "geheim", seite: "O", finden: 3 }],
    y: [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "rolle-schutzschild" }, { edelsteine: 2 }],
        flag: "e1-truhe-geheim",
      },
    ],
    l: [{ art: "tuer", seite: "S", schluessel: "schluessel-keller", schloss: 3 }],
    // Halle vor der sprechenden Tür
    j: [{ art: "inschrift", seite: "N", text: ["Die Tür im Süden kann sprechen.", "Löst ihr Rätsel, dann geht sie auf."] }],
    h: [
      {
        art: "kampf",
        gruppe: [
          { monster: "pestratte", anzahl: 1 },
          { monster: "riesenratte", anzahl: 2 },
        ],
        flag: "e1-kampf-halle",
      },
    ],
    r: [{ art: "raetsel", raetsel: "keller-tuer", flag: "tor:e1:8,11,N" }],
    // Westflügel mit Versteck (Auftrag Leuchtmoos)
    p: [{ art: "text", text: ["Hier riecht es nach altem Käse.", "Irgendwo piepst eine Maus."], einmal: true }],
    B: [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "leuchtmoos" }, { gold: [10, 20] }],
        flag: "e1-versteck-moos",
      },
    ],
    "2": [
      {
        art: "raetsel",
        raetsel: "keller-fass",
        flag: "e1-raetsel-fass",
        belohnung: [{ edelsteine: 2 }, { gold: [20, 40] }],
      },
    ],
    "1": [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "rolle-entgiften" }, { gegenstand: "gegengift" }, { tabelle: "e1", anzahl: 1 }],
        flag: "e1-truhe-brunnen",
      },
    ],
    // Ostflügel
    v: [
      {
        art: "falle",
        schaden: 3,
        entdecken: 3,
        text: "Eine Platte im Boden gibt nach. Ihr stolpert!",
        flag: "e1-falle-ost",
      },
    ],
    o: [
      {
        art: "kampf",
        gruppe: [
          { monster: "saeureschleim", anzahl: 1 },
        ],
        flag: "e1-kampf-schleim",
      },
    ],
    c: [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "ring-paul" }, { tabelle: "e1", anzahl: 3 }],
        schloss: 2,
        falle: { schaden: 4, entdecken: 3 },
        flag: "e1-truhe-ost",
      },
    ],
    // Raum mit der Treppe nach unten
    e: [
      {
        art: "kampf",
        gruppe: [
          { monster: "riesenratte", anzahl: 2 },
          { monster: "pestratte", anzahl: 1 },
          { monster: "schleim", anzahl: 1 },
        ],
        flag: "e1-kampf-treppe",
      },
    ],
    d: [
      {
        art: "geschichte",
        flag: "geschichte-mine",
        folien: [
          {
            text: [
              "Hinter den Kellern führt eine alte Treppe tief in den Berg.",
              "Die Luft wird kühl. Ihr hört ein leises Klopfen.",
            ],
          },
          {
            text: [
              "Hier haben früher Zwerge nach Gold gegraben.",
              "Doch die Zwerge sind lange fort. Jetzt wohnen Kobolde und Spinnen in der Mine.",
            ],
          },
          {
            text: [
              "{mira} flüstert: „Ich spüre Morvans Zauber. Er ist noch weit unten.“",
              "{torvik} packt seine Axt fester. „Dann los!“",
              "Unten ist es stockdunkel. Zündet eine Fackel an, oder {mira} zaubert Licht.",
            ],
          },
        ],
      },
      {
        art: "treppe",
        ziel: { karte: "e2", x: 1, y: 15, blick: "N" },
        text: "Ihr steigt hinab in die Zwergenmine.",
      },
    ],
  },
  begegnungen: [
    { monster: "riesenratte", anzahl: [2, 4] },
    { monster: "pestratte", anzahl: [1, 3] },
    { monster: "schleim", anzahl: [1, 2] },
  ],
};
