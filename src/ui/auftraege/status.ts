import { hatGegenstand } from "../../engine/gegenstaende";
import { hatFlag } from "../../engine/spiel";
import { ortVon } from "../../engine/welt/aussen";
import type { Auftrag, Spielstand } from "../../typen";

export type AuftragsStatus = "neu" | "offen" | "gefunden" | "erledigt";

/**
 * V65: „<Geber> ist in <Ort> auf Feld B11.“ – Ort = Kartenname, Feld wie bei „Schiffe versenken“.
 * `ort` = Zelle des Gesprächs (`geberOrt`); unbekannt → null. V135: Botengang → `wer` = Empfänger.
 */
export function geberHinweis(a: Auftrag, ort: { karte: string; x: number; y: number } | undefined, wer = a.geber): string | null {
  if (!ort) return null;
  const o = ortVon(ort.karte, ort.x, ort.y);
  return `${wer} ist in ${o.name} auf Feld ${o.feld}.`;
}

/**
 * Stand eines Nebenauftrags (V60), nur aus Flags & Gegenständen:
 * erledigt (Abgabe-Flag) > neu (nicht angenommen) > gefunden (Auftrags-Gegenstand dabei bzw. V103 Beweis-Flag) > offen.
 */
export function auftragsStatus(s: Spielstand, a: Auftrag): AuftragsStatus {
  if (hatFlag(s, a.erledigt)) return "erledigt";
  if (!hatFlag(s, a.angenommen)) return "neu";
  if (a.gegenstand && hatGegenstand(s, a.gegenstand)) return "gefunden";
  if (a.beweis && hatFlag(s, a.beweis)) return "gefunden";
  return "offen";
}
