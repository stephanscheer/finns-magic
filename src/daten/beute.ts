/** Beutetabellen je Ebene/Monster. Inhalt setzt Slice Ausrüstung. */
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
};
export const BEUTETABELLEN: Record<string, BeuteTabelle> = {};
