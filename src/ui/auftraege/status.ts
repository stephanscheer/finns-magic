import { hatGegenstand } from "../../engine/gegenstaende";
import { hatFlag } from "../../engine/spiel";
import { feldName } from "../../regeln/feld";
import type { Auftrag, Spielstand } from "../../typen";
import { KARTEN } from "../../welt/index";

export type AuftragsStatus = "neu" | "offen" | "gefunden" | "erledigt";

/**
 * V65: „<Geber> ist in <Ort> auf Feld B11.“ – Ort = Kartenname, Feld wie bei „Schiffe versenken“.
 * `ort` = Zelle des Geber-Gesprächs (`geberOrt`); unbekannt → null.
 */
export function geberHinweis(a: Auftrag, ort: { karte: string; x: number; y: number } | undefined): string | null {
  if (!ort) return null;
  const name = KARTEN[ort.karte]?.name ?? ort.karte;
  return `${a.geber} ist in ${name} auf Feld ${feldName(ort.x, ort.y)}.`;
}

/**
 * Stand eines Nebenauftrags (V60), nur aus Flags & Gegenständen:
 * erledigt (Abgabe-Flag) > neu (nicht angenommen) > gefunden (Auftrags-Gegenstand dabei) > offen.
 */
export function auftragsStatus(s: Spielstand, a: Auftrag): AuftragsStatus {
  if (hatFlag(s, a.erledigt)) return "erledigt";
  if (!hatFlag(s, a.angenommen)) return "neu";
  if (a.gegenstand && hatGegenstand(s, a.gegenstand)) return "gefunden";
  return "offen";
}
