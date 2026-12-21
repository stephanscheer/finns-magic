import { describe, expect, it } from "vitest";
import { GEGENSTAENDE } from "../../src/daten/gegenstaende";
import type { Ereignis } from "../../src/typen";
import { KARTEN } from "../../src/welt";
import { AUFTRAEGE } from "../../src/welt/auftraege";

/** V60: Nebenaufträge – Gegenstände in Truhen, Geber-Gespräche mit allen Flags, kurze Texte. */

const woerter = (text: string): number => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const ereignisse = (karte: string): Ereignis[] => Object.values(KARTEN[karte]?.ereignisse ?? {}).flat();
const DUNGEON = ["e1", "e2", "e3"];

describe("Nebenaufträge (V60)", () => {
  it("mindestens 4 Aufträge mit eindeutigen ids und Flags", () => {
    expect(AUFTRAEGE.length).toBeGreaterThanOrEqual(4);
    const ids = AUFTRAEGE.map((a) => a.id);
    const flags = AUFTRAEGE.flatMap((a) => [a.angenommen, a.erledigt]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(flags).size).toBe(flags.length);
  });

  it("Titel ≤ 4 Wörter, Ziel und Belohnung kurz (V22)", () => {
    for (const a of AUFTRAEGE) {
      expect(woerter(a.titel), a.id).toBeLessThanOrEqual(4);
      expect(woerter(a.ziel), a.id).toBeLessThanOrEqual(60);
      for (const satz of a.ziel.split(/[.!?]+/)) expect(woerter(satz), a.id).toBeLessThanOrEqual(16);
      expect(woerter(a.belohnung), a.id).toBeGreaterThan(0);
    }
  });

  it("jeder Auftrags-Gegenstand ist ein quest-Ding und liegt in genau einer Dungeon-Truhe", () => {
    for (const a of AUFTRAEGE) {
      expect(a.gegenstand, a.id).toBeDefined();
      expect(GEGENSTAENDE[a.gegenstand ?? ""]?.art, a.id).toBe("quest");
      const truhen = DUNGEON.flatMap(ereignisse).filter(
        (e) => e.art === "truhe" && e.inhalt.some((b) => "gegenstand" in b && b.gegenstand === a.gegenstand),
      );
      expect(truhen.length, a.id).toBe(1);
    }
  });

  it("jeder Geber in der Stadt kann Auftrag geben, erinnern, abnehmen und danken", () => {
    const gespraeche = ereignisse("stadt").filter((e) => e.art === "gespraech");
    for (const a of AUFTRAEGE) {
      const vom = gespraeche.filter((e) => e.npc === a.geber);
      const setzt = (flag: string) => vom.filter((e) => e.effekte?.some((f) => "setze" in f && f.setze === flag));
      expect(setzt(a.angenommen).length, a.id).toBeGreaterThan(0);
      const abgabe = setzt(a.erledigt);
      expect(abgabe.length, a.id).toBe(1);
      const effekte = abgabe[0]?.effekte ?? [];
      expect(effekte.some((f) => "nimm" in f && f.nimm === a.gegenstand), a.id).toBe(true);
      expect(effekte.some((f) => "gold" in f), a.id).toBe(true);
      expect(effekte.some((f) => "ep" in f), a.id).toBe(true);
      expect(vom.some((e) => JSON.stringify(e.wenn) === JSON.stringify({ flag: a.erledigt })), a.id).toBe(true);
      expect(vom.every((e) => e.wenn !== undefined), a.id).toBe(true);
    }
  });

  it("jede Dungeon-Ebene hat mindestens 2 Aufgaben ohne Kampf", () => {
    const questDinge = new Set(AUFTRAEGE.map((a) => a.gegenstand));
    for (const karte of DUNGEON) {
      const aufgaben = ereignisse(karte).filter(
        (e) =>
          e.art === "raetsel" ||
          e.art === "hebel" ||
          (e.art === "truhe" && e.inhalt.some((b) => "gegenstand" in b && questDinge.has(b.gegenstand))),
      );
      expect(aufgaben.length, karte).toBeGreaterThanOrEqual(2);
    }
  });
});
