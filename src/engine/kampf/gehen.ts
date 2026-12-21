import type { Spielstand } from "../../typen";
import { kannHandeln } from "../../regeln/formeln";
import { aktuelleKarte } from "../spiel";
import { gegenueber, istBegehbar, kanteAktuell, schritt } from "../welt/karte";
import { markiereGesehen } from "../welt/sicht";
import { nachruecken } from "./monsterzug";
import { freieLaenge } from "./sichtlinie";
import { sichtbareMonster, WARTET, type Kampf, type KampfEreignis } from "./zustand";

export type Gehrichtung = "vor" | "zurueck";

/**
 * V43: Grund, warum die Gruppe im Kampf nicht gehen kann (null = geht).
 * Vor: vorderste Monster-Reihe ≥ 2 & Feld voraus begehbar (Tür vorne geht auf wie in der Erkundung).
 * Zurück: Feld hinter der Gruppe begehbar, ⊥ Wand/Tür/Gitter.
 */
export function gehGrund(k: Kampf, s: Spielstand, r: Gehrichtung): string | null {
  const karte = aktuelleKarte(s);
  const { x, y, blick } = s.pos;
  if (r === "vor") {
    const vorne = Math.min(...sichtbareMonster(k).map((m) => m.entfernung));
    if (vorne <= 1) return "Die Monster stehen schon direkt vor euch.";
    const art = kanteAktuell(s, karte, x, y, blick);
    const ziel = schritt(x, y, blick);
    if (art === "verschlossen") return "Die Tür ist verschlossen.";
    if (art === "tor") return "Ein Gitter versperrt den Weg.";
    if ((art !== "offen" && art !== "tuer") || !istBegehbar(karte, ziel.x, ziel.y)) return "Vor euch ist eine Wand.";
    return null;
  }
  const hinten = gegenueber(blick);
  const art = kanteAktuell(s, karte, x, y, hinten);
  const ziel = schritt(x, y, hinten);
  if (art === "tuer" || art === "verschlossen") return "Hinter euch ist eine Tür.";
  if (art === "tor") return "Hinter euch ist ein Gitter.";
  if (art !== "offen" || !istBegehbar(karte, ziel.x, ziel.y)) return "Hinter euch ist eine Wand.";
  return null;
}

/**
 * Gruppe geht 1 Feld (Blick bleibt). Vor: alle Monster 1 näher, Wartende rücken in freie Plätze nach.
 * Zurück: alle Monster 1 weiter weg. V52: wer danach hinter dem freien Gang stünde (> `tiefe`),
 * wartet dahinter und rückt nach, sobald vorne Platz ist.
 * Verbraucht den Zug aller Helden, die in dieser Runde noch dran wären (Gruppen-Aktion wie Schießen).
 */
export function gehe(k: Kampf, s: Spielstand, r: Gehrichtung, ev: KampfEreignis[]): void {
  const karte = aktuelleKarte(s);
  const ziel = schritt(s.pos.x, s.pos.y, r === "vor" ? s.pos.blick : gegenueber(s.pos.blick));
  s.pos.x = ziel.x;
  s.pos.y = ziel.y;
  s.statistik.schritte++;
  markiereGesehen(s, karte);
  ev.push({ art: "gruppeGeht", richtung: r, text: r === "vor" ? "Die Gruppe geht vor." : "Die Gruppe weicht zurück." });

  k.tiefe = Math.max(1, freieLaenge(s));
  const plus = r === "vor" ? -1 : 1;
  for (const m of sichtbareMonster(k)) {
    const neu = m.entfernung + plus;
    m.entfernung = neu <= k.tiefe ? neu : WARTET;
    ev.push({ art: "bewegung", monster: m.nr, entfernung: m.entfernung, spalte: m.spalte });
  }
  nachruecken(k, ev);

  const spaeter = k.reihenfolge.slice(k.zug).flatMap((t) => (t.art === "held" ? [t.index] : []));
  for (const i of spaeter) if (kannHandeln(s.gruppe[i]!)) k.fertig[i] = true;
}
