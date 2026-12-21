import type { Geraeusch } from "../typen";

/** Synthetisierte Geräusche (Web Audio, ⊥ Dateien, V39). Slice Ansicht ersetzt diese stumme Fassung. */
export const ton = {
  freigeben(): void {},
  setze(_e: { an: boolean; lautstaerke: number }): void {},
  spiele(_g: Geraeusch): void {},
};
