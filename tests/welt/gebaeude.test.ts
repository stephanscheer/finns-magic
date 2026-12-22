import { describe, expect, it } from "vitest";
import { neuesSpiel } from "../../src/engine/spiel";
import { ausGebaeude } from "../../src/engine/welt/bewegung";

describe("Aus dem Gebäude hinaus (V94)", () => {
  it("im Gasthaus gespeichert → vor der Tür, Blick auf die Straße (weg vom Haus)", () => {
    const s = neuesSpiel(1, "normal", 3);
    s.pos = { karte: "stadt", x: 13, y: 2, blick: "O" };
    expect(ausGebaeude(s)).toBe(true);
    expect(s.pos).toEqual({ karte: "stadt", x: 12, y: 2, blick: "W" });
  });

  it("jedes Gebäude der Stadt: durch die eigene Tür hinaus, Rücken zum Haus", () => {
    for (const [zelle, blick] of [["2,1", "S"], ["5,12", "W"], ["10,9", "W"], ["13,2", "W"], ["5,5", "N"]] as const) {
      const [x, y] = zelle.split(",").map(Number) as [number, number];
      const s = neuesSpiel(1, "normal", 3);
      s.pos = { karte: "stadt", x, y, blick: "N" };
      expect(ausGebaeude(s), zelle).toBe(true);
      expect(s.pos.blick, zelle).toBe(blick);
    }
  });

  it("nicht im Gebäude → bleibt stehen", () => {
    const s = neuesSpiel(1, "normal", 3);
    const vorher = { ...s.pos };
    expect(ausGebaeude(s)).toBe(false);
    expect(s.pos).toEqual(vorher);
  });
});
