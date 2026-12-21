import { describe, expect, it } from "vitest";
import { kannZaubern, wirkeZauberErkundung } from "../../src/engine/zauber";
import { ZAUBER } from "../../src/daten/zauber";
import { testStand } from "./hilfe";

const TORVIK = 0, HAGEN = 2, MIRA = 3;

describe("kannZaubern (V18)", () => {
  it("Barbar und Dieb können nicht zaubern", () => {
    const s = testStand();
    s.gruppe[TORVIK]!.zauber = ["funke"];
    expect(kannZaubern(s, TORVIK, "funke", "kampf")).toEqual({ ok: false, grund: "Torvik kann nicht zaubern." });
    expect(kannZaubern(s, 1, "heilen", "erkundung").ok).toBe(false);
  });

  it("nur eigene Schule", () => {
    const s = testStand();
    s.gruppe[MIRA]!.zauber.push("heilen");
    s.gruppe[HAGEN]!.zauber.push("funke");
    expect(kannZaubern(s, MIRA, "heilen", "erkundung").ok).toBe(false);
    expect(kannZaubern(s, HAGEN, "funke", "kampf").ok).toBe(false);
    expect(kannZaubern(s, HAGEN, "heilen", "erkundung").ok).toBe(true);
  });

  it("nur gelernte Zauber ab Mindeststufe", () => {
    const s = testStand();
    expect(kannZaubern(s, MIRA, "eispfeil", "kampf").ok).toBe(false);
    s.gruppe[MIRA]!.zauber.push("eispfeil");
    expect(kannZaubern(s, MIRA, "eispfeil", "kampf")).toEqual({ ok: false, grund: `Stufe ${ZAUBER.eispfeil!.stufe} nötig.` });
    s.gruppe[MIRA]!.stufe = ZAUBER.eispfeil!.stufe;
    expect(kannZaubern(s, MIRA, "eispfeil", "kampf").ok).toBe(true);
  });

  it("Einsatz Kampf | Erkundung", () => {
    const s = testStand();
    expect(kannZaubern(s, MIRA, "licht", "kampf").ok).toBe(false);
    expect(kannZaubern(s, MIRA, "licht", "erkundung").ok).toBe(true);
    expect(kannZaubern(s, MIRA, "funke", "erkundung").ok).toBe(false);
    expect(kannZaubern(s, HAGEN, "heilen", "kampf").ok).toBe(true);
  });

  it("prüft ZP & Edelsteine vor dem Abzug", () => {
    const s = testStand();
    const mira = s.gruppe[MIRA]!;
    mira.zp = 0;
    expect(kannZaubern(s, MIRA, "licht", "erkundung").ok).toBe(false);
    expect(wirkeZauberErkundung(s, MIRA, "licht")[0]!.text).toMatch(/Zauberpunkte/);
    expect(s.licht).toBe(0);

    mira.stufe = 7;
    mira.zp = 30;
    mira.zauber.push("heimweg");
    expect(kannZaubern(s, MIRA, "heimweg", "erkundung")).toEqual({ ok: false, grund: "1 Edelstein nötig." });
    wirkeZauberErkundung(s, MIRA, "heimweg");
    expect(mira.zp).toBe(30);
    expect(s.pos.karte).toBe("e1");

    s.edelsteine = 1;
    wirkeZauberErkundung(s, MIRA, "heimweg");
    expect(mira.zp).toBe(30 - ZAUBER.heimweg!.zp);
    expect(s.edelsteine).toBe(0);
    expect(s.pos.karte).toBe("stadt");
  });

  it("bewusstlose Helden zaubern nicht", () => {
    const s = testStand();
    s.gruppe[HAGEN]!.zustaende = ["bewusstlos"];
    expect(kannZaubern(s, HAGEN, "heilen", "erkundung").ok).toBe(false);
  });
});

describe("Erkundungs-Zauber", () => {
  it("Licht setzt Licht-Schritte und kostet ZP", () => {
    const s = testStand();
    const zp = s.gruppe[MIRA]!.zp;
    wirkeZauberErkundung(s, MIRA, "licht");
    expect(s.licht).toBeGreaterThan(0);
    expect(s.gruppe[MIRA]!.zp).toBe(zp - ZAUBER.licht!.zp);
  });

  it("Heilen hebt Bewusstlosigkeit auf, aber nie über max. LP", () => {
    const s = testStand();
    const torvik = s.gruppe[TORVIK]!;
    const max = torvik.lp;
    torvik.lp = -2;
    torvik.zustaende = ["bewusstlos"];
    wirkeZauberErkundung(s, HAGEN, "heilen", TORVIK);
    expect(torvik.lp).toBeGreaterThan(0);
    expect(torvik.zustaende).toEqual([]);
    for (let i = 0; i < 5; i++) {
      s.gruppe[HAGEN]!.zp = 10;
      wirkeZauberErkundung(s, HAGEN, "heilen", TORVIK);
    }
    expect(torvik.lp).toBe(max);
  });
});
