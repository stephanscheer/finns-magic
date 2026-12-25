import { describe, expect, it } from "vitest";
import { karte } from "../../src/engine/spiel";
import { gebietsStufe } from "../../src/engine/welt/ereignisse";
import { istAbseits } from "../../src/engine/welt/aussen";
import { MONSTER } from "../../src/daten/monster";
import { monsterWerte, raetselEp, stufenAbstand } from "../../src/regeln/stufen";

/** V125–V128: Gebietsstufe → Monster-Werte, Erfahrung, Rätsel-Lohn; abseits der Straßen gefährlicher */

describe("Gebietsstufe (V125–V128)", () => {
  it("V126: im eigenen Gebiet bleibt ein Monster wie es ist, darüber wächst es in allen Werten", () => {
    for (const def of Object.values(MONSTER)) {
      expect(monsterWerte(def.id, def.stufe)).toBe(def);
      expect(monsterWerte(def.id, Math.max(1, def.stufe - 1))).toBe(def);
      const stark = monsterWerte(def.id, def.stufe + 3);
      expect(stark.lp, def.id).toBeGreaterThan(def.lp);
      expect(stark.ruestung, def.id).toBeGreaterThan(def.ruestung);
      expect(stark.angriff.treffer, def.id).toBe(def.angriff.treffer + 3);
      expect(stark.angriff.schaden[1], def.id).toBeGreaterThan(def.angriff.schaden[1]);
    }
  });

  it("V127: Erfahrung wächst wie der Stufenabstand, Beute kommt aus der Tabelle der Gebietsstufe", () => {
    const ratte = MONSTER.riesenratte!;
    const s9 = monsterWerte("riesenratte", 9);
    expect(s9.ep).toBe(Math.round((ratte.ep * stufenAbstand(9)) / stufenAbstand(1)));
    expect(s9.beute).toBe("land");
    expect(monsterWerte("riesenratte", 4).beute).toBe("e2");
  });

  it("V128: Rätsel geben 40 % eines Stufenabstands – draußen viel mehr als im ersten Keller", () => {
    expect(raetselEp(1)).toBe(Math.round(0.4 * stufenAbstand(1)));
    expect(raetselEp(9)).toBeGreaterThan(raetselEp(1) * 8);
    expect(gebietsStufe(karte("stadt"))).toBe(1);
    expect(gebietsStufe(karte("e3"))).toBe(4);
    expect(gebietsStufe(karte("welt"), { x: 72, y: 68 })).toBe(7);
  });

  it("V127: abseits = keine Straße/Brücke in den 8 Nachbarfeldern", () => {
    const welt = karte("welt");
    expect(istAbseits(welt, 72, 68)).toBe(false);
    expect(istAbseits(welt, 33, 85)).toBe(false);
    expect(istAbseits(welt, 44, 86)).toBe(true);
  });
});
