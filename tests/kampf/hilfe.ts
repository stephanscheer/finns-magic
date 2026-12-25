import type { Held, KampfStart, MonsterGruppe, Schwierigkeit, Spielstand } from "../../src/typen";
import { HELDEN_VORLAGEN, erzeugeHeld } from "../../src/regeln/helden";

/**
 * Feste Test-Ausrüstung (unabhängig vom knappen Spielstart, V129): drei Fernkämpfer, Ben mit Schild,
 * Ida ohne Fernwaffe – darauf bauen Kampf- und Ausrüstungstests auf.
 */
const TEST_AUSRUESTUNG = {
  torvik: { nah: "streitaxt", fern: "wurfaxt", koerper: "lederruestung" },
  lysa: { nah: "dolch", fern: "kurzbogen", koerper: "lederruestung" },
  hagen: { nah: "keule", fern: "schleuder", koerper: "kettenhemd", schild: "holzschild" },
  mira: { nah: "stab", koerper: "robe" },
} as const;

/** Die 4 Helden auf Stufe 1 mit `TEST_AUSRUESTUNG` */
export function testHelden(): Held[] {
  return HELDEN_VORLAGEN.map((v) => erzeugeHeld({ ...v, ausruestung: TEST_AUSRUESTUNG[v.id] }));
}

/** Spielstand ohne Karten-Abhängigkeit (nur Gruppe & Ressourcen). */
export function testStand(schwierigkeit: Schwierigkeit = "normal", rng = 1234): Spielstand {
  return {
    v: 1, platz: 1, schwierigkeit, gruppe: testHelden(),
    // Gang in den Alten Kellern: 3 freie Felder voraus, hinten frei
    pos: { karte: "e1", x: 7, y: 1, blick: "O" },
    gold: 100, edelsteine: 0, proviant: 5, rucksack: [], flags: [], gesehen: {}, rng, licht: 0, gildeMitglied: false,
    statistik: { spielzeitSek: 0, kaempfe: 0, siege: 0, schritte: 0, funde: 0 },
  };
}

export function kampfStart(gruppe: MonsterGruppe, rng = 99, extra: Partial<KampfStart> = {}): KampfStart {
  return { gruppe, ebene: 1, rng, ...extra };
}
