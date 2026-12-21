import type { Geschoss, TodArt, ZauberEffekt } from "../typen";
import type { Rechteck } from "../ansicht/renderer";
import { nichtUmgesetzt } from "../ui/nicht-umgesetzt";

/**
 * Partikel-Effekte auf einem Overlay-Canvas (gleiche Koordinaten wie Renderer). Nur Darstellung (V37).
 * Jede Methode löst `Promise` auf, wenn der Effekt fertig oder übersprungen ist. Spielt passende Geräusche über `ton`.
 */
export class Effekte {
  modus: "voll" | "reduziert" = "voll";
  constructor(readonly canvas: HTMLCanvasElement) {}
  treffer(_ziel: Rechteck, _art: TodArt, _schaden: number, _krit: boolean): Promise<void> { return nichtUmgesetzt("treffer"); }
  daneben(_ziel: Rechteck): Promise<void> { return nichtUmgesetzt("daneben"); }
  tod(_ziel: Rechteck, _art: TodArt): Promise<void> { return nichtUmgesetzt("tod"); }
  schuss(_geschoss: Geschoss, _ziel: Rechteck): Promise<void> { return nichtUmgesetzt("schuss"); }
  zauber(_effekt: ZauberEffekt, _ziel?: Rechteck): Promise<void> { return nichtUmgesetzt("zauber"); }
  /** Monster trifft Helden: rotes Aufblitzen am Rand + Wackeln */
  heldGetroffen(_schaden: number): Promise<void> { return nichtUmgesetzt("heldGetroffen"); }
  beute(): Promise<void> { return nichtUmgesetzt("beute"); }
  endgegner(_ziel: Rechteck): Promise<void> { return nichtUmgesetzt("endgegner"); }
  /** laufende Effekte sofort beenden (Antippen) */
  ueberspringen(): void { nichtUmgesetzt("ueberspringen"); }
  zerstoere(): void { nichtUmgesetzt("zerstoere"); }
}
