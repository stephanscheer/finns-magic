import { describe, expect, it } from "vitest";
import { ZAUBER } from "../../src/daten/zauber";
import { gegenstandWerte, RUCKSACK_PLAETZE } from "../../src/engine/gegenstaende";
import {
  gildeBeitreten, kaufen, kaufeProviant, kaufeZauber, schmiedeSortiment, spenden, tempelWiederbeleben, trainiere, verkaufen,
} from "../../src/engine/stadt";
import { epFuerStufe, maxLp, trainingsKosten } from "../../src/regeln/formeln";
import { HAGEN, MIRA, stand, TORVIK } from "./hilfe";

describe("Trainingshalle (V19)", () => {
  it("nur mit genug EP und Gold; Stufe erhöht LP", () => {
    const s = stand();
    const h = s.gruppe[TORVIK]!;
    const kosten = trainingsKosten(1);

    h.ep = epFuerStufe(1) - 1;
    expect(trainiere(s, TORVIK).ok).toBe(false);
    expect(h.stufe).toBe(1);

    h.ep = epFuerStufe(1);
    s.gold = kosten - 1;
    expect(trainiere(s, TORVIK)).toEqual({ ok: false, grund: "Zu wenig Gold." });
    expect(h.stufe).toBe(1);
    expect(s.gold).toBe(kosten - 1);

    s.gold = kosten;
    const lpVorher = h.lp;
    const maxVorher = maxLp(h);
    expect(trainiere(s, TORVIK).ok).toBe(true);
    expect(h.stufe).toBe(2);
    expect(s.gold).toBe(0);
    expect(maxLp(h)).toBeGreaterThan(maxVorher);
    expect(h.lp).toBe(lpVorher + maxLp(h) - maxVorher);
  });
});

describe("Schmiede (V20)", () => {
  it("Kaufen & Verkaufen: Verkauf bringt weniger als der Kauf kostet", () => {
    const s = stand();
    const ware = schmiedeSortiment(s).find((g) => g.def === "kurzschwert")!;
    const preis = gegenstandWerte(ware).preis;
    expect(kaufen(s, ware).ok).toBe(true);
    expect(s.gold).toBe(1000 - preis);
    expect(s.rucksack).toEqual([{ def: "kurzschwert" }]);
    expect(verkaufen(s, 0).ok).toBe(true);
    expect(s.gold).toBeLessThan(1000);
    expect(s.rucksack).toEqual([]);
  });

  it("voller Rucksack oder zu wenig Gold → kein Kauf, Gold bleibt", () => {
    const s = stand();
    for (let i = 0; i < RUCKSACK_PLAETZE; i++) s.rucksack.push({ def: "heiltrank" });
    expect(kaufen(s, { def: "keule" }).ok).toBe(false);
    expect(s.gold).toBe(1000);
    expect(s.rucksack).toHaveLength(RUCKSACK_PLAETZE);
    s.rucksack.pop();
    s.gold = 3;
    expect(kaufen(s, { def: "keule" }).ok).toBe(false);
    expect(s.gold).toBe(3);
  });

  it("Schlüssel sind unverkäuflich", () => {
    const s = stand();
    s.rucksack.push({ def: "schluessel-keller" });
    expect(verkaufen(s, 0).ok).toBe(false);
    expect(s.rucksack).toHaveLength(1);
  });

  it("Sortiment am Anfang nur Seltenheit 1", () => {
    for (const g of schmiedeSortiment(stand())) expect(gegenstandWerte(g).def.seltenheit).toBe(1);
  });
});

describe("Magiergilde (V18)", () => {
  it("Mitgliedschaft nötig, nur eigene Schule ab Mindeststufe", () => {
    const s = stand();
    const hohe = Object.values(ZAUBER).find((z) => z.schule === "arkan" && z.stufe > 1)!;
    expect(kaufeZauber(s, MIRA, hohe.id).ok).toBe(false);
    expect(gildeBeitreten(s).ok).toBe(true);
    expect(s.gildeMitglied).toBe(true);
    expect(s.gold).toBe(950);
    expect(kaufeZauber(s, MIRA, hohe.id)).toEqual({ ok: false, grund: `Stufe ${hohe.stufe} nötig` });
    expect(kaufeZauber(s, TORVIK, "funke").ok).toBe(false);
    expect(kaufeZauber(s, HAGEN, hohe.id).ok).toBe(false);
    s.gruppe[MIRA]!.stufe = hohe.stufe;
    expect(kaufeZauber(s, MIRA, hohe.id).ok).toBe(true);
    expect(s.gruppe[MIRA]!.zauber).toContain(hohe.id);
    expect(s.gold).toBe(950 - hohe.preis);
  });
});

describe("Tempel & Gasthaus", () => {
  it("Wiederbeleben gratis auf leicht, sonst Gold", () => {
    for (const [schw, gratis] of [["leicht", true], ["normal", false]] as const) {
      const s = stand(1, schw);
      const h = s.gruppe[HAGEN]!;
      h.zustaende = ["tot"];
      h.lp = -20;
      expect(tempelWiederbeleben(s, HAGEN).ok).toBe(true);
      expect(h.zustaende).toEqual([]);
      expect(h.lp).toBe(maxLp(h));
      expect(s.gold === 1000).toBe(gratis);
    }
  });

  it("Spende segnet alle Lebenden einmal (kein Stapeln)", () => {
    const s = stand();
    spenden(s);
    spenden(s);
    for (const h of s.gruppe) expect(h.boni.filter((b) => b.wert === "ruestung")).toHaveLength(1);
  });

  it("Proviant kostet Gold, Gold nie negativ", () => {
    const s = stand();
    s.gold = 10;
    expect(kaufeProviant(s).ok).toBe(true);
    expect(kaufeProviant(s).ok).toBe(false);
    expect(s.gold).toBe(0);
    expect(s.proviant).toBe(15);
  });
});
