/**
 * V101: Offene Sektoren der Außenwelt (16 × 16 Felder, Kennung wie auf docs/aussenwelt/welt.png).
 * Nur diese Gebiete sind begehbar; alle anderen melden „Hier geht es noch nicht weiter.“
 * `stufe` = Gebietsstufe (V125: Ziel-Heldenstufe, Monster wachsen mit), `ebene` = Beute-Ebene (1–3).
 * Zufallsbegegnungen wie im Dungeon (Rate aus der Schwierigkeit), auf Straßen halb so oft (V104).
 */
export type Sektor = {
  id: string;
  name: string;
  stufe: number;
  ebene: number;
  begegnungen: { monster: string; anzahl: [number, number] }[];
};

export const SEKTOR_GROESSE = 16;

const sektoren: Sektor[] = [
  {
    id: "D4",
    name: "Sternwarte",
    stufe: 8,
    ebene: 3,
    begegnungen: [
      { monster: "wolf", anzahl: [2, 4] },
      { monster: "leitwolf", anzahl: [1, 2] },
      { monster: "hornisse", anzahl: [2, 4] },
    ],
  },
  {
    id: "E4",
    name: "Schafweide",
    stufe: 7,
    ebene: 3,
    begegnungen: [
      { monster: "wolf", anzahl: [2, 4] },
      { monster: "riesenratte", anzahl: [4, 6] },
    ],
  },
  {
    id: "F4",
    name: "Alte Brücke",
    stufe: 8,
    ebene: 3,
    begegnungen: [
      { monster: "hornisse", anzahl: [2, 4] },
      { monster: "leitwolf", anzahl: [1, 2] },
      { monster: "riesenkrebs", anzahl: [1, 2] },
    ],
  },
  {
    id: "D5",
    name: "Rübenhof",
    stufe: 7,
    ebene: 3,
    begegnungen: [
      { monster: "riesenratte", anzahl: [4, 6] },
      { monster: "hornisse", anzahl: [2, 4] },
      { monster: "keiler", anzahl: [1, 2] },
    ],
  },
  // V111: Sonnendorf ist ein Feld; ringsum Felder, Teich & Wäldchen
  {
    id: "E5",
    name: "Sonnenfelder",
    stufe: 7,
    ebene: 3,
    begegnungen: [
      { monster: "riesenratte", anzahl: [4, 6] },
      { monster: "wolf", anzahl: [2, 4] },
      { monster: "hornisse", anzahl: [2, 4] },
    ],
  },
  {
    id: "F5",
    name: "Silberufer",
    stufe: 7,
    ebene: 3,
    begegnungen: [
      { monster: "riesenkrebs", anzahl: [1, 2] },
      { monster: "wolf", anzahl: [2, 4] },
      { monster: "hornisse", anzahl: [2, 4] },
    ],
  },
  // V106: Teil 2 der Sonnenwiesen (Burg Sturmwacht: ein Feld in F4, V111)
  {
    id: "C5",
    name: "Kornfelder",
    stufe: 8,
    ebene: 3,
    begegnungen: [
      { monster: "koboldkrieger", anzahl: [1, 2] },
      { monster: "wolf", anzahl: [2, 4] },
      { monster: "keiler", anzahl: [1, 2] },
    ],
  },
  {
    id: "D6",
    name: "Bienenwiese",
    stufe: 8,
    ebene: 3,
    begegnungen: [
      { monster: "hornisse", anzahl: [2, 4] },
      { monster: "keiler", anzahl: [1, 2] },
      { monster: "wolf", anzahl: [2, 4] },
    ],
  },
  {
    id: "E6",
    name: "Dämmerhain",
    stufe: 8,
    ebene: 3,
    begegnungen: [
      { monster: "waldspinne", anzahl: [2, 4] },
      { monster: "wolf", anzahl: [2, 4] },
      { monster: "leitwolf", anzahl: [1, 2] },
    ],
  },
  {
    id: "F6",
    name: "Mühlenufer",
    stufe: 8,
    ebene: 3,
    begegnungen: [
      { monster: "riesenkrebs", anzahl: [1, 2] },
      { monster: "hornisse", anzahl: [2, 4] },
      { monster: "wolf", anzahl: [2, 4] },
    ],
  },
  // T106: Weg nach Windhafen (Hellas Brief) – Stufe 9, gedacht nach Sonnendorf, Burg & Höhlen
  {
    id: "C6",
    name: "Westküste",
    stufe: 9,
    ebene: 3,
    begegnungen: [
      { monster: "koboldkrieger", anzahl: [1, 2] },
      { monster: "leitwolf", anzahl: [1, 2] },
      { monster: "keiler", anzahl: [1, 2] },
    ],
  },
  {
    id: "B6",
    name: "Windhafen",
    stufe: 9,
    ebene: 3,
    begegnungen: [
      { monster: "riesenkrebs", anzahl: [1, 2] },
      { monster: "keiler", anzahl: [1, 2] },
      { monster: "koboldkrieger", anzahl: [1, 2] },
    ],
  },
  // Kapitel „Schatten von Nox“: Süden hinter Dämmerhain & Bienenwiese – Hexenturm, Nebelmoor, Moorbach, Tempelsee
  {
    id: "C7",
    name: "Nebelmoor",
    stufe: 10,
    ebene: 3,
    begegnungen: [
      { monster: "irrlicht", anzahl: [1, 2] },
      { monster: "moorkroete", anzahl: [1, 2] },
      { monster: "schattenwolf", anzahl: [1, 2] },
    ],
  },
  {
    id: "D7",
    name: "Hexenturm",
    stufe: 10,
    ebene: 3,
    begegnungen: [
      { monster: "moorkroete", anzahl: [1, 2] },
      { monster: "irrlicht", anzahl: [1, 2] },
      { monster: "schattenwolf", anzahl: [1, 2] },
    ],
  },
  {
    id: "E7",
    name: "Krähenhügel",
    stufe: 10,
    ebene: 3,
    begegnungen: [
      { monster: "schattenwolf", anzahl: [1, 2] },
      { monster: "leitwolf", anzahl: [1, 2] },
    ],
  },
  {
    id: "C8",
    name: "Moorbach",
    stufe: 10,
    ebene: 3,
    begegnungen: [
      { monster: "moorkroete", anzahl: [1, 2] },
      { monster: "irrlicht", anzahl: [1, 2] },
    ],
  },
  {
    id: "D8",
    name: "Tempelsee",
    stufe: 10,
    ebene: 3,
    begegnungen: [
      { monster: "moorkroete", anzahl: [1, 2] },
      { monster: "schattenwolf", anzahl: [1, 2] },
      { monster: "irrlicht", anzahl: [1, 2] },
    ],
  },
  // Kapitel „Der Waldkristall“: hinter dem Graukamm (Zwergentunnel oder klettern) – Blattheim, Uralter Baum, Flüsterwald
  {
    id: "G5",
    name: "Graukamm",
    stufe: 11,
    ebene: 3,
    begegnungen: [
      { monster: "steinbeisser", anzahl: [1, 2] },
      { monster: "glimmerkaefer", anzahl: [1, 2] },
    ],
  },
  {
    id: "H4",
    name: "Blattheim",
    stufe: 11,
    ebene: 3,
    begegnungen: [
      { monster: "schattenkraehe", anzahl: [1, 2] },
      { monster: "wurzelwicht", anzahl: [1, 2] },
    ],
  },
  {
    id: "H5",
    name: "Uralter Baum",
    stufe: 12,
    ebene: 3,
    begegnungen: [
      { monster: "wurzelwicht", anzahl: [1, 2] },
      { monster: "dornenranke", anzahl: [1, 2] },
      { monster: "schattenkraehe", anzahl: [1, 2] },
    ],
  },
  {
    id: "I4",
    name: "Elfenwiese",
    stufe: 11,
    ebene: 3,
    begegnungen: [
      { monster: "schattenkraehe", anzahl: [1, 2] },
      { monster: "wurzelwicht", anzahl: [1, 2] },
    ],
  },
  {
    id: "I5",
    name: "Flüsterwald",
    stufe: 12,
    ebene: 3,
    begegnungen: [
      { monster: "borkenkaefer", anzahl: [1, 2] },
      { monster: "pilzling", anzahl: [1, 2] },
      { monster: "wurzelwicht", anzahl: [1, 2] },
    ],
  },
];

export const SEKTOREN: Record<string, Sektor> = Object.fromEntries(sektoren.map((s) => [s.id, s]));
