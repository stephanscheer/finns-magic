import { describe, expect, it } from "vitest";
import { wurf, zufall } from "../src/engine/rng";

describe("rng (V1)", () => {
  it("gleicher Seed → gleiche Folge", () => {
    const a = { rng: 42 }, b = { rng: 42 };
    const fa = Array.from({ length: 20 }, () => zufall(a));
    const fb = Array.from({ length: 20 }, () => zufall(b));
    expect(fa).toEqual(fb);
    expect(a.rng).toBe(b.rng);
  });
  it("wurf bleibt in Grenzen", () => {
    const z = { rng: 7 };
    for (let i = 0; i < 1000; i++) {
      const w = wurf(z, 2, 5);
      expect(w).toBeGreaterThanOrEqual(2);
      expect(w).toBeLessThanOrEqual(5);
    }
  });
});
