import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BREITE, HOEHE, SLOTS, slotDateien, slotId, type SlotArt } from "../../src/ansicht/renderer";

const SAETZE = ["stadt", "stein", "kristall"] as const;

describe("slots.json (V9)", () => {
  it("enthält jede Tiefe 0–3 × Spalte −2..+2 × Wandart (sichtbar oder bewusst null)", () => {
    for (let t = 0; t <= 3; t++) {
      for (let s = -2; s <= 2; s++) {
        const arten: SlotArt[] = ["front"];
        if (s <= 0) arten.push("links");
        if (s >= 0) arten.push("rechts");
        for (const art of arten) {
          const id = slotId(art, t, s);
          expect(SLOTS.slots, id).toHaveProperty([id]);
          const slot = SLOTS.slots[id];
          if (slot) expect([slot.art, slot.tiefe, slot.spalte]).toEqual([art, t, s]);
        }
      }
    }
    expect(SLOTS.slots.boden).toBeTruthy();
    expect(SLOTS.slots.decke).toBeTruthy();
  });

  it("die Gang-Mitte ist in jeder Tiefe sichtbar und Rahmen liegen im Bild", () => {
    for (let t = 0; t <= 3; t++) {
      expect(SLOTS.slots[slotId("front", t, 0)], `front ${t}`).toBeTruthy();
      expect(SLOTS.slots[slotId("links", t, 0)], `links ${t}`).toBeTruthy();
      expect(SLOTS.slots[slotId("rechts", t, 0)], `rechts ${t}`).toBeTruthy();
    }
    for (const slot of Object.values(SLOTS.slots)) {
      if (!slot) continue;
      const r = slot.rahmen;
      expect(r.w).toBeGreaterThan(0);
      expect(r.h).toBeGreaterThan(0);
      expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= BREITE && r.y + r.h <= HOEHE).toBe(true);
    }
  });

  it.each(SAETZE)("public/wand/%s/ hat eine Datei je Slot und Textur", (satz) => {
    const fehlend = slotDateien(satz).filter(({ datei }) => !existsSync(`public/wand/${satz}/${datei}`));
    expect(fehlend).toEqual([]);
  });
});
