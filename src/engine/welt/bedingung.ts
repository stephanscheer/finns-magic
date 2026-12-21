import type { Bedingung, Spielstand } from "../../typen";
import { hatGegenstand } from "../gegenstaende";

/** `wenn`-Bedingung eines Ereignisses (Flags, Gegenstände im Rucksack/angelegt). Fehlt sie → erfüllt. */
export function erfuellt(s: Spielstand, b: Bedingung | undefined): boolean {
  if (!b) return true;
  if ("flag" in b) return s.flags.includes(b.flag);
  if ("hat" in b) return hatGegenstand(s, b.hat);
  if ("nicht" in b) return !erfuellt(s, b.nicht);
  return b.alle.every((c) => erfuellt(s, c));
}
