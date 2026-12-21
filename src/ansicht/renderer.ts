import type { MonsterBild, Sichtfeld } from "../typen";
import { nichtUmgesetzt } from "../ui/nicht-umgesetzt";

/** Interne Auflösung des Sichtfensters (16:10), CSS skaliert. */
export const BREITE = 1280;
export const HOEHE = 800;
export type Rechteck = { x: number; y: number; w: number; h: number };
export type MonsterImBild = {
  bild: MonsterBild;
  toenung?: string;
  entfernung: 1 | 2 | 3;
  /** −1 links, 0 Mitte, 1 rechts */
  spalte: -1 | 0 | 1;
  /** 0–1, 1 = voll sichtbar (Tod-Effekt blendet aus) */
  deckkraft?: number;
  /** Treffer-Blinken */
  blinkt?: boolean;
};

/** Zeichnet Gang & Monster in ein Canvas (BREITE×HOEHE). Lädt Slot-Bilder aus public/wand/<satz>/, sonst Platzhalter. */
export class Renderer {
  constructor(readonly canvas: HTMLCanvasElement) {}
  /** Bilder eines Kachelsatzes vorladen */
  async lade(_satz: Sichtfeld["satz"]): Promise<void> { nichtUmgesetzt("Renderer.lade"); }
  zeichne(_sicht: Sichtfeld, _monster: MonsterImBild[] = []): void { nichtUmgesetzt("Renderer.zeichne"); }
}
/** Bildschirm-Rechteck (Canvas-Koordinaten) eines Monsters → Ziel antippen, Effekte. */
export function monsterRechteck(_entfernung: 1 | 2 | 3, _spalte: -1 | 0 | 1): Rechteck { return nichtUmgesetzt("monsterRechteck"); }
