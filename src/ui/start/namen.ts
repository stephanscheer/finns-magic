/** Eigene Heldennamen (V56): gemeinsame Prüfung für Helden-Vorstellung & Held-Bogen. */

export const NAME_MAX_ZEICHEN = 12;
/** erlaubte Zeichen: Buchstaben inkl. ÄÖÜß, Leerzeichen, Bindestrich */
const ERLAUBT = /^[A-Za-zÄÖÜäöüß -]+$/;

/** Eingabe beim Tippen bereinigen: ungültige Zeichen weg, höchstens NAME_MAX_ZEICHEN (Leerzeichen am Rand bleiben noch). */
export function bereinigeNamenEingabe(roh: string): string {
  return roh.replace(/[^A-Za-zÄÖÜäöüß -]/g, "").slice(0, NAME_MAX_ZEICHEN);
}

/**
 * Gültiger Heldenname oder "" (→ Standardname benutzen): getrimmt, Leerzeichen zusammengefasst,
 * nur erlaubte Zeichen, mindestens ein Buchstabe, 1–12 Zeichen.
 */
export function pruefeHeldName(roh: string): string {
  const n = roh.trim().replace(/\s+/g, " ");
  if (n.length === 0 || n.length > NAME_MAX_ZEICHEN || !ERLAUBT.test(n) || !/[A-Za-zÄÖÜäöüß]/.test(n)) return "";
  return n;
}
