import { describe, expect, it } from "vitest";
import { maxLp, maxZp } from "../../src/regeln/formeln";
import { startHelden } from "../../src/regeln/helden";

// SPEC §C Tabelle (V31)
const TABELLE = [
  { id: "torvik", name: "Torvik", klasse: "barbar", w: [18, 7, 8, 17, 12, 12, 10], aus: { nah: "streitaxt", fern: "wurfaxt", koerper: "lederruestung" } },
  { id: "lysa", name: "Lysa", klasse: "dieb", w: [11, 12, 9, 11, 17, 16, 15], aus: { nah: "dolch", fern: "kurzbogen", koerper: "lederruestung" } },
  { id: "hagen", name: "Hagen", klasse: "kleriker", w: [13, 9, 17, 13, 10, 10, 11], aus: { nah: "keule", fern: "schleuder", koerper: "kettenhemd", schild: "holzschild" } },
  { id: "mira", name: "Mira", klasse: "zauberer", w: [8, 18, 11, 9, 12, 13, 12], aus: { nah: "stab", fern: "schleuder", koerper: "robe" } },
];
const WERTE = ["kraft", "klugheit", "weisheit", "ausdauer", "tempo", "geschick", "glueck"] as const;

describe("startHelden (V31)", () => {
  it("entspricht exakt der SPEC-Tabelle", () => {
    const helden = startHelden();
    expect(helden.map((h) => h.id)).toEqual(TABELLE.map((t) => t.id));
    helden.forEach((h, i) => {
      const t = TABELLE[i]!;
      expect(h.name).toBe(t.name);
      expect(h.klasse).toBe(t.klasse);
      expect(WERTE.map((w) => h.werte[w])).toEqual(t.w);
      expect(Object.fromEntries(Object.entries(h.ausruestung).map(([p, g]) => [p, g!.def]))).toEqual(t.aus);
      expect(h.stufe).toBe(1);
      expect(h.ep).toBe(0);
      expect(h.zustaende).toEqual([]);
      expect(h.inventar).toEqual([]);
      expect(h.lp).toBe(maxLp(h));
      expect(h.zp).toBe(maxZp(h));
      expect(h.lp).toBeGreaterThan(0);
    });
  });

  it("Startzauber: Mira Funke & Licht, Hagen Heilen & Segen, Kämpfer ohne", () => {
    const [torvik, lysa, hagen, mira] = startHelden();
    expect(mira!.zauber).toEqual(["funke", "licht"]);
    expect(hagen!.zauber).toEqual(["heilen", "segen"]);
    expect(torvik!.zauber).toEqual([]);
    expect(lysa!.zauber).toEqual([]);
    expect(torvik!.zp).toBe(0);
    expect(mira!.zp).toBeGreaterThanOrEqual(4);
    expect(hagen!.zp).toBeGreaterThanOrEqual(4);
  });

  it("jeder Aufruf liefert frische, gleiche Helden", () => {
    const a = startHelden();
    a[0]!.werte.kraft = 1;
    a[0]!.ausruestung.nah!.def = "dolch";
    expect(startHelden()).not.toEqual(a);
    expect(startHelden()).toEqual(startHelden());
  });
});
