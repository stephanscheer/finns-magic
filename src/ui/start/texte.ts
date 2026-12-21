import type { HeldId, Schwierigkeit } from "../../typen";

/** Vorstellung der 4 festen Helden; Namen nur als Platzhalter → `app.namen()` setzt eigene Namen ein (V56). */
export const HELDEN_VORSTELLUNG: { id: HeldId; klasse: string; satz: string }[] = [
  { id: "torvik", klasse: "Barbar", satz: "{torvik} ist sehr stark und hält viel aus." },
  { id: "lysa", klasse: "Diebin", satz: "{lysa} ist flink und knackt jedes Schloss." },
  { id: "hagen", klasse: "Kleriker", satz: "{hagen} heilt Wunden mit heiligen Zaubern." },
  { id: "mira", klasse: "Zauberin", satz: "{mira} wirft Funken und kennt viele Zauber." },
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
