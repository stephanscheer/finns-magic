import type { MonsterDef } from "../typen";

/**
 * Monster-Liste (ids laut docs/architektur.md). Werte für Schwierigkeit „normal“;
 * LP & Schaden werden im Kampf mit den Faktoren aus src/regeln/schwierigkeit.ts verrechnet.
 * Varianten nutzen das Grundbild mit `toenung`. Justiert per `npm run balance` (V16).
 * V126: `stufe` = höchste Gebietsstufe, für die die Werte von Hand abgestimmt sind (Haupt-Dungeon); darüber wächst
 * das Monster mit (`monsterWerte`), darunter bleibt es gleich.
 */
export const MONSTER: Record<string, MonsterDef> = {
  riesenratte: {
    id: "riesenratte", name: "Riesenratte", bild: "ratte",
    stufe: 1, lp: 13, ruestung: 1, angriff: { schaden: [2, 5], treffer: 3 }, tempo: 13, ep: 8, beute: "e1", tod: "blut",
  },
  pestratte: {
    id: "pestratte", name: "Pestratte", bild: "ratte", toenung: "#6f8f2f",
    stufe: 1, lp: 13, ruestung: 1, angriff: { schaden: [2, 6], treffer: 3, zustand: "gift" }, tempo: 13, ep: 12, beute: "e1", tod: "blut",
  },
  schleim: {
    id: "schleim", name: "Schleim", bild: "schleim",
    stufe: 1, lp: 22, ruestung: 0, angriff: { schaden: [2, 6], treffer: 3 }, tempo: 6, ep: 10, beute: "e1", tod: "schleim",
  },
  saeureschleim: {
    id: "saeureschleim", name: "Säureschleim", bild: "schleim", toenung: "#b5d40f",
    stufe: 2, lp: 31, ruestung: 1, angriff: { schaden: [4, 10], treffer: 4 }, tempo: 7, ep: 18, beute: "e1", tod: "schleim",
  },
  kobold: {
    id: "kobold", name: "Kobold", bild: "kobold",
    stufe: 2, lp: 23, ruestung: 3, angriff: { schaden: [3, 9], treffer: 6 }, tempo: 11, ep: 25, beute: "e2", tod: "blut",
  },
  koboldschuetze: {
    id: "koboldschuetze", name: "Koboldschütze", bild: "kobold", toenung: "#9a6a2e",
    stufe: 2, lp: 11, ruestung: 2, angriff: { schaden: [2, 5], treffer: 6, fern: true }, tempo: 12, ep: 28, beute: "e2", tod: "blut",
  },
  hoehlenspinne: {
    id: "hoehlenspinne", name: "Höhlenspinne", bild: "spinne",
    stufe: 2, lp: 22, ruestung: 3, angriff: { schaden: [3, 7], treffer: 6, zustand: "gift" }, tempo: 14, ep: 35, beute: "e2", tod: "blut",
  },
  schattenspinne: {
    id: "schattenspinne", name: "Schattenspinne", bild: "spinne", toenung: "#3b2f66",
    stufe: 4, lp: 20, ruestung: 4, angriff: { schaden: [2, 7], treffer: 7, zustand: "schlaf" }, tempo: 14, ep: 50, beute: "e2", tod: "blut",
  },
  steingolem: {
    id: "steingolem", name: "Steingolem", bild: "golem", toenung: "#7c7366",
    stufe: 4, lp: 40, ruestung: 7, angriff: { schaden: [5, 9], treffer: 9 }, tempo: 6, ep: 90, beute: "e3", tod: "stein",
  },
  kristallgolem: {
    id: "kristallgolem", name: "Kristallgolem", bild: "golem",
    stufe: 4, lp: 44, ruestung: 9, angriff: { schaden: [5, 12], treffer: 10 }, tempo: 7, ep: 120, beute: "e3", tod: "kristall",
  },
  skelettkrieger: {
    id: "skelettkrieger", name: "Skelettkrieger", bild: "skelett",
    stufe: 4, lp: 32, ruestung: 6, angriff: { schaden: [4, 11], treffer: 9 }, tempo: 11, ep: 80, beute: "e3", tod: "knochen", untot: true,
  },
  skelettschuetze: {
    id: "skelettschuetze", name: "Skelettschütze", bild: "skelett", toenung: "#9c8350",
    stufe: 4, lp: 14, ruestung: 5, angriff: { schaden: [2, 6], treffer: 9, fern: true }, tempo: 12, ep: 85, beute: "e3", tod: "knochen", untot: true,
  },
  // V101: Außenwelt (Sonnenwiesen)
  wolf: {
    id: "wolf", name: "Wolf", bild: "wolf",
    stufe: 1, lp: 18, ruestung: 1, angriff: { schaden: [2, 5], treffer: 4 }, tempo: 14, ep: 12, beute: "wiese", tod: "blut",
  },
  leitwolf: {
    id: "leitwolf", name: "Leitwolf", bild: "wolf", toenung: "#3a3340",
    stufe: 1, lp: 24, ruestung: 2, angriff: { schaden: [3, 7], treffer: 5 }, tempo: 14, ep: 30, beute: "wiese", tod: "blut",
  },
  keiler: {
    id: "keiler", name: "Keiler", bild: "keiler",
    stufe: 1, lp: 30, ruestung: 2, angriff: { schaden: [3, 8], treffer: 4 }, tempo: 9, ep: 25, beute: "wiese", tod: "blut",
  },
  hornisse: {
    id: "hornisse", name: "Riesenhornisse", bild: "hornisse",
    stufe: 1, lp: 11, ruestung: 1, angriff: { schaden: [2, 5], treffer: 5, zustand: "gift" }, tempo: 16, ep: 12, beute: "wiese", tod: "schleim",
  },
  riesenkrebs: {
    id: "riesenkrebs", name: "Riesenkrebs", bild: "krebs",
    stufe: 1, lp: 31, ruestung: 5, angriff: { schaden: [2, 7], treffer: 4 }, tempo: 6, ep: 22, beute: "wiese", tod: "stein",
  },
  // V106: Höhlen & Dämmerhain
  waldspinne: {
    id: "waldspinne", name: "Waldspinne", bild: "spinne", toenung: "#4f6b2e",
    stufe: 1, lp: 14, ruestung: 1, angriff: { schaden: [2, 4], treffer: 4, zustand: "gift" }, tempo: 14, ep: 15, beute: "wiese", tod: "blut",
  },
  riesenspinne: {
    id: "riesenspinne", name: "Riesenspinne", bild: "spinne", toenung: "#6b2f3a",
    stufe: 2, lp: 42, ruestung: 3, angriff: { schaden: [3, 7], treffer: 6, zustand: "gift" }, tempo: 12, ep: 90, beute: "e2", tod: "blut",
  },
  koboldkrieger: {
    id: "koboldkrieger", name: "Koboldkrieger", bild: "kobold", toenung: "#7a4a2a",
    stufe: 2, lp: 28, ruestung: 3, angriff: { schaden: [3, 9], treffer: 7 }, tempo: 11, ep: 28, beute: "e2", tod: "blut",
  },
  koboldhaeuptling: {
    id: "koboldhaeuptling", name: "Koboldhäuptling", bild: "kobold", toenung: "#c9a227",
    stufe: 2, lp: 37, ruestung: 4, angriff: { schaden: [3, 8], treffer: 6 }, tempo: 11, ep: 70, beute: "e2", tod: "blut",
  },
  // V108: Trolllöcher
  troll: {
    id: "troll", name: "Troll", bild: "troll",
    stufe: 2, lp: 66, ruestung: 3, angriff: { schaden: [5, 10], treffer: 7 }, tempo: 8, ep: 90, beute: "e2", tod: "blut",
  },
  // T107: Kanal unter Windhafen – Ungeziefer und sein König
  kanalratte: {
    id: "kanalratte", name: "Kanalratte", bild: "ratte", toenung: "#33373d",
    stufe: 1, lp: 15, ruestung: 1, angriff: { schaden: [2, 6], treffer: 4 }, tempo: 14, ep: 10, beute: "e1", tod: "blut",
  },
  kanalschleim: {
    id: "kanalschleim", name: "Kanalschleim", bild: "schleim", toenung: "#3f7f6a",
    stufe: 1, lp: 28, ruestung: 0, angriff: { schaden: [3, 7], treffer: 4, zustand: "gift" }, tempo: 6, ep: 16, beute: "e1", tod: "schleim",
  },
  riesenassel: {
    id: "riesenassel", name: "Riesenassel", bild: "assel",
    stufe: 2, lp: 30, ruestung: 6, angriff: { schaden: [3, 7], treffer: 5 }, tempo: 8, ep: 26, beute: "e2", tod: "stein",
  },
  schlammkrebs: {
    id: "schlammkrebs", name: "Schlammkrebs", bild: "krebs", toenung: "#6b5a3a",
    stufe: 1, lp: 32, ruestung: 4, angriff: { schaden: [2, 6], treffer: 4 }, tempo: 6, ep: 22, beute: "e1", tod: "stein",
  },
  rattenkoenig: {
    id: "rattenkoenig", name: "Rattenkönig", bild: "rattenkoenig",
    stufe: 2, lp: 42, ruestung: 3, angriff: { schaden: [3, 8], treffer: 6 }, tempo: 12, ep: 120, beute: "e2", tod: "blut",
  },
  // Kapitel „Schatten von Nox“ (Nebelmoor, Hexenturm, versunkener Tempel)
  irrlicht: {
    id: "irrlicht", name: "Irrlicht", bild: "irrlicht",
    stufe: 2, lp: 17, ruestung: 4, angriff: { schaden: [3, 6], treffer: 6, fern: true }, tempo: 15, ep: 30, beute: "e2", tod: "rauch",
  },
  moorkroete: {
    id: "moorkroete", name: "Moorkröte", bild: "moorkroete",
    stufe: 2, lp: 34, ruestung: 2, angriff: { schaden: [3, 7], treffer: 5, zustand: "gift" }, tempo: 7, ep: 30, beute: "e2", tod: "schleim",
  },
  schattenwolf: {
    id: "schattenwolf", name: "Schattenwolf", bild: "schattenwolf",
    stufe: 2, lp: 28, ruestung: 3, angriff: { schaden: [3, 8], treffer: 6 }, tempo: 14, ep: 32, beute: "e2", tod: "rauch",
  },
  besen: {
    id: "besen", name: "Verhexter Besen", bild: "besen",
    stufe: 2, lp: 22, ruestung: 3, angriff: { schaden: [3, 7], treffer: 7 }, tempo: 16, ep: 26, beute: "e2", tod: "rauch",
  },
  schattenbesen: {
    id: "schattenbesen", name: "Schattenbesen", bild: "besen", toenung: "#5a2a7a",
    stufe: 3, lp: 48, ruestung: 4, angriff: { schaden: [4, 9], treffer: 8 }, tempo: 14, ep: 160, beute: "e3", tod: "rauch",
  },
  muschelgolem: {
    id: "muschelgolem", name: "Muschelgolem", bild: "muschelgolem",
    stufe: 3, lp: 46, ruestung: 7, angriff: { schaden: [4, 9], treffer: 8 }, tempo: 6, ep: 70, beute: "e3", tod: "stein",
  },
  schattenaal: {
    id: "schattenaal", name: "Schattenaal", bild: "schattenaal",
    stufe: 3, lp: 24, ruestung: 3, angriff: { schaden: [3, 8], treffer: 8 }, tempo: 15, ep: 50, beute: "e3", tod: "rauch",
  },
  schattenwaechter: {
    id: "schattenwaechter", name: "Schattenwächter", bild: "schattenwaechter",
    stufe: 3, lp: 80, ruestung: 6, angriff: { schaden: [4, 10], treffer: 9 }, tempo: 12, ep: 300, beute: "e3", tod: "rauch",
  },
  // Kapitel „Der Waldkristall“ (Zwergentunnel, Flüsterwald, Uralter Baum)
  steinbeisser: {
    id: "steinbeisser", name: "Steinbeißer", bild: "steinbeisser",
    stufe: 3, lp: 34, ruestung: 6, angriff: { schaden: [3, 7], treffer: 7 }, tempo: 6, ep: 60, beute: "e3", tod: "stein",
  },
  glimmerkaefer: {
    id: "glimmerkaefer", name: "Glimmerkäfer", bild: "glimmerkaefer",
    stufe: 2, lp: 22, ruestung: 6, angriff: { schaden: [3, 7], treffer: 7 }, tempo: 11, ep: 40, beute: "e2", tod: "kristall",
  },
  schattenkraehe: {
    id: "schattenkraehe", name: "Schattenkrähe", bild: "schattenkraehe",
    stufe: 2, lp: 21, ruestung: 2, angriff: { schaden: [3, 7], treffer: 7 }, tempo: 18, ep: 30, beute: "e2", tod: "rauch",
  },
  wurzelwicht: {
    id: "wurzelwicht", name: "Wurzelwicht", bild: "wurzelwicht",
    stufe: 2, lp: 24, ruestung: 4, angriff: { schaden: [3, 7], treffer: 6 }, tempo: 9, ep: 34, beute: "e2", tod: "rauch",
  },
  borkenkaefer: {
    id: "borkenkaefer", name: "Borkenkäfer", bild: "borkenkaefer",
    stufe: 3, lp: 28, ruestung: 5, angriff: { schaden: [3, 7], treffer: 7 }, tempo: 8, ep: 55, beute: "e3", tod: "stein",
  },
  dornenranke: {
    id: "dornenranke", name: "Dornenranke", bild: "dornenranke",
    stufe: 3, lp: 29, ruestung: 3, angriff: { schaden: [3, 7], treffer: 7, zustand: "gift" }, tempo: 10, ep: 50, beute: "e3", tod: "rauch",
  },
  pilzling: {
    id: "pilzling", name: "Pilzling", bild: "pilzling",
    stufe: 2, lp: 28, ruestung: 3, angriff: { schaden: [2, 6], treffer: 6, zustand: "schlaf" }, tempo: 10, ep: 32, beute: "e2", tod: "schleim",
  },
  schattenranke: {
    id: "schattenranke", name: "Schattenranke", bild: "schattenranke",
    stufe: 3, lp: 44, ruestung: 5, angriff: { schaden: [4, 8], treffer: 8 }, tempo: 11, ep: 350, beute: "e3", tod: "rauch",
  },
  morvan: {
    id: "morvan", name: "Morvan", bild: "morvan",
    stufe: 5, lp: 114, ruestung: 8, angriff: { schaden: [4, 10], treffer: 11, fern: true }, tempo: 15, ep: 600, beute: "endgegner", tod: "rauch",
    endgegner: true,
  },
};

/** Grammatik für Kampf-Meldungen: m/w/s, „name“ = Eigenname ohne Artikel */
export const MONSTER_GENUS: Record<string, "m" | "w" | "s" | "name"> = {
  riesenratte: "w", pestratte: "w", schleim: "m", saeureschleim: "m", kobold: "m", koboldschuetze: "m",
  hoehlenspinne: "w", schattenspinne: "w", steingolem: "m", kristallgolem: "m", skelettkrieger: "m",
  skelettschuetze: "m", morvan: "name", wolf: "m", leitwolf: "m", keiler: "m", hornisse: "w", riesenkrebs: "m",
  waldspinne: "w", riesenspinne: "w", koboldkrieger: "m", koboldhaeuptling: "m", troll: "m",
  kanalratte: "w", kanalschleim: "m", riesenassel: "w", schlammkrebs: "m", rattenkoenig: "m",
  irrlicht: "s", moorkroete: "w", schattenwolf: "m", besen: "m", schattenbesen: "m", muschelgolem: "m", schattenaal: "m",
  schattenwaechter: "m",
  steinbeisser: "m", glimmerkaefer: "m", schattenkraehe: "w", wurzelwicht: "m", borkenkaefer: "m", dornenranke: "w",
  pilzling: "m", schattenranke: "w",
};

/** Schlaf-Zauber wirkt nicht auf diese Monster (Untote, Golems, Endgegner). */
export function schlafFest(m: MonsterDef): boolean {
  return !!m.untot || !!m.endgegner || m.bild === "golem";
}
