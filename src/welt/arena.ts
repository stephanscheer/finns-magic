import type { ArenaKampf, KampfErgebnis, Pos } from "../typen";

/**
 * V83: Arena in Sonnendorf (Hof Mitte-Nord, Eingang von oben). Kampfmeisterin Runa steht an der Ostwand (10,2);
 * gekämpft wird ein Feld davor mit Blick nach Westen (3 freie Felder voraus, Runa im Rücken).
 */
export const ARENA_START: Pos = { karte: "stadt", x: 9, y: 2, blick: "W" };

/** Leiter: 1. Kampf offen, jeder weitere nach dem 1. Sieg im vorigen; Preis nur beim 1. Sieg, danach Übung (Erfahrung). */
export const ARENA_KAEMPFE: ArenaKampf[] = [
  {
    id: "ratten",
    name: "Rattenrauferei",
    gegner: "4 Riesenratten",
    gruppe: [{ monster: "riesenratte", anzahl: 4 }],
    stufe: 1,
    ebene: 1,
    preis: [{ gold: [30, 30] }],
  },
  {
    id: "schleim",
    name: "Schleimschlacht",
    gegner: "2 Säureschleime und 1 Pestratte",
    gruppe: [{ monster: "saeureschleim", anzahl: 2 }, { monster: "pestratte", anzahl: 1 }],
    stufe: 2,
    ebene: 1,
    preis: [{ gold: [50, 50] }, { gegenstand: "heiltrank" }],
  },
  {
    id: "kobolde",
    name: "Koboldbande",
    gegner: "2 Kobolde und 1 Koboldschütze",
    gruppe: [{ monster: "kobold", anzahl: 2 }, { monster: "koboldschuetze", anzahl: 1 }],
    stufe: 2,
    ebene: 2,
    preis: [{ gold: [80, 80] }, { gegenstand: "silberring" }],
  },
  {
    id: "spinnen",
    name: "Spinnennest",
    gegner: "3 Höhlenspinnen und 2 Schattenspinnen",
    gruppe: [{ monster: "hoehlenspinne", anzahl: 3 }, { monster: "schattenspinne", anzahl: 2 }],
    stufe: 3,
    ebene: 2,
    preis: [{ gold: [120, 120] }, { gegenstand: "grosser-heiltrank" }],
  },
  {
    id: "skelette",
    name: "Knochenkrieger",
    gegner: "2 Skelettkrieger und 1 Skelettschütze",
    gruppe: [{ monster: "skelettkrieger", anzahl: 2 }, { monster: "skelettschuetze", anzahl: 1 }],
    stufe: 4,
    ebene: 3,
    preis: [{ gold: [180, 180] }, { gegenstand: "runenring" }],
  },
  {
    id: "golems",
    name: "Meisterkampf",
    gegner: "Steingolem, Kristallgolem und Skelettschütze",
    gruppe: [{ monster: "steingolem", anzahl: 1 }, { monster: "kristallgolem", anzahl: 1 }, { monster: "skelettschuetze", anzahl: 1 }],
    stufe: 5,
    ebene: 3,
    preis: [{ gold: [300, 300] }, { gegenstand: "kristallamulett" }],
  },
];

/** Runa nach dem Kampf; nach dem Meisterkampf ein eigener Satz */
export const ARENA_TEXTE: Record<KampfErgebnis | "meister", string[]> = {
  sieg: ["Kampfmeisterin Runa klatscht in die Hände.", "„Gut gekämpft! Kommt bald wieder.“"],
  meister: ["Kampfmeisterin Runa verbeugt sich.", "„Ihr habt alle Kämpfe gewonnen. Ihr seid Meister der Arena!“"],
  niederlage: ["Kampfmeisterin Runa hilft euch auf.", "„Nicht schlimm! Hier stirbt niemand. Übt weiter.“"],
  flucht: ["Ihr gebt auf. Runa nickt.", "„Kommt wieder, wenn ihr bereit seid.“"],
};
