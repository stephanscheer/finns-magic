import { describe, expect, it } from "vitest";
import { BEUTETABELLEN } from "../../src/daten/beute";
import { GEGENSTAENDE, MATERIALIEN, OHNE_MATERIAL, ZUSAETZE } from "../../src/daten/gegenstaende";
import { MONSTER } from "../../src/daten/monster";
import { maxSeltenheitEbene, passtZu, seltenheitVon, wuerfleBeute } from "../../src/engine/gegenstaende";
import type { Gegenstand } from "../../src/typen";
import { stand } from "./hilfe";

const EBENEN = { e1: 1, e2: 2, e3: 3 } as const;

describe("Beutetabellen (V32)", () => {
  it("jede Referenz existiert und bleibt unter der Seltenheit der Tabelle", () => {
    for (const [id, tab] of Object.entries(BEUTETABELLEN)) {
      expect(tab.eintraege.length, id).toBeGreaterThan(0);
      for (const e of tab.eintraege) {
        const def = GEGENSTAENDE[e.def];
        expect(def, `${id}: ${e.def}`).toBeDefined();
        expect(def!.seltenheit, `${id}: ${e.def}`).toBeLessThanOrEqual(tab.maxSeltenheit);
        expect(e.gewicht).toBeGreaterThan(0);
      }
      for (const g of tab.immer ?? []) expect(GEGENSTAENDE[g], `${id}: ${g}`).toBeDefined();
    }
    for (const m of Object.values(MONSTER)) expect(BEUTETABELLEN[m.beute], m.id).toBeDefined();
  });

  it("je Ebene hat jeder Held mind. einen Ausrüstungs-Eintrag, den er benutzen kann", () => {
    for (const [tabelle, ebene] of Object.entries(EBENEN)) {
      for (const h of stand().gruppe) {
        h.stufe = 2 * ebene; // erwartete Stufe auf dieser Ebene (≈ 7 am Ende)
        const benutzbar = BEUTETABELLEN[tabelle]!.eintraege.filter((e) => GEGENSTAENDE[e.def]!.platz && passtZu(h, { def: e.def }).ok);
        expect(benutzbar.length, `${tabelle} ${h.name}`).toBeGreaterThan(0);
      }
    }
  });

  it("gewürfelte Gegenstände: alle Teile existieren, Seltenheit ≤ Ebene, Material/Zusatz passen zum Platz", () => {
    for (const tabelle of ["e1", "e2", "e3", "truhe-e1", "truhe-e2", "truhe-e3", "endgegner"]) {
      for (const ebene of [1, 2, 3]) {
        const s = stand(ebene * 1000 + tabelle.length);
        const grenze = Math.min(BEUTETABELLEN[tabelle]!.maxSeltenheit, maxSeltenheitEbene(ebene));
        const fund = wuerfleBeute(s, [{ tabelle, anzahl: 400 }], ebene);
        const zufall = fund.gegenstaende.filter((g) => g.def !== "sonnenkristall");
        expect(zufall.length).toBeGreaterThan(0);
        for (const g of zufall) pruefe(g, grenze);
      }
    }
  });

  it("Endgegner gibt immer den Sonnenkristall", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const fund = wuerfleBeute(stand(seed), [{ tabelle: "endgegner", anzahl: 1 }], 3);
      expect(fund.gegenstaende.filter((g) => g.def === "sonnenkristall")).toHaveLength(1);
    }
  });

  it("feste Beute & Gold-Spanne", () => {
    const fund = wuerfleBeute(stand(), [{ gegenstand: "schluessel-keller" }, { gold: [5, 5] }, { edelsteine: 2 }], 1);
    expect(fund).toEqual({ gold: 5, edelsteine: 2, gegenstaende: [{ def: "schluessel-keller" }] });
  });

  it("Determinismus: gleicher Seed → gleicher Fund, RNG im Spielstand läuft weiter", () => {
    const a = stand(77);
    const b = stand(77);
    const beute = [{ tabelle: "truhe-e2", anzahl: 5 }, { tabelle: "e2", anzahl: 5 }];
    expect(wuerfleBeute(a, beute, 2)).toEqual(wuerfleBeute(b, beute, 2));
    expect(a.rng).toBe(b.rng);
    expect(a.rng).not.toBe(77);
  });
});

function pruefe(g: Gegenstand, grenze: number): void {
  const def = GEGENSTAENDE[g.def];
  expect(def, g.def).toBeDefined();
  expect(seltenheitVon(g), JSON.stringify(g)).toBeLessThanOrEqual(grenze);
  if (g.material) {
    const m = MATERIALIEN[g.material];
    expect(m && def!.platz && m.fuer.includes(def!.platz) && !OHNE_MATERIAL[def!.id], JSON.stringify(g)).toBeTruthy();
  }
  if (g.zusatz) {
    const z = ZUSAETZE[g.zusatz];
    expect(z && def!.platz && z.fuer.includes(def!.platz), JSON.stringify(g)).toBeTruthy();
  }
}
