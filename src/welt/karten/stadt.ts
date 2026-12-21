import type { KarteDef } from "../../typen";

/**
 * Eschenfurt: Ringstraße, Querstraßen, Marktplatz in der Mitte.
 * Gebäude: Eingangstür D, dahinter eine Zelle mit `laden`. Keller-Eingang im Südosten → e1.
 */
export const STADT: KarteDef = {
  id: "stadt",
  name: "Eschenfurt",
  satz: "stadt",
  ebene: 0,
  raster: [
    "#################################",
    "#################################",
    "##+-+-+-+-+-+-+-+-+-+-+-+-+-+-+##",
    "##|. . . . . . i . . . . . . j|##",
    "##+ +-+-+-+-+-+ +-+-+-+-+-+-+ +##",
    "##|.|#########|.|###########|.|##",
    "##+ +#########+ +###########+ +##",
    "##|.|#########|.|###########|.|##",
    "##+ +#########+ +###########+ +##",
    "##|f|#########|.|###########|.|##",
    "##+ +#######+-+ +###########+ +##",
    "##|.|#######|t|.|###########|.|##",
    "##+ +#####+-+D+ +-+-+#######+ +##",
    "##|.|#####|sD. b .Dg|#######|.|##",
    "##+ +-+-+-+-+ + + +-+-+-+-+-+ +##",
    "##|. . . . . . . w . n . . . .|##",
    "##+ +-+-+-+-+ + + +-+-+-+-+-+ +##",
    "##|.|#####|mD. . .Dh|#######|.|##",
    "##+ +#####+-+-+ +-+-+#######+ +##",
    "##|.|#########|.|###########|.|##",
    "##+ +#########+ +###########+ +##",
    "##|.|#########|.|###########|.|##",
    "##+ +#########+ +###########+ +##",
    "##|.|#########|.|###########|.|##",
    "##+ +#########+ +###########+ +##",
    "##|.|#########|z|###########|x|##",
    "##+ +#########+ +#########+-+ +##",
    "##|.|#########|.|#########|kD.|##",
    "##+ +-+-+-+-+-+ +-+-+-+-+-+-+ +##",
    "##|y . . . . . . . . . . . . .|##",
    "##+-+-+-+-+-+-+-+-+-+-+-+-+-+-+##",
    "#################################",
    "#################################",
  ],
  ereignisse: {
    // Gebäude
    t: [{ art: "laden", gebaeude: "tempel" }],
    s: [{ art: "laden", gebaeude: "schmiede" }],
    g: [{ art: "laden", gebaeude: "gasthaus" }],
    m: [{ art: "laden", gebaeude: "gilde" }],
    h: [{ art: "laden", gebaeude: "training" }],
    // Keller-Eingang
    k: [
      {
        art: "treppe",
        ziel: { karte: "e1", x: 1, y: 1, blick: "O" },
        text: "Ihr steigt die Treppe in den Keller hinab.",
      },
    ],
    // Bürgermeisterin Hella auf dem Marktplatz: erst der Auftrag, danach ein kurzer Gruß
    b: [
      {
        art: "gespraech",
        npc: "Bürgermeisterin Hella",
        text: ["Der Keller ist im Südosten der Stadt.", "Bringt uns den Sonnenkristall zurück. Viel Glück!"],
        wenn: { flag: "auftrag" },
      },
      {
        art: "geschichte",
        flag: "auftrag",
        wenn: { nicht: { flag: "auftrag" } },
        folien: [
          {
            text: [
              "Eine Frau mit einer goldenen Kette kommt euch entgegen.",
              "Es ist Hella, die Bürgermeisterin von Eschenfurt.",
              "„Gut, dass ihr da seid, ihr vier!“, ruft sie. „Wir brauchen eure Hilfe.“",
            ],
          },
          {
            text: [
              "„Morvan, der Schattenmagier, hat unseren Sonnenkristall geraubt.",
              "Seitdem ist es hier immer dämmrig. Die Blumen welken. Die Kinder haben Angst.“",
            ],
          },
          {
            text: [
              "„Morvan versteckt sich tief unter der Stadt.",
              "Der Weg führt durch die alten Keller und die Zwergenmine.",
              "Ganz unten liegt die Kristallhalle. Dort ist der Kristall.“",
            ],
          },
          {
            text: [
              "„Kauft gute Waffen in der Schmiede. Im Tempel werdet ihr geheilt.",
              "Im Gasthaus hört ihr nützliche Tipps.",
              "Der Eingang zum Keller ist im Südosten. Viel Glück!“",
            ],
          },
        ],
      },
    ],
    w: [
      {
        art: "brunnen",
        wert: "glueck",
        bonus: 2,
        schritte: 100,
        text: ["Der Stadtbrunnen plätschert leise.", "Ihr trinkt einen Schluck. Ihr fühlt euch glücklich."],
      },
    ],
    f: [
      {
        art: "gespraech",
        npc: "Kräuterfrau Ilse",
        text: ["Ihr wollt in den Keller? Nehmt meine Heiltränke mit!", "Trinkt sie, wenn ihr verletzt seid."],
        effekte: [{ gib: [{ gegenstand: "heiltrank" }, { gegenstand: "heiltrank" }] }],
      },
    ],
    z: [
      {
        art: "gespraech",
        npc: "Zwerg Brom",
        text: [
          "Ich habe früher in der Mine gearbeitet.",
          "Dort gibt es Hebel. Zieht daran, dann gehen Gitter auf.",
        ],
      },
    ],
    y: [
      {
        art: "text",
        text: ["Hier ist die Stadtmauer.", "Das Tor ist zu. Draußen ist alles dunkel und grau."],
      },
    ],
    j: [
      {
        art: "gespraech",
        npc: "Kind Pia",
        text: ["Holt ihr die Sonne zurück?", "Ich will endlich wieder draußen spielen!"],
      },
    ],
    x: [
      {
        art: "gespraech",
        npc: "Wache Ole",
        text: ["Hier geht es in den alten Keller.", "Unten quieken Ratten. Seid vorsichtig!"],
      },
    ],
    n: [
      {
        art: "gespraech",
        npc: "Nachtwächter Jost",
        text: [
          "Seit Morvan hier war, wird es nie richtig hell.",
          "Im Gasthaus erzählen die Leute viel. Hört gut zu!",
        ],
      },
    ],
    i: [{ art: "inschrift", seite: "N", text: ["Eschenfurt", "Die Stadt der Sonne"] }],
  },
};
