import type { Fund, KampfErgebnis, KampfStart, Spielstand } from "../typen";
import { ARENA_KAEMPFE, ARENA_START } from "../welt/arena";
import { wuerfleBeute } from "./gegenstaende";
import { hatFlag, setzeFlag } from "./spiel";

/** V83: gewonnen (Preis schon da, Übung möglich) | offen (Preis wartet) | zu (erst den Kampf davor gewinnen) */
export type ArenaZustand = "gewonnen" | "offen" | "zu";

export const arenaFlag = (id: string): string => `arena:${id}`;

export function arenaZustand(s: Spielstand, nr: number): ArenaZustand {
  const k = ARENA_KAEMPFE[nr];
  if (!k) throw new Error(`kein Arena-Kampf ${nr}`);
  if (hatFlag(s, arenaFlag(k.id))) return "gewonnen";
  const vorher = ARENA_KAEMPFE[nr - 1];
  return !vorher || hatFlag(s, arenaFlag(vorher.id)) ? "offen" : "zu";
}

/** Kampfbeginn in der Arena: fester Platz vor Runa, Blick in den Hof. */
export function arenaKampf(s: Spielstand, nr: number): KampfStart {
  if (arenaZustand(s, nr) === "zu") throw new Error(`Arena-Kampf ${nr} ist noch zu`);
  const k = ARENA_KAEMPFE[nr]!;
  return { gruppe: k.gruppe, ebene: k.ebene, rng: s.rng, pos: { ...ARENA_START }, arena: nr };
}

/**
 * Nach jedem Arena-Kampf: Bewusstlose stehen mit 1 LP wieder auf (kein Tempel, kein Goldverlust).
 * Erster Sieg → Flag + Preis als Fund; sonst null.
 */
export function arenaEnde(s: Spielstand, nr: number, ergebnis: KampfErgebnis): Fund | null {
  for (const h of s.gruppe) {
    if (!h.zustaende.includes("bewusstlos")) continue;
    h.zustaende = h.zustaende.filter((z) => z !== "bewusstlos");
    h.lp = Math.max(1, h.lp);
  }
  if (ergebnis !== "sieg") return null;
  const k = ARENA_KAEMPFE[nr]!;
  if (hatFlag(s, arenaFlag(k.id))) return null;
  setzeFlag(s, arenaFlag(k.id));
  return wuerfleBeute(s, k.preis, k.ebene);
}
