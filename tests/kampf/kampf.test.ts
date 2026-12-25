import { describe, expect, it } from "vitest";
import { MONSTER } from "../../src/daten/monster";
import { aktiverHeld, handle, kannAktion, schnellkampf, standardAktion, starteKampf, weiter, type KampfEreignis } from "../../src/engine/kampf";
import { effektiveWerte, maxZp } from "../../src/regeln/formeln";
import { monsterZug } from "../../src/engine/kampf/monsterzug";
import { WARTET } from "../../src/engine/kampf";
import { karte } from "../../src/engine/spiel";
import { istBegehbar, kanteAktuell, schritt } from "../../src/engine/welt/karte";
import type { Spielstand } from "../../src/typen";
import { kampfStart, testStand } from "./hilfe";

describe("Initiative (V29, V84)", () => {
  it("leicht & normal: feste Reihenfolge – Helden der Reihe nach, dann die Monster, ohne Tempo", () => {
    for (const sw of ["leicht", "normal"] as const) {
      for (let seed = 1; seed <= 10; seed++) {
        const s = testStand(sw, seed);
        // Höhlenspinne (Tempo 14) ist schneller als Tom (12), Ben & Ida – handelt trotzdem nach allen Helden
        const k = starteKampf(s, kampfStart([{ monster: "hoehlenspinne", anzahl: 2 }, { monster: "koboldschuetze", anzahl: 1 }], seed));
        weiter(k, s);
        expect(k.reihenfolge).toEqual([
          { art: "held", index: 0 }, { art: "held", index: 1 }, { art: "held", index: 2 }, { art: "held", index: 3 },
          ...k.monster.filter((m) => m.entfernung <= 3).map((m) => ({ art: "monster", nr: m.nr })),
        ]);
        expect(aktiverHeld(k, s)).toBe(0);
      }
    }
  });

  it("normal: Endgegner handelt zweimal, der 2. Zug kommt zuletzt", () => {
    const s = testStand("normal");
    const k = starteKampf(s, kampfStart([{ monster: "morvan", anzahl: 1 }], 5, { endgegner: true }));
    weiter(k, s);
    expect(k.reihenfolge.slice(4)).toEqual([{ art: "monster", nr: 0 }, { art: "monster", nr: 0 }]);
  });

  it("schwer: Reihenfolge nach Tempo, Gleichstand Held vor Monster", () => {
    // Koboldschütze hat Tempo 12 wie Torvik und Mira
    expect(MONSTER.koboldschuetze!.tempo).toBe(12);
    for (let seed = 1; seed <= 20; seed++) {
      const s = testStand("schwer", seed);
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
    // Tom ist dran (feste Reihenfolge, V84) und schläft plötzlich ein → er wird übersprungen
    expect(aktiverHeld(k, s)).toBe(0);
    s.gruppe[0]!.zustaende = ["schlaeft"];
    expect(aktiverHeld(k, s)).toBeNull();
    weiter(k, s);
    expect(aktiverHeld(k, s)).toBe(1);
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
    s.rucksack = [{ def: "heiltrank" }];
    const k = starteKampf(s, kampfStart([{ monster: "steingolem", anzahl: 1 }]));
    weiter(k, s);
    expect(k.monster[0]!.entfernung).toBe(3);
    const ev = handle(k, s, { art: "schiessen", ziel: 0 });
    const schuetzen = ev.filter((e): e is Extract<KampfEreignis, { art: "schuss" }> => e.art === "schuss").map((e) => e.held);
    expect([...schuetzen].sort()).toEqual([0, 1, 2]);
    expect(schuetzen).not.toContain(3);
    expect(s.rucksack).toEqual([{ def: "heiltrank" }]); // ⊥ Munition
  });

  it("vorderste Reihe auf Entfernung 1 → kein Schuss, auch nicht auf hintere Monster", () => {
    const s = testStand();
    const k = starteKampf(s, kampfStart([{ monster: "steingolem", anzahl: 2 }]));
    weiter(k, s);
    k.monster[0]!.entfernung = 1;
    k.monster[1]!.entfernung = 3;
    for (const h of s.gruppe) h.fernZauber = "";
    expect(kannAktion(k, s, "schiessen")).toEqual({ ok: false, grund: "Zu nah zum Schießen." });
    expect(handle(k, s, { art: "schiessen", ziel: 1 })).toEqual([]);
  });

  it("V147: Fernangriff – Schützen schießen, die Zauberin wirkt ihren Zauber, danach ist niemand mehr dran", () => {
    const s = testStand();
    const k = starteKampf(s, kampfStart([{ monster: "steingolem", anzahl: 1 }]));
    weiter(k, s);
    const runde = k.runde;
    const ev = handle(k, s, { art: "schiessen", ziel: 0 });
    const schuetzen = ev.flatMap((e) => (e.art === "schuss" ? [e.held] : []));
    expect([...schuetzen].sort()).toEqual([0, 1, 2]);
    expect(s.gruppe[3]!.zp).toBeLessThan(maxZp(s.gruppe[3]!));
    // alle haben gehandelt → die nächste Runde beginnt (oder der Golem ist schon besiegt)
    expect(k.runde > runde || !!k.ergebnis).toBe(true);
  });

  it("V147: im Zauberbuch keinen Zauber gewählt → die Zauberin zaubert beim Fernangriff nicht", () => {
    const s = testStand();
    delete s.gruppe[3]!.ausruestung.fern;
    s.gruppe[3]!.fernZauber = "";
    const k = starteKampf(s, kampfStart([{ monster: "steingolem", anzahl: 1 }]));
    weiter(k, s);
    const zp = s.gruppe[3]!.zp;
    handle(k, s, { art: "schiessen", ziel: 0 });
    expect(s.gruppe[3]!.zp).toBe(zp);
  });

  it("Schuss auf hintere Reihe → Ziel wechselt in die vorderste Reihe", () => {
    const s = testStand();
    const k = starteKampf(s, kampfStart([{ monster: "steingolem", anzahl: 2 }]));
    weiter(k, s);
    k.monster[0]!.entfernung = 2;
    k.monster[1]!.entfernung = 3;
    expect(kannAktion(k, s, "schiessen").ok).toBe(true);
    const ev = handle(k, s, { art: "schiessen", ziel: 1 });
    const ziele = ev.flatMap((e) => (e.art === "schuss" ? [e.ziel] : []));
    expect(ziele.length).toBeGreaterThan(0);
    expect(new Set(ziele)).toEqual(new Set([0]));
  });

  it("Monster-Schütze auf Entfernung 1 greift im Nahkampf an", () => {
    const s = testStand();
    const k = starteKampf(s, kampfStart([{ monster: "koboldschuetze", anzahl: 1 }]));
    const m = k.monster[0]!;
    const angriff = (entfernung: number) => {
      m.entfernung = entfernung;
      const ev: KampfEreignis[] = [];
      monsterZug(k, s, m, ev);
      return ev.find((e) => e.art === "monsterAngriff") as Extract<KampfEreignis, { art: "monsterAngriff" }>;
    };
    expect(angriff(1).fern).toBe(false);
    expect(angriff(3).fern).toBe(true);
  });

  it("Schnellkampf schießt nie auf Entfernung 1", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = testStand("normal", seed);
      const k = starteKampf(s, kampfStart([{ monster: "kobold", anzahl: 3 }, { monster: "koboldschuetze", anzahl: 2 }], seed));
      weiter(k, s);
      while (!k.ergebnis) {
        const entfernung = new Map(k.monster.map((m) => [m.nr, m.entfernung]));
        for (const e of schnellkampf(k, s)) {
          if (e.art === "schuss") expect(entfernung.get(e.ziel)).toBeGreaterThan(1);
          if (e.art === "bewegung") entfernung.set(e.monster, e.entfernung);
        }
      }
    }
  });

  it("schlafende oder bewusstlose Helden schießen nicht", () => {
    const s = testStand();
    const k = starteKampf(s, kampfStart([{ monster: "steingolem", anzahl: 1 }]));
    weiter(k, s);
    s.gruppe[1]!.zustaende = ["schlaeft"];
    s.gruppe[2]!.lp = -1;
    s.gruppe[2]!.zustaende = ["bewusstlos"];
    const ev = handle(k, s, { art: "schiessen", ziel: 0 });
    // Ida (3) hat zu Beginn keine Fernwaffe
    const schuetzen = ev.flatMap((e) => (e.art === "schuss" ? [e.held] : []));
    expect([...schuetzen].sort()).toEqual([0]);
  });

  it("ohne Fernwaffe und Fernangriffs-Zauber ist der Fernangriff nicht möglich", () => {
    const s = testStand();
    for (const h of s.gruppe) {
      delete h.ausruestung.fern;
      h.fernZauber = "";
    }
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
    // ohne ZP und ohne Fernwaffe (Start) wehrt Ida ab; mit Schleuder schießt sie
    expect(standardAktion(k, s, 3)).toMatchObject({ art: "abwehren" });
    s.gruppe[3]!.ausruestung.fern = { def: "schleuder" };
    expect(standardAktion(k, s, 3)).toMatchObject({ art: "schiessen" });
    s.gruppe[2]!.zp = 0;
    expect(standardAktion(k, s, 2)).toMatchObject({ art: "schiessen" });
  });
});

describe("Gehen im Kampf (V43)", () => {
  const imGang = () => {
    const s = testStand();
    s.pos = { karte: "e1", x: 7, y: 1, blick: "O" }; // Gang in den Alten Kellern, vorne & hinten frei
    return s;
  };

  it("Vorgehen: Gruppe 1 Feld vor, Monster 1 näher, Zug der Gruppe verbraucht", () => {
    const s = imGang();
    const k = starteKampf(s, kampfStart([{ monster: "schleim", anzahl: 2 }]));
    weiter(k, s);
    expect(kannAktion(k, s, "vorgehen").ok).toBe(true);
    const runde = k.runde;
    const ev = handle(k, s, { art: "vorgehen" });
    expect(s.pos).toMatchObject({ x: 8, y: 1, blick: "O" });
    const i = ev.findIndex((e) => e.art === "gruppeGeht");
    expect(ev.slice(i + 1, i + 3)).toEqual(k.monster.map((m) => ({ art: "bewegung", monster: m.nr, entfernung: 2, spalte: m.spalte })));
    expect(k.runde).toBe(runde + 1); // alle Helden dieser Runde haben ihren Zug verbraucht
  });

  it("Zurückweichen: Gruppe 1 Feld zurück, Monster weiter weg (über 3 → warten dahinter)", () => {
    const s = imGang();
    const k = starteKampf(s, kampfStart([{ monster: "schleim", anzahl: 2 }]));
    weiter(k, s);
    const ev = handle(k, s, { art: "zurueckweichen" });
    expect(s.pos).toMatchObject({ x: 6, y: 1, blick: "O" });
    expect(ev.filter((e) => e.art === "bewegung").slice(0, 2).map((e) => e.art === "bewegung" && e.entfernung)).toEqual([4, 4]);
  });

  it("Wand hinten und Monster direkt vorne blockieren", () => {
    const s = testStand();
    s.pos = { karte: "e1", x: 0, y: 1, blick: "O" }; // Westwand im Rücken
    const k = starteKampf(s, kampfStart([{ monster: "schleim", anzahl: 1 }]));
    weiter(k, s);
    expect(kannAktion(k, s, "zurueckweichen")).toEqual({ ok: false, grund: "Hinter euch ist eine Wand." });
    expect(handle(k, s, { art: "zurueckweichen" })).toEqual([]);
    k.monster[0]!.entfernung = 1;
    expect(kannAktion(k, s, "vorgehen")).toEqual({ ok: false, grund: "Die Monster stehen schon direkt vor euch." });
    expect(s.pos).toMatchObject({ x: 0, y: 1 });
  });

  it("Reload im Kampf → Position vom Kampfbeginn", () => {
    const s = imGang();
    const start = kampfStart([{ monster: "schleim", anzahl: 2 }]);
    const k = starteKampf(s, start);
    weiter(k, s);
    handle(k, s, { art: "vorgehen" });
    expect(s.pos.x).toBe(8);
    const geladen = structuredClone(s);
    starteKampf(geladen, structuredClone(start));
    expect(geladen.pos).toEqual({ karte: "e1", x: 7, y: 1, blick: "O" });
  });
});

describe("Monster immer sichtbar (V52)", () => {
  /** Zelle in Entfernung e geradeaus ist begehbar und ohne Wand/Tür dazwischen erreichbar */
  const imGang = (s: Spielstand, e: number) => {
    let { x, y } = s.pos;
    const k = karte(s.pos.karte);
    for (let i = 0; i < e; i++) {
      if (kanteAktuell(s, k, x, y, s.pos.blick) !== "offen") return false;
      ({ x, y } = schritt(x, y, s.pos.blick));
      if (!istBegehbar(k, x, y)) return false;
    }
    return true;
  };

  it("Blick auf Wand → Gruppe dreht sich, Gang nur 1 Feld → alle sichtbaren Monster auf Entfernung 1", () => {
    const s = testStand();
    s.pos = { karte: "e1", x: 1, y: 0, blick: "N" }; // Nordwand direkt vorne, links (Westen) 1 freies Feld
    const start = kampfStart([{ monster: "riesenratte", anzahl: 5 }]);
    const k = starteKampf(s, start);
    expect(k.drehung).toBe("links");
    expect(s.pos.blick).toBe("W");
    const sichtbar = k.monster.filter((m) => m.entfernung <= 3);
    expect(sichtbar.length).toBe(3);
    for (const m of k.monster) expect(m.entfernung === 1 || m.entfernung === WARTET).toBe(true);
    for (const m of sichtbar) expect(imGang(s, m.entfernung)).toBe(true);

    // Reload: gleiche Drehung, gleiche Aufstellung
    const geladen = structuredClone(s);
    geladen.pos = { karte: "e1", x: 3, y: 3, blick: "S" };
    const k2 = starteKampf(geladen, structuredClone(start));
    expect(geladen.pos).toEqual(s.pos);
    expect(k2.monster).toEqual(k.monster);
  });

  it("nach Vorgehen/Zurückweichen stehen Monster nur im freien Gang", () => {
    const s = testStand();
    s.pos = { karte: "e1", x: 8, y: 1, blick: "O" }; // voraus 2 Felder bis zur Tür
    const k = starteKampf(s, kampfStart([{ monster: "steingolem", anzahl: 2 }]));
    expect(k.tiefe).toBe(2);
    expect(k.monster.every((m) => m.entfernung === 2)).toBe(true);
    weiter(k, s);
    handle(k, s, { art: "vorgehen" });
    expect(k.tiefe).toBe(1);
    for (const m of k.monster.filter((x) => x.entfernung <= 3)) expect(imGang(s, m.entfernung)).toBe(true);
  });
});

describe("Tote im Kampf (V50)", () => {
  it("Tote kommen nicht dran, werden nicht geheilt und bekommen keinen Trank", () => {
    const s = testStand();
    s.rucksack = [{ def: "heiltrank" }];
    const torvik = s.gruppe[0]!;
    torvik.lp = -20;
    torvik.zustaende = ["tot"];
    s.gruppe[1]!.lp = 1; // Lysa schwach, aber lebendig
    const k = starteKampf(s, kampfStart([{ monster: "steingolem", anzahl: 1 }]));
    weiter(k, s);
    expect(k.reihenfolge.some((t) => t.art === "held" && t.index === 0)).toBe(false);
    expect(kannAktion(k, s, "benutzen").ok).toBe(true);
    expect(handle(k, s, { art: "benutzen", rucksack: 0, zielHeld: 0 })).toEqual([]);
    expect(s.rucksack).toEqual([{ def: "heiltrank" }]);
    // Schnellkampf: Hagen heilt Lysa, nie den toten Torvik
    expect(standardAktion(k, s, 2)).toEqual({ art: "zaubern", zauber: "heilen", zielHeld: 1 });
    s.gruppe[1]!.lp = 10;
    expect(standardAktion(k, s, 2)).not.toMatchObject({ art: "zaubern", zauber: "heilen" });
    expect(torvik.lp).toBe(-20);
  });
});

describe("Benutzen aus dem Rucksack", () => {
  it("Stapel (V61): Benutzen nimmt nur einen Trank, der letzte macht den Platz frei", () => {
    const s = testStand();
    s.rucksack = [{ def: "heiltrank", anzahl: 2 }];
    s.gruppe[0]!.lp = 1;
    s.gruppe[3]!.lp = 1;
    const k = starteKampf(s, kampfStart([{ monster: "steingolem", anzahl: 1 }]));
    weiter(k, s);
    handle(k, s, { art: "benutzen", rucksack: 0, zielHeld: 0 });
    expect(s.rucksack).toEqual([{ def: "heiltrank" }]);
    const i = aktiverHeld(k, s)!;
    handle(k, s, { art: "benutzen", rucksack: 0, zielHeld: i === 3 ? 0 : 3 });
    expect(s.rucksack).toEqual([]);
  });

  it("Trank für einen anderen Helden: heilt ihn und verschwindet aus dem Rucksack", () => {
    const s = testStand();
    s.rucksack = [{ def: "schluessel-keller" }, { def: "heiltrank" }];
    s.gruppe[3]!.lp = 0;
    s.gruppe[3]!.zustaende = ["bewusstlos"];
    const k = starteKampf(s, kampfStart([{ monster: "steingolem", anzahl: 1 }]));
    weiter(k, s);
    expect(kannAktion(k, s, "benutzen").ok).toBe(true);
    expect(handle(k, s, { art: "benutzen", rucksack: 0, zielHeld: 3 })).toEqual([]); // Schlüssel geht nicht
    const ev = handle(k, s, { art: "benutzen", rucksack: 1, zielHeld: 3 });
    expect(ev.some((e) => e.art === "heldWirkung" && e.held === 3)).toBe(true);
    expect(s.gruppe[3]!.lp).toBeGreaterThan(0);
    expect(s.gruppe[3]!.zustaende).not.toContain("bewusstlos");
    expect(s.rucksack).toEqual([{ def: "schluessel-keller" }]);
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
    s.rucksack = [{ def: "heiltrank" }];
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
    geladen.rucksack = []; // Trank mitten im Kampf getrunken
    geladen.kampf = structuredClone(start);
    const k2 = starteKampf(geladen, geladen.kampf);
    expect(geladen.gruppe).toEqual(vorher);
    expect(geladen.edelsteine).toBe(4);
    expect(geladen.rucksack).toEqual([{ def: "heiltrank" }]);
    const frisch = testStand("normal", 7);
    frisch.edelsteine = 4;
    frisch.rucksack = [{ def: "heiltrank" }];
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
