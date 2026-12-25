import type { KarteDef } from "../../typen";

/**
 * E2 Zwergenmine. Pflichtweg: Treppe (a) → Zwergenhalle → Hebel im Osten (l) öffnet Gitter
 * → Kreuzung (j); Schlüssel im dunklen Stollen (Westen, Dunkelzone) → verschlossene Tür (m)
 * → Wächterhalle → Zwergentor mit Rätsel (q) → Treppe nach unten (d).
 */
export const E2: KarteDef = {
  id: "e2",
  name: "Zwergenmine",
  satz: "stein",
  ebene: 2,
  /** V125: Gebietsstufe */
  stufe: 2,
  /** V63: die ganze Mine ist dunkel → Licht-Zauber oder Fackel */
  dunkel: true,
  raster: [
    "############+-+-+-+-+-+-+-+-+-+-+",
    "############|v . . . . . .|o . d|",
    "############+ + + + + + + + + + +",
    "############|. . . u . . .|. . .|",
    "+-+-+-+#####+ + + + + + + +-+T+-+",
    "|~ ~ ~|#####|. . . . . . .|. q .|",
    "+ + + +###+-+-+-+-+-+D+-+-+ + + +",
    "|~ ~ ~|###|z . .|. . . . .|. . .|",
    "+ + + +###+ + + + + + + + + + + +",
    "|~ ~ ~|###|. y .Sx . j . mLr . .|",
    "+-+ +-+###+ + + + + + + + + + + +",
    "##|~|#####|. . .|. . . . .|. . .|",
    "##+ +#####+-+-+-+-+-+ +-+-+-+-+-+",
    "##|~|###############|.|##########",
    "##+ +###############+ +###+-+-+-+",
    "##|~|###############|.|###|. l .|",
    "##+ +###############+ +###+ + + +",
    "##|~|###############|.|###|. e .|",
    "##+ +###############+ +###+-+-+ +",
    "##|~|###############|.|#######|.|",
    "##+ +###########+-+-+T+-+-+###+ +",
    "##|~|###########|. . h . .|###|g|",
    "##+ +-+-+-+-+-+-+ + + + + +###+ +",
    "##|~ ~ ~ ~ ~ ~ ~D. . . . .|###|.|",
    "##+-+-+-+-+-+-+-+ + + + + +-+-+ +",
    "##########|w|###|. . k . .D. . .|",
    "+-+-+-+###+ +###+ + + + + +-+-+-+",
    "|. . i|###|.|###|. . . . .|######",
    "+ + + +-+-+ +-+-+ + + + + +######",
    "|. . . . f . . . . . . . .|######",
    "+ + + +-+-+-+-+-+ + + + + +######",
    "|a . .|#########|. . . . .|######",
    "+-+-+-+#########+-+-+-+-+-+######",
  ],
  ereignisse: {
    a: [
      {
        art: "treppe",
        ziel: { karte: "e1", x: 9, y: 15, blick: "N" },
        text: "Ihr steigt hinauf in die alten Keller.",
      },
    ],
    i: [{ art: "inschrift", seite: "N", text: ["Willkommen in der Zwergenmine!", "Glück auf!"] }],
    f: [
      {
        art: "falle",
        schaden: 5,
        entdecken: 4,
        text: "Ein Stein fällt von der Decke!",
        flag: "e2-falle-stollen",
      },
    ],
    // Nische mit der Werkbank der Zwerge (Auftrag Bodos Hammer)
    w: [{ art: "truhe", inhalt: [{ gegenstand: "hammer-bodo" }, { gold: [15, 30] }], flag: "e2-versteck-hammer" }],
    // Zwergenhalle mit Gitter nach Norden
    k: [{ art: "kampf", gruppe: [{ monster: "kobold", anzahl: 3 }], flag: "e2-kampf-halle" }],
    h: [{ art: "inschrift", seite: "N", text: ["Dieses Gitter öffnet ein Hebel.", "Sucht ihn im Osten."] }],
    // Hebelraum im Osten
    g: [
      {
        art: "falle",
        schaden: 4,
        entdecken: 5,
        text: "Ein Seil spannt sich. Ihr fallt hin!",
        flag: "e2-falle-ost",
      },
    ],
    e: [
      {
        art: "kampf",
        gruppe: [
          { monster: "kobold", anzahl: 2 },
          { monster: "koboldschuetze", anzahl: 2 },
        ],
        flag: "e2-kampf-hebel",
      },
    ],
    l: [
      {
        art: "hebel",
        seite: "N",
        flag: "e2-hebel",
        schaltet: [{ x: 10, y: 9, seite: "S" }],
        text: "Ihr zieht am Hebel. Weit weg rasselt ein Gitter.",
      },
    ],
    // Stollen im Westen mit dem Minenschlüssel
    "1,8": [{ art: "kampf", gruppe: [{ monster: "hoehlenspinne", anzahl: 3 }], flag: "e2-kampf-dunkel" }],
    "1,2": [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "schluessel-mine" }, { gold: [20, 40] }],
        flag: "e2-truhe-schluessel",
      },
    ],
    "0,4": [{ art: "truhe", schloss: 3, inhalt: [{ tabelle: "e2", anzahl: 2 }], flag: "e2-truhe-dunkel" }],
    // Kreuzung hinter dem Gitter
    j: [
      {
        art: "kampf",
        gruppe: [
          { monster: "hoehlenspinne", anzahl: 1 },
          { monster: "schattenspinne", anzahl: 1 },
        ],
        flag: "e2-kampf-kreuzung",
      },
    ],
    x: [{ art: "geheim", seite: "W", finden: 4 }],
    m: [{ art: "tuer", seite: "O", schluessel: "schluessel-mine", schloss: 5 }],
    // Geheime Schatzkammer
    y: [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "rolle-oeffnen" }, { gegenstand: "rolle-aufwecken" }, { edelsteine: 3 }],
        flag: "e2-truhe-geheim",
      },
    ],
    z: [
      {
        art: "raetsel",
        raetsel: "mine-truhe",
        flag: "e2-raetsel-truhe",
        belohnung: [{ edelsteine: 3 }, { gold: [30, 60] }],
      },
    ],
    // Lager der Zwerge
    u: [
      {
        art: "kampf",
        gruppe: [
          { monster: "saeureschleim", anzahl: 1 },
          { monster: "kobold", anzahl: 2 },
        ],
        flag: "e2-kampf-lager",
      },
    ],
    // Beute der Kobolde im Lager (Auftrag Gretas Amulett)
    "12,2": [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "amulett-greta" }, { gold: [20, 40] }],
        schloss: 2,
        flag: "e2-truhe-amulett",
      },
    ],
    // Rechenstein der Zwerge im Lager: Rätsel mit Gold
    "12,0": [{ art: "raetsel", raetsel: "mine-stein", flag: "e2-raetsel-stein", belohnung: [{ gold: [80, 120] }] }],
    // V96: Scherzfragen-Steine
    "0,13": [{ art: "raetsel", raetsel: "scherz-loch", flag: "e2-scherz-loch", belohnung: [{ gold: [50, 80] }, { edelsteine: 2 }] }],
    "15,5": [{ art: "raetsel", raetsel: "scherz-flasche", flag: "e2-scherz-flasche", belohnung: [{ gold: [50, 80] }, { edelsteine: 2 }] }],
    v: [
      {
        art: "truhe",
        inhalt: [{ tabelle: "e2", anzahl: 2 }, { gold: [20, 50] }],
        schloss: 5,
        falle: { schaden: 5, entdecken: 5 },
        flag: "e2-truhe-lager",
      },
    ],
    // Wächterhalle mit dem Zwergentor
    r: [
      {
        art: "kampf",
        gruppe: [
          { monster: "kobold", anzahl: 2 },
          { monster: "koboldschuetze", anzahl: 2 },
        ],
        flag: "e2-kampf-waechter",
      },
    ],
    q: [
      { art: "inschrift", seite: "N", text: ["Ich bin das Zwergentor.", "Löst mein Rätsel, dann lasse ich euch durch."] },
      { art: "raetsel", raetsel: "mine-tor", flag: "tor:e2:14,2,N" },
    ],
    o: [{ art: "inschrift", seite: "N", text: ["Hier geht es zur Kristallhalle.", "Seid mutig!"] }],
    d: [
      {
        art: "geschichte",
        flag: "geschichte-kristall",
        folien: [
          {
            text: [
              "Die letzte Treppe ist aus glattem Kristall.",
              "Unten schimmert alles blau und kalt.",
            ],
          },
          {
            text: [
              "{hagen} hebt die Hand. „Hört ihr das? Knochen klappern. Und Steine knirschen.“",
              "{lysa} lächelt. „Dann sind wir hier richtig.“",
            ],
          },
          {
            text: [
              "Irgendwo hier unten wartet Morvan mit dem Sonnenkristall.",
              "Jetzt braucht ihr all euren Mut. Haltet zusammen!",
            ],
          },
        ],
      },
      {
        art: "treppe",
        ziel: { karte: "e3", x: 14, y: 1, blick: "W" },
        text: "Ihr steigt hinab in die Kristallhalle.",
      },
    ],
  },
  begegnungen: [
    { monster: "kobold", anzahl: [2, 3] },
    { monster: "koboldschuetze", anzahl: [3, 5] },
    { monster: "hoehlenspinne", anzahl: [1, 2] },
    { monster: "saeureschleim", anzahl: [1, 2] },
  ],
};
