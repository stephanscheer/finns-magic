/**
 * Feldname wie bei „Schiffe versenken“ (V65): Spalte als Buchstabe (x = 0 → A), Zeile als Zahl (y = 0 → 1).
 * Karten sind ≤ 26 Felder breit.
 */
export function feldName(x: number, y: number): string {
  return String.fromCharCode(65 + x) + String(y + 1);
}

/** Spaltenbuchstabe für die Kartenbeschriftung. */
export function spaltenName(x: number): string {
  return String.fromCharCode(65 + x);
}
