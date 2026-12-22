import type { Spielstand } from "../typen";

/**
 * V86: Spielzeit wie in klassischen Rollenspielen – Minuten seit Tag 1, 0:00. Jeder Schritt kostet Zeit,
 * Rast = Schlaf bis zum nächsten Morgen. Nacht 20:00–6:00 (draußen dunkler). Alter Stand ohne Zeit → Tag 1, 8:00.
 */
export const MINUTEN_JE_SCHRITT = 5;
export const MORGEN = 8 * 60;
const TAG = 24 * 60;

export function zeitVon(s: Spielstand): number {
  return s.zeit ?? MORGEN;
}

/** Tag 1, 2, … */
export function tagVon(s: Spielstand): number {
  return Math.floor(zeitVon(s) / TAG) + 1;
}

/** „8:05“ */
export function uhrzeit(s: Spielstand): string {
  const m = zeitVon(s) % TAG;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

/** Nacht 22–6 Uhr (Stephan) */
export function istNacht(s: Spielstand): boolean {
  const stunde = Math.floor((zeitVon(s) % TAG) / 60);
  return stunde >= 22 || stunde < 6;
}

/**
 * Dunkelheit draußen 0–1: Tag 8–18 Uhr 0, Abenddämmerung 18–22 steigt auf 1, Nacht 22–6 voll, Morgen 6–8 fällt auf 0.
 */
export function nachtStaerke(s: Spielstand): number {
  const m = zeitVon(s) % TAG;
  const h = m / 60;
  if (h >= 22 || h < 6) return 1;
  if (h >= 18) return (h - 18) / 4;
  if (h < 8) return 1 - (h - 6) / 2;
  return 0;
}

export function vergehe(s: Spielstand, minuten: number): void {
  s.zeit = zeitVon(s) + minuten;
}

/** Schlafen bis zum nächsten Morgen (8:00): vor 8 Uhr am selben Kalendertag, sonst am nächsten. */
export function schlafe(s: Spielstand): void {
  const z = zeitVon(s);
  const heuteMorgen = Math.floor(z / TAG) * TAG + MORGEN;
  s.zeit = z < heuteMorgen ? heuteMorgen : heuteMorgen + TAG;
}
