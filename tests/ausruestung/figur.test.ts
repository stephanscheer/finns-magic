import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIGUR_POSEN, orte } from "../../src/ui/held/figur";

const BILDER = readdirSync(new URL("../../public/img/", import.meta.url))
  .filter((f) => /^figur-.+\.webp$/.test(f))
  .map((f) => f.slice("figur-".length, -".webp".length));

describe("Figur-Plätze (V53, V67)", () => {
  it("jedes Figurbild hat eine Pose", () => {
    for (const b of BILDER) expect(FIGUR_POSEN, b).toHaveProperty([b]);
  });

  // Rahmen 3:4; Kachel = 15 % der Rahmenbreite, mind. 48 px, höchstens 60 px (heldbogen.css)
  for (const breite of [404, 334, 287]) {
    it(`Plätze überlappen nicht (Rahmen ${breite} px breit)`, () => {
      const hoehe = (breite * 4) / 3;
      const kachel = Math.min(60, Math.max(48, breite * 0.15));
      for (const [bild, pose] of Object.entries(FIGUR_POSEN)) {
        const k = pose.w / 900 / (3 / 4);
        const punkte = Object.entries(orte(pose)).map(([p, o]) => ({ p, x: ((50 + (o.x - 50) * k) / 100) * breite, y: (o.y / 100) * hoehe }));
        for (let i = 0; i < punkte.length; i++) {
          for (let j = i + 1; j < punkte.length; j++) {
            const a = punkte[i]!;
            const b = punkte[j]!;
            const ueberlapp = Math.abs(a.x - b.x) < kachel && Math.abs(a.y - b.y) < kachel;
            expect(ueberlapp, `${bild}: ${a.p} ↔ ${b.p}`).toBe(false);
          }
        }
      }
    });
  }
});
