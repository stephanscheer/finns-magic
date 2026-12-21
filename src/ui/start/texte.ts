import type { HeldId, Schwierigkeit } from "../../typen";

/** Vorstellung der 4 festen Helden (Name & Werte kommen aus `helden.ts`, hier nur Anzeige). */
export const HELDEN_VORSTELLUNG: { id: HeldId; name: string; klasse: string; satz: string }[] = [
  { id: "torvik", name: "Torvik", klasse: "Barbar", satz: "Torvik ist sehr stark und hält viel aus." },
  { id: "lysa", name: "Lysa", klasse: "Diebin", satz: "Lysa ist flink und knackt jedes Schloss." },
  { id: "hagen", name: "Hagen", klasse: "Kleriker", satz: "Hagen heilt Wunden mit heiligen Zaubern." },
  { id: "mira", name: "Mira", klasse: "Zauberin", satz: "Mira wirft Funken und kennt viele Zauber." },
];

export const SCHWIERIGKEIT_TEXT: Record<Schwierigkeit, { name: string; satz: string }> = {
  leicht: { name: "Leicht", satz: "Schwache Monster und leichte Rätsel. Gut zum Lernen." },
  normal: { name: "Normal", satz: "Ein faires Abenteuer mit echten Gefahren." },
  schwer: { name: "Schwer", satz: "Starke Monster und knifflige Rätsel. Für Profis!" },
};

/** „45 min“ | „1 h 05 min“ */
export function spielzeitText(sek: number): string {
  const min = Math.floor(sek / 60);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
}
