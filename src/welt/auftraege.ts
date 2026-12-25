import type { Auftrag, Bedingung, Effekt, Ereignis, Richtung } from "../typen";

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
  // V101/V103: Außenwelt (Sonnenwiesen) – Dinge holen oder Monster vertreiben
  {
    id: "linse-stella",
    geber: "Sternenkundlerin Stella",
    titel: "Stellas Sternenlinse",
    ziel: "Hornissen haben Stellas Linse in ihr Nest gebracht. Es ist im Wald hinter der Alten Brücke.",
    angenommen: "auftrag-linse-angenommen",
    erledigt: "auftrag-linse-erledigt",
    gegenstand: "sternenlinse",
    belohnung: "250 Gold, 180 Erfahrung, Sternenrobe",
  },
  {
    id: "haken-fritz",
    geber: "Fischer Fritz",
    titel: "Der goldene Haken",
    ziel: "Riesenkrebse haben den Angelhaken von Fritz. Sie sitzen am Fluss, weiter im Süden.",
    angenommen: "auftrag-haken-angenommen",
    erledigt: "auftrag-haken-erledigt",
    gegenstand: "angelhaken",
    belohnung: "200 Gold, 150 Erfahrung, 2 große Heiltränke, Schwimmen",
  },
  {
    id: "keiler-hanne",
    geber: "Bäuerin Hanne",
    titel: "Die wilden Keiler",
    ziel: "Zwei wilde Keiler wühlen den Rübenacker von Hanne um. Vertreibt sie!",
    angenommen: "auftrag-keiler-angenommen",
    erledigt: "auftrag-keiler-erledigt",
    beweis: "welt-keiler",
    belohnung: "200 Gold, 150 Erfahrung",
  },
  {
    id: "wolf-lene",
    geber: "Hirtin Lene",
    titel: "Wölfe auf der Weide",
    ziel: "Ein Wolfsrudel jagt die Schafe von Lene. Es wohnt in den Hügeln im Norden.",
    angenommen: "auftrag-wolf-angenommen",
    erledigt: "auftrag-wolf-erledigt",
    beweis: "welt-wolfsrudel",
    belohnung: "200 Gold, 150 Erfahrung, Zwergenhelm, Bergsteigen",
  },
  // V110: Burgpass – Wächter Udo am Burgtor (F4) schickt in die Kornfelder (C5)
  {
    id: "pass-udo",
    geber: "Wächter Udo",
    titel: "Ratten im Kornfeld",
    ziel: "Riesenratten fressen das Korn für die Burg. Sie sind im Kornfeld ganz im Westen.",
    angenommen: "auftrag-pass-angenommen",
    erledigt: "auftrag-pass-erledigt",
    beweis: "welt-kornratten",
    belohnung: "Burgpass, 150 Gold, 180 Erfahrung",
  },
  // V106: Burg Sturmwacht & Teil 2 der Sonnenwiesen – Aufträge über mehrere Gebiete
  {
    id: "krone-aurelia",
    geber: "Königin Aurelia",
    titel: "Die Krone der Königin",
    ziel: "Kobolde haben die Krone von Aurelia gestohlen. Ihre Höhle liegt in den Hügeln westlich von Sonnendorf.",
    angenommen: "auftrag-krone-angenommen",
    erledigt: "auftrag-krone-erledigt",
    gegenstand: "krone",
    belohnung: "400 Gold, 200 Erfahrung, Sonnenamulett",
  },
  {
    id: "spinne-bertram",
    geber: "Ritter Bertram",
    titel: "Die Riesenspinne",
    ziel: "Im Dämmerhain wohnt eine Riesenspinne in einer Höhle. Besiegt sie!",
    angenommen: "auftrag-spinne-angenommen",
    erledigt: "auftrag-spinne-erledigt",
    beweis: "spinnenhoehle-riesenspinne",
    belohnung: "350 Gold, 200 Erfahrung, Mithrilhemd",
  },
  {
    id: "schluessel-grimm",
    geber: "Kerkermeister Grimm",
    titel: "Grimms Schlüsselbund",
    ziel: "Ratten haben Grimms Schlüssel ins Burgverlies geschleppt. Sie liegen in einer Zelle.",
    angenommen: "auftrag-schluessel-angenommen",
    erledigt: "auftrag-schluessel-erledigt",
    gegenstand: "schluesselbund",
    belohnung: "300 Gold, 180 Erfahrung",
  },
  {
    id: "mehl-mia",
    geber: "Müllerin Mia",
    titel: "Mehl für die Burg",
    ziel: "Bringt den Mehlsack von Mia zu Koch Kuno in die Burg Sturmwacht.",
    angenommen: "auftrag-mehl-angenommen",
    erledigt: "auftrag-mehl-erledigt",
    beweis: "mehl-geliefert",
    belohnung: "250 Gold, 180 Erfahrung, 2 große Heiltränke",
  },
  {
    id: "bienen-emil",
    geber: "Imker Emil",
    titel: "Hornissen bei Emil",
    ziel: "Hornissen jagen die Bienen von Emil. Ihr Nest hängt im Wald östlich seiner Wiese.",
    angenommen: "auftrag-bienen-angenommen",
    erledigt: "auftrag-bienen-erledigt",
    beweis: "welt-hornissen-emil",
    belohnung: "250 Gold, 180 Erfahrung, 3 große Heiltränke, Waldläufer",
  },
  // T106: nach dem Ende (V93) – Hella schickt die Helden mit einem Brief nach Windhafen
  {
    id: "brief-hella",
    geber: "Bürgermeisterin Hella",
    titel: "Brief nach Windhafen",
    ziel: "Bringt Hellas Brief zu Hafenmeisterin Wiebke. Windhafen liegt im Westen am Meer.",
    angenommen: "auftrag-brief-angenommen",
    erledigt: "auftrag-brief-erledigt",
    empfaenger: "Hafenmeisterin Wiebke",
    belohnung: "300 Gold, 250 Erfahrung",
  },
  // T107: Kanal unter Windhafen
  {
    id: "kanal-wiebke",
    geber: "Hafenmeisterin Wiebke",
    titel: "Ungeziefer im Kanal",
    ziel: "Im Kanal unter Windhafen wimmelt es von Ungeziefer. Vertreibt den Rattenkönig!",
    angenommen: "auftrag-kanal-angenommen",
    erledigt: "auftrag-kanal-erledigt",
    beweis: "kanal-rattenkoenig",
    belohnung: "600 Gold, 350 Erfahrung, Zwergenarmbrust",
  },
];

export function auftrag(id: string): Auftrag {
  const a = AUFTRAEGE.find((x) => x.id === id);
  if (!a) throw new Error(`Auftrag fehlt: ${id}`);
  return a;
}

/** Texte der vier Gesprächs-Zustände eines Auftrags */
export type AuftragsTexte = { geben: string[]; erinnerung: string[]; abgabe: string[]; dank: string[] };
/** V135: Botengang – der Geber hat kein Abgabe-Gespräch (das führt der Empfänger, `botengangAbgabe`) */
export type BotengangTexte = Omit<AuftragsTexte, "abgabe">;

/** V78: Auftrag-Geben endet immer mit einer Frage – fehlt sie im Text, kommt „Könnt ihr mir helfen?“ dazu */
function mitFrage(text: string[]): string[] {
  return text.at(-1)?.trimEnd().endsWith("?") ? text : [...text, "Könnt ihr mir helfen?"];
}

/** V103: Auftrag geschafft = Gegenstand dabei bzw. Beweis-Flag gesetzt (Monster vertrieben) */
export function auftragGeschafft(a: Auftrag): Bedingung {
  // V135: Botengang mit Empfänger – geschafft heißt abgegeben
  if (a.empfaenger) return { flag: a.erledigt };
  if (a.gegenstand) return { hat: a.gegenstand };
  if (a.beweis) return { flag: a.beweis };
  throw new Error(`Auftrag ${a.id} braucht gegenstand oder beweis`);
}

/** Auftrags-Gespräche nur, solange `wenn` gilt (T106: Hellas Brief erst nach dem Ende); `wand` = Platz der Person (V77) */
export function auftragNurWenn(liste: Ereignis[], wenn: Bedingung, wand?: Richtung): Ereignis[] {
  return liste.map((e) => {
    const bedingung: Bedingung = e.wenn ? { alle: [wenn, e.wenn] } : wenn;
    return e.art === "gespraech" && wand ? { ...e, wand, wenn: bedingung } : { ...e, wenn: bedingung };
  });
}

/**
 * Gespräche eines Auftrags-Gebers. Reihenfolge so, dass je Antippen genau ein Zustand passt,
 * auch wenn Effekte sofort wirken: Dank → Abgabe (geschafft hat Vorrang vor Annehmen) → Erinnerung → Auftrag geben.
 * `bild` = Personenbild-id (V66).
 */
export function auftragsGespraeche(
  a: Auftrag,
  bild: string,
  /** V135: Botengang (`empfaenger`) ohne `abgabe` */
  texte: BotengangTexte & Partial<Pick<AuftragsTexte, "abgabe">>,
  lohn: Effekt[],
  extraGeben: Effekt[] = [],
  /** Bild nach dem Auftrag (z. B. Königin wieder mit Krone); fehlt → `bild` */
  bildDanach: string = bild,
): Ereignis[] {
  const geschafft = auftragGeschafft(a);
  const offen = { nicht: { flag: a.erledigt } };
  const abgeben: Effekt[] = a.gegenstand ? [{ nimm: a.gegenstand }] : [];
  if (!a.empfaenger && !texte.abgabe) throw new Error(`Auftrag ${a.id} braucht einen Abgabe-Text`);
  const abgabe: Ereignis[] = a.empfaenger
    ? []
    : [
        {
          art: "gespraech",
          npc: a.geber,
          bild,
          text: texte.abgabe ?? [],
          wenn: { alle: [geschafft, offen] },
          effekte: [...abgeben, ...lohn, { setze: a.angenommen }, { setze: a.erledigt }],
        },
      ];
  return [
    { art: "gespraech", npc: a.geber, bild: bildDanach, text: texte.dank, wenn: { flag: a.erledigt } },
    ...abgabe,
    {
      art: "gespraech",
      npc: a.geber,
      bild,
      text: texte.erinnerung,
      wenn: { alle: [{ flag: a.angenommen }, { nicht: geschafft }, offen] },
    },
    {
      art: "gespraech",
      npc: a.geber,
      bild,
      text: mitFrage(texte.geben),
      wenn: { alle: [{ nicht: { flag: a.angenommen } }, { nicht: geschafft }, offen] },
      effekte: [{ setze: a.angenommen }, ...extraGeben],
      frage: true,
    },
  ];
}

/**
 * V135: Abgabe eines Botengangs beim Empfänger (ferne Stadt): einmal nach dem Annehmen, mit Lohn & Erledigt-Flag.
 * Der Brief bleibt im Rucksack (er ist zugleich Pass, V110).
 */
export function botengangAbgabe(a: Auftrag, bild: string, text: string[], lohn: Effekt[], wand?: Richtung): Ereignis {
  if (!a.empfaenger) throw new Error(`Auftrag ${a.id} hat keinen Empfänger`);
  return {
    art: "gespraech",
    npc: a.empfaenger,
    bild,
    ...(wand ? { wand } : {}),
    text,
    wenn: { alle: [{ flag: a.angenommen }, { nicht: { flag: a.erledigt } }] },
    effekte: [...lohn, { setze: a.erledigt }],
  };
}
