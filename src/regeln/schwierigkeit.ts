import type { Schwierigkeit } from "../typen";

/** Einzige Quelle der Schwierigkeits-Faktoren (V17, SPEC §C Tabelle). */
export type Faktoren = {
  monsterLp: number;
  monsterSchaden: number;
  /** wird zur größten Monster-Gruppe einer Begegnung addiert, jede Gruppe ≥ 1 (Endgegner unverändert) */
  anzahl: number;
  /** Zufallsbegegnung je Schritt im Dungeon */
  zufall: number;
  /** Anteil Gold, der bei K.O. der Gruppe verloren geht */
  goldverlust: number;
  wiederbelebenGratis: boolean;
};
export const SCHWIERIGKEIT: Record<Schwierigkeit, Faktoren> = {
  leicht: { monsterLp: 0.7, monsterSchaden: 0.6, anzahl: -1, zufall: 0.03, goldverlust: 0, wiederbelebenGratis: true },
  normal: { monsterLp: 1.0, monsterSchaden: 1.0, anzahl: 0, zufall: 0.06, goldverlust: 0.25, wiederbelebenGratis: false },
  schwer: { monsterLp: 1.4, monsterSchaden: 1.3, anzahl: 1, zufall: 0.09, goldverlust: 0.5, wiederbelebenGratis: false },
};
