import type { Richtung, Spielstand } from "../../typen";
import { aktuelleKarte } from "../spiel";
import { gegenueber, istBegehbar, kanteAktuell, linksVon, rechtsVon, schritt } from "../welt/karte";

/** Weiteste Monster-Entfernung im Kampf */
export const MAX_ENTFERNUNG = 3;

/**
 * V52: Länge des freien Gangs geradeaus (0–3): Felder, die man ohne Wand, Tür oder Gitter
 * dazwischen sieht. Nur dort dürfen Monster stehen, sonst verdeckt sie die Wand.
 */
export function freieLaenge(s: Spielstand, blick: Richtung = s.pos.blick): number {
  const karte = aktuelleKarte(s);
  let { x, y } = s.pos;
  let n = 0;
  while (n < MAX_ENTFERNUNG) {
    const z = schritt(x, y, blick);
    if (kanteAktuell(s, karte, x, y, blick) !== "offen" || !istBegehbar(karte, z.x, z.y)) break;
    ({ x, y } = z);
    n++;
  }
  return n;
}

export type Drehung = "links" | "rechts" | "hinten";

/**
 * Blickt die Gruppe auf eine Wand, dreht sie sich zur ersten freien Seite (links, rechts, hinten).
 * Gibt die Drehung zurück (null = Blick war frei).
 */
export function dreheZuFreierSeite(s: Spielstand): Drehung | null {
  if (freieLaenge(s) > 0) return null;
  const blick = s.pos.blick;
  const seiten: [Drehung, Richtung][] = [["links", linksVon(blick)], ["rechts", rechtsVon(blick)], ["hinten", gegenueber(blick)]];
  const frei = seiten.find(([, r]) => freieLaenge(s, r) > 0);
  if (!frei) return null;
  s.pos.blick = frei[1];
  return frei[0];
}
