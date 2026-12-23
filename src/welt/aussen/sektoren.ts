/**
 * V101: Offene Sektoren der Außenwelt (16 × 16 Felder, Kennung wie auf docs/aussenwelt/welt.png).
 * Nur diese Gebiete sind begehbar; alle anderen melden „Hier geht es noch nicht weiter.“
 * `stufe` = Referenz-Heldenstufe für die Balance (V16), `ebene` = Beute-Ebene (1–3).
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
    stufe: 1,
    ebene: 1,
    begegnungen: [
      { monster: "wolf", anzahl: [2, 4] },
      { monster: "leitwolf", anzahl: [1, 2] },
      { monster: "hornisse", anzahl: [2, 4] },
    ],
  },
  {
    id: "E4",
    name: "Schafweide",
    stufe: 1,
    ebene: 1,
    begegnungen: [
      { monster: "wolf", anzahl: [2, 4] },
      { monster: "riesenratte", anzahl: [2, 4] },
    ],
  },
  {
    id: "F4",
    name: "Alte Brücke",
    stufe: 1,
    ebene: 1,
    begegnungen: [
      { monster: "hornisse", anzahl: [2, 4] },
      { monster: "leitwolf", anzahl: [1, 2] },
      { monster: "riesenkrebs", anzahl: [1, 2] },
    ],
  },
  {
    id: "D5",
    name: "Rübenhof",
    stufe: 1,
    ebene: 1,
    begegnungen: [
      { monster: "riesenratte", anzahl: [2, 4] },
      { monster: "hornisse", anzahl: [2, 4] },
      { monster: "keiler", anzahl: [1, 2] },
    ],
  },
  // V111: Sonnendorf ist ein Feld; ringsum Felder, Teich & Wäldchen
  {
    id: "E5",
    name: "Sonnenfelder",
    stufe: 1,
    ebene: 1,
    begegnungen: [
      { monster: "riesenratte", anzahl: [2, 4] },
      { monster: "wolf", anzahl: [2, 4] },
      { monster: "hornisse", anzahl: [2, 4] },
    ],
  },
  {
    id: "F5",
    name: "Silberufer",
    stufe: 1,
    ebene: 1,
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
    stufe: 1,
    ebene: 1,
    begegnungen: [
      { monster: "kobold", anzahl: [1, 2] },
      { monster: "wolf", anzahl: [2, 4] },
      { monster: "keiler", anzahl: [1, 2] },
    ],
  },
  {
    id: "D6",
    name: "Bienenwiese",
    stufe: 1,
    ebene: 1,
    begegnungen: [
      { monster: "hornisse", anzahl: [2, 4] },
      { monster: "keiler", anzahl: [1, 2] },
      { monster: "wolf", anzahl: [2, 4] },
    ],
  },
  {
    id: "E6",
    name: "Dämmerhain",
    stufe: 1,
    ebene: 1,
    begegnungen: [
      { monster: "waldspinne", anzahl: [2, 4] },
      { monster: "wolf", anzahl: [2, 4] },
      { monster: "leitwolf", anzahl: [1, 2] },
    ],
  },
  {
    id: "F6",
    name: "Mühlenufer",
    stufe: 1,
    ebene: 1,
    begegnungen: [
      { monster: "riesenkrebs", anzahl: [1, 2] },
      { monster: "hornisse", anzahl: [2, 4] },
      { monster: "wolf", anzahl: [2, 4] },
    ],
  },
];

export const SEKTOREN: Record<string, Sektor> = Object.fromEntries(sektoren.map((s) => [s.id, s]));
