import { describe, expect, it } from "vitest";
import { MONSTER } from "../../src/daten/monster";
import { aktiverHeld, handle, kannAktion, schnellkampf, standardAktion, starteKampf, weiter, type KampfEreignis } from "../../src/engine/kampf";
import { effektiveWerte } from "../../src/regeln/formeln";
import { kampfStart, testStand } from "./hilfe";

describe("Initiative (V29)", () => {
  it("Reihenfolge nach Tempo, Gleichstand Held vor Monster", () => {
    // Koboldschütze hat Tempo 12 wie Torvik und Mira
    expect(MONSTER.koboldschuetze!.tempo).toBe(12);
    for (let seed = 1; seed <= 20; seed++) {
      const s = testStand("normal", seed);
      const k = starteKampf(s, kampfStart([{ monster: "koboldschuetze", anzahl: 2 }, { monster: "schleim", anzahl: 1 }], seed));
      weiter(k, s);
      const tempo = k.reihenfolge.map((t) => (t.art === "held" ? effektiveWerte(s.gruppe[t.index]!).tempo : MONSTER[k.monster[t.nr]!.def]!.tempo));
      expect(tempo).toEqual([...tempo].sort((a, b) => b - a));
      const letzterHeld12 = Math.max(...k.reihenfolge.map((t, i) => (t.art === "held" && tempo[i] === 12 ? i : -1)));
      const ersterSchuetze = k.reihenfolge.findIndex((t) => t.art === "monster" && k.monster[t.nr]!.def === "koboldschuetze");
      expect(letzterHeld12).toBeLessThan(ersterSchuetze);
      // schnellster Held (Lysa, Tempo 17) ist zuerst dran
      expect(aktiverHeld(k, s)).toBe(1);
    }
  });

  it("bewusstlose und schlafende Helden handeln nicht", () => {
    const s = testStand();
    s.gruppe[2]!.lp = 0;
    s.gruppe[2]!.zustaende = ["bewusstlos"];
    const k = starteKampf(s, kampfStart([{ monster: "schleim", anzahl: 3 }]));
    weiter(k, s);
    const helden = k.reihenfolge.flatMap((t) => (t.art === "held" ? [t.index] : []));
    expect(helden).not.toContain(2);
    // Lysa ist dran und schläft plötzlich ein → sie wird übersprungen
    expect(aktiverHeld(k, s)).toBe(1);
    s.gruppe[1]!.zustaende = ["schlaeft"];
    expect(aktiverHeld(k, s)).toBeNull();
    weiter(k, s);
    expect(aktiverHeld(k, s)).not.toBe(1);
  });
});

describe("Nah- & Fernkampf (V29, V33)", () => {
  it("Angreifen nur auf Entfernung 1", () => {
    const s = testStand();
    const k = starteKampf(s, kampfStart([{ monster: "schleim", anzahl: 2 }]));
    weiter(k, s);
    expect(k.monster.every((m) => m.entfernung === 3)).toBe(true);
    expect(kannAktion(k, s, "angreifen").ok).toBe(false);
    const lp = k.monster.map((m) => m.lp);
    expect(handle(k, s, { art: "angreifen", ziel: 0 })).toEqual([]);
    expect(k.monster.map((m) => m.lp)).toEqual(lp);

    // Monster auf Entfernung 1 → Angriff möglich
    k.monster[0]!.entfernung = 1;
    expect(kannAktion(k, s, "angreifen").ok).toBe(true);
    const ev = handle(k, s, { art: "angreifen", ziel: 0 });
    expect(ev.some((e) => e.art === "nahkampf" && e.ziel === 0)).toBe(true);
  });

  it("Schießen: alle Helden mit Fernwaffe schießen auf Entfernung 3, ohne Fernwaffe kein Schuss", () => {
    const s = testStand();
    delete s.gruppe[3]!.ausruestung.fern; // Mira ohne Schleuder
    const inventar = s.gruppe.map((h) => [...h.inventar]);
    const k = starteKampf(s, kampfStart([{ monster: "steingolem", anzahl: 1 }]));
    weiter(k, s);
    expect(k.monster[0]!.entfernung).toBe(3);
    const ev = handle(k, s, { art: "schiessen", ziel: 0 });
    const schuetzen = ev.filter((e): e is Extract<KampfEreignis, { art: "schuss" }> => e.art === "schuss").map((e) => e.held);
    expect([...schuetzen].sort()).toEqual([0, 1, 2]);
    expect(schuetzen).not.toContain(3);
    expect(s.gruppe.map((h) => h.inventar)).toEqual(inventar); // ⊥ Munition
  });

  it("schlafende oder bewusstlose Helden schießen nicht", () => {
    const s = testStand();
    const k = starteKampf(s, kampfStart([{ monster: "steingolem", anzahl: 1 }]));
    weiter(k, s);
    s.gruppe[0]!.zustaende = ["schlaeft"];
    s.gruppe[2]!.lp = -1;
    s.gruppe[2]!.zustaende = ["bewusstlos"];
    const ev = handle(k, s, { art: "schiessen", ziel: 0 });
    const schuetzen = ev.flatMap((e) => (e.art === "schuss" ? [e.held] : []));
    expect([...schuetzen].sort()).toEqual([1, 3]);
  });

  it("ohne jede Fernwaffe ist Schießen nicht möglich", () => {
    const s = testStand();
    for (const h of s.gruppe) delete h.ausruestung.fern;
    const k = starteKampf(s, kampfStart([{ monster: "schleim", anzahl: 1 }]));
    weiter(k, s);
    expect(kannAktion(k, s, "schiessen").ok).toBe(false);
    expect(handle(k, s, { art: "schiessen", ziel: 0 })).toEqual([]);
  });
});

describe("Schnellkampf", () => {
  it("Kleriker heilt den schwächsten Helden unter 40 %, Zauberin zaubert, sonst Schießen", () => {
    const s = testStand();
    const k = starteKampf(s, kampfStart([{ monster: "schleim", anzahl: 2 }]));
    weiter(k, s);
    s.gruppe[0]!.lp = 5; // Torvik 5/20
    s.gruppe[3]!.lp = 1; // Mira am schwächsten
    expect(standardAktion(k, s, 2)).toEqual({ art: "zaubern", zauber: "heilen", zielHeld: 3 });
    expect(standardAktion(k, s, 3)).toMatchObject({ art: "zaubern", zauber: "funke" });
    s.gruppe[3]!.zp = 0;
    expect(standardAktion(k, s, 3)).toMatchObject({ art: "schiessen" });
    s.gruppe[2]!.zp = 0;
    expect(standardAktion(k, s, 2)).toMatchObject({ art: "schiessen" });
  });
});

describe("Schwierigkeit (V17)", () => {
  it("Anzahl ± 1 in der größten Gruppe (≥ 1), LP × Faktor, Endgegner bleibt einzeln", () => {
    const gruppe = [{ monster: "kobold", anzahl: 3 }, { monster: "riesenratte", anzahl: 1 }, { monster: "morvan", anzahl: 1 }];
    const zaehle = (sw: "leicht" | "normal" | "schwer") => {
      const k = starteKampf(testStand(sw), kampfStart(gruppe));
      const n = (id: string) => k.monster.filter((m) => m.def === id);
      return { kobold: n("kobold").length, ratte: n("riesenratte").length, morvan: n("morvan").length, lp: n("kobold")[0]!.maxLp };
    };
    expect(zaehle("leicht")).toEqual({ kobold: 2, ratte: 1, morvan: 1, lp: Math.round(MONSTER.kobold!.lp * 0.7) });
    expect(zaehle("normal")).toEqual({ kobold: 3, ratte: 1, morvan: 1, lp: MONSTER.kobold!.lp });
    expect(zaehle("schwer")).toEqual({ kobold: 4, ratte: 1, morvan: 1, lp: Math.round(MONSTER.kobold!.lp * 1.4) });
    // nur 1 Monster: leicht bleibt 1
    const einzeln = starteKampf(testStand("leicht"), kampfStart([{ monster: "schleim", anzahl: 1 }]));
    expect(einzeln.monster.length).toBe(1);
  });

  it("Monster-Schaden × Faktor", () => {
    const max = { leicht: 0, schwer: 0 };
    for (const sw of ["leicht", "schwer"] as const) {
      for (let seed = 1; seed <= 30; seed++) {
        const s = testStand(sw, seed);
        const k = starteKampf(s, kampfStart([{ monster: "kobold", anzahl: 2 }], seed));
        let ev = weiter(k, s);
        while (!k.ergebnis) {
          for (const e of ev) if (e.art === "monsterAngriff" && e.treffer && !e.krit) max[sw] = Math.max(max[sw], e.schaden);
          ev = handle(k, s, { art: "abwehren" });
        }
      }
    }
    const [, hoch] = MONSTER.kobold!.angriff.schaden;
    expect(max.leicht).toBeLessThanOrEqual(Math.round(hoch * 0.6));
    expect(max.schwer).toBeGreaterThan(hoch);
    expect(max.schwer).toBeLessThanOrEqual(Math.round(hoch * 1.3));
  });
});

describe("Determinismus (V1)", () => {
  it("gleicher Seed + gleiche Eingaben → gleiches Ergebnis", () => {
    const lauf = () => {
      const s = testStand("normal", 7);
      const k = starteKampf(s, kampfStart([{ monster: "kobold", anzahl: 2 }, { monster: "koboldschuetze", anzahl: 2 }], 4242));
      const ev = weiter(k, s);
      while (!k.ergebnis) ev.push(...schnellkampf(k, s));
      return { ev, s, monster: k.monster, ergebnis: k.ergebnis };
    };
    const a = lauf();
    const b = lauf();
    expect(a.ev.length).toBeGreaterThan(0);
    expect(b).toEqual(a);
    expect(a.s.kampf).toBeUndefined();
  });

  it("Reload mitten im Kampf → Gruppe & Ablauf wie bei Kampfbeginn (V11)", () => {
    const s = testStand("normal", 7);
    s.edelsteine = 4;
    const start = kampfStart([{ monster: "kobold", anzahl: 3 }], 555);
    const k1 = starteKampf(s, start);
    expect(s.kampf?.helden).toEqual(s.gruppe);
    expect(s.kampf?.edelsteine).toBe(4);
    const vorher = structuredClone(s.gruppe);
    const ev1 = weiter(k1, s);
    while (!k1.ergebnis && JSON.stringify(s.gruppe) === JSON.stringify(vorher)) ev1.push(...schnellkampf(k1, s));
    expect(s.gruppe).not.toEqual(vorher);

    // gespeicherter Stand mitten im Kampf → neu laden
    const geladen = structuredClone(s);
    geladen.edelsteine = 1; // mitten im Kampf für Zauber ausgegeben
    geladen.kampf = structuredClone(start);
    const k2 = starteKampf(geladen, geladen.kampf);
    expect(geladen.gruppe).toEqual(vorher);
    expect(geladen.edelsteine).toBe(4);
    const frisch = testStand("normal", 7);
    frisch.edelsteine = 4;
    expect(weiter(k2, geladen)).toEqual(weiter(starteKampf(frisch, kampfStart([{ monster: "kobold", anzahl: 3 }], 555)), frisch));
  });

  it("Sieg verteilt EP an nicht tote Helden und setzt das Flag", () => {
    const s = testStand("leicht", 3);
    s.gruppe[3]!.zustaende = ["tot"];
    s.gruppe[3]!.lp = -20;
    const k = starteKampf(s, kampfStart([{ monster: "riesenratte", anzahl: 2 }], 5, { flag: "ratten-weg" }));
    weiter(k, s);
    while (!k.ergebnis) schnellkampf(k, s);
    expect(k.ergebnis).toBe("sieg");
    expect(s.flags).toContain("ratten-weg");
    const ep = MONSTER.riesenratte!.ep; // leicht: 2 − 1 = 1 Ratte
    expect(s.gruppe.map((h) => h.ep)).toEqual([Math.floor(ep / 3), Math.floor(ep / 3), Math.floor(ep / 3), 0]);
    expect(s.statistik.siege).toBe(1);
  });
});
