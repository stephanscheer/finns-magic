import type { KarteDef } from "../../typen";

/**
 * E3 Kristallhalle. Pflichtweg: Treppe (a) → Gang → große Halle mit Hebel (l) → Gitter im Westen öffnet sich
 * → Spiegelsaal mit Schlüssel (q) → verschlossene Tür (m) → Gang → Thron-Tor mit Rätsel (r)
 * → Endgegner Morvan (9) → Sonnenkristall-Sockel (s) → Ende.
 */
export const E3: KarteDef = {
  id: "e3",
  name: "Kristallhalle",
  satz: "kristall",
  ebene: 3,
  /** V125: Gebietsstufe */
  stufe: 4,
  raster: [
    "+-+-+-+-+#################+-+-+-+",
    "|. . . .|#################|i . a|",
    "+ + + + +-+-+-+-+-+-+-+-+-+ + + +",
    "|. . . jT. g . . . . k . . . . .|",
    "+ + + + +-+-+-+-+ +-+-+-+-+ + + +",
    "|. q . .|#######|.|#######|. . .|",
    "+ + + + +#######+ +#######+-+-+-+",
    "|. . . .|#######|f|##############",
    "+-+-+-+-+#######+ +##############",
    "################|.|##############",
    "################+ +#######+-+-+-+",
    "################|.|#######|. . c|",
    "##########+-+-+-+ +-+-+-+#+ + + +",
    "##########|. . . . . . n|#|. . .|",
    "####+-+-+-+ + + + + + + +-+ + + +",
    "####|z . .|l . . h . . . .D. b .|",
    "####+ + + + + + + + + + +-+ + + +",
    "####|. y .Sx . . . . . .|#|. . .|",
    "####+ + + + + + + + + + +#+ + + +",
    "####|. . .|. . . m . . .|#|. . w|",
    "####+-+-+-+-+-+-+L+-+-+-+#+-+-+-+",
    "####|. . . p . . . . . t|########",
    "####+ +-+-+-+-+-+-+-+-+-+########",
    "####|.|. . . . . . . . .|########",
    "####+ + + + + + + + + + +########",
    "####|u|. . . . . . . . .|########",
    "####+ + + + + + + + + + +########",
    "####|.|. . . . . . . s .|########",
    "####+ + + + + + + + + + +########",
    "####|rT9 . . . . . . . .|########",
    "####+-+ + + + + + + + + +########",
    "######|. . . . . . . . .|########",
    "######+-+-+-+-+-+-+-+-+-+########",
  ],
  ereignisse: {
    a: [
      {
        art: "treppe",
        ziel: { karte: "e2", x: 14, y: 0, blick: "W" },
        text: "Ihr steigt hinauf in die Zwergenmine.",
      },
    ],
    i: [{ art: "inschrift", seite: "N", text: ["Dies ist Morvans Kristallhalle.", "Kehrt um, solange ihr noch könnt!"] }],
    k: [
      {
        art: "kampf",
        gruppe: [
          { monster: "steingolem", anzahl: 1 },
          { monster: "skelettschuetze", anzahl: 3 },
        ],
        flag: "e3-kampf-gang",
      },
    ],
    g: [
      {
        art: "text",
        text: ["Ein Gitter versperrt den Weg nach Westen.", "Irgendwo muss ein Hebel sein."],
        wenn: { nicht: { flag: "tor:e3:4,1,W" } },
      },
    ],
    f: [
      {
        art: "falle",
        schaden: 6,
        entdecken: 5,
        text: "Spitze Kristalle schießen aus dem Boden!",
        flag: "e3-falle-gang",
      },
    ],
    // Spiegelsaal hinter dem Gitter mit dem Kristallschlüssel
    j: [
      {
        art: "kampf",
        gruppe: [
          { monster: "skelettschuetze", anzahl: 2 },
          { monster: "skelettkrieger", anzahl: 2 },
        ],
        flag: "e3-kampf-spiegelsaal",
      },
    ],
    q: [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "schluessel-kristall" }, { gold: [30, 60] }],
        flag: "e3-truhe-schluessel",
      },
    ],
    // Große Halle
    n: [{ art: "inschrift", seite: "N", text: ["Nur wer klug ist, kommt zu Morvans Thron."] }],
    h: [
      {
        art: "kampf",
        gruppe: [
          { monster: "steingolem", anzahl: 1 },
          { monster: "skelettschuetze", anzahl: 3 },
        ],
        flag: "e3-kampf-halle",
      },
    ],
    l: [
      {
        art: "hebel",
        seite: "W",
        flag: "e3-hebel",
        schaltet: [{ x: 4, y: 1, seite: "W" }],
        text: "Ihr zieht am Hebel. Im Norden rasselt ein Gitter.",
      },
    ],
    x: [{ art: "geheim", seite: "W", finden: 5 }],
    m: [{ art: "tuer", seite: "S", schluessel: "schluessel-kristall", schloss: 6 }],
    // Geheimer Raum im Westen
    y: [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "rolle-blitz" }, { gegenstand: "rolle-gruppenheilung" }, { edelsteine: 4 }],
        flag: "e3-truhe-geheim",
      },
    ],
    z: [
      {
        art: "raetsel",
        raetsel: "kristall-spiegel",
        flag: "e3-raetsel-spiegel",
        belohnung: [{ edelsteine: 4 }, { gold: [50, 80] }],
      },
    ],
    // Kristallgrotte im Osten
    b: [
      {
        art: "kampf",
        gruppe: [
          { monster: "kristallgolem", anzahl: 1 },
          { monster: "schattenspinne", anzahl: 2 },
        ],
        flag: "e3-kampf-grotte",
      },
    ],
    w: [
      {
        art: "brunnen",
        wert: "ruestung",
        bonus: 2,
        schritte: 150,
        text: ["Ein Brunnen aus blauem Kristall.", "Ihr trinkt. Eure Haut wird hart wie Stein."],
      },
    ],
    c: [{ art: "truhe", schloss: 5, inhalt: [{ tabelle: "e3", anzahl: 2 }], flag: "e3-truhe-grotte" }],
    // Auftrag Kristallsplitter
    "13,9": [{ art: "truhe", inhalt: [{ gegenstand: "kristallsplitter" }, { edelsteine: 2 }], flag: "e3-truhe-splitter" }],
    // V96: Scherzfragen-Stein in der Ecke im Nordwesten
    "0,0": [{ art: "raetsel", raetsel: "scherz-buch", flag: "e3-scherz-buch", belohnung: [{ gold: [70, 100] }, { edelsteine: 2 }] }],
    // Funkelnder Kristall mit Rätsel
    "13,5": [
      {
        art: "raetsel",
        raetsel: "kristall-funkeln",
        flag: "e3-raetsel-funkeln",
        belohnung: [{ gegenstand: "grosser-heiltrank" }, { gegenstand: "grosser-heiltrank" }, { gold: [60, 90] }],
      },
    ],
    // Gang zum Thron
    p: [
      {
        art: "kampf",
        gruppe: [
          { monster: "skelettkrieger", anzahl: 2 },
          { monster: "skelettschuetze", anzahl: 1 },
        ],
        flag: "e3-kampf-thronweg",
      },
    ],
    t: [
      {
        art: "truhe",
        inhalt: [
          { gegenstand: "heiltrank" },
          { gegenstand: "heiltrank" },
          { gegenstand: "zaubertrank" },
          { gegenstand: "zaubertrank" },
        ],
        flag: "e3-truhe-thronweg",
      },
    ],
    u: [
      {
        art: "falle",
        schaden: 6,
        entdecken: 6,
        text: "Ein kalter Wind aus Eis fegt durch den Gang!",
        flag: "e3-falle-thronweg",
      },
    ],
    r: [
      { art: "inschrift", seite: "O", text: ["Ich bin das Tor zum Thron.", "Löst mein Rätsel, dann öffne ich mich."] },
      { art: "raetsel", raetsel: "kristall-tor", flag: "tor:e3:3,14,W" },
    ],
    // Thronsaal: Endgegner und Sonnenkristall
    "9": [
      {
        art: "text",
        text: ["Morvan steht vor seinem Thron. Er lacht laut.", "„Ihr kommt zu spät! Der Sonnenkristall gehört mir!“"],
        einmal: true,
      },
      { art: "kampf", gruppe: [{ monster: "morvan", anzahl: 1 }], flag: "morvan-besiegt", endgegner: true },
    ],
    s: [
      {
        art: "text",
        text: ["Ein leerer Sockel aus Gold.", "Hier gehört der Sonnenkristall hin."],
        wenn: { nicht: { flag: "morvan-besiegt" } },
      },
      // V93: nach dem Ende (Weiterspielen) nur noch ein leerer Sockel
      { art: "ende", wenn: { alle: [{ flag: "morvan-besiegt" }, { nicht: { flag: "kristall-heim" } }] } },
      {
        art: "text",
        text: ["Der Sockel ist leer.", "Der Sonnenkristall strahlt jetzt in Sonnendorf."],
        wenn: { flag: "kristall-heim" },
      },
    ],
  },
  begegnungen: [
    { monster: "skelettkrieger", anzahl: [1, 2] },
    { monster: "skelettschuetze", anzahl: [3, 5] },
    { monster: "steingolem", anzahl: [1, 2] },
    { monster: "schattenspinne", anzahl: [3, 5] },
  ],
};
