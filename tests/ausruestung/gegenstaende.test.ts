import { describe, expect, it } from "vitest";
import { GEGENSTAENDE, MATERIALIEN, OHNE_MATERIAL, ZUSAETZE } from "../../src/daten/gegenstaende";
import {
  anzahlVon, benutzeGegenstand, entferneGegenstand, FACKEL_SCHRITTE, gegenstandName, gegenstandWerte, hatGegenstand, kannAnlegen, lege,
  legeAb, nimmAuf, RUCKSACK_PLAETZE, stapele, stapeleRucksack, startRucksack, verbesserung, verkaufsPreis, wegwerfen,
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

  it("V69: ≥ 12 neue Grundtypen, Materialien Mithril & Drachen", () => {
    const neu = [
      "runenaxt", "flammenschwert", "schattendolch", "lichtkolben", "kristallstab", "drachenklinge", "elfenbogen", "sturmschleuder",
      "zwergenarmbrust", "mithrilhemd", "drachenschuppen", "runenrobe", "spiegelschild", "zwergenhelm", "runenring", "kristallamulett",
    ];
    for (const id of neu) expect(GEGENSTAENDE[id]?.platz, id).toBeDefined();
    expect(MATERIALIEN.mithril).toBeDefined();
    expect(MATERIALIEN.drache).toBeDefined();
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
    expect(legeAb(s, HAGEN, "schild")).toBe(true);
    expect(s.rucksack).toEqual([{ def: "holzschild" }]);
    expect(kannAnlegen(hagen, { def: "stab" })).toEqual({ ok: true });
    const torvik = s.gruppe[TORVIK]!;
    torvik.ausruestung.nah = { def: "zweihaender" };
    expect(kannAnlegen(torvik, { def: "holzschild" }).ok).toBe(false);
  });

  it("Anlegen aus dem Rucksack tauscht mit dem alten Gegenstand; verweigert mit Grund", () => {
    const s = stand();
    s.rucksack.push({ def: "kurzschwert" }, { def: "zweihaender" }, { def: "robe" });
    expect(lege(s, TORVIK, 0)).toEqual({ ok: true });
    expect(s.gruppe[TORVIK]!.ausruestung.nah).toEqual({ def: "kurzschwert" });
    expect(s.rucksack).toEqual([{ def: "streitaxt" }, { def: "zweihaender" }, { def: "robe" }]);
    // Mira darf keinen Zweihänder → nichts ändert sich
    expect(lege(s, MIRA, 1).ok).toBe(false);
    expect(s.rucksack).toHaveLength(3);
    expect(s.gruppe[MIRA]!.ausruestung.nah).toEqual({ def: "stab" });
    // auf leeren Platz anlegen → Rucksack schrumpft
    expect(lege(s, MIRA, 2).ok).toBe(true);
    expect(s.gruppe[MIRA]!.ausruestung.koerper).toEqual({ def: "robe" });
    expect(s.rucksack).toEqual([{ def: "streitaxt" }, { def: "zweihaender" }, { def: "robe" }]);
  });
});

describe("Gemeinsamer Rucksack (V20)", () => {
  it("höchstens 40 Plätze, nichts geht verloren (Aufnehmen, Ablegen, Tausch)", () => {
    const s = stand();
    for (let i = 0; i < RUCKSACK_PLAETZE; i++) expect(nimmAuf(s, { def: "keule" })).toBe(true);
    expect(nimmAuf(s, { def: "dolch" })).toBe(false);
    expect(nimmAuf(s, { def: "heiltrank" })).toBe(false);
    expect(s.rucksack).toHaveLength(RUCKSACK_PLAETZE);
    // Ablegen in vollen Rucksack → bleibt angelegt
    expect(legeAb(s, LYSA, "nah")).toBe(false);
    expect(s.gruppe[LYSA]!.ausruestung.nah).toEqual({ def: "dolch" });
    // Tausch geht auch bei vollem Rucksack: alter Gegenstand nimmt den Platz des neuen ein
    s.rucksack[RUCKSACK_PLAETZE - 1] = { def: "kurzschwert" };
    expect(lege(s, LYSA, RUCKSACK_PLAETZE - 1).ok).toBe(true);
    expect(s.rucksack).toHaveLength(RUCKSACK_PLAETZE);
    expect(s.rucksack[RUCKSACK_PLAETZE - 1]).toEqual({ def: "dolch" });
    expect(s.gruppe[LYSA]!.ausruestung.nah).toEqual({ def: "kurzschwert" });
  });

  it("V61: Tränke stapeln bis 20 je Platz, Rest auf neuen Platz", () => {
    const s = stand();
    for (let i = 0; i < 25; i++) expect(nimmAuf(s, { def: "heiltrank" })).toBe(true);
    expect(s.rucksack).toEqual([{ def: "heiltrank", anzahl: 20 }, { def: "heiltrank", anzahl: 5 }]);
    expect(nimmAuf(s, { def: "zaubertrank", anzahl: 3 })).toBe(true);
    expect(s.rucksack).toHaveLength(3);
    // Ausrüstung & veredelte Dinge stapeln nicht
    expect(nimmAuf(s, { def: "dolch" })).toBe(true);
    expect(nimmAuf(s, { def: "dolch" })).toBe(true);
    expect(s.rucksack).toHaveLength(5);
  });

  it("V61: voller Rucksack – Stapel mit Platz nimmt noch auf, sonst nichts (alles oder nichts)", () => {
    const s = stand();
    s.rucksack.push({ def: "heiltrank", anzahl: 18 });
    for (let i = 1; i < RUCKSACK_PLAETZE; i++) s.rucksack.push({ def: "keule" });
    expect(nimmAuf(s, { def: "heiltrank", anzahl: 2 })).toBe(true);
    expect(s.rucksack[0]).toEqual({ def: "heiltrank", anzahl: 20 });
    expect(nimmAuf(s, { def: "heiltrank" })).toBe(false);
    expect(nimmAuf(s, { def: "gegengift" })).toBe(false);
    expect(s.rucksack).toHaveLength(RUCKSACK_PLAETZE);
  });

  it("V61: Benutzen & Wegwerfen nehmen 1 vom Stapel, das letzte Stück macht den Platz frei", () => {
    const s = stand();
    s.rucksack.push({ def: "gegengift", anzahl: 2 }, { def: "keule" });
    s.gruppe[TORVIK]!.zustaende = ["vergiftet"];
    expect(benutzeGegenstand(s, 0, TORVIK).ok).toBe(true);
    expect(s.rucksack[0]).toEqual({ def: "gegengift" });
    expect(wegwerfen(s, 0).ok).toBe(true);
    expect(s.rucksack).toEqual([{ def: "keule" }]);
  });

  it("V61: alte Stände werden zu Stapeln zusammengeführt (Reihenfolge bleibt, nichts geht verloren)", () => {
    const alt = [{ def: "heiltrank" }, { def: "heiltrank" }, { def: "dolch" }, { def: "heiltrank", anzahl: 19 }, { def: "rolle-schlaf" }];
    expect(stapele(alt)).toEqual([{ def: "heiltrank", anzahl: 20 }, { def: "dolch" }, { def: "heiltrank" }, { def: "rolle-schlaf" }]);
    const s = stand();
    s.rucksack = alt;
    stapeleRucksack(s);
    expect(s.rucksack.reduce((a, g) => a + anzahlVon(g), 0)).toBe(23);
  });

  it("V63: Fackel brennt 60 Schritte (verlängert nur), im Kampf nicht; Start mit 2 Fackeln", () => {
    expect(startRucksack()).toEqual([{ def: "fackel", anzahl: 2 }]);
    const s = stand();
    s.rucksack = startRucksack();
    expect(benutzeGegenstand(s, 0, TORVIK)).toEqual({ ok: true, meldungen: [{ text: "Die Fackel brennt.", ton: "zauber-licht" }] });
    expect(s.licht).toBe(FACKEL_SCHRITTE);
    expect(s.rucksack).toEqual([{ def: "fackel" }]);
    s.licht = 90;
    expect(benutzeGegenstand(s, 0, TORVIK).ok).toBe(true);
    expect(s.licht).toBe(90);
    expect(s.rucksack).toEqual([]);
    s.rucksack = [{ def: "fackel" }];
    s.kampf = { gruppe: [], ebene: 1, rng: 1 };
    expect(benutzeGegenstand(s, 0, TORVIK).ok).toBe(false);
    expect(s.rucksack).toHaveLength(1);
  });

  it("Schlüssel: nicht wegwerfbar, finden & entfernen", () => {
    const s = stand();
    s.rucksack.push({ def: "schluessel-mine" }, { def: "keule" });
    expect(wegwerfen(s, 0).ok).toBe(false);
    expect(wegwerfen(s, 1).ok).toBe(true);
    expect(s.rucksack).toEqual([{ def: "schluessel-mine" }]);
    expect(hatGegenstand(s, "schluessel-mine")).toBe(true);
    expect(hatGegenstand(s, "streitaxt")).toBe(true); // angelegt zählt mit
    expect(entferneGegenstand(s, "schluessel-mine")).toBe(true);
    expect(hatGegenstand(s, "schluessel-mine")).toBe(false);
    expect(entferneGegenstand(s, "schluessel-mine")).toBe(false);
  });
});

describe("Auftrags-Gegenstände (V60)", () => {
  it("nicht anlegbar, nicht wegwerfbar, kein Preis", () => {
    const s = stand();
    const auftraege = Object.values(GEGENSTAENDE).filter((d) => d.art === "quest");
    for (const d of auftraege) {
      expect(d.platz, d.id).toBeUndefined();
      expect(d.preis, d.id).toBe(0);
      s.rucksack = [{ def: d.id }];
      expect(lege(s, TORVIK, 0).ok, d.id).toBe(false);
      expect(wegwerfen(s, 0).ok, d.id).toBe(false);
      expect(benutzeGegenstand(s, 0, TORVIK).ok, d.id).toBe(false);
      expect(s.rucksack).toEqual([{ def: d.id }]);
      expect(verkaufsPreis({ def: d.id })).toBe(0);
    }
  });
});

describe("Verbesserung (V51)", () => {
  it("Waffe: Ø-Schaden, Rüstung: Rüstungswert, Schmuck: Summe der Boni – jeweils ggü. dem Stück am Platz", () => {
    const s = stand();
    const torvik = s.gruppe[TORVIK]!; // Streitaxt 2–8 (Ø 5), Lederrüstung 3
    expect(verbesserung(torvik, { def: "zweihaender" })).toBe(5); // Ø 9,5 − 5 = 4,5 → 5
    expect(verbesserung(torvik, { def: "kurzschwert" })).toBe(-1); // Ø 4 − 5
    expect(verbesserung(torvik, { def: "streitaxt" })).toBe(0);
    expect(verbesserung(torvik, { def: "kettenhemd", material: "eisen" })).toBe(4); // 7 − 3
    expect(verbesserung(torvik, { def: "holzschild" })).toBe(1); // leerer Platz zählt 0
    torvik.ausruestung.ring = { def: "kupferring" }; // Glück +1
    expect(verbesserung(torvik, { def: "silberring" })).toBe(1); // Geschick +1, Rüstung 1 → 2 − 1
    expect(verbesserung(torvik, { def: "kupferring", zusatz: "staerke" })).toBe(2);
    expect(verbesserung(torvik, { def: "heiltrank" })).toBe(0);
  });
});

describe("Tränke & Rollen", () => {
  it("V50: tote Helden heilt kein Trank, Trank bleibt im Rucksack", () => {
    const s = stand();
    const hagen = s.gruppe[HAGEN]!;
    hagen.zustaende = ["tot"];
    hagen.lp = -15;
    s.rucksack.push({ def: "heiltrank" });
    expect(benutzeGegenstand(s, 0, HAGEN)).toEqual({ ok: false, grund: "Hagen ist tot. Nur Erwecken hilft." });
    expect(hagen.lp).toBe(-15);
    expect(hagen.zustaende).toEqual(["tot"]);
    expect(s.rucksack).toHaveLength(1);
  });

  it("Heiltrank heilt bis zum Maximum und wird verbraucht", () => {
    const s = stand();
    const torvik = s.gruppe[TORVIK]!;
    const voll = torvik.lp;
    torvik.lp = 1;
    torvik.zustaende = ["vergiftet"];
    s.rucksack.push({ def: "grosser-heiltrank" });
    const r = benutzeGegenstand(s, 0, TORVIK);
    expect(r.ok).toBe(true);
    expect(torvik.lp).toBe(Math.min(voll, 61));
    expect(torvik.zustaende).toEqual([]);
    expect(s.rucksack).toEqual([]);
  });

  it("Trank, der nichts bewirkt, bleibt im Rucksack", () => {
    const s = stand();
    s.rucksack.push({ def: "gegengift" });
    expect(benutzeGegenstand(s, 0, LYSA).ok).toBe(false);
    expect(s.rucksack).toHaveLength(1);
  });

  it("Rolle lehrt nur passende Schule ab Mindeststufe", () => {
    const s = stand();
    const stufe = ZAUBER.eispfeil!.stufe;
    s.rucksack.push({ def: "rolle-eispfeil" });
    expect(benutzeGegenstand(s, 0, HAGEN).ok).toBe(false);
    const mira = s.gruppe[MIRA]!;
    if (stufe > 1) {
      expect(benutzeGegenstand(s, 0, MIRA)).toEqual({ ok: false, grund: `Stufe ${stufe} nötig` });
      expect(s.rucksack).toHaveLength(1);
    }
    mira.stufe = stufe;
    expect(benutzeGegenstand(s, 0, MIRA).ok).toBe(true);
    expect(mira.zauber).toContain("eispfeil");
    expect(s.rucksack).toHaveLength(0);
  });
});
