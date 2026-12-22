/**
 * V85: Karten des Turmduells im Gasthaus (eigene Karten nach Arcomage-Art, ⊥ Originaltexte/-bilder).
 * Farbe = Rohstoff, mit dem bezahlt wird: Steine 🧱 (Mauer & Steinbruch), Edelsteine 💎 (Turm & Zauber), Tiere 🐺 (Angriff & Stall).
 * `text` ≤ 4 Wörter je Zeile, für Kinder lesbar.
 */
export type Rohstoff = "steine" | "edelsteine" | "tiere";

export type KartenEffekt = {
  turm?: number;
  mauer?: number;
  /** trifft erst die Mauer, der Rest den Turm */
  schaden?: number;
  /** trifft direkt den Turm */
  turmSchaden?: number;
  gegnerMauer?: number;
  /** eigene Produktion je Zug */
  werk?: Partial<Record<Rohstoff, number>>;
  /** eigener Vorrat sofort */
  vorrat?: Partial<Record<Rohstoff, number>>;
  /** Vorrat des Gegners (negativ = verliert) */
  gegnerVorrat?: Partial<Record<Rohstoff, number>>;
};

export type Karte = { id: string; name: string; farbe: Rohstoff; kosten: number; text: string[]; effekt: KartenEffekt };

export const KARTEN: Karte[] = [
  // Steine: Mauer & Steinbruch
  { id: "ziegel", name: "Ziegelstein", farbe: "steine", kosten: 1, text: ["Mauer +3"], effekt: { mauer: 3 } },
  { id: "zaun", name: "Bretterzaun", farbe: "steine", kosten: 2, text: ["Mauer +4"], effekt: { mauer: 4 } },
  { id: "steinmauer", name: "Steinmauer", farbe: "steine", kosten: 4, text: ["Mauer +7"], effekt: { mauer: 7 } },
  { id: "burgmauer", name: "Burgmauer", farbe: "steine", kosten: 7, text: ["Mauer +11"], effekt: { mauer: 11 } },
  { id: "riesenmauer", name: "Riesenmauer", farbe: "steine", kosten: 11, text: ["Mauer +17"], effekt: { mauer: 17 } },
  { id: "steinbruch", name: "Neuer Steinbruch", farbe: "steine", kosten: 5, text: ["Steinbruch +1"], effekt: { werk: { steine: 1 } } },
  { id: "maurer", name: "Fleißiger Maurer", farbe: "steine", kosten: 3, text: ["Turm +2", "Mauer +3"], effekt: { turm: 2, mauer: 3 } },
  { id: "steinschlag", name: "Steinschlag", farbe: "steine", kosten: 5, text: ["Schaden 6"], effekt: { schaden: 6 } },
  { id: "erdbeben", name: "Erdbeben", farbe: "steine", kosten: 3, text: ["Alle Mauern −6"], effekt: { mauer: -6, gegnerMauer: -6 } },
  // Edelsteine: Turm & Zauber
  { id: "funkel", name: "Funkelstein", farbe: "edelsteine", kosten: 1, text: ["Turm +2"], effekt: { turm: 2 } },
  { id: "zauberstein", name: "Zauberstein", farbe: "edelsteine", kosten: 3, text: ["Turm +4"], effekt: { turm: 4 } },
  { id: "magierturm", name: "Magierturm", farbe: "edelsteine", kosten: 6, text: ["Turm +8"], effekt: { turm: 8 } },
  { id: "kristallturm", name: "Kristallturm", farbe: "edelsteine", kosten: 10, text: ["Turm +13"], effekt: { turm: 13 } },
  { id: "zauberschule", name: "Zauberschule", farbe: "edelsteine", kosten: 6, text: ["Magie +1"], effekt: { werk: { edelsteine: 1 } } },
  { id: "blitz", name: "Blitz", farbe: "edelsteine", kosten: 4, text: ["Gegner-Turm −5"], effekt: { turmSchaden: 5 } },
  { id: "sternschnuppe", name: "Sternschnuppe", farbe: "edelsteine", kosten: 8, text: ["Gegner-Turm −9"], effekt: { turmSchaden: 9 } },
  { id: "schatz", name: "Kleiner Schatz", farbe: "edelsteine", kosten: 2, text: ["+4 Steine", "+4 Tiere"], effekt: { vorrat: { steine: 4, tiere: 4 } } },
  // Tiere: Angriff & Stall
  { id: "ratte", name: "Freche Ratte", farbe: "tiere", kosten: 1, text: ["Schaden 3"], effekt: { schaden: 3 } },
  { id: "wolf", name: "Wolf", farbe: "tiere", kosten: 3, text: ["Schaden 5"], effekt: { schaden: 5 } },
  { id: "baer", name: "Bär", farbe: "tiere", kosten: 5, text: ["Schaden 8"], effekt: { schaden: 8 } },
  { id: "troll", name: "Troll", farbe: "tiere", kosten: 8, text: ["Schaden 12"], effekt: { schaden: 12 } },
  { id: "drache", name: "Drache", farbe: "tiere", kosten: 13, text: ["Schaden 20"], effekt: { schaden: 20 } },
  { id: "stall", name: "Großer Stall", farbe: "tiere", kosten: 5, text: ["Stall +1"], effekt: { werk: { tiere: 1 } } },
  { id: "dieb", name: "Kleiner Dieb", farbe: "tiere", kosten: 3, text: ["Gegner verliert", "4 Steine, 4 Edelsteine"], effekt: { gegnerVorrat: { steine: -4, edelsteine: -4 } } },
  { id: "eule", name: "Kluge Eule", farbe: "tiere", kosten: 2, text: ["+5 Edelsteine"], effekt: { vorrat: { edelsteine: 5 } } },
];

export const KARTE: Record<string, Karte> = Object.fromEntries(KARTEN.map((k) => [k.id, k]));
