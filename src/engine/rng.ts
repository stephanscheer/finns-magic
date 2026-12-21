/** Seed-RNG (mulberry32). Einzige Zufallsquelle der Engine (V1): Zustand liegt im Spielstand. */
export type MitRng = { rng: number };

/** Zahl in [0, 1); schreibt den neuen Zustand zurück. */
export function zufall(z: MitRng): number {
  let t = (z.rng = (z.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Ganzzahl in [min, max] (beide inklusive). */
export function wurf(z: MitRng, min: number, max: number): number {
  return min + Math.floor(zufall(z) * (max - min + 1));
}

/** true mit Wahrscheinlichkeit p (0–1). */
export function chance(z: MitRng, p: number): boolean {
  return zufall(z) < p;
}

/** Zufälliges Element (Liste darf nicht leer sein). */
export function waehle<T>(z: MitRng, liste: readonly T[]): T {
  return liste[Math.floor(zufall(z) * liste.length)]!;
}
