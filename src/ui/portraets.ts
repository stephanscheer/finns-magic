import type { App } from "./app";
import { nichtUmgesetzt } from "./nicht-umgesetzt";

export type PortraetLeiste = {
  el: HTMLElement;
  /** LP/ZP/Zustände neu zeichnen */
  aktualisiere(): void;
  /** Held hervorheben (Kampf: wer ist dran); null = keiner */
  setzeAktiv(index: number | null): void;
  /** Rechteck eines Porträts (für Effekte, z. B. Monster trifft Held) */
  rechteck(index: number): DOMRect;
};
/** 4 Porträts mit LP/ZP-Balken & Zustand. Antippen → beiAntippen (Standard: Held-Bogen). */
export function portraetLeiste(_app: App, _opt: { beiAntippen?: (index: number) => void } = {}): PortraetLeiste { return nichtUmgesetzt("portraetLeiste"); }
