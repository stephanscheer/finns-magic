import type { KarteDef } from "../../typen";
import { auftrag, auftragsGespraeche } from "../auftraege";
import { WELT_GELAENDE } from "./gelaende";

/**
 * V101: Außenwelt „Leuchtland“ – eine Karte aus Gelände (160 × 160), offen sind die Sektoren aus `SEKTOREN`.
 * Sonnendorf = Sektor E5; das Stadttor Ost (Stadt 15,4) führt auf (80,68). Ereignisse über Weltkoordinaten "x,y".
 *
 * Sonnenwiesen rund um Sonnendorf:
 * - F5 Silberufer: Ankunft vor dem Tor, Fischer Fritz (Angelhaken bei den Riesenkrebsen im Süden), Kiste im Uferwald,
 *   Silberquelle am Ostufer (über die Alte Brücke und den Steg über den Bärenbach)
 * - F4 Alte Brücke: Brückentroll Knorz (Rätsel, V102), Hornissennest mit Stellas Linse, Burgtor (noch zu)
 * - E4 Schafweide: Hirtin Lene, Wolfsrudel in den Hügeln
 * - D4 Sternwarte: Sternenkundlerin Stella, Kiste im Wäldchen
 * - D5 Rübenhof: Bäuerin Hanne, Keiler im Acker, Scherzfragen-Stein
 */
export const WELT: KarteDef = {
  id: "welt",
  name: "Leuchtland",
  satz: "stadt",
  ebene: 0,
  raster: [],
  gelaende: WELT_GELAENDE,
  tore: [
    // Stadttor Ost von Sonnendorf (Gegenstück in der Stadtkarte)
    { x: 80, y: 68, seite: "W", ziel: { karte: "stadt", x: 15, y: 4, blick: "W" } },
    // Burg Sturmwacht (Sektor F3) – kommt später
    { x: 88, y: 48, seite: "N", text: "Die Zugbrücke der Burg ist hochgezogen. Bald geht sie auf!" },
  ],
  ereignisse: {
    // ── F5 Silberufer ──────────────────────────────────────────────
    "80,68": [
      {
        art: "text",
        einmal: true,
        text: [
          "Ihr tretet durch das Stadttor. Vor euch liegen die Sonnenwiesen!",
          "Die Straße führt nach Norden zur Alten Brücke.",
          "Hier draußen gibt es Wölfe und Hornissen. Auf der Straße seid ihr sicherer.",
        ],
      },
    ],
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
        abgabe: ["Mein goldener Haken! Jetzt beißen die Fische wieder.", "Hier, nehmt Gold und zwei Heiltränke."],
        dank: ["Heute habe ich schon drei Fische gefangen!"],
      },
      [{ gold: 60 }, { ep: 50 }, { gib: [{ gegenstand: "heiltrank" }, { gegenstand: "heiltrank" }] }],
    ),
    "86,78": [
      { art: "kampf", gruppe: [{ monster: "riesenkrebs", anzahl: 2 }], flag: "welt-krebse" },
      { art: "truhe", inhalt: [{ gegenstand: "angelhaken" }, { gold: [10, 20] }], flag: "welt-truhe-haken" },
    ],
    "80,78": [{ art: "truhe", inhalt: [{ tabelle: "truhe-e1", anzahl: 1 }, { gold: [10, 25] }], flag: "welt-truhe-uferwald" }],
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
        abgabe: ["Die Wölfe sind weg? Meine Schafe sind gerettet!", "Nehmt Gold und diese warme Kappe."],
        dank: ["Meine Schafe grasen wieder ganz ruhig."],
      },
      [{ gold: 80 }, { ep: 80 }, { gib: [{ gegenstand: "lederkappe" }] }],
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
        abgabe: ["Meine Sternenlinse! Heute Nacht schaue ich wieder zu den Sternen.", "Nehmt diesen Zauberhut als Dank."],
        dank: ["Gestern habe ich eine Sternschnuppe gesehen!"],
      },
      [{ gold: 120 }, { ep: 100 }, { gib: [{ gegenstand: "zauberhut" }] }],
    ),
    "56,55": [{ art: "truhe", inhalt: [{ tabelle: "truhe-e1", anzahl: 1 }, { edelsteine: 1 }], flag: "welt-truhe-sternwald" }],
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
      [{ gold: 60 }, { ep: 60 }],
    ),
    "55,71": [{ art: "kampf", gruppe: [{ monster: "keiler", anzahl: 2 }], flag: "welt-keiler" }],
    "58,75": [{ art: "raetsel", raetsel: "scherz-handtuch", flag: "welt-scherz-handtuch", belohnung: [{ gold: [15, 25] }, { edelsteine: 1 }] }],
  },
};
