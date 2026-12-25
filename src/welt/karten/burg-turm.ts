import type { KarteDef } from "../../typen";

/**
 * V137: Mauer & Türme von Sturmwacht (Stockwerk 2, unter freiem Himmel).
 * Nordwestturm (Treppe 0,0 ↔ Turmaufgang im Palas) – Wehrgang mit Zinnen-Nischen – Wachstube über dem Palas
 * (Ausstieg aufs Palasdach mit Schornsteinen und Hornissennest) – Wehrgang – Sternturm im Nordosten
 * (Sterndeuterin Selma, Wendeltreppe 19,0 ↔ Nordostturm der Burg). Abzweige auf den Seitenmauern:
 * Taubenturm im Westen, Ausguck im Osten.
 */
export const BURG_TURM: KarteDef = {
  id: "burg-turm",
  name: "Mauer und Türme",
  satz: "burg",
  ebene: 0,
  stockwerk: 2,
  /** V137: Wehrgang mit Zinnen */
  zinnen: true,
  /** V125: Gebietsstufe wie die Burg */
  stufe: 8,
  raster: [
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
    "|. . .|#|#|.|#|#|#|. . .|#|#|.|#|#|. . .|",
    "+ + + +-+-+ +-+-+-+ + + +-+-+ +-+-+ + + +",
    "|. . .D. . . . . .D. . .D. . . . .D. . .|",
    "+ + + +-+-+-+-+-+-+-+D+-+-+-+-+-+-+ + + +",
    "|. . .|#|#|#|#|#|#|#|.|#|#|#|#|#|#|. . .|",
    "+-+D+-+-+-+-+-+-+-+-+ +-+-+-+-+-+-+D+-+-+",
    "|#|.|#|#|#|#|#|. . . . . .|#|#|#|#|.|#|#|",
    "+-+ +-+-+-+-+-+ +-+ + +-+ +-+-+-+-+ +-+-+",
    "|#|.|#|#|#|#|. .|#|. .|#|.|#|#|#|#|.|#|#|",
    "+-+ +-+-+-+-+ + +-+ + +-+ +-+-+-+-+ +-+-+",
    "|#|.|#|#|#|#|. . . . . . .|#|#|#|#|.|#|#|",
    "+-+D+-+-+-+-+-+ + +-+ + +-+-+-+-+-+D+-+-+",
    "|. . .|#|#|#|#|. .|#|. .|#|#|#|#|. . .|#|",
    "+ + + +-+-+-+-+-+ +-+ +-+-+-+-+-+ + + +-+",
    "|. . .|#|#|#|#|#|. . .|#|#|#|#|#|. . .|#|",
    "+ + + +-+-+-+-+-+-+-+-+-+-+-+-+-+ + + +-+",
    "|. . .|#|#|#|#|#|#|#|#|#|#|#|#|#|. . .|#|",
    "+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+",
  ],
  ereignisse: {
    // ── Sternturm (Nordost): Sterndeuterin Selma, Wendeltreppe hinab in den Burghof ──
    "19,0": [{ art: "treppe", ziel: { karte: "burg", x: 18, y: 1, blick: "S" }, text: "Ihr steigt die Wendeltreppe hinab in den Burghof." }],
    // je Ansprechen genau ein Hinweis – das nächste Geheimnis, das ihr noch nicht gefunden habt
    "17,0": [
      {
        art: "gespraech",
        npc: "Sterndeuterin Selma",
        bild: "selma",
        text: [
          "Willkommen im Sternturm! Ich bin Selma, die Sterndeuterin.",
          "Die Sterne flüstern: Im Burggarten gibt es eine Tür, die keiner sieht.",
          "Klopft an die Mauer neben dem Kerkerturm!",
        ],
        wenn: { nicht: { flag: "burg-truhe-zwinger" } },
      },
      {
        art: "gespraech",
        npc: "Sterndeuterin Selma",
        bild: "selma",
        text: [
          "Ich bin Selma, die Sterndeuterin. Meine Schwester Stella wohnt in der Sternwarte im Westen.",
          "Die Sterne warnen euch: Auf dem Dach des Palas summt ein großes Hornissennest.",
        ],
        wenn: { alle: [{ flag: "burg-truhe-zwinger" }, { nicht: { flag: "burg-turm-hornissen" } }] },
      },
      {
        art: "gespraech",
        npc: "Sterndeuterin Selma",
        bild: "selma",
        text: [
          "Die Sterne sagen: Tief unten im Kerker gibt es ein altes Gitter.",
          "Ein Hebel in der Wachstube zieht es hoch. Dahinter liegt ein vergessener Schatz.",
        ],
        wenn: { alle: [{ flag: "burg-truhe-zwinger" }, { flag: "burg-turm-hornissen" }, { nicht: { flag: "verlies-truhe-schatz" } }] },
      },
      {
        art: "gespraech",
        npc: "Sterndeuterin Selma",
        bild: "selma",
        text: ["Die Sterne strahlen heute für euch.", "Ihr habt alle Geheimnisse von Sturmwacht gefunden. Toll gemacht!"],
        wenn: { alle: [{ flag: "burg-truhe-zwinger" }, { flag: "burg-turm-hornissen" }, { flag: "verlies-truhe-schatz" }] },
      },
    ],
    "19,2": [{ art: "inschrift", seite: "S", text: ["Ein großes Fernrohr aus Messing.", "Damit schaut Selma in der Nacht zu den Sternen."] }],
    // ── Wehrgang Ost mit Zinnen-Nische ───────────────────────────────
    "14,0": [{ art: "text", text: ["Ihr schaut zwischen den Zinnen hindurch.", "Im Osten ragen hohe Berge auf. Ganz oben liegt Schnee."] }],
    // ── Wachstube über dem Palas, Ausstieg aufs Dach ─────────────────
    "10,0": [{ art: "inschrift", seite: "N", text: ["Das Wachbuch: Alles ruhig. Nur die Hornissen auf dem Dach sind frech."] }],
    "10,2": [{ art: "text", einmal: true, text: ["Ihr klettert hinaus auf das Dach des Palas.", "Hier oben pfeift der Wind um die Schornsteine."] }],
    "9,5": [{ art: "text", einmal: true, text: ["Es summt laut!", "Hinter dem Schornstein im Süden hängt ein riesiges Hornissennest."] }],
    "9,7": [
      { art: "kampf", gruppe: [{ monster: "hornisse", anzahl: 3 }], flag: "burg-turm-hornissen" },
      { art: "truhe", schloss: 7, inhalt: [{ tabelle: "truhe-land", anzahl: 1 }, { edelsteine: 2 }, { gold: [50, 90] }], flag: "burg-turm-truhe-nest" },
    ],
    // ── Wehrgang West mit Zinnen-Nische, Nordwestturm ────────────────
    "5,0": [{ art: "text", text: ["Ihr schaut zwischen den Zinnen hindurch.", "Im Norden liegen grüne Hügel und dunkle Wälder."] }],
    "0,0": [{ art: "treppe", ziel: { karte: "burg-palas", x: 1, y: 1, blick: "S" }, text: "Ihr steigt die Turmtreppe hinab in den Palas." }],
    // ── Taubenturm (West) ────────────────────────────────────────────
    "1,6": [{ art: "text", text: ["Im Taubenturm gurren viele Tauben.", "Durch ein Fenster seht ihr im Westen einen Fluss zwischen Hügeln."] }],
    "0,8": [{ art: "truhe", inhalt: [{ gegenstand: "grosser-heiltrank" }, { gold: [30, 50] }], flag: "burg-turm-truhe-tauben" }],
    // ── Ausguck (Ost) ────────────────────────────────────────────────
    "17,6": [
      {
        art: "text",
        text: ["Vom Ausguck seht ihr weit nach Süden.", "Die Straße führt zur Alten Brücke. Dahinter liegen Sonnendorf und die Sonnenwiesen."],
      },
    ],
    "18,8": [{ art: "inschrift", seite: "S", text: ["In den Stein geritzt: Bertram war hier.", "Darunter, ganz klein: Er hatte Angst vor der Höhe."] }],
  },
};
