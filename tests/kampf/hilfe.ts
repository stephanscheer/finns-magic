import type { KampfStart, MonsterGruppe, Schwierigkeit, Spielstand } from "../../src/typen";
import { startHelden } from "../../src/regeln/helden";

/** Spielstand ohne Karten-Abhängigkeit (nur Gruppe & Ressourcen). */
export function testStand(schwierigkeit: Schwierigkeit = "normal", rng = 1234): Spielstand {
  return {
    v: 1, platz: 1, schwierigkeit, gruppe: startHelden(),
    // Gang in den Alten Kellern: 3 freie Felder voraus, hinten frei
    pos: { karte: "e1", x: 7, y: 1, blick: "O" },
    gold: 100, edelsteine: 0, proviant: 5, rucksack: [], flags: [], gesehen: {}, rng, licht: 0, gildeMitglied: false,
    statistik: { spielzeitSek: 0, kaempfe: 0, siege: 0, schritte: 0, funde: 0 },
  };
}

export function kampfStart(gruppe: MonsterGruppe, rng = 99, extra: Partial<KampfStart> = {}): KampfStart {
  return { gruppe, ebene: 1, rng, ...extra };
}
