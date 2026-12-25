import type { Raetsel, RaetselVariante, Schwierigkeit, Spielstand } from "../typen";
import { wurf, type MitRng } from "./rng";

/** Rätsel-Logik (pur, V1): Variante nach Schwierigkeit (V17), Prüfung, Hilfen-Folge (V6), Buchstaben-Kacheln. */

/** Variante zur aktuellen Schwierigkeit — wird bei jedem Öffnen neu gewählt, ein Wechsel wirkt also ab dem nächsten Rätsel (V17). */
export function raetselVariante(r: Raetsel, s: Schwierigkeit): RaetselVariante {
  return r.varianten[s];
}

/** Vergleichbare Form einer Antwort je Rätsel-Typ. */
function normalform(typ: RaetselVariante["typ"], antwort: string): string {
  const a = antwort.trim().replace(/\s+/g, " ").toLocaleUpperCase("de");
  // „007“ = „7“; leere Eingabe bleibt leer
  if (typ === "zahl") return a.replace(/^0+(?=\d)/, "");
  if (typ === "wort") return a.replace(/ /g, "");
  return a;
}

/** Ist die Antwort richtig? Groß-/Kleinschreibung & Leerzeichen am Rand egal, Zahl ohne führende Nullen. */
export function pruefeAntwort(v: RaetselVariante, antwort: string): boolean {
  const a = normalform(v.typ, antwort);
  return a !== "" && a === normalform(v.typ, v.loesung);
}

/** V142: Rätsel nicht gelöst (später lösen | HINFORT) → offen; das Gasthaus verkauft Tipps dazu. */
export function merkeRaetselOffen(s: Spielstand, raetsel: string): void {
  if (!s.raetselOffen?.includes(raetsel)) (s.raetselOffen ??= []).push(raetsel);
}

/** V142: gelöst → nicht mehr offen, der gekaufte Tipp ist erledigt. */
export function vergissRaetsel(s: Spielstand, raetsel: string): void {
  s.raetselOffen = s.raetselOffen?.filter((r) => r !== raetsel);
  s.raetselTipps = s.raetselTipps?.filter((r) => r !== raetsel);
}

/** Hilfe nach `fehlversuche` Fehlversuchen (V6): keine vor dem 1., n-te nach dem n-ten, danach bleibt die letzte (nennt die Lösung). */
export function hilfeNach(v: RaetselVariante, fehlversuche: number): string | null {
  if (fehlversuche <= 0 || v.hilfen.length === 0) return null;
  return v.hilfen[Math.min(fehlversuche, v.hilfen.length) - 1]!;
}

/** Buchstaben eines Worts (Umlaute einzeln, Leerzeichen ignoriert). */
export function buchstaben(wort: string): string[] {
  return [...wort.toLocaleUpperCase("de")].filter((c) => c.trim() !== "");
}

/**
 * Buchstaben-Kacheln für Wort-Rätsel: alle Buchstaben der Lösung (mit Wiederholungen) + Ablenker aus `optionen`,
 * gemischt per Seed-RNG (Fisher-Yates).
 */
export function wortKacheln(v: RaetselVariante, z: MitRng): string[] {
  const kacheln = [...buchstaben(v.loesung), ...(v.optionen ?? []).flatMap(buchstaben)];
  for (let i = kacheln.length - 1; i > 0; i--) {
    const k = wurf(z, 0, i);
    [kacheln[i], kacheln[k]] = [kacheln[k]!, kacheln[i]!];
  }
  return kacheln;
}

/** Eigener Zufallszustand fürs Mischen, abgeleitet aus Spiel-RNG & Rätsel-id, ohne den Spiel-RNG weiterzudrehen. */
export function raetselRng(spielRng: number, raetselId: string): MitRng {
  let h = spielRng | 0;
  for (const c of raetselId) h = Math.imul(h ^ c.charCodeAt(0), 0x5bd1e995) | 0;
  return { rng: h };
}
