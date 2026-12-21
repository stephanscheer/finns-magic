import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BREITE, HOEHE, SLOTS, monsterRechteck, slotDateien, slotId, type SlotArt } from "../../src/ansicht/renderer";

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

  it("Monster werden mit der Entfernung kleiner und stehen nebeneinander ohne Überlappung", () => {
    for (const e of [1, 2] as const) {
      expect(monsterRechteck(e + 1 as 2 | 3, 0).h).toBeLessThan(monsterRechteck(e, 0).h);
    }
    for (const e of [1, 2, 3] as const) {
      const l = monsterRechteck(e, -1);
      const m = monsterRechteck(e, 0);
      const r = monsterRechteck(e, 1);
      expect(l.x + l.w).toBeLessThanOrEqual(m.x + 1);
      expect(m.x + m.w).toBeLessThanOrEqual(r.x + 1);
    }
  });

  it.each(SAETZE)("public/wand/%s/ hat eine Datei je Slot und Textur", (satz) => {
    const fehlend = slotDateien().filter(({ datei }) => !existsSync(`public/wand/${satz}/${datei}`));
    expect(fehlend).toEqual([]);
  });
});
