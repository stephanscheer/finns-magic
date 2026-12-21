import type { Auftrag } from "../../typen";
import { AUFTRAEGE } from "../../welt/auftraege";

/** V60: Auftrag, dessen Annehmen- bzw. Erledigt-Flag `flag` ist. */
export function auftragZuFlag(flag: string, art: "angenommen" | "erledigt"): Auftrag | undefined {
  return AUFTRAEGE.find((a) => a[art] === flag);
}
