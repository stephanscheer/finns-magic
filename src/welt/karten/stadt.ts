import type { KarteDef } from "../../typen";
import { auftrag, auftragNurWenn, auftragsGespraeche } from "../auftraege";

/**
 * Sonnendorf (V68): verwinkelte Gassen, kleine Plätze (Marktplatz, Tempelplatz, Gasthof, Schmiedeplatz),
 * Sackgassen; kein gerader Gang länger als 5 Felder. Gebäude: Tür D, dahinter eine Zelle mit `laden`.
 * Arena (V83): offener Hof (6–10, 2–3), Eingang von Norden bei (6,1), Kampfmeisterin Runa an der Ostwand (10,2).
 * Keller-Eingang im Südosten → e1. Ereignisse über Koordinaten "x,y".
 * Erweiterung nach Osten & Süden (24×19, alter Kern 0–15 × 0–14 unverändert):
 * - Mühlenviertel (16–22, 0–5): Mühlbach `=` von Norden, Brücke (18,4), Sonnenmühle mit Müller Matthes (19,3),
 *   Kräutergarten mit Kiste (17,0), Mühlgarten (21–22, 1–2).
 * - Torplatz (21–23, 4–8): Stadttor `T` im Ostrand (23,5) mit Torwache Kai → Außenwelt (V101, Feld 72,68).
 * - Wochenmarkt (15–18, 6–9) am Bach mit Igelfrau Rosa (17,6); Brücke (19,9) hinüber zum Obstgarten (20–22, 9–13).
 * - Dorfwiese (18–22, 14–18) mit Jägerin Wilma (22,17); Dorfteich (13–16, 15–17) mit Frosch Lorenz (12,16),
 *   Bootshaus hinter einer Geheimtür (15,17).
 * - Süden: Hühnerhof mit Rätselstein (1–3, 15–18), Gärten (5–7, 16–18), Gasse zum Teich.
 */
/** V89: Flag des Endgegner-Kampfs (e3) – danach reden die Leute vom Sieg, Hella führt zum Ende */
const SIEG = "morvan-besiegt";
/** V93: Flag nach dem Ende (Kristall wieder auf dem Turm, `KRISTALL_HEIM`) – Weiterspielen: die Leute danken */
const HEIM = "kristall-heim";
/** Morvan besiegt, Kristall aber noch nicht bei Hella */
const SIEG_OFFEN = { alle: [{ flag: SIEG }, { nicht: { flag: HEIM } }] };
/** Kapitel „Der Waldkristall“: nach dem Wasserkristall schickt Hilde die Gruppe zu Brom (Zwergentunnel) */
const WASSERKRISTALL = "nox-wasserkristall";

export const STADT: KarteDef = {
  id: "stadt",
  name: "Sonnendorf",
  satz: "stadt",
  ebene: 0,
  /** V125: Gebietsstufe */
  stufe: 1,
  raster: [
    "############+-+###+-+#############+-+-+##########",
    "############|.|###|.|#############|, =|##########",
    "####+-+-+-+-+ +###+ +-+-+#########+ + +###+-+-+##",
    "####|.|. . . .|###|. . .|#########|, =|###|. ,|##",
    "####+D+ +-+-+ +-+-+-+-+ +-+-+#####+ + +###+ + +##",
    "####|. .|###|. . . . .|. .D.|#####|. =|###|. *|##",
    "##+-+ + +-+-+ + + + + + + +-+-+###+ + +-+-+ +-+##",
    "##|. . . . .|. . . . .|. . . .|###|. = . . .|####",
    "##+ +-+-+-+ +-+-+-+-+-+-+ +-+ +-+-+ + + +-+ +-+##",
    "##|.|#####|. . .|#######|.|#|.|. . . % .|#|. .|##",
    "+-+ +-+###+D+-+ +###+-+-+ +#+ + + +-+ +-+#+ + +-+",
    "|ID. .|###|.|#|.|###|. . .|#|. . .|#|=|###|. . .T",
    "+-+-+ +#+-+-+-+ +-+#+ +-+-+#+ +-+ +-+ +-+#+-+ +-+",
    "####|.|#|. . . . .|#|. .|###|.|#|. . = =|###|.|##",
    "####+ +#+ +-+ + + +-+ +-+#+-+ +#+ + +-+ +#+-+ +##",
    "####|.|#|.|#|. . . . .|###|. .|#|. .|#|=|#|. .|##",
    "####+ +-+ +#+ + + +-+-+###+ +-+-+ + +-+ +#+ +-+##",
    "####|. . .|#|. . .|#######|.|#|. . . . =|#|.|####",
    "##+-+ +-+D+#+-+D+ +-+-+###+ +-+ +-+-+ + +-+ +####",
    "##|. .|#|P|####R|. .D.|###|.DG|.|###|. % , ,|####",
    "##+ +-+#+-+#####+-+ +-+###+ +-+ +###+-+ + + +-+##",
    "##|.|###########|AD.|#####|. . .|#####|= * , *|##",
    "##+ +-+-+#######+-+ +-+-+#+-+ +-+#####+ + + + +##",
    "##|. . .|#########|. . .|###|.|#######|= , , ,|##",
    "##+-+-+ +-+-+#+-+-+ +-+ +-+#+ +-+-+-+-+ + +-+ +##",
    "######|. .D.|#|. . .|#|. .|#|. .|= = = = *|#|,|##",
    "####+-+ + +-+#+ +-+-+#+-+ +-+ +-+ +-+-+-+-+#+ +##",
    "####|BD. . .|#|.|#######|. . .D.|=|#########|,|##",
    "##+-+-+ +-+ +-+ +-+#####+-+-+-+-+ +###+-+-+-+ +##",
    "##|. . .|#|. . .DZ|#############|=|###|* , , ,|##",
    "##+-+ +-+#+-+-+ +-+#######+-+-+-+ +#+-+ + +-+-+##",
    "####|.|#######|.|#########|= = = =|#|, , ,|######",
    "##+-+ +-+#+-+-+ +-+#+-+-+-+ + + + +#+ + + +-+-+##",
    "##|, , ,|#|, , . .|#|. .|. . = = .|#|, * , , ,|##",
    "##+ + + +#+ +-+-+ +-+ + + + + +-+ +-+ +-+ + + +##",
    "##|, * ,|#|,|###|. . . .|. = =|.|. . ,|#|, * ,|##",
    "##+-+ + +#+ +-+-+-+ +-+ + + + +S+-+-+ +-+ + +-+##",
    "####|, ,|#|, , ,|#|.|#|. . . . .|###|* , , ,|####",
    "####+-+-+#+-+-+-+#+-+#+-+-+-+-+-+###+-+-+-+-+####",
  ],
  // V101/V111: Stadttor Ost → Sonnendorf-Feld draußen (Sektor E5 Sonnenfelder)
  tore: [{ x: 23, y: 5, seite: "O", ziel: { karte: "welt", x: 72, y: 68, blick: "O" } }],
  ereignisse: {
    // V139: Wohnhäuser – drinnen warten die Leute (Innenbild, sie sprechen sofort)
    R: [{ art: "haus", name: "Rathaus", innen: "rathaus" }],
    I: [{ art: "haus", name: "Kräuterhaus", innen: "kraeuterstube" }],
    P: [{ art: "haus", name: "Bäckerei", innen: "backstube" }],
    G: [{ art: "haus", name: "Gretas Haus", innen: "stube" }],
    B: [{ art: "haus", name: "Bodos Werkstatt", innen: "werkstatt" }],
    A: [{ art: "haus", name: "Albrechts Turmstube", innen: "magierstube" }],
    Z: [{ art: "haus", name: "Broms Werkstatt", innen: "werkstatt" }],
    // Gebäude
    "2,1": [{ art: "laden", gebaeude: "tempel" }],
    "13,2": [{ art: "laden", gebaeude: "gasthaus" }],
    "5,12": [{ art: "laden", gebaeude: "schmiede" }],
    "10,9": [{ art: "laden", gebaeude: "gilde" }],
    "5,5": [{ art: "laden", gebaeude: "training" }],
    // Keller-Eingang im Südosten
    "15,13": [
      {
        art: "treppe",
        ziel: { karte: "e1", x: 1, y: 1, blick: "O" },
        text: "Ihr steigt die Treppe in den Keller hinab.",
      },
    ],
    // V139: Rathaus am Marktplatz (Tür in der Südwand, vom Start aus hinter euch): Bürgermeisterin Hella drinnen;
    // erst der Auftrag, danach ein kurzer Gruß
    "7,9": [
      {
        art: "gespraech",
        npc: "Bürgermeisterin Hella",
        bild: "hella",
        wand: "S",
        text: ["Der Keller ist im Südosten der Stadt.", "Bringt uns den Sonnenkristall zurück. Viel Glück!"],
        wenn: { alle: [{ flag: "auftrag" }, { nicht: { flag: SIEG } }] },
      },
      // V89: Morvan besiegt → Hella nimmt den Sonnenkristall, dann das Ende
      {
        art: "gespraech",
        npc: "Bürgermeisterin Hella",
        bild: "hella",
        wand: "S",
        text: ["Ist das der Sonnenkristall? Ihr habt es geschafft!", "Kommt, wir bringen ihn auf den Turm."],
        wenn: SIEG_OFFEN,
      },
      { art: "ende", heimkehr: true, wenn: SIEG_OFFEN },
      // T106/V135: nach dem Ende schickt Hella die Helden mit einem Brief nach Windhafen (Wiebke liest ihn, dort gibt es den Lohn)
      ...auftragNurWenn(
        auftragsGespraeche(
          auftrag("brief-hella"),
          "hella",
          {
            geben: [
              "Danke, ihr Helden! Sonnendorf strahlt wieder.",
              "Ich habe einen Brief für Hafenmeisterin Wiebke in Windhafen.",
              "Windhafen liegt weit im Westen am Meer. Der Weg ist gefährlich.",
              "Bringt ihr den Brief hin?",
            ],
            erinnerung: [
              "Windhafen liegt im Westen am Meer.",
              "Folgt der Straße nach Westen und dann nach Süden. Bleibt auf dem Weg!",
            ],
            dank: ["Danke für den Brief, ihr Helden!", "Windhafen braucht euch jetzt mehr als wir."],
          },
          [],
          [{ gib: [{ gegenstand: "hafenbrief" }] }],
        ),
        { flag: HEIM },
        "S",
      ),
      {
        art: "geschichte",
        flag: "auftrag",
        wenn: { nicht: { flag: "auftrag" } },
        folien: [
          {
            text: [
              "Im Rathaus steht eine Frau mit einer goldenen Kette.",
              "Es ist Hella, die Bürgermeisterin von Sonnendorf.",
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
    "6,8": [
      {
        art: "brunnen",
        wert: "glueck",
        bonus: 2,
        schritte: 100,
        text: ["Der Stadtbrunnen plätschert leise.", "Ihr trinkt einen Schluck. Ihr fühlt euch glücklich."],
      },
    ],
    "6,6": [{ art: "inschrift", seite: "N", text: ["Sonnendorf", "Das Dorf der Sonne"] }],
    // Auftrags-Geber (V60), über die Stadt verteilt
    "0,5": auftragsGespraeche(
      auftrag("moos-ilse"),
      "ilse",
      {
        geben: [
          "Ihr wollt in den Keller? Nehmt meine Heiltränke mit!",
          "Bringt mir bitte Leuchtmoos mit. Es wächst im Keller, in einem Versteck ganz im Westen.",
        ],
        erinnerung: ["Habt ihr mein Leuchtmoos schon gefunden?", "Sucht im alten Keller, ganz im Westen."],
        abgabe: ["Oh, das Moos leuchtet so schön!", "Danke! Hier ist Gold und zwei starke Heiltränke."],
        dank: ["Mit dem Moos koche ich neue Tränke.", "Kommt bald wieder!"],
      },
      [{ gold: 80 }, { ep: 60 }, { gib: [{ gegenstand: "grosser-heiltrank" }, { gegenstand: "grosser-heiltrank" }] }],
      [{ gib: [{ gegenstand: "heiltrank" }, { gegenstand: "heiltrank" }] }],
    ),
    "4,9": auftragsGespraeche(
      auftrag("ring-baecker"),
      "paul",
      {
        geben: [
          "Ich bin Paul, der Bäcker. Ich habe meinen Ring im Keller verloren!",
          "Bitte bringt ihn mir zurück. Er liegt bestimmt in einer Truhe.",
        ],
        erinnerung: ["Habt ihr meinen Ring gefunden?", "Er muss im alten Keller sein, ganz im Osten."],
        abgabe: ["Mein Ring! Ich bin so froh!", "Hier ist eure Belohnung. Danke!"],
        dank: ["Ich backe euch bald einen großen Kuchen!"],
      },
      [{ gold: 80 }, { ep: 60 }],
    ),
    "14,9": auftragsGespraeche(
      auftrag("amulett-greta"),
      "greta",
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
    "2,13": auftragsGespraeche(
      auftrag("hammer-bodo"),
      "bodo",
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
    "8,10": auftragsGespraeche(
      auftrag("splitter-albrecht"),
      "albrecht",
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
    // Weitere Leute
    "8,14": [
      {
        art: "gespraech",
        npc: "Zwerg Brom",
        bild: "brom",
        text: [
          "Ich habe früher in der Mine gearbeitet.",
          "Dort gibt es Hebel. Zieht daran, dann gehen Gitter auf.",
        ],
        wenn: { nicht: { flag: WASSERKRISTALL } },
      },
      // Botengang: Brotdose & Zwergenschlüssel für den Tunnel unter dem Graukamm; Lohn gibt Bolli im Tunnel
      ...auftragNurWenn(
        auftragsGespraeche(
          auftrag("brotdose-brom"),
          "brom",
          {
            geben: [
              "Hilde schickt euch? Ihr wollt hinter den Graukamm?",
              "Dann nehmt den alten Zwergentunnel. Hier ist der Schlüssel für das Tor.",
              "Mein Vetter Bolli gräbt dort. Er hat seine Brotdose vergessen.",
              "Bringt ihr sie ihm?",
            ],
            erinnerung: ["Das Zwergentor liegt am Fuß des Graukamms, östlich vom Silberufer.", "Bolli hat bestimmt schon großen Hunger!"],
            dank: ["Bolli hat seine Brotdose? Gut so!", "Ohne Essen gräbt kein Zwerg gern."],
          },
          [],
          [{ gib: [{ gegenstand: "brotdose" }, { gegenstand: "zwergenschluessel" }] }],
        ),
        { flag: WASSERKRISTALL },
      ),
    ],
    "9,0": [
      {
        art: "gespraech",
        npc: "Kind Pia",
        bild: "pia",
        text: ["Hier ist mein Versteck! Holt ihr die Sonne zurück?", "Ich will endlich wieder draußen spielen!"],
        wenn: { nicht: { flag: SIEG } },
      },
      {
        art: "gespraech",
        npc: "Kind Pia",
        bild: "pia",
        text: ["Ihr habt den Sonnenkristall? Juhu!", "Bringt ihn schnell zu Hella ins Rathaus!"],
        wenn: SIEG_OFFEN,
      },
      {
        art: "gespraech",
        npc: "Kind Pia",
        bild: "pia",
        text: ["Die Sonne ist wieder da!", "Endlich kann ich draußen spielen. Danke!"],
        wenn: { flag: HEIM },
      },
    ],
    "15,12": [
      {
        art: "gespraech",
        npc: "Wache Ole",
        bild: "ole",
        text: ["Hier geht es in den alten Keller.", "Unten quieken Ratten. Seid vorsichtig!"],
      },
    ],
    // Arena (V83): Kampfmeisterin Runa; Ansprechen öffnet die Auswahl der Übungskämpfe
    "10,2": [
      {
        art: "gespraech",
        npc: "Kampfmeisterin Runa",
        bild: "runa",
        wand: "O",
        arena: true,
        text: ["Willkommen in der Arena! Hier übt ihr das Kämpfen.", "Hier stirbt niemand. Wer zum ersten Mal gewinnt, bekommt einen Preis."],
      },
    ],
    "11,6": [
      {
        art: "gespraech",
        npc: "Nachtwächter Jost",
        bild: "jost",
        text: [
          "Seit Morvan hier war, wird es nie richtig hell.",
          "Im Gasthaus erzählen die Leute viel. Hört gut zu!",
        ],
        wenn: { nicht: { flag: SIEG } },
      },
      {
        art: "gespraech",
        npc: "Nachtwächter Jost",
        bild: "jost",
        text: ["Ihr habt Morvan besiegt? Unglaublich!", "Bringt den Kristall zu Hella ins Rathaus. Dann wird es hell."],
        wenn: SIEG_OFFEN,
      },
      {
        art: "gespraech",
        npc: "Nachtwächter Jost",
        bild: "jost",
        text: ["Endlich ist es wieder hell in Sonnendorf.", "Jetzt habe ich nachts kaum noch Arbeit!"],
        wenn: { flag: HEIM },
      },
    ],
    // Sackgassen
    "6,0": [
      {
        art: "truhe",
        inhalt: [{ gold: [5, 15] }, { gegenstand: "heiltrank" }],
        flag: "stadt-kiste-nord",
      },
    ],
    // Stadttor im Osten (V101): führt hinaus in die Sonnenwiesen, davor die Torwache
    "23,5": [
      {
        art: "gespraech",
        npc: "Torwache Kai",
        bild: "kai",
        // steht vor dem Stadttor (V77)
        wand: "O",
        text: [
          "Hinter diesem Tor liegen die Sonnenwiesen.",
          "Dort heulen Wölfe und summen Hornissen. Auf der Straße ist es sicherer.",
          "Geht einfach durch das Tor. Viel Glück!",
        ],
        wenn: { nicht: { flag: SIEG } },
      },
      {
        art: "gespraech",
        npc: "Torwache Kai",
        bild: "kai",
        wand: "O",
        text: ["Ihr habt den Sonnenkristall! Toll gemacht!", "Bringt ihn erst zu Hella ins Rathaus."],
        wenn: SIEG_OFFEN,
      },
      {
        art: "gespraech",
        npc: "Torwache Kai",
        bild: "kai",
        wand: "O",
        text: ["Danke, ihr Helden! Draußen ist es jetzt ruhiger.", "Draußen warten neue Abenteuer auf euch."],
        wenn: { flag: HEIM },
      },
    ],
    // V96: Scherzfragen-Stein in der Gasse im Westen
    "1,11": [{ art: "raetsel", raetsel: "scherz-kamm", flag: "stadt-scherz-kamm", belohnung: [{ gold: [15, 25] }, { edelsteine: 1 }] }],
    // Alter Wegstein mit Rätsel (Gegenstand + Gold)
    "1,14": [
      {
        art: "raetsel",
        raetsel: "stadt-wegstein",
        flag: "stadt-raetsel-wegstein",
        belohnung: [{ gegenstand: "silberring" }, { gold: [20, 30] }],
      },
    ],
    // Marktplatz: Marktstände neben Brunnen und Hella
    "8,8": [{ art: "deko", objekt: "marktstand", wand: "O" }],
    "10,7": [{ art: "deko", objekt: "marktstand", wand: "O" }],

    // ── Mühlenviertel ──
    // Kräutergarten am Bach (Sackgasse)
    "17,0": [{ art: "truhe", inhalt: [{ gold: [3, 8] }, { gegenstand: "heiltrank" }], flag: "stadt-kiste-kraeuter" }],
    "19,3": [
      {
        art: "gespraech",
        npc: "Müller Matthes",
        bild: "matthes",
        wand: "N",
        text: [
          "Ich bin Matthes, der Müller. Der Bach dreht mein Mühlrad.",
          "Seid ihr müde oder verletzt? Dann macht eine Rast mit dem Zelt-Knopf.",
          "Für eine Rast braucht ihr Proviant. Den gibt es im Gasthaus.",
        ],
        wenn: { nicht: { flag: HEIM } },
      },
      {
        art: "gespraech",
        npc: "Müller Matthes",
        bild: "matthes",
        wand: "N",
        text: ["Die Sonne ist zurück! Mein Korn wird wieder golden.", "Danke, ihr Helden. Das Brot schmeckt jetzt viel besser."],
        wenn: { flag: HEIM },
      },
    ],
    "20,3": [
      {
        art: "inschrift",
        seite: "N",
        text: ["Sonnenmühle", "Das Wasser dreht das Rad. Das Rad mahlt das Korn.", "Aus dem Korn backt Paul das Brot für Sonnendorf."],
      },
    ],
    "22,1": [{ art: "deko", objekt: "busch" }],

    // ── Wochenmarkt am Bach ──
    "17,6": [
      {
        art: "gespraech",
        npc: "Igelfrau Rosa",
        bild: "rosa",
        wand: "N",
        text: [
          "Frische Äpfel! Dicke Rüben! Ich bin Rosa, die Igelfrau.",
          "Habt ihr Sachen, die ihr nicht braucht? Die kauft euch die Schmiede ab.",
          "Von dem Gold kauft ihr dann bessere Waffen.",
        ],
      },
    ],
    "16,7": [{ art: "deko", objekt: "marktstand", wand: "W" }],
    "18,8": [{ art: "deko", objekt: "marktstand", wand: "N" }],

    // ── Dorfwiese & Dorfteich ──
    "22,17": [
      {
        art: "gespraech",
        npc: "Jägerin Wilma",
        bild: "wilma",
        wand: "S",
        text: [
          "Ich bin Wilma, die Jägerin. Hier übe ich mit meinem Bogen.",
          "Mit Schleuder oder Bogen trefft ihr Feinde, die noch weiter weg sind.",
          "Schaut mal in der Schmiede nach!",
        ],
      },
    ],
    "12,16": [
      {
        art: "gespraech",
        npc: "Frosch Lorenz",
        bild: "lorenz",
        wand: "W",
        text: [
          "Quak! Ich bin Lorenz, der älteste Frosch im Teich.",
          "Pst, nicht so laut! Sonst schwimmen die Fische weg.",
          "Gleich hinter dem Teich führt eine Treppe in den Keller.",
          "Habt ihr genug Erfahrung? Dann werdet ihr in der Trainingshalle stärker.",
        ],
      },
    ],
    "14,16": [{ art: "deko", objekt: "boot" }],
    "13,18": [
      {
        art: "inschrift",
        seite: "S",
        text: ["Am Dorfteich", "Hier fing Hella als Kind den größten Fisch von Sonnendorf.", "Er war so lang wie ihr Arm!"],
      },
    ],
    // Bootshaus: Geheimtür im Norden der Ufergasse
    "15,18": [{ art: "geheim", seite: "N", finden: 1 }],
    "15,17": [{ art: "truhe", schloss: 1, inhalt: [{ gold: [15, 25] }], flag: "stadt-kiste-bootshaus" }],

    // ── Süden: Hühnerhof & Gärten ──
    "1,17": [{ art: "raetsel", raetsel: "stadt-ei", flag: "stadt-raetsel-ei", belohnung: [{ gold: [10, 20] }, { gegenstand: "heiltrank" }] }],
    "3,18": [{ art: "deko", objekt: "busch" }],
    "5,17": [{ art: "deko", objekt: "busch" }],
    "9,18": [{ art: "deko", objekt: "busch" }],
  },
};
