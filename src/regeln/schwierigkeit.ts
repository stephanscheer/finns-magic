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
  /** V84: Zug-Reihenfolge nach Tempo (nur schwer); sonst fest: Helden der Reihe nach, dann Monster */
  tempoReihenfolge: boolean;
};
export const SCHWIERIGKEIT: Record<Schwierigkeit, Faktoren> = {
  leicht: { monsterLp: 0.7, monsterSchaden: 0.6, anzahl: -1, zufall: 0.01, goldverlust: 0, wiederbelebenGratis: true, tempoReihenfolge: false },
  normal: { monsterLp: 1.0, monsterSchaden: 1.0, anzahl: 0, zufall: 0.02, goldverlust: 0.25, wiederbelebenGratis: false, tempoReihenfolge: false },
  schwer: { monsterLp: 1.4, monsterSchaden: 1.3, anzahl: 1, zufall: 0.03, goldverlust: 0.5, wiederbelebenGratis: false, tempoReihenfolge: true },
};
