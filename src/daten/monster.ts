import type { MonsterDef } from "../typen";

/**
 * Monster-Liste (ids laut docs/architektur.md). Werte für Schwierigkeit „normal“;
 * LP & Schaden werden im Kampf mit den Faktoren aus src/regeln/schwierigkeit.ts verrechnet.
 * Varianten nutzen das Grundbild mit `toenung`. Justiert per `npm run balance` (V16).
 */
export const MONSTER: Record<string, MonsterDef> = {
  riesenratte: {
    id: "riesenratte", name: "Riesenratte", bild: "ratte",
    lp: 16, ruestung: 1, angriff: { schaden: [2, 6], treffer: 3 }, tempo: 13, ep: 8, beute: "e1", tod: "blut",
  },
  pestratte: {
    id: "pestratte", name: "Pestratte", bild: "ratte", toenung: "#6f8f2f",
    lp: 16, ruestung: 1, angriff: { schaden: [2, 7], treffer: 4, zustand: "gift" }, tempo: 13, ep: 12, beute: "e1", tod: "blut",
  },
  schleim: {
    id: "schleim", name: "Schleim", bild: "schleim",
    lp: 26, ruestung: 0, angriff: { schaden: [3, 8], treffer: 3 }, tempo: 6, ep: 10, beute: "e1", tod: "schleim",
  },
  saeureschleim: {
    id: "saeureschleim", name: "Säureschleim", bild: "schleim", toenung: "#b5d40f",
    lp: 31, ruestung: 1, angriff: { schaden: [4, 10], treffer: 4 }, tempo: 7, ep: 18, beute: "e1", tod: "schleim",
  },
  kobold: {
    id: "kobold", name: "Kobold", bild: "kobold",
    lp: 23, ruestung: 3, angriff: { schaden: [3, 9], treffer: 6 }, tempo: 11, ep: 25, beute: "e2", tod: "blut",
  },
  koboldschuetze: {
    id: "koboldschuetze", name: "Koboldschütze", bild: "kobold", toenung: "#9a6a2e",
    lp: 11, ruestung: 2, angriff: { schaden: [2, 5], treffer: 6, fern: true }, tempo: 12, ep: 28, beute: "e2", tod: "blut",
  },
  hoehlenspinne: {
    id: "hoehlenspinne", name: "Höhlenspinne", bild: "spinne",
    lp: 22, ruestung: 3, angriff: { schaden: [3, 7], treffer: 6, zustand: "gift" }, tempo: 14, ep: 35, beute: "e2", tod: "blut",
  },
  schattenspinne: {
    id: "schattenspinne", name: "Schattenspinne", bild: "spinne", toenung: "#3b2f66",
    lp: 20, ruestung: 4, angriff: { schaden: [2, 7], treffer: 7, zustand: "schlaf" }, tempo: 14, ep: 50, beute: "e2", tod: "blut",
  },
  steingolem: {
    id: "steingolem", name: "Steingolem", bild: "golem", toenung: "#7c7366",
    lp: 40, ruestung: 7, angriff: { schaden: [5, 9], treffer: 9 }, tempo: 6, ep: 90, beute: "e3", tod: "stein",
  },
  kristallgolem: {
    id: "kristallgolem", name: "Kristallgolem", bild: "golem",
    lp: 44, ruestung: 9, angriff: { schaden: [5, 12], treffer: 10 }, tempo: 7, ep: 120, beute: "e3", tod: "kristall",
  },
  skelettkrieger: {
    id: "skelettkrieger", name: "Skelettkrieger", bild: "skelett",
    lp: 32, ruestung: 6, angriff: { schaden: [4, 11], treffer: 9 }, tempo: 11, ep: 80, beute: "e3", tod: "knochen", untot: true,
  },
  skelettschuetze: {
    id: "skelettschuetze", name: "Skelettschütze", bild: "skelett", toenung: "#9c8350",
    lp: 14, ruestung: 5, angriff: { schaden: [2, 6], treffer: 9, fern: true }, tempo: 12, ep: 85, beute: "e3", tod: "knochen", untot: true,
  },
  // V101: Außenwelt (Sonnenwiesen)
  wolf: {
    id: "wolf", name: "Wolf", bild: "wolf",
    lp: 16, ruestung: 1, angriff: { schaden: [2, 6], treffer: 4 }, tempo: 14, ep: 12, beute: "wiese", tod: "blut",
  },
  leitwolf: {
    id: "leitwolf", name: "Leitwolf", bild: "wolf", toenung: "#3a3340",
    lp: 24, ruestung: 2, angriff: { schaden: [3, 7], treffer: 5 }, tempo: 14, ep: 30, beute: "wiese", tod: "blut",
  },
  keiler: {
    id: "keiler", name: "Keiler", bild: "keiler",
    lp: 30, ruestung: 2, angriff: { schaden: [3, 8], treffer: 4 }, tempo: 9, ep: 25, beute: "wiese", tod: "blut",
  },
  hornisse: {
    id: "hornisse", name: "Riesenhornisse", bild: "hornisse",
    lp: 14, ruestung: 1, angriff: { schaden: [2, 5], treffer: 6, zustand: "gift" }, tempo: 16, ep: 12, beute: "wiese", tod: "schleim",
  },
  riesenkrebs: {
    id: "riesenkrebs", name: "Riesenkrebs", bild: "krebs",
    lp: 24, ruestung: 5, angriff: { schaden: [2, 7], treffer: 4 }, tempo: 6, ep: 22, beute: "wiese", tod: "stein",
  },
  // V106: Höhlen & Dämmerhain
  waldspinne: {
    id: "waldspinne", name: "Waldspinne", bild: "spinne", toenung: "#4f6b2e",
    lp: 15, ruestung: 1, angriff: { schaden: [2, 5], treffer: 5, zustand: "gift" }, tempo: 14, ep: 15, beute: "wiese", tod: "blut",
  },
  riesenspinne: {
    id: "riesenspinne", name: "Riesenspinne", bild: "spinne", toenung: "#6b2f3a",
    lp: 48, ruestung: 3, angriff: { schaden: [3, 8], treffer: 6, zustand: "gift" }, tempo: 12, ep: 90, beute: "e2", tod: "blut",
  },
  koboldhaeuptling: {
    id: "koboldhaeuptling", name: "Koboldhäuptling", bild: "kobold", toenung: "#c9a227",
    lp: 40, ruestung: 4, angriff: { schaden: [3, 8], treffer: 6 }, tempo: 11, ep: 70, beute: "e2", tod: "blut",
  },
  // V108: Trolllöcher
  troll: {
    id: "troll", name: "Troll", bild: "troll",
    lp: 56, ruestung: 3, angriff: { schaden: [4, 9], treffer: 6 }, tempo: 8, ep: 90, beute: "e2", tod: "blut",
  },
  morvan: {
    id: "morvan", name: "Morvan", bild: "morvan",
    lp: 114, ruestung: 8, angriff: { schaden: [4, 10], treffer: 11, fern: true }, tempo: 15, ep: 600, beute: "endgegner", tod: "rauch",
    endgegner: true,
  },
};

/** Grammatik für Kampf-Meldungen: m/w/s, „name“ = Eigenname ohne Artikel */
export const MONSTER_GENUS: Record<string, "m" | "w" | "s" | "name"> = {
  riesenratte: "w", pestratte: "w", schleim: "m", saeureschleim: "m", kobold: "m", koboldschuetze: "m",
  hoehlenspinne: "w", schattenspinne: "w", steingolem: "m", kristallgolem: "m", skelettkrieger: "m",
  skelettschuetze: "m", morvan: "name", wolf: "m", leitwolf: "m", keiler: "m", hornisse: "w", riesenkrebs: "m",
  waldspinne: "w", riesenspinne: "w", koboldhaeuptling: "m", troll: "m",
};

/** Schlaf-Zauber wirkt nicht auf diese Monster (Untote, Golems, Endgegner). */
export function schlafFest(m: MonsterDef): boolean {
  return !!m.untot || !!m.endgegner || m.bild === "golem";
}
