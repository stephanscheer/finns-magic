import type { KarteDef } from "../../typen";
import { auftrag, auftragsGespraeche } from "../auftraege";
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
  },
};
