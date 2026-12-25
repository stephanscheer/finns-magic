/** Beutetabellen je Ebene/Monster/Truhe. Monster verweisen per `beute`, Truhen per `{ tabelle, anzahl }`. */
export type BeuteTabelle = {
  /** höchste Seltenheit, die gewürfelt werden darf (V32) */
  maxSeltenheit: 1 | 2 | 3 | 4;
  gold: [number, number];
  /** Chance 0–1 auf einen Edelstein */
  edelstein: number;
  /** Chance 0–1 auf einen Gegenstand */
  gegenstand: number;
  /** gewichtete Grundtypen */
  eintraege: { def: string; gewicht: number }[];
  /** Chancen auf Material / Zusatz */
  material: number;
  zusatz: number;
  /** Grundtypen, die bei jedem Wurf auf diese Tabelle sicher dabei sind (z. B. Sonnenkristall) */
  immer?: string[];
};

type Eintrag = { def: string; gewicht: number };

// Seltenheit 1 – Alte Keller
const E1: Eintrag[] = [
  { def: "heiltrank", gewicht: 10 },
  { def: "gegengift", gewicht: 5 },
  { def: "zaubertrank", gewicht: 5 },
  { def: "fackel", gewicht: 3 },
  { def: "rolle-schlaf", gewicht: 1 },
  { def: "rolle-entgiften", gewicht: 1 },
  { def: "dolch", gewicht: 3 },
  { def: "kurzschwert", gewicht: 3 },
  { def: "keule", gewicht: 3 },
  { def: "streitaxt", gewicht: 2 },
  { def: "stab", gewicht: 2 },
  { def: "schleuder", gewicht: 2 },
  { def: "kurzbogen", gewicht: 2 },
  { def: "wurfdolch", gewicht: 2 },
  { def: "wurfaxt", gewicht: 2 },
  { def: "robe", gewicht: 2 },
  { def: "lederruestung", gewicht: 3 },
  { def: "holzschild", gewicht: 2 },
  { def: "lederkappe", gewicht: 3 },
  { def: "kupferring", gewicht: 2 },
  { def: "holzamulett", gewicht: 2 },
];
// Seltenheit 2 – Zwergenmine
const E2: Eintrag[] = [
  ...E1.filter((e) => !["robe", "stab", "dolch", "keule"].includes(e.def)),
  { def: "grosser-heiltrank", gewicht: 3 },
  // E2 ist dunkel (V63): Fackeln öfter
  { def: "fackel", gewicht: 3 },
  { def: "zwergenhelm", gewicht: 2 },
  { def: "rolle-schutzschild", gewicht: 1 },
  { def: "rolle-eispfeil", gewicht: 1 },
  { def: "rolle-oeffnen", gewicht: 1 },
  { def: "rolle-aufwecken", gewicht: 1 },
  { def: "rolle-sonnenstrahl", gewicht: 1 },
  { def: "saebel", gewicht: 2 },
  { def: "langschwert", gewicht: 2 },
  { def: "streitkolben", gewicht: 2 },
  { def: "zauberstab", gewicht: 2 },
  { def: "jagdschleuder", gewicht: 2 },
  { def: "langbogen", gewicht: 2 },
  { def: "magierrobe", gewicht: 2 },
  { def: "schuppenpanzer", gewicht: 2 },
  { def: "kettenhemd", gewicht: 2 },
  { def: "eisenschild", gewicht: 2 },
  { def: "eisenhelm", gewicht: 2 },
  { def: "zauberhut", gewicht: 2 },
  { def: "silberring", gewicht: 2 },
  { def: "silberamulett", gewicht: 2 },
];
// Seltenheit 3 – Kristallhalle
const E3: Eintrag[] = [
  ...E2.filter((e) => !["kurzschwert", "schleuder", "wurfdolch", "lederkappe", "holzschild", "kupferring", "holzamulett"].includes(e.def)),
  { def: "rolle-blitz", gewicht: 1 },
  { def: "rolle-heimweg", gewicht: 1 },
  { def: "rolle-feuerball", gewicht: 1 },
  { def: "rolle-gruppenheilung", gewicht: 1 },
  { def: "rolle-erwecken", gewicht: 1 },
  { def: "kriegshammer", gewicht: 2 },
  { def: "zweihaender", gewicht: 2 },
  { def: "kampfdolch", gewicht: 2 },
  { def: "armbrust", gewicht: 2 },
  { def: "plattenpanzer", gewicht: 2 },
  { def: "sternenrobe", gewicht: 2 },
  { def: "turmschild", gewicht: 2 },
  { def: "hoernerhelm", gewicht: 2 },
  { def: "goldring", gewicht: 2 },
  { def: "sonnenamulett", gewicht: 2 },
  // V69: bessere Gegenstände
  { def: "runenaxt", gewicht: 2 },
  { def: "flammenschwert", gewicht: 2 },
  { def: "schattendolch", gewicht: 2 },
  { def: "lichtkolben", gewicht: 2 },
  { def: "kristallstab", gewicht: 2 },
  { def: "elfenbogen", gewicht: 2 },
  { def: "sturmschleuder", gewicht: 2 },
  { def: "mithrilhemd", gewicht: 2 },
  { def: "spiegelschild", gewicht: 2 },
  { def: "runenring", gewicht: 2 },
  { def: "kristallamulett", gewicht: 2 },
];
// Seltenheit 4 – Truhen der Kristallhalle & Endgegner (das Beste im Spiel)
const E3_SCHATZ: Eintrag[] = [
  ...E3,
  { def: "drachenklinge", gewicht: 2 },
  { def: "zwergenarmbrust", gewicht: 2 },
  { def: "drachenschuppen", gewicht: 2 },
  { def: "runenrobe", gewicht: 2 },
];

export const BEUTETABELLEN: Record<string, BeuteTabelle> = {
  // Monster je Ebene
  e1: { maxSeltenheit: 1, gold: [2, 10], edelstein: 0.05, gegenstand: 0.3, eintraege: E1, material: 0.2, zusatz: 0.1 },
  // V101: Tiere der Sonnenwiesen tragen wenig bei sich
  wiese: { maxSeltenheit: 1, gold: [1, 8], edelstein: 0.03, gegenstand: 0.2, eintraege: E1, material: 0.2, zusatz: 0.1 },
  e2: { maxSeltenheit: 2, gold: [5, 20], edelstein: 0.1, gegenstand: 0.35, eintraege: E2, material: 0.3, zusatz: 0.2 },
  e3: { maxSeltenheit: 3, gold: [10, 35], edelstein: 0.15, gegenstand: 0.4, eintraege: E3, material: 0.4, zusatz: 0.3 },
  endgegner: { maxSeltenheit: 4, gold: [200, 300], edelstein: 1, gegenstand: 1, eintraege: E3_SCHATZ, material: 0.6, zusatz: 0.6, immer: ["sonnenkristall"] },
  // Truhen je Ebene: immer ein Gegenstand, mehr Gold
  "truhe-e1": { maxSeltenheit: 1, gold: [10, 30], edelstein: 0.2, gegenstand: 1, eintraege: E1, material: 0.3, zusatz: 0.2 },
  "truhe-e2": { maxSeltenheit: 2, gold: [20, 50], edelstein: 0.3, gegenstand: 1, eintraege: E2, material: 0.4, zusatz: 0.3 },
  "truhe-e3": { maxSeltenheit: 4, gold: [40, 90], edelstein: 0.4, gegenstand: 1, eintraege: E3_SCHATZ, material: 0.5, zusatz: 0.4 },
  // V126/V128: nach Morvan – Land, Burg, Höhlen, Windhafen (Gebietsstufe ≥ 7): mehr Gold, bessere Stücke
  land: { maxSeltenheit: 4, gold: [15, 45], edelstein: 0.2, gegenstand: 0.4, eintraege: E3_SCHATZ, material: 0.5, zusatz: 0.4 },
  "truhe-land": { maxSeltenheit: 4, gold: [60, 140], edelstein: 0.5, gegenstand: 1, eintraege: E3_SCHATZ, material: 0.6, zusatz: 0.5 },
};
