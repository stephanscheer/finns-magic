import type { Auftrag } from "../../typen";
import { AUFTRAEGE } from "../../welt/auftraege";
import { KARTEN } from "../../welt/index";
import { karte } from "../spiel";

/** V60: Auftrag, dessen Annehmen- bzw. Erledigt-Flag `flag` ist. */
export function auftragZuFlag(flag: string, art: "angenommen" | "erledigt"): Auftrag | undefined {
  return AUFTRAEGE.find((a) => a[art] === flag);
}

/** V64/V65: Zelle einer Person (erstes Gespräch mit `npc` in allen Karten); x=0 → Spalte A, y=0 → Zeile 1. */
export function personOrt(npc: string): { karte: string; x: number; y: number } | undefined {
  for (const id of Object.keys(KARTEN)) {
    const k = karte(id);
    for (const [zelle, liste] of Object.entries(k.ereignisse)) {
      if (!liste.some((e) => e.art === "gespraech" && e.npc === npc)) continue;
      const [x, y] = zelle.split(",").map(Number) as [number, number];
      return { karte: id, x, y };
    }
  }
  return undefined;
}

/** V64/V65: Zelle des Auftraggebers */
export function geberOrt(a: Auftrag): { karte: string; x: number; y: number } | undefined {
  return personOrt(a.geber);
}
