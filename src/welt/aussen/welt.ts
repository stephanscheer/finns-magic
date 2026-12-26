import type { KarteDef } from "../../typen";
import { auftrag, auftragNurWenn, auftragsGespraeche, botengangAbgabe } from "../auftraege";
import { BLATTHEIM_TOR } from "../karten/blattheim";
import { TUNNEL_OST, TUNNEL_WEST } from "../karten/zwergentunnel";
import { BAUM_EINGANG } from "../karten/uralter-baum";
import { WELT_GELAENDE } from "./gelaende";

/**
 * V101: Außenwelt „Leuchtland“ – eine Karte aus Gelände (160 × 160), offen sind die Sektoren aus `SEKTOREN`.
 * Ereignisse über Weltkoordinaten "x,y". V111: Städte & Burg sind je ein Feld wie eine Treppe (`treppe` mit `ort`):
 * Sonnendorf (72,68, Sektor E5 Sonnenfelder) ↔ Stadttor Ost (Stadt 23,5); Burg Sturmwacht (88,48, F4) ↔ Burgtor (Burg 10,19).
 *
 * Sonnenwiesen rund um Sonnendorf:
 * - E5 Sonnenfelder: Sonnendorf, Felder, Teich, Wäldchen
 * - F5 Silberufer: Fischer Fritz (Angelhaken bei den Riesenkrebsen im Süden), Kiste im Uferwald,
 *   Silberquelle am Ostufer (über die Alte Brücke und den Steg über den Bärenbach)
 * - F4 Alte Brücke: Brückentroll Knorz (Rätsel, V102), Hornissennest mit Stellas Linse, Burg Sturmwacht (V106)
 * - E4 Schafweide: Hirtin Lene, Wolfsrudel in den Hügeln
 * - D4 Sternwarte: Sternenkundlerin Stella, Kiste im Wäldchen
 * - D5 Rübenhof: Bäuerin Hanne, Keiler im Acker, Scherzfragen-Stein
 *
 * Teil 2 (V106):
 * - C5 Kornfelder: Koboldhöhle (Eingang 42,79; Aurelias Krone) mit Kobold-Wache davor, Kiste am Feldrand
 * - D6 Bienenwiese: Imker Emil, Hornissennest im Wald östlich der Wiese, Kiste im Sumpf
 * - E6 Dämmerhain: Spinnenhöhle (Eingang 70,90; Riesenspinne für Ritter Bertram), Kiste im Wald
 * - F6 Mühlenufer: Müllerin Mia an der Mühle (Mehl zu Koch Kuno in die Burg)
 */
/** Kapitel „Schatten von Nox“: Hildes Aufträge nacheinander (Schattenstein → Mondlilie → Wasserkristall) */
const SCHATTEN = auftrag("schatten-wiebke");
const MONDLILIE = auftrag("mondlilie-hilde");
const KRISTALL = auftrag("kristall-hilde");
/** Kapitel „Der Waldkristall“: Elfe Fenja gibt die Blattbrosche (Pass für Blattheim) für den Krähenschwarm */
const KRAEHEN = auftrag("kraehen-fenja");
/** Ylva bringt mit der Silberflöte das Baumlied bei – erst dann öffnet sich der Uralte Baum */
const FLOETE = auftrag("floete-ylva");
/** Zwergentor West & Ost – nur mit Broms Zwergenschlüssel */
const ZWERGENTOR_ZU = "Das Zwergentor ist fest verschlossen. Ohne Schlüssel geht es nicht auf.";
const ZWERGENTOR_AUF = "Ihr steckt den Zwergenschlüssel ins Schloss. Das Tor geht knarrend auf.";

export const WELT: KarteDef = {
  id: "welt",
  name: "Leuchtland",
  satz: "stadt",
  ebene: 0,
  raster: [],
  gelaende: WELT_GELAENDE,
  ereignisse: {
    // ── E5 Sonnenfelder: Sonnendorf (V111, Gegenstück: Stadttor Ost der Stadtkarte) ──
    "72,68": [
      { art: "treppe", ort: "sonnendorf", ziel: { karte: "stadt", x: 23, y: 5, blick: "W" }, text: "Ihr geht durch das Tor nach Sonnendorf." },
      {
        art: "text",
        einmal: true,
        text: [
          "Ihr tretet aus dem Stadttor. Rings um Sonnendorf liegen die Sonnenwiesen!",
          "Die Straße nach Norden führt zur Alten Brücke.",
          "Hier draußen gibt es Wölfe und Hornissen. Auf der Straße seid ihr sicherer.",
        ],
      },
    ],
    // ── F4 Burg Sturmwacht (V106/V111) – nur mit Burgpass (V110, Wächter Udo) ──
    "88,48": [
      { art: "sperre", text: "Die Zugbrücke bleibt oben. Ohne Burgpass kommt keiner hinein!", wenn: { nicht: { hat: "burgpass" } } },
      { art: "treppe", ort: "burg", ziel: { karte: "burg", x: 10, y: 19, blick: "N" }, text: "Die Zugbrücke geht herunter. Ihr geht in die Burg." },
    ],
    // ── F5 Silberufer ──────────────────────────────────────────────
    "86,72": auftragsGespraeche(
      auftrag("haken-fritz"),
      "fritz",
      {
        geben: [
          "Ich bin Fritz, der Fischer. Mein goldener Angelhaken ist weg!",
          "Riesenkrebse haben ihn geschnappt. Sie sitzen am Ufer, weiter im Süden.",
          "Holt ihr mir den Haken zurück?",
        ],
        erinnerung: ["Die Krebse sitzen am Ufer im Süden.", "Passt auf ihre Scheren auf!"],
        abgabe: [
          "Mein goldener Haken! Jetzt beißen die Fische wieder.",
          "Hier, nehmt Gold und zwei große Heiltränke.",
          "Und ich bringe euch das Schwimmen bei! Jetzt kommt ihr über Flüsse.",
        ],
        dank: ["Heute habe ich schon drei Fische gefangen!"],
      },
      [{ gold: 200 }, { ep: 150 }, { gib: [{ gegenstand: "grosser-heiltrank" }, { gegenstand: "grosser-heiltrank" }] }, { setze: "kann-schwimmen" }],
    ),
    "86,78": [
      { art: "kampf", gruppe: [{ monster: "riesenkrebs", anzahl: 2 }], flag: "welt-krebse" },
      { art: "truhe", inhalt: [{ gegenstand: "angelhaken" }, { gold: [10, 20] }], flag: "welt-truhe-haken" },
    ],
    "80,78": [{ art: "truhe", schloss: 3, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [30, 75] }], flag: "welt-truhe-uferwald" }],
    "92,66": [
      {
        art: "brunnen",
        wert: "ausdauer",
        bonus: 2,
        schritte: 150,
        text: ["Eine klare Quelle sprudelt aus den Steinen.", "Ihr trinkt. Das Wasser ist kalt und frisch. Ihr fühlt euch stark."],
      },
    ],
    // ── F4 Alte Brücke ─────────────────────────────────────────────
    "84,60": [
      { art: "sperre", text: "Der Troll Knorz versperrt die Brücke. Sprecht ihn an!", wenn: { nicht: { flag: "welt-knorz" } } },
      {
        art: "gespraech",
        npc: "Brückentroll Knorz",
        bild: "knorz",
        text: ["Halt! Das ist meine Brücke.", "Wer hinüber will, muss mein Rätsel lösen."],
        wenn: { nicht: { flag: "welt-knorz" } },
      },
      { art: "raetsel", raetsel: "troll-bruecke", flag: "welt-knorz", belohnung: [{ gold: [10, 20] }] },
      {
        art: "gespraech",
        npc: "Brückentroll Knorz",
        bild: "knorz",
        text: ["Grrr. Ihr seid klug. Geht nur hinüber.", "Aber stampft nicht so auf meiner Brücke!"],
        wenn: { flag: "welt-knorz" },
      },
    ],
    // V110: Wächter Udo neben dem Burgtor – Auftrag für den Burgpass
    "89,48": auftragsGespraeche(
      auftrag("pass-udo"),
      "udo",
      {
        geben: [
          "Halt! Ich bin Udo und bewache die Burg.",
          "Hinein darf nur, wer einen Burgpass hat.",
          "Riesenratten fressen unser Korn. Sie sind im Kornfeld ganz im Westen.",
          "Wer sie fortjagt, bekommt von mir einen Pass.",
        ],
        erinnerung: ["Die Ratten sind im Kornfeld ganz im Westen.", "Geht am Rübenhof vorbei immer nach Westen."],
        abgabe: ["Die Ratten sind weg? Prima!", "Hier ist euer Burgpass. Willkommen in der Burg!"],
        dank: ["Mit eurem Pass dürft ihr immer in die Burg."],
      },
      [{ gold: 150 }, { ep: 180 }, { gib: [{ gegenstand: "burgpass" }] }],
    ),
    "91,52": [
      { art: "kampf", gruppe: [{ monster: "hornisse", anzahl: 3 }], flag: "welt-hornissennest" },
      { art: "truhe", inhalt: [{ gegenstand: "sternenlinse" }, { edelsteine: 1 }], flag: "welt-truhe-nest" },
    ],
    // ── E4 Schafweide ──────────────────────────────────────────────
    "70,61": auftragsGespraeche(
      auftrag("wolf-lene"),
      "lene",
      {
        geben: [
          "Ich bin Lene und hüte die Schafe.",
          "Ein Wolfsrudel jagt sie jede Nacht. Es wohnt in den Hügeln im Norden.",
          "Könnt ihr die Wölfe vertreiben?",
        ],
        erinnerung: ["Die Wölfe wohnen in den Hügeln im Norden.", "Ihr Anführer ist ein großer, dunkler Wolf."],
        abgabe: [
          "Die Wölfe sind weg? Meine Schafe sind gerettet!",
          "Nehmt Gold und diesen festen Helm.",
          "Ich zeige euch auch, wie man klettert. So kommt ihr auf die Berge!",
        ],
        dank: ["Meine Schafe grasen wieder ganz ruhig."],
      },
      [{ gold: 200 }, { ep: 150 }, { gib: [{ gegenstand: "zwergenhelm" }] }, { setze: "kann-klettern" }],
    ),
    "73,50": [
      {
        art: "kampf",
        gruppe: [
          { monster: "leitwolf", anzahl: 1 },
          { monster: "wolf", anzahl: 2 },
        ],
        flag: "welt-wolfsrudel",
      },
    ],
    // ── D4 Sternwarte ──────────────────────────────────────────────
    "52,52": auftragsGespraeche(
      auftrag("linse-stella"),
      "stella",
      {
        geben: [
          "Willkommen an der Sternwarte! Ich bin Stella.",
          "Hornissen haben die Linse meines Fernrohrs gestohlen. Sie glitzert so schön.",
          "Ihr Nest ist im Wald hinter der Alten Brücke. Holt ihr die Linse?",
        ],
        erinnerung: ["Das Nest ist im Wald hinter der Alten Brücke.", "Der Troll dort will ein Rätsel lösen lassen."],
        abgabe: ["Meine Sternenlinse! Heute Nacht schaue ich wieder zu den Sternen.", "Nehmt diese Sternenrobe als Dank."],
        dank: ["Gestern habe ich eine Sternschnuppe gesehen!"],
      },
      [{ gold: 250 }, { ep: 180 }, { gib: [{ gegenstand: "sternenrobe" }] }],
    ),
    "56,55": [{ art: "truhe", schloss: 4, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { edelsteine: 1 }], flag: "welt-truhe-sternwald" }],
    // ── D5 Rübenhof ────────────────────────────────────────────────
    "52,67": auftragsGespraeche(
      auftrag("keiler-hanne"),
      "hanne",
      {
        geben: [
          "Ich bin Hanne vom Rübenhof.",
          "Zwei wilde Keiler wühlen meinen ganzen Acker um!",
          "Könnt ihr sie vertreiben?",
        ],
        erinnerung: ["Die Keiler wühlen im Rübenacker.", "Sie sind stark. Seid vorsichtig!"],
        abgabe: ["Die Keiler sind weg! Meine Rüben sind gerettet.", "Hier ist eure Belohnung. Danke!"],
        dank: ["Bald gibt es Rübensuppe für das ganze Dorf!"],
      },
      [{ gold: 200 }, { ep: 150 }],
    ),
    "55,71": [{ art: "kampf", gruppe: [{ monster: "keiler", anzahl: 2 }], flag: "welt-keiler" }],
    "58,75": [{ art: "raetsel", raetsel: "scherz-handtuch", flag: "welt-scherz-handtuch", belohnung: [{ gold: [15, 25] }, { edelsteine: 1 }] }],
    // ── C5 Kornfelder ──────────────────────────────────────────────
    "42,78": [
      { art: "kampf", gruppe: [{ monster: "kobold", anzahl: 1 }, { monster: "riesenratte", anzahl: 3 }], flag: "welt-kobold-wache" },
      {
        art: "text",
        einmal: true,
        text: ["Im Hügel vor euch ist ein dunkles Loch. Das ist die Koboldhöhle!", "Geht weiter, um hineinzuklettern."],
      },
    ],
    "42,79": [{ art: "treppe", ziel: { karte: "koboldhoehle", x: 0, y: 1, blick: "S" }, text: "Ihr klettert in die Koboldhöhle." }],
    // V110: Riesenratten im Kornfeld (Auftrag von Wächter Udo)
    "38,72": [{ art: "kampf", gruppe: [{ monster: "riesenratte", anzahl: 5 }], flag: "welt-kornratten" }],
    "44,74": [{ art: "truhe", schloss: 2, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [45, 90] }], flag: "welt-truhe-feldrand" }],
    // V108: Trolllöcher in den Hügeln (C5, E4, F6)
    "34,65": [{ art: "treppe", ziel: { karte: "trollloch-korn", x: 1, y: 0, blick: "O" }, text: "Ihr klettert in ein Trollloch." }],
    "75,48": [{ art: "treppe", ziel: { karte: "trollloch-weide", x: 1, y: 0, blick: "O" }, text: "Ihr klettert in ein Trollloch." }],
    "80,90": [{ art: "treppe", ziel: { karte: "trollloch-muehle", x: 1, y: 0, blick: "O" }, text: "Ihr klettert in ein Trollloch." }],
    // ── D6 Bienenwiese ─────────────────────────────────────────────
    "50,86": auftragsGespraeche(
      auftrag("bienen-emil"),
      "emil",
      {
        geben: [
          "Ich bin Emil, der Imker. Meine Bienen machen den besten Honig im ganzen Land.",
          "Aber große Hornissen jagen sie! Ihr Nest hängt im Wald, gleich östlich.",
          "Könnt ihr die Hornissen vertreiben?",
        ],
        erinnerung: ["Das Nest hängt im Wald östlich meiner Wiese.", "Hornissen sind giftig. Nehmt Gegengift mit!"],
        abgabe: [
          "Die Hornissen sind weg! Meine Bienen summen wieder fröhlich.",
          "Nehmt drei große Heiltränke. Sie schmecken nach Honig!",
          "Meine Bienen kennen jeden Weg im dichten Wald. Jetzt kennt ihr ihn auch!",
        ],
        dank: ["Probiert meinen Honig! Er ist süß wie die Sonne."],
      },
      [
        { gold: 250 },
        { ep: 180 },
        { gib: [{ gegenstand: "grosser-heiltrank" }, { gegenstand: "grosser-heiltrank" }, { gegenstand: "grosser-heiltrank" }] },
        { setze: "kann-waldlaufen" },
      ],
    ),
    "55,84": [
      { art: "kampf", gruppe: [{ monster: "hornisse", anzahl: 4 }], flag: "welt-hornissen-emil" },
      { art: "truhe", inhalt: [{ gold: [15, 30] }, { gegenstand: "gegengift" }], flag: "welt-truhe-hornissen" },
    ],
    "58,92": [{ art: "truhe", schloss: 5, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { edelsteine: 1 }], flag: "welt-truhe-sumpf" }],
    // ── E6 Dämmerhain ──────────────────────────────────────────────
    "70,89": [
      {
        art: "text",
        einmal: true,
        text: ["Zwischen den Bäumen hängen dicke Spinnennetze.", "Vor euch liegt eine Höhle. Dort wohnt die Riesenspinne!"],
      },
    ],
    "70,90": [{ art: "treppe", ziel: { karte: "spinnenhoehle", x: 1, y: 0, blick: "O" }, text: "Ihr klettert in die Spinnenhöhle." }],
    // V148: Urwald mit der alten Eiche – nur für Waldläufer (Imker Emil)
    "67,83": [
      { art: "text", einmal: true, text: ["Mitten im Urwald steht eine riesige alte Eiche.", "Zwischen den Wurzeln liegt eine Truhe!"] },
      { art: "truhe", inhalt: [{ tabelle: "truhe-land", anzahl: 2 }, { edelsteine: 2 }], flag: "welt-truhe-urwald" },
    ],
    "75,84": [{ art: "truhe", schloss: 6, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [60, 105] }], flag: "welt-truhe-daemmerhain" }],
    // ── F6 Mühlenufer ──────────────────────────────────────────────
    // V148: Flussinsel – nur schwimmend (Fischer Fritz); Adlerhorst – nur kletternd (Hirtin Lene)
    "89,81": [
      { art: "text", einmal: true, text: ["Eine kleine Insel mitten im Fluss!", "Hier war noch niemand."] },
      { art: "truhe", inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [80, 140] }, { edelsteine: 1 }], flag: "welt-truhe-flussinsel" },
    ],
    "93,84": [
      { art: "text", einmal: true, text: ["Ganz oben auf dem Berg liegt ein altes Adlernest.", "Darin glänzt etwas!"] },
      { art: "truhe", inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [100, 160] }, { edelsteine: 2 }], flag: "welt-truhe-adlerhorst" },
    ],
    "86,87": auftragsGespraeche(
      auftrag("mehl-mia"),
      "mia",
      {
        geben: [
          "Ich bin Mia, die Müllerin. Mein Mühlrad mahlt das feinste Mehl.",
          "Koch Kuno in der Burg Sturmwacht braucht dringend Mehl.",
          "Bringt ihr ihm diesen Sack?",
        ],
        erinnerung: ["Die Burg liegt im Norden, hinter der Alten Brücke.", "Ohne Burgpass kommt ihr nicht hinein. Fragt Wächter Udo am Tor."],
        abgabe: ["Kuno hat das Mehl? Wunderbar!", "Hier ist eure Belohnung. Danke für den langen Weg!"],
        dank: ["Mein Mühlrad dreht sich und dreht sich."],
      },
      [{ gold: 250 }, { ep: 180 }, { gib: [{ gegenstand: "grosser-heiltrank" }, { gegenstand: "grosser-heiltrank" }] }],
      [{ gib: [{ gegenstand: "mehlsack" }] }],
    ),
    // ── C6 Westküste & B6 Windhafen (T106): Weg zur zweiten Stadt, Stufe 9 ──
    "32,80": [
      {
        art: "text",
        einmal: true,
        text: ["Hier beginnt die Westküste. Die Straße führt nach Windhafen.", "Die Monster hier sind sehr stark. Bleibt auf der Straße!"],
      },
    ],
    "38,82": [{ art: "truhe", schloss: 7, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [90, 150] }], flag: "welt-truhe-westkueste" }],
    "41,93": [{ art: "truhe", schloss: 6, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { edelsteine: 2 }], flag: "welt-truhe-westwald" }],
    "29,93": [{ art: "truhe", inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gegenstand: "grosser-heiltrank" }], flag: "welt-truhe-fischerhuette" }],
    "25,88": [
      {
        art: "text",
        einmal: true,
        text: ["Vor euch liegt Windhafen am Meer!", "Möwen kreischen. Es riecht nach Salz und Fisch."],
      },
    ],
    // Stadttor Windhafen – nur mit Hellas Brief (Gegenstück: Tor Ost der Karte windhafen)
    "24,88": [
      { art: "sperre", text: "Die Wache sagt: „Ohne Pass kommt hier keiner hinein. Habt ihr einen Brief?“", wenn: { nicht: { hat: "hafenbrief" } } },
      { art: "treppe", ort: "windhafen", ziel: { karte: "windhafen", x: 23, y: 12, blick: "W" }, text: "Die Wache liest Hellas Brief. Ihr dürft nach Windhafen hinein." },
    ],

    // ══ Kapitel „Schatten von Nox“: Süden (C7 Nebelmoor, D7 Hexenturm, E7 Krähenhügel, C8 Moorbach, D8 Tempelsee) ══
    // ── D7 Hexenturm: Hexe Hilde vor ihrem Turm (Schattenstein → Nox → Mondlilie → Wasserkristall) ──
    "51,101": [
      ...auftragNurWenn(
        auftragsGespraeche(
          KRISTALL,
          "hilde",
          {
            geben: [
              "Jetzt könnt ihr in den versunkenen Tempel.",
              "Er liegt auf einer Insel im Tempelsee, südlich von hier. Ihr müsst hinüberschwimmen.",
              "Unten wacht ein Schatten von Nox. Holt ihr den Wasserkristall zurück?",
            ],
            erinnerung: ["Der Tempel liegt auf der Insel im Tempelsee.", "Der Blubbertrank hilft euch beim Atmen unter Wasser."],
            abgabe: ["Der Wasserkristall! Ihr habt es geschafft!", "Ich lege ihn in meine Kristallschale. Seht nur!"],
            dank: [
              "Der Wasserkristall leuchtet in meiner Schale.",
              "Zum Uralten Baum kommt ihr unter den Bergen hindurch.",
              "Zwerg Brom in Sonnendorf kennt den alten Zwergentunnel.",
            ],
          },
          [{ gold: 800 }, { ep: 600 }, { gib: [{ edelsteine: 3 }] }],
        ),
        { flag: MONDLILIE.erledigt },
      ),
      {
        art: "geschichte",
        flag: "nox-wasserkristall",
        wenn: { flag: KRISTALL.erledigt },
        folien: [
          {
            bild: "wasserkristall-heim",
            text: [
              "Der Kristall leuchtet tiefblau. Ein Ring aus Farben fliegt über das Moor.",
              "Die grauen Blätter werden wieder grün. Die Frösche quaken laut.",
              "Der Bach murmelt fröhlich, als hätte er lange geschlafen.",
            ],
          },
          {
            text: [
              "„Ein Kristall ist wieder frei“, sagt Hilde. „Aber Nox hat noch drei.“",
              "„Der Waldkristall steckt im Uralten Baum, weit im Osten hinter den Bergen.“",
              "„Ruht euch gut aus, ihr Helden. Bald geht die Reise weiter!“",
            ],
          },
        ],
      },
      ...auftragNurWenn(
        auftragsGespraeche(
          MONDLILIE,
          "hilde",
          {
            geben: [
              "Für den Blubbertrank brauche ich eine Mondlilie.",
              "Sie wächst im Nebelmoor, westlich von meinem Turm.",
              "Aber Vorsicht! Dort tanzen Irrlichter. Holt ihr mir die Blume?",
            ],
            erinnerung: ["Die Mondlilie wächst im Nebelmoor im Westen.", "Folgt nicht den Irrlichtern. Sie führen euch in die Irre!"],
            abgabe: [
              "Eine Mondlilie! Sie leuchtet wie der Mond.",
              "Einen Moment … blubb, blubb, fertig!",
              "Hier ist euer Blubbertrank. Damit könnt ihr unter Wasser atmen.",
            ],
            // nie zu sehen (danach spricht Hilde über den Wasserkristall)
            dank: ["Der Blubbertrank brodelt noch in meinem Kessel."],
          },
          [{ gold: 300 }, { ep: 350 }, { gib: [{ gegenstand: "blubbertrank" }] }],
        ),
        { alle: [{ flag: SCHATTEN.erledigt }, { nicht: { flag: MONDLILIE.erledigt } }] },
      ),
      botengangAbgabe(
        SCHATTEN,
        "hilde",
        ["Wiebke schickt euch? Und das ist der schwarze Stein?", "Oh je, ein Schattenstein! Kommt her, ich muss euch etwas zeigen."],
        [{ nimm: "schattenstein" }, { gold: 300 }, { ep: 300 }, { gib: [{ gegenstand: "hexenbrief" }] }],
      ),
      {
        art: "geschichte",
        flag: "nox-geschichte",
        wenn: { flag: SCHATTEN.erledigt },
        folien: [
          {
            bild: "nox-kugel",
            text: [
              "Hilde schaut lange in ihre Glaskugel. Darin wirbeln dunkle Schatten.",
              "„Morvan war nicht allein“, sagt sie leise. „Er war nur ein Diener.“",
              "„Sein Meister heißt Nox. Man nennt ihn den Schattenfürsten.“",
            ],
          },
          {
            bild: "vier-kristalle",
            text: [
              "„Früher hatte Leuchtland vier Kristalle“, erzählt Hilde.",
              "„Den Waldkristall, den Wasserkristall, den Eiskristall und den Sandkristall.“",
              "„Sie machen das Land bunt und lebendig. Sie sind sein Herz.“",
            ],
          },
          {
            bild: "graues-land",
            text: [
              "„Nox hat sie alle gestohlen und versteckt. Seitdem wird das Land langsam grau.“",
              "„Erst die Blätter, dann die Blumen, dann die Tiere.“",
              "„Wenn niemand etwas tut, ist bald alles grau und still.“",
            ],
          },
          {
            bild: "schattenfeste",
            text: [
              "„Nox wohnt in seiner Schattenfeste auf dem Feuerberg, weit im Süden im Meer.“",
              "„Ihr Tor öffnet sich nur mit allen vier Kristallen.“",
              "„Holt die Kristalle zurück! Dann kann Nox sich nicht mehr verstecken.“",
            ],
          },
          {
            text: [
              "„Der erste ist ganz nah: Der Wasserkristall liegt im versunkenen Tempel.“",
              "„Dort unten kann niemand atmen. Aber ich kann euch einen Blubbertrank brauen!“",
              "„Und nehmt meinen Brief. Damit lassen euch die Frösche nach Moorbach.“",
            ],
          },
        ],
      },
      {
        art: "gespraech",
        npc: "Hexe Hilde",
        bild: "hilde",
        text: [
          "Hallo! Ich bin Hilde, die Hexe vom Moor. Keine Angst, ich bin eine gute Hexe.",
          "Seht ihr die grauen Blätter an meinem Turm? Etwas Böses ist im Land.",
          "Und in meinem Turm sitzen Schatten! Fragt Kater Mo, er ist drinnen.",
        ],
        wenn: { nicht: { flag: SCHATTEN.angenommen } },
      },
    ],
    "52,101": [
      { art: "treppe", eingang: "hexenturm", ziel: { karte: "hexenturm", x: 3, y: 7, blick: "N" }, text: "Ihr öffnet die runde Tür des Hexenturms." },
    ],
    "52,99": [
      {
        art: "text",
        einmal: true,
        text: ["Vor euch steht ein schiefer alter Turm mitten im Moor.", "Davor wartet eine alte Frau mit einem spitzen Hut."],
      },
    ],
    // Brunos Damm über den Bach (Auftrag `damm-bruno`)
    "51,106": [{ art: "text", einmal: true, text: ["Hier hat ein Biber einen Damm über den Bach gebaut.", "Dicke Kröten sitzen darauf und quaken laut!"] }],
    "52,106": [{ art: "kampf", gruppe: [{ monster: "moorkroete", anzahl: 2 }], flag: "welt-kroeten-damm" }],
    "60,108": [{ art: "truhe", schloss: 10, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [120, 180] }], flag: "welt-truhe-hexenmoor" }],
    // ── C7 Nebelmoor ───────────────────────────────────────────────
    "39,100": [
      {
        art: "text",
        einmal: true,
        text: ["Hier beginnt das Nebelmoor. Weißer Nebel liegt über dem Wasser.", "Kleine Lichter tanzen in der Ferne. Folgt ihnen lieber nicht!"],
      },
    ],
    "35,104": [{ art: "kampf", gruppe: [{ monster: "irrlicht", anzahl: 1 }, { monster: "moorkroete", anzahl: 1 }], flag: "welt-irrlichter-lilie" }],
    "35,105": [
      { art: "text", einmal: true, text: ["Zwischen den Gräsern leuchtet eine weiße Blume.", "Daneben steht eine alte Kiste im Moos."] },
      { art: "truhe", inhalt: [{ gegenstand: "mondlilie" }, { gold: [40, 80] }], flag: "welt-truhe-mondlilie" },
    ],
    "34,102": [{ art: "kampf", gruppe: [{ monster: "irrlicht", anzahl: 2 }], flag: "welt-irrlichter-muschel" }],
    "33,102": [{ art: "truhe", inhalt: [{ gegenstand: "glitzermuschel" }, { gold: [30, 60] }], flag: "welt-truhe-muschel" }],
    "38,109": [{ art: "raetsel", raetsel: "stein-schatten", flag: "welt-raetsel-schatten", belohnung: [{ gold: [80, 120] }, { edelsteine: 1 }] }],
    "45,103": [
      {
        art: "brunnen",
        wert: "glueck",
        bonus: 2,
        schritte: 150,
        text: ["Eine klare Quelle sprudelt aus dem Hügel.", "Ihr trinkt. Ihr fühlt euch, als hättet ihr Glück."],
      },
    ],
    "47,108": [{ art: "truhe", schloss: 9, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { edelsteine: 1 }], flag: "welt-truhe-nebelmoor" }],
    // ── E7 Krähenhügel ─────────────────────────────────────────────
    "70,96": [
      {
        art: "text",
        einmal: true,
        text: ["Auf den Hügeln krächzen schwarze Krähen. Das Gras ist hier schon grau.", "Schattenwölfe streifen umher. Wer schickt sie nur?"],
      },
    ],
    "72,99": [{ art: "kampf", gruppe: [{ monster: "schattenwolf", anzahl: 2 }], flag: "welt-schattenwoelfe" }],
    "73,106": [
      {
        art: "gespraech",
        npc: "Wichtel Wim",
        bild: "wim",
        text: [
          "Psst! Ich bin Wim, ein Waldwichtel.",
          "Seit die Schatten kommen, werden meine Pilze grau.",
          "Die Hexe im Moor weiß bestimmt, was los ist. Sie wohnt im Westen.",
          "Aber zuerst ein Rätsel! Wichtel lieben Rätsel.",
        ],
        wenn: { nicht: { flag: "welt-raetsel-wim" } },
      },
      { art: "raetsel", raetsel: "stein-pilz", flag: "welt-raetsel-wim", belohnung: [{ gold: [80, 120] }, { edelsteine: 1 }] },
      {
        art: "gespraech",
        npc: "Wichtel Wim",
        bild: "wim",
        text: ["Richtig geraten! Ihr seid kluge Helden.", "Viel Glück bei der Hexe im Moor!"],
        wenn: { flag: "welt-raetsel-wim" },
      },
    ],
    "77,106": [{ art: "truhe", schloss: 10, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [120, 180] }, { edelsteine: 1 }], flag: "welt-truhe-kraehenwald" }],
    // ── C8 Moorbach: Stadt auf Stelzen, nur mit Hildes Brief (Gegenstück: Tor Nord der Karte moorbach) ──
    "40,111": [{ art: "text", einmal: true, text: ["Der Weg endet an einem langen Steg.", "Dahinter liegt Moorbach, das Dorf auf Stelzen."] }],
    "40,112": [
      { art: "sperre", text: "Ein Reiher bewacht den Steg. „Ohne Pass kommt keiner nach Moorbach!“, klappert er.", wenn: { nicht: { hat: "hexenbrief" } } },
      { art: "treppe", ort: "moorbach", ziel: { karte: "moorbach", x: 8, y: 0, blick: "S" }, text: "Der Reiher liest Hildes Brief. Ihr dürft nach Moorbach." },
    ],
    "35,116": [{ art: "truhe", schloss: 9, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gegenstand: "grosser-heiltrank" }], flag: "welt-truhe-moorbach" }],
    // ── D8 Tempelsee: versunkener Tempel auf der Insel – nur schwimmend & mit Blubbertrank ──
    "56,120": [
      {
        art: "text",
        einmal: true,
        text: ["Vor euch liegt der Tempelsee. Auf der Insel stehen alte Säulen.", "Die Frösche sagen, dort unten wohnt ein Schatten."],
      },
    ],
    "57,123": [
      { art: "sperre", text: "Der Tempel liegt tief unter Wasser. Ohne Blubbertrank könnt ihr dort nicht atmen.", wenn: { nicht: { hat: "blubbertrank" } } },
      { art: "treppe", eingang: "tempelruine", ziel: { karte: "seetempel", x: 7, y: 0, blick: "S" }, text: "Ihr trinkt einen Schluck Blubbertrank und taucht hinab." },
    ],
    "61,117": [{ art: "truhe", schloss: 11, inhalt: [{ tabelle: "truhe-land", anzahl: 2 }, { gold: [100, 160] }], flag: "welt-truhe-tempelsee" }],

    // ══ Kapitel „Der Waldkristall“: hinter dem Graukamm (G5 Graukamm, H4 Blattheim, H5 Uralter Baum, I4 Elfenwiese, I5 Flüsterwald) ══
    // ── G5 Graukamm: Zwergentunnel (Broms Schlüssel) – Kletterer kommen auch oben drüber ──
    "101,66": [
      {
        art: "text",
        einmal: true,
        text: ["Vor euch ragt der Graukamm auf. Seine Gipfel sind grau und steil.", "In den Fels ist ein großes Tor gehauen. Das ist ein Zwergentor!"],
      },
    ],
    "102,66": [
      { art: "sperre", text: ZWERGENTOR_ZU, wenn: { nicht: { hat: "zwergenschluessel" } } },
      { art: "treppe", eingang: "zwergentor", ziel: TUNNEL_WEST, text: ZWERGENTOR_AUF },
    ],
    "110,65": [
      { art: "sperre", text: ZWERGENTOR_ZU, wenn: { nicht: { hat: "zwergenschluessel" } } },
      { art: "treppe", eingang: "zwergentor", ziel: TUNNEL_OST, text: ZWERGENTOR_AUF },
    ],
    "111,65": [
      {
        art: "text",
        einmal: true,
        text: ["Ihr seid hinter dem Graukamm! Vor euch liegt ein heller Wald.", "Zwischen den Bäumen hört ihr ein leises Flüstern."],
      },
    ],
    "106,65": [
      { art: "text", einmal: true, text: ["Hoch oben am Grat steht eine alte Zwergenkiste.", "Hier oben war schon lange niemand mehr."] },
      { art: "truhe", schloss: 11, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [110, 170] }, { edelsteine: 1 }], flag: "welt-truhe-graukamm" },
    ],
    // ── H4 Blattheim: Elfe Fenja am Weg, Blattheim als ein Feld (nur mit Blattbrosche) ──
    "118,62": auftragsGespraeche(
      KRAEHEN,
      "fenja",
      {
        geben: [
          "Halt! Ich bin Fenja und bewache den Weg nach Blattheim.",
          "Schattenkrähen von Nox fallen über unsere Wiese her.",
          "Ihr Schwarm sitzt auf einem toten Baum, östlich von Blattheim.",
          "Vertreibt ihr die Krähen?",
        ],
        erinnerung: ["Der tote Baum steht auf der Elfenwiese im Osten.", "Krähen sind schnell. Haltet eure Heiltränke bereit!"],
        abgabe: [
          "Die Krähen sind fort! Ihr seid mutige Helden.",
          "Nehmt diese Blattbrosche. Damit dürft ihr nach Blattheim.",
          "Geht zu Ylva, unserer Ältesten. Sie braucht eure Hilfe.",
        ],
        dank: ["Mit der Brosche lassen euch alle Elfen herein.", "Grüßt Ylva von mir!"],
      },
      [{ gold: 400 }, { ep: 400 }, { gib: [{ gegenstand: "blattbrosche" }] }],
    ),
    "119,58": [
      {
        art: "text",
        einmal: true,
        text: ["Vor euch liegt Blattheim. Die Häuser sind in riesige Bäume gebaut.", "Laternen hängen zwischen den Ästen. Irgendwo singt jemand."],
      },
    ],
    // Stadttor Blattheim – nur mit Blattbrosche (Gegenstück: Tor Süd der Karte blattheim)
    "119,56": [
      { art: "sperre", text: "Eine Elfe ruft von oben: „Halt! Ohne Pass kommt keiner nach Blattheim!“", wenn: { nicht: { hat: "blattbrosche" } } },
      { art: "treppe", ort: "blattheim", ziel: BLATTHEIM_TOR, text: "Die Elfe sieht die Brosche und lächelt. Ihr dürft nach Blattheim." },
    ],
    "115,49": [{ art: "truhe", schloss: 11, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [110, 170] }], flag: "welt-truhe-blattwald" }],
    // ── H5 Uralter Baum: im Urwald (Waldläufer), Tür nur mit Silberflöte & Baumlied ──
    "122,66": [
      {
        art: "text",
        einmal: true,
        text: ["Hinter den Bäumen im Süden steht ein riesiger Baum.", "Er ist höher als alle anderen. Aber seine Blätter sind grau."],
      },
    ],
    "125,66": [{ art: "truhe", schloss: 10, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gegenstand: "grosser-heiltrank" }], flag: "welt-truhe-baumwald" }],
    "124,72": [
      {
        art: "text",
        einmal: true,
        text: ["Vor euch steht der Uralte Baum. Sein Stamm ist so dick wie ein Haus!", "Schwarze Ranken mit Dornen wachsen um ihn herum."],
      },
    ],
    "124,73": [
      {
        art: "sperre",
        text: "In der Rinde ist eine Tür. Sie ist fest zu. Leise hört ihr ein Lied aus dem Baum.",
        wenn: { nicht: { hat: "silberfloete" } },
      },
      { art: "sperre", text: "Ihr pfeift auf der Silberflöte. Aber der Baum kennt das Lied nicht.", wenn: { nicht: { flag: FLOETE.erledigt } } },
      { art: "treppe", eingang: "uralter-baum", ziel: BAUM_EINGANG, text: "Ihr spielt das Baumlied: tü-tü-ta! Die Wurzeln öffnen die Tür." },
    ],
    // ── I4 Elfenwiese: Krähenschwarm (Fenja), Elfenquelle, Rätselstein ──
    "129,54": [
      {
        art: "text",
        einmal: true,
        text: ["Hier beginnt die Elfenwiese. Bunte Blumen wachsen im hohen Gras.", "Weiter hinten steht ein toter grauer Baum voller schwarzer Vögel."],
      },
    ],
    "134,52": [
      { art: "text", einmal: true, text: ["Auf dem toten Baum krächzt ein ganzer Schwarm Schattenkrähen!"] },
      { art: "kampf", gruppe: [{ monster: "schattenkraehe", anzahl: 2 }], flag: "welt-kraehenschwarm" },
    ],
    "129,53": [
      {
        art: "brunnen",
        wert: "treffer",
        bonus: 2,
        schritte: 150,
        text: ["Eine kleine Quelle glitzert zwischen den Blumen.", "Ihr trinkt. Eure Augen werden scharf wie die einer Elfe."],
      },
    ],
    "130,56": [{ art: "raetsel", raetsel: "stein-regen", flag: "welt-raetsel-regen", belohnung: [{ gold: [90, 140] }, { edelsteine: 1 }] }],
    "140,49": [{ art: "truhe", schloss: 11, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { gold: [100, 160] }], flag: "welt-truhe-elfenwiese" }],
    "139,55": [{ art: "truhe", schloss: 12, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { edelsteine: 2 }], flag: "welt-truhe-wiesenwald" }],
    // ── I5 Flüsterwald (ganz Urwald – nur für Waldläufer): Elster Ella, Hirsch Hubert, Käfernest, Feenquelle ──
    "130,68": [
      {
        art: "text",
        einmal: true,
        text: ["Im Flüsterwald ist es ganz still. Nur die Blätter flüstern im Wind.", "Hier wohnen viele Tiere. Manche können sogar sprechen!"],
      },
    ],
    "129,69": [
      {
        art: "brunnen",
        wert: "tempo",
        bonus: 2,
        schritte: 150,
        text: ["Im Moos sprudelt eine Quelle. Darüber tanzen kleine Lichter.", "Ihr trinkt. Eure Beine fühlen sich leicht an wie Federn."],
      },
    ],
    // Elster Ella am Fluss: Rätsel, danach liegt die Silberflöte in ihrem Nest
    "135,65": [
      {
        art: "gespraech",
        npc: "Elster Ella",
        bild: "ella",
        text: [
          "Hallo! Ich bin Ella, die Elster. Ich sammle alles, was glänzt!",
          "Die Silberflöte? Die glänzt so schön. Ich habe sie nur ausgeliehen!",
          "Löst mein Rätsel, dann bekommt ihr sie.",
        ],
        wenn: { nicht: { flag: "welt-raetsel-ella" } },
      },
      { art: "raetsel", raetsel: "elster-mond", flag: "welt-raetsel-ella", belohnung: [{ gold: [40, 80] }] },
      {
        art: "gespraech",
        npc: "Elster Ella",
        bild: "ella",
        text: ["Schlau seid ihr! Na gut, ihr bekommt die Flöte.", "Sie liegt oben in meinem Nest. Grüßt Ylva von mir!"],
        wenn: { flag: "welt-raetsel-ella" },
      },
    ],
    "136,64": [
      {
        art: "truhe",
        inhalt: [{ gegenstand: "silberfloete" }, { gold: [60, 100] }, { edelsteine: 1 }],
        flag: "welt-truhe-ellanest",
        wenn: { flag: "welt-raetsel-ella" },
      },
    ],
    // Hirsch Hubert auf der Lichtung: Rätsel und ein Tipp für den Baum
    "132,73": [
      {
        art: "gespraech",
        npc: "Hirsch Hubert",
        bild: "hubert",
        text: [
          "Ich bin Hubert, der Hirsch. Ich wohne schon lange in diesem Wald.",
          "Nox hat den Uralten Baum krank gemacht. Das spüren alle Tiere.",
          "Wer klug ist, darf mein Rätsel raten.",
        ],
        wenn: { nicht: { flag: "welt-raetsel-hubert" } },
      },
      { art: "raetsel", raetsel: "hirsch-uhr", flag: "welt-raetsel-hubert", belohnung: [{ gold: [90, 140] }, { edelsteine: 2 }] },
      {
        art: "gespraech",
        npc: "Hirsch Hubert",
        bild: "hubert",
        text: ["Richtig geraten! Ihr seid kluge Helden.", "Ein Tipp: Oben im Baum wachsen giftige Dornen. Nehmt Gegengift mit!"],
        wenn: { flag: "welt-raetsel-hubert" },
      },
    ],
    // Borkenkäfer-Nest mit dem Nussbeutel von Flitz (Auftrag `nuesse-flitz`)
    "140,74": [
      { art: "text", einmal: true, text: ["Überall liegen Nussschalen. Das ist ein Käfernest!"] },
      { art: "kampf", gruppe: [{ monster: "borkenkaefer", anzahl: 2 }], flag: "welt-borkenkaefer-nest" },
    ],
    "140,75": [{ art: "truhe", inhalt: [{ gegenstand: "nussbeutel" }, { gold: [50, 90] }], flag: "welt-truhe-nuesse" }],
    "142,71": [{ art: "truhe", schloss: 12, inhalt: [{ tabelle: "truhe-land", anzahl: 2 }, { gold: [120, 180] }], flag: "welt-truhe-fluesterwald" }],
  },
};
