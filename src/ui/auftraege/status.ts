import { hatGegenstand } from "../../engine/gegenstaende";
import { hatFlag } from "../../engine/spiel";
import type { Auftrag, Spielstand } from "../../typen";

export type AuftragsStatus = "neu" | "offen" | "gefunden" | "erledigt";

/**
 * Stand eines Nebenauftrags (V60), nur aus Flags & Gegenständen:
 * erledigt (Abgabe-Flag) > neu (nicht angenommen) > gefunden (Auftrags-Gegenstand dabei) > offen.
 */
export function auftragsStatus(s: Spielstand, a: Auftrag): AuftragsStatus {
  if (hatFlag(s, a.erledigt)) return "erledigt";
  if (!hatFlag(s, a.angenommen)) return "neu";
  if (a.gegenstand && hatGegenstand(s, a.gegenstand)) return "gefunden";
  return "offen";
}
