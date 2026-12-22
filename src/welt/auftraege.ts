import type { Auftrag, Effekt, Ereignis } from "../typen";

/**
 * Nebenaufträge (V60): Stadt-Personen suchen verlorene oder gestohlene Dinge aus E1–E3.
 * Zustand nur über Flags & Rucksack; Gespräche dazu baut `auftragsGespraeche` (Karte Stadt).
 */
export const AUFTRAEGE: Auftrag[] = [
  {
    id: "ring-baecker",
    geber: "Bäcker Paul",
    titel: "Pauls Ring",
    ziel: "Paul hat seinen Ring im alten Keller verloren. Er liegt in einer Truhe im Osten.",
    angenommen: "auftrag-ring-angenommen",
    erledigt: "auftrag-ring-erledigt",
    gegenstand: "ring-paul",
    belohnung: "80 Gold, 60 Erfahrung",
  },
  {
    id: "moos-ilse",
    geber: "Kräuterfrau Ilse",
    titel: "Leuchtmoos für Ilse",
    ziel: "Ilse braucht Leuchtmoos. Es wächst im alten Keller, in einem Versteck ganz im Westen.",
    angenommen: "auftrag-moos-angenommen",
    erledigt: "auftrag-moos-erledigt",
    gegenstand: "leuchtmoos",
    belohnung: "80 Gold, 60 Erfahrung, 2 große Heiltränke",
  },
  {
    id: "amulett-greta",
    geber: "Witwe Greta",
    titel: "Gretas Amulett",
    ziel: "Kobolde haben Gretas Amulett gestohlen. Es liegt in ihrem Lager in der Zwergenmine.",
    angenommen: "auftrag-amulett-angenommen",
    erledigt: "auftrag-amulett-erledigt",
    gegenstand: "amulett-greta",
    belohnung: "150 Gold, 150 Erfahrung, Goldring",
  },
  {
    id: "hammer-bodo",
    geber: "Schmied Bodo",
    titel: "Bodos Hammer",
    ziel: "Bodo hat seinen alten Hammer in der Zwergenmine vergessen. Sucht in einer Nische im Süden.",
    angenommen: "auftrag-hammer-angenommen",
    erledigt: "auftrag-hammer-erledigt",
    gegenstand: "hammer-bodo",
    belohnung: "150 Gold, 150 Erfahrung, Kriegshammer",
  },
  {
    id: "splitter-albrecht",
    geber: "Magier Albrecht",
    titel: "Ein Kristallsplitter",
    ziel: "Albrecht will einen Kristallsplitter aus der Kristallhalle. Er liegt in der Grotte im Osten.",
    angenommen: "auftrag-splitter-angenommen",
    erledigt: "auftrag-splitter-erledigt",
    gegenstand: "kristallsplitter",
    belohnung: "250 Gold, 300 Erfahrung, Sonnenamulett",
  },
];

export function auftrag(id: string): Auftrag {
  const a = AUFTRAEGE.find((x) => x.id === id);
  if (!a) throw new Error(`Auftrag fehlt: ${id}`);
  return a;
}

/** Texte der vier Gesprächs-Zustände eines Auftrags */
export type AuftragsTexte = { geben: string[]; erinnerung: string[]; abgabe: string[]; dank: string[] };

/** V78: Auftrag-Geben endet immer mit einer Frage – fehlt sie im Text, kommt „Könnt ihr mir helfen?“ dazu */
function mitFrage(text: string[]): string[] {
  return text.at(-1)?.trimEnd().endsWith("?") ? text : [...text, "Könnt ihr mir helfen?"];
}

/**
 * Gespräche eines Auftrags-Gebers. Reihenfolge so, dass je Antippen genau ein Zustand passt,
 * auch wenn Effekte sofort wirken: Dank → Abgabe (`hat` hat Vorrang vor Annehmen) → Erinnerung → Auftrag geben.
 * `bild` = Personenbild-id (V66).
 */
export function auftragsGespraeche(
  a: Auftrag,
  bild: string,
  texte: AuftragsTexte,
  lohn: Effekt[],
  extraGeben: Effekt[] = [],
): Ereignis[] {
  const ding = a.gegenstand ?? "";
  const offen = { nicht: { flag: a.erledigt } };
  return [
    { art: "gespraech", npc: a.geber, bild, text: texte.dank, wenn: { flag: a.erledigt } },
    {
      art: "gespraech",
      npc: a.geber,
      bild,
      text: texte.abgabe,
      wenn: { alle: [{ hat: ding }, offen] },
      effekte: [{ nimm: ding }, ...lohn, { setze: a.angenommen }, { setze: a.erledigt }],
    },
    {
      art: "gespraech",
      npc: a.geber,
      bild,
      text: texte.erinnerung,
      wenn: { alle: [{ flag: a.angenommen }, { nicht: { hat: ding } }, offen] },
    },
    {
      art: "gespraech",
      npc: a.geber,
      bild,
      text: mitFrage(texte.geben),
      wenn: { alle: [{ nicht: { flag: a.angenommen } }, { nicht: { hat: ding } }, offen] },
      effekte: [{ setze: a.angenommen }, ...extraGeben],
      frage: true,
    },
  ];
}
