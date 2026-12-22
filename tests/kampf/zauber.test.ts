import { describe, expect, it } from "vitest";
import { heimwegZiel, kannZaubern, wirkeZauberErkundung } from "../../src/engine/zauber";
import { ZAUBER } from "../../src/daten/zauber";
import { testStand } from "./hilfe";

const TORVIK = 0, HAGEN = 2, MIRA = 3;

describe("kannZaubern (V18)", () => {
  it("Barbar und Dieb können nicht zaubern", () => {
    const s = testStand();
    s.gruppe[TORVIK]!.zauber = ["funke"];
    expect(kannZaubern(s, TORVIK, "funke", "kampf")).toEqual({ ok: false, grund: "Tom kann nicht zaubern." });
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
    mira.zauber.push("feuerball");
    expect(kannZaubern(s, MIRA, "feuerball", "kampf")).toEqual({ ok: false, grund: "2 Edelsteine nötig." });
  });

  it("Heimweg (V88): kostet keine Edelsteine; Dungeon → Stadt merkt den Ort, aus der Stadt geht es dorthin zurück", () => {
    const s = testStand();
    const mira = s.gruppe[MIRA]!;
    mira.stufe = 7;
    mira.zp = 30;
    mira.zauber.push("heimweg");
    expect(ZAUBER.heimweg!.edelsteine ?? 0).toBe(0);
    const ort = { ...s.pos };
    expect(heimwegZiel(s)!.frage).toMatch(/Sonnendorf/);
    wirkeZauberErkundung(s, MIRA, "heimweg");
    expect(mira.zp).toBe(30 - ZAUBER.heimweg!.zp);
    expect(s.edelsteine).toBe(0);
    expect(s.pos.karte).toBe("stadt");
    expect(s.rueckweg).toEqual(ort);

    expect(heimwegZiel(s)!.frage).toBe("Heimweg bringt euch zurück: Alte Keller, Feld H2. Wollt ihr dorthin?");
    const r = wirkeZauberErkundung(s, MIRA, "heimweg");
    expect(r[0]!.text).toMatch(/Alte Keller, Feld H2/);
    expect(s.pos).toEqual(ort);
    expect(s.rueckweg).toBeUndefined();
  });

  it("Heimweg in der Stadt ohne gemerkten Ort geht nicht", () => {
    const s = testStand();
    const mira = s.gruppe[MIRA]!;
    mira.stufe = 7;
    mira.zp = 30;
    mira.zauber.push("heimweg");
    s.pos = { karte: "stadt", x: 7, y: 7, blick: "N" };
    expect(kannZaubern(s, MIRA, "heimweg", "erkundung")).toEqual({ ok: false, grund: "Ihr wart noch an keinem anderen Ort." });
  });

  it("bewusstlose Helden zaubern nicht", () => {
    const s = testStand();
    s.gruppe[HAGEN]!.zustaende = ["bewusstlos"];
    expect(kannZaubern(s, HAGEN, "heilen", "erkundung").ok).toBe(false);
  });
});

describe("Tote (V50)", () => {
  const mitToter = () => {
    const s = testStand();
    const torvik = s.gruppe[TORVIK]!;
    torvik.lp = -20;
    torvik.zustaende = ["tot"];
    return s;
  };

  it("Heilen auf einen Toten ändert nichts und kostet nichts", () => {
    const s = mitToter();
    const zp = s.gruppe[HAGEN]!.zp;
    expect(wirkeZauberErkundung(s, HAGEN, "heilen", TORVIK)[0]!.text).toBe("Tom ist tot. Nur Erwecken hilft.");
    expect(s.gruppe[TORVIK]!.lp).toBe(-20);
    expect(s.gruppe[TORVIK]!.zustaende).toEqual(["tot"]);
    expect(s.gruppe[HAGEN]!.zp).toBe(zp);
  });

  it("Gruppenheilung überspringt Tote, heilt Bewusstlose", () => {
    const s = mitToter();
    const hagen = s.gruppe[HAGEN]!;
    hagen.stufe = 5;
    hagen.zp = 30;
    hagen.zauber.push("gruppenheilung");
    const mira = s.gruppe[MIRA]!;
    mira.lp = -1;
    mira.zustaende = ["bewusstlos"];
    wirkeZauberErkundung(s, HAGEN, "gruppenheilung");
    expect(s.gruppe[TORVIK]!.lp).toBe(-20);
    expect(s.gruppe[TORVIK]!.zustaende).toEqual(["tot"]);
    expect(mira.lp).toBeGreaterThan(0);
    expect(mira.zustaende).toEqual([]);
  });

  it("nur Erwecken belebt Tote", () => {
    const s = mitToter();
    const hagen = s.gruppe[HAGEN]!;
    hagen.stufe = 5;
    hagen.zp = 30;
    hagen.zauber.push("erwecken");
    s.edelsteine = 3;
    expect(wirkeZauberErkundung(s, HAGEN, "erwecken", MIRA)[0]!.text).toBe("Ida lebt doch.");
    wirkeZauberErkundung(s, HAGEN, "erwecken", TORVIK);
    expect(s.gruppe[TORVIK]!.zustaende).toEqual([]);
    expect(s.gruppe[TORVIK]!.lp).toBe(1);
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
