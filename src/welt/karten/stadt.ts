import type { KarteDef } from "../../typen";
import { auftrag, auftragsGespraeche } from "../auftraege";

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
    // Auftrags-Geber (V60)
    f: auftragsGespraeche(
      auftrag("moos-ilse"),
      {
        geben: [
          "Ihr wollt in den Keller? Nehmt meine Heiltränke mit!",
          "Bringt mir bitte Leuchtmoos mit. Es wächst in einem Versteck im Westen der Keller.",
        ],
        erinnerung: ["Habt ihr mein Leuchtmoos schon gefunden?", "Sucht im Westen der alten Keller."],
        abgabe: ["Oh, das Moos leuchtet so schön!", "Danke! Hier ist Gold und zwei starke Heiltränke."],
        dank: ["Mit dem Moos koche ich neue Tränke.", "Kommt bald wieder!"],
      },
      [{ gold: 80 }, { ep: 60 }, { gib: [{ gegenstand: "grosser-heiltrank" }, { gegenstand: "grosser-heiltrank" }] }],
      [{ gib: [{ gegenstand: "heiltrank" }, { gegenstand: "heiltrank" }] }],
    ),
    "4,1": auftragsGespraeche(
      auftrag("ring-baecker"),
      {
        geben: [
          "Ich bin Paul, der Bäcker. Ich habe meinen Ring im Keller verloren!",
          "Bitte bringt ihn mir zurück. Er liegt bestimmt in einer Truhe.",
        ],
        erinnerung: ["Habt ihr meinen Ring gefunden?", "Er muss im Osten der alten Keller sein."],
        abgabe: ["Mein Ring! Ich bin so froh!", "Hier ist eure Belohnung. Danke!"],
        dank: ["Ich backe euch bald einen großen Kuchen!"],
      },
      [{ gold: 80 }, { ep: 60 }],
    ),
    "1,10": auftragsGespraeche(
      auftrag("amulett-greta"),
      {
        geben: [
          "Ich bin Greta. Kobolde haben mein Amulett gestohlen!",
          "Es ist ein Andenken an meinen Mann. Holt ihr es aus der Zwergenmine?",
        ],
        erinnerung: ["Die Kobolde haben ein Lager in der Mine.", "Dort ist bestimmt mein Amulett."],
        abgabe: ["Mein Amulett! Ihr habt es wirklich gefunden!", "Nehmt diesen Goldring und etwas Gold. Danke!"],
        dank: ["Jeden Abend schaue ich mein Amulett an.", "Ich denke dann auch an euch."],
      },
      [{ gold: 150 }, { ep: 150 }, { gib: [{ gegenstand: "goldring" }] }],
    ),
    "6,7": auftragsGespraeche(
      auftrag("hammer-bodo"),
      {
        geben: [
          "Ich bin Bodo, der Schmied. Mein bester Hammer liegt noch in der Zwergenmine.",
          "Bringt ihn mir, dann schenke ich euch etwas Tolles!",
        ],
        erinnerung: ["Mein Hammer liegt in einer Nische im Süden der Mine.", "Nicht weit von der Treppe."],
        abgabe: ["Da ist ja mein guter Hammer!", "Hier, nehmt diesen Kriegshammer. Er ist sehr stark."],
        dank: ["Mit meinem Hammer schmiede ich wieder die besten Waffen."],
      },
      [{ gold: 150 }, { ep: 150 }, { gib: [{ gegenstand: "kriegshammer" }] }],
    ),
    "7,9": auftragsGespraeche(
      auftrag("splitter-albrecht"),
      {
        geben: [
          "Ich bin Albrecht von der Magiergilde.",
          "In der Kristallhalle gibt es magische Splitter. Bringt mir einen, bitte!",
        ],
        erinnerung: ["Der Splitter liegt in der Grotte im Osten der Kristallhalle.", "Dort wohnen Golems. Passt auf!"],
        abgabe: ["Wunderbar! Der Splitter ist voller Zauberkraft.", "Nehmt dieses Sonnenamulett als Dank."],
        dank: ["Mit dem Splitter lerne ich neue Zauber."],
      },
      [{ gold: 250 }, { ep: 300 }, { gib: [{ gegenstand: "sonnenamulett" }] }],
    ),
    // Alter Wegstein mit Rätsel (Gegenstand + Gold)
    "1,1": [
      {
        art: "raetsel",
        raetsel: "stadt-wegstein",
        flag: "stadt-raetsel-wegstein",
        belohnung: [{ gegenstand: "silberring" }, { gold: [20, 30] }],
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
