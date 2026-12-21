import { describe, expect, it } from "vitest";
import { GEGENSTAENDE, MATERIALIEN, OHNE_MATERIAL, ZUSAETZE } from "../../src/daten/gegenstaende";
import {
  benutzeGegenstand, gegenstandName, gegenstandWerte, gib, INVENTAR_MAX, kannAnlegen, lege, legeAb, nimmAuf, verkaufsPreis, wegwerfen,
} from "../../src/engine/gegenstaende";
import { ZAUBER } from "../../src/daten/zauber";
import { SYMBOL_IDS } from "../../src/ui/symbole";
import { HAGEN, LYSA, MIRA, stand, TORVIK } from "./hilfe";

describe("Gegenstand-Daten", () => {
  it("feste ids aus docs/architektur.md existieren, Rolle je Zauber", () => {
    const fest = [
      "streitaxt", "wurfaxt", "lederruestung", "dolch", "kurzbogen", "keule", "schleuder", "kettenhemd", "holzschild", "stab", "robe",
      "schluessel-keller", "schluessel-mine", "schluessel-kristall", "sonnenkristall", "heiltrank", "zaubertrank", "gegengift",
    ];
    for (const id of fest) expect(GEGENSTAENDE[id], id).toBeDefined();
    for (const z of Object.keys(ZAUBER)) expect(GEGENSTAENDE[`rolle-${z}`]?.rolle?.zauber, z).toBe(z);
    expect(GEGENSTAENDE.sonnenkristall!.art).toBe("quest");
  });

  it("jede Fernwaffe hat ein Geschoss, jedes Icon ein Symbol", () => {
    for (const d of Object.values(GEGENSTAENDE)) {
      if (d.platz === "fern") expect(d.geschoss, d.id).toBeDefined();
      expect(SYMBOL_IDS, d.id).toContain(d.icon);
    }
  });

  it("Name & Werte mit Material und Zusatz", () => {
    const g = { def: "langschwert", material: "stahl", zusatz: "staerke" };
    expect(gegenstandName(g)).toBe("Stahl-Langschwert der Stärke");
    const w = gegenstandWerte(g);
    expect(w.schaden).toEqual([5, 11]);
    expect(w.boni.kraft).toBe(2);
    expect(gegenstandName({ def: "kurzbogen", zusatz: "flammen" })).toBe("Flammen-Kurzbogen");
    expect(gegenstandWerte({ def: "kettenhemd", material: "eisen", zusatz: "schutz" }).ruestung).toBe(8);
  });

  it("V20: Verkaufspreis < Kaufpreis für jede Kombination", () => {
    for (const d of Object.values(GEGENSTAENDE)) {
      const mats = [undefined, ...Object.keys(MATERIALIEN).filter((m) => d.platz && !OHNE_MATERIAL[d.id] && MATERIALIEN[m]!.fuer.includes(d.platz))];
      const zus = [undefined, ...Object.keys(ZUSAETZE).filter((z) => d.platz && ZUSAETZE[z]!.fuer.includes(d.platz))];
      for (const material of mats) {
        for (const zusatz of zus) {
          const g = { def: d.id, material, zusatz };
          expect(verkaufsPreis(g)).toBeGreaterThanOrEqual(0);
          if (gegenstandWerte(g).preis > 0) expect(verkaufsPreis(g), gegenstandName(g)).toBeLessThan(gegenstandWerte(g).preis);
        }
      }
    }
  });
});

describe("kannAnlegen (V18)", () => {
  it("Startausrüstung passt zu jedem Helden", () => {
    const s = stand();
    for (const h of s.gruppe) {
      for (const g of Object.values(h.ausruestung)) expect(kannAnlegen(h, g!), `${h.name} ${g!.def}`).toEqual({ ok: true });
    }
  });

  it("Klasse: Zauberin darf kein Kurzschwert", () => {
    const mira = stand().gruppe[MIRA]!;
    expect(kannAnlegen(mira, { def: "kurzschwert" })).toEqual({ ok: false, grund: "Nur für Barbar, Dieb." });
    expect(kannAnlegen(mira, { def: "lederruestung" }).ok).toBe(false);
  });

  it("Mindestwert zählt Boni der übrigen Ausrüstung, nicht den eigenen Platz", () => {
    const hagen = stand().gruppe[HAGEN]!; // Kraft 13
    expect(kannAnlegen(hagen, { def: "kriegshammer" })).toEqual({ ok: false, grund: "Kraft 14 nötig" });
    // Kraft-Bonus auf der Waffe, die ersetzt würde, zählt nicht
    hagen.ausruestung.nah = { def: "streitkolben", zusatz: "staerke" };
    expect(kannAnlegen(hagen, { def: "kriegshammer" }).ok).toBe(false);
    // Ring der Stärke bleibt angelegt → reicht
    hagen.ausruestung.ring = { def: "kupferring", zusatz: "staerke" };
    expect(kannAnlegen(hagen, { def: "kriegshammer" })).toEqual({ ok: true });
  });

  it("Mindeststufe", () => {
    const mira = stand().gruppe[MIRA]!;
    expect(kannAnlegen(mira, { def: "sternenrobe" })).toEqual({ ok: false, grund: "Stufe 4 nötig" });
    mira.stufe = 4;
    expect(kannAnlegen(mira, { def: "sternenrobe" })).toEqual({ ok: true });
  });

  it("Zweihand ⊥ Schild – in beide Richtungen", () => {
    const s = stand();
    const hagen = s.gruppe[HAGEN]!;
    expect(kannAnlegen(hagen, { def: "stab" }).ok).toBe(false);
    expect(legeAb(hagen, "schild")).toBe(true);
    expect(kannAnlegen(hagen, { def: "stab" })).toEqual({ ok: true });
    const torvik = s.gruppe[TORVIK]!;
    torvik.ausruestung.nah = { def: "zweihaender" };
    expect(kannAnlegen(torvik, { def: "holzschild" }).ok).toBe(false);
  });

  it("lege tauscht mit dem alten Gegenstand; verweigert mit Grund", () => {
    const s = stand();
    const torvik = s.gruppe[TORVIK]!;
    torvik.inventar.push({ def: "kurzschwert" }, { def: "robe" });
    expect(lege(torvik, 0)).toEqual({ ok: true });
    expect(torvik.ausruestung.nah).toEqual({ def: "kurzschwert" });
    expect(torvik.inventar).toEqual([{ def: "streitaxt" }, { def: "robe" }]);
    const mira = s.gruppe[MIRA]!;
    mira.inventar.push({ def: "zweihaender" });
    expect(lege(mira, 0).ok).toBe(false);
    expect(mira.inventar).toEqual([{ def: "zweihaender" }]);
    expect(mira.ausruestung.nah).toEqual({ def: "stab" });
  });
});

describe("Inventar (V20)", () => {
  it("höchstens 12 je Held, nichts geht verloren", () => {
    const s = stand();
    for (let i = 0; i < INVENTAR_MAX; i++) expect(nimmAuf(s, LYSA, { def: "heiltrank" })).toBe(true);
    expect(nimmAuf(s, LYSA, { def: "dolch" })).toBe(false);
    const lysa = s.gruppe[LYSA]!;
    expect(lysa.inventar).toHaveLength(INVENTAR_MAX);
    // Ablegen in vollen Rucksack → bleibt angelegt
    expect(legeAb(lysa, "nah")).toBe(false);
    expect(lysa.ausruestung.nah).toEqual({ def: "dolch" });
    // Geben an vollen Rucksack → bleibt beim Geber
    s.gruppe[TORVIK]!.inventar.push({ def: "keule" });
    expect(gib(s, TORVIK, 0, LYSA)).toBe(false);
    expect(s.gruppe[TORVIK]!.inventar).toEqual([{ def: "keule" }]);
  });

  it("Schlüssel kann man nicht wegwerfen", () => {
    const h = stand().gruppe[LYSA]!;
    h.inventar.push({ def: "schluessel-mine" }, { def: "keule" });
    expect(wegwerfen(h, 0).ok).toBe(false);
    expect(wegwerfen(h, 1).ok).toBe(true);
    expect(h.inventar).toEqual([{ def: "schluessel-mine" }]);
  });
});

describe("Tränke & Rollen", () => {
  it("Heiltrank heilt bis zum Maximum und wird verbraucht", () => {
    const s = stand();
    const torvik = s.gruppe[TORVIK]!;
    const voll = torvik.lp;
    torvik.lp = 1;
    torvik.zustaende = ["vergiftet"];
    s.gruppe[LYSA]!.inventar.push({ def: "grosser-heiltrank" });
    const r = benutzeGegenstand(s, LYSA, 0, TORVIK);
    expect(r.ok).toBe(true);
    expect(torvik.lp).toBe(Math.min(voll, 61));
    expect(torvik.zustaende).toEqual([]);
    expect(s.gruppe[LYSA]!.inventar).toEqual([]);
  });

  it("Rolle lehrt nur passende Schule ab Mindeststufe", () => {
    const s = stand();
    const stufe = ZAUBER.eispfeil!.stufe;
    s.gruppe[HAGEN]!.inventar.push({ def: "rolle-eispfeil" });
    expect(benutzeGegenstand(s, HAGEN, 0).ok).toBe(false);
    const mira = s.gruppe[MIRA]!;
    mira.inventar.push({ def: "rolle-eispfeil" });
    if (stufe > 1) {
      expect(benutzeGegenstand(s, MIRA, 0)).toEqual({ ok: false, grund: `Stufe ${stufe} nötig` });
      expect(mira.inventar).toHaveLength(1);
    }
    mira.stufe = stufe;
    expect(benutzeGegenstand(s, MIRA, 0).ok).toBe(true);
    expect(mira.zauber).toContain("eispfeil");
    expect(mira.inventar).toHaveLength(0);
  });
});
