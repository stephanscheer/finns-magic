import { Effekte } from "../effekte/effekte";
import { Renderer } from "./renderer";
import { nichtUmgesetzt } from "../ui/nicht-umgesetzt";

export type Sichtfenster = {
  el: HTMLElement;
  renderer: Renderer;
  effekte: Effekte;
  /** Bildschirm-Koordinaten → Canvas-Koordinaten (BREITE×HOEHE) */
  zuCanvas(clientX: number, clientY: number): { x: number; y: number };
};
/** Zwei gestapelte Canvas (Gang + Effekte), per CSS auf verfügbaren Platz skaliert (16:10). */
export function erzeugeSichtfenster(): Sichtfenster { return nichtUmgesetzt("erzeugeSichtfenster"); }
