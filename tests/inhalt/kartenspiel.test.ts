import { describe, expect, it } from "vitest";
import { KARTE, KARTEN } from "../../src/daten/karten";
import {
  bezahlbar, duellEnde, HAND, KARTEN_GOLD, kartenFrei, kiAktion, neuesDuell, starteDuell, TURM_ZIEL, zug,
  type Duell, type DuellAktion,
} from "../../src/engine/kartenspiel";
import { neuesSpiel } from "../../src/engine/spiel";
import { bewege } from "../../src/engine/welt/bewegung";
import { raste } from "../../src/engine/welt/ereignisse";
import { istNacht, MINUTEN_JE_SCHRITT, nachtStaerke, tagVon, uhrzeit } from "../../src/engine/zeit";
import { sichtfeld } from "../../src/engine/welt/sicht";
import { karte } from "../../src/engine/spiel";
import type { Schwierigkeit } from "../../src/typen";

/** V85/V86: Turmduell im Gasthaus – Regeln, einmal je Spieltag, Gold, Gewinnchance für Kinder; Spielzeit. */

/** Hand der Seite `dran` mit genau diesen Karten, genug Vorrat */
function mitHand(d: Duell, ...ids: string[]): void {
  const s = d.seiten[d.dran];
  s.hand = [...ids, ...s.hand.slice(ids.length)];
  s.vorrat = { steine: 30, edelsteine: 30, tiere: 30 };
}

describe("Turmduell-Regeln (V85)", () => {
  it("Schaden trifft erst die Mauer, der Rest den Turm; Turm-Schaden direkt", () => {
    const d = neuesDuell(1, "schwer");
    mitHand(d, "baer");
    d.seiten[1].mauer = 5;
    d.seiten[1].turm = 20;
    zug(d, { art: "spielen", index: 0 });
    expect(d.seiten[1].mauer).toBe(0);
    expect(d.seiten[1].turm).toBe(17);
    mitHand(d, "blitz");
    d.seiten[0].mauer = 10;
    zug(d, { art: "spielen", index: 0 });
    expect(d.seiten[0].mauer).toBe(10);
    expect(d.seiten[0].turm).toBe(15);
  });

  it("zu teure Karte geht nicht, Abwerfen immer; die Hand bleibt voll; Kosten werden bezahlt", () => {
    const d = neuesDuell(2, "normal");
    const ich = d.seiten[0];
    ich.hand[0] = "drache";
    ich.vorrat.tiere = 12;
    expect(bezahlbar(ich, "drache")).toBe(false);
    expect(() => zug(d, { art: "spielen", index: 0 })).toThrow();
    zug(d, { art: "abwerfen", index: 0 });
    expect(ich.hand).toHaveLength(HAND);
    expect(ich.vorrat.tiere).toBe(12);
    expect(d.letzte).toEqual({ seite: 0, karte: "drache", abgeworfen: true });
    // Rosi ist dran und hat ihre Produktion bekommen
    expect(d.dran).toBe(1);
    expect(d.seiten[1].vorrat).toEqual({ steine: 7, edelsteine: 7, tiere: 7 });
  });

  it(`Sieg mit Turm ${TURM_ZIEL} oder wenn der andere Turm fällt`, () => {
    const d = neuesDuell(3, "normal");
    mitHand(d, "kristallturm");
    d.seiten[0].turm = TURM_ZIEL - 13;
    zug(d, { art: "spielen", index: 0 });
    expect(d.sieger).toBe(0);
    expect(() => zug(d, { art: "abwerfen", index: 0 })).toThrow();

    const e = neuesDuell(4, "normal");
    mitHand(e, "sternschnuppe");
    e.seiten[1].turm = 9;
    zug(e, { art: "spielen", index: 0 });
    expect(e.sieger).toBe(0);
  });

  it("Rosi spielt nur bezahlbare Karten und wirft sonst ab", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const d = neuesDuell(seed, "schwer");
      zug(d, { art: "abwerfen", index: 0 });
      const a = kiAktion(d, "schwer");
      if (a.art === "spielen") expect(bezahlbar(d.seiten[1], d.seiten[1].hand[a.index]!)).toBe(true);
    }
  });

  it("Kartentexte sind kurz (≤ 4 Wörter je Zeile, Name ≤ 3 Wörter), ids eindeutig", () => {
    expect(Object.keys(KARTE)).toHaveLength(KARTEN.length);
    for (const k of KARTEN) {
      expect(k.name.split(" ").length, k.id).toBeLessThanOrEqual(3);
      for (const z of k.text) expect(z.split(" ").length, `${k.id}: ${z}`).toBeLessThanOrEqual(4);
    }
  });
});

/** Einfaches Kind: spielt die teuerste Karte, die es bezahlen kann, sonst wirft es die erste ab. */
function kind(d: Duell): DuellAktion {
  const ich = d.seiten[0];
  let beste = -1;
  ich.hand.forEach((id, i) => {
    if (bezahlbar(ich, id) && (beste < 0 || KARTE[id]!.kosten > KARTE[ich.hand[beste]!]!.kosten)) beste = i;
  });
  return beste >= 0 ? { art: "spielen", index: beste } : { art: "abwerfen", index: 0 };
}

function quote(sw: Schwierigkeit): { siege: number; zuege: number } {
  let siege = 0;
  let zuege = 0;
  const n = 300;
  for (let i = 0; i < n; i++) {
    const d = neuesDuell(1000 + i * 7, sw);
    while (d.sieger === null) zug(d, d.dran === 0 ? kind(d) : kiAktion(d, sw));
    if (d.sieger === 0) siege++;
    zuege += d.zuege / 2;
  }
  return { siege: siege / n, zuege: zuege / n };
}

describe("Turmduell-Balance (V85)", () => {
  it("ein einfach spielendes Kind gewinnt leicht ≥ 75 %, normal 55–80 %, schwer 35–60 %; ein Spiel dauert ≤ 25 eigene Züge", () => {
    const leicht = quote("leicht");
    const normal = quote("normal");
    const schwer = quote("schwer");
    expect(leicht.siege).toBeGreaterThanOrEqual(0.75);
    expect(normal.siege).toBeGreaterThanOrEqual(0.55);
    expect(normal.siege).toBeLessThanOrEqual(0.8);
    expect(schwer.siege).toBeGreaterThanOrEqual(0.35);
    expect(schwer.siege).toBeLessThanOrEqual(0.6);
    for (const q of [leicht, normal, schwer]) expect(q.zuege).toBeLessThanOrEqual(25);
  });
});

describe("Spielzeit (V86)", () => {
  it("Start Tag 1, 8:00; jeder Schritt kostet Zeit, Drehen nicht; Nacht 22–6 Uhr", () => {
    const s = neuesSpiel(1, "normal", 5);
    delete s.zeit;
    expect([tagVon(s), uhrzeit(s), istNacht(s)]).toEqual([1, "8:00", false]);
    s.pos = { karte: "stadt", x: 7, y: 7, blick: "S" };
    bewege(s, "rechts");
    expect(uhrzeit(s)).toBe("8:00");
    bewege(s, "links");
    bewege(s, "vor");
    expect(uhrzeit(s)).toBe(`8:0${MINUTEN_JE_SCHRITT}`);
    s.zeit = 21 * 60;
    expect(istNacht(s)).toBe(false);
    s.zeit = 22 * 60;
    expect(istNacht(s)).toBe(true);
  });

  it("Himmel dunkelt ab 18 Uhr bis 22 Uhr ein, Nacht bis 6 Uhr, um 8 Uhr wieder hell – nur draußen", () => {
    const s = neuesSpiel(1, "normal", 5);
    const um = (h: number) => {
      s.zeit = 24 * 60 + h * 60;
      return nachtStaerke(s);
    };
    expect([um(12), um(18), um(20), um(22), um(3), um(6), um(7), um(8)]).toEqual([0, 0, 0.5, 1, 1, 1, 0.5, 0]);
    s.zeit = 23 * 60;
    s.pos = { karte: "stadt", x: 7, y: 7, blick: "N" };
    expect(sichtfeld(s, karte("stadt")).nacht).toBe(1);
    s.pos = { karte: "e1", x: 1, y: 1, blick: "O" };
    expect(sichtfeld(s, karte("e1")).nacht).toBe(0);
  });

  it("Rast = Schlaf bis zum nächsten Morgen um 8 Uhr (nach Mitternacht: derselbe Kalendertag)", () => {
    const s = neuesSpiel(1, "normal", 5);
    s.zeit = 14 * 60;
    raste(s);
    expect([tagVon(s), uhrzeit(s)]).toEqual([2, "8:00"]);
    s.zeit = 24 * 60 + 23 * 60; // Tag 2, 23:00
    raste(s);
    expect([tagVon(s), uhrzeit(s)]).toEqual([3, "8:00"]);
    s.zeit = 3 * 24 * 60 + 2 * 60; // Tag 4, 2:00
    raste(s);
    expect([tagVon(s), uhrzeit(s)]).toEqual([4, "8:00"]);
  });
});

describe("Turmduell im Spielstand (V85, V86)", () => {
  it("einmal je Spieltag; Schritte allein reichen nicht, nach der Rast (neuer Tag) wieder frei; Sieg bringt Gold", () => {
    const s = neuesSpiel(1, "normal", 5);
    expect(kartenFrei(s)).toBe(true);
    const d = starteDuell(s);
    expect(kartenFrei(s)).toBe(false);
    expect(() => starteDuell(s)).toThrow();

    s.pos = { karte: "stadt", x: 7, y: 7, blick: "S" };
    for (let i = 0; i < 60; i++) bewege(s, i % 2 ? "zurueck" : "vor");
    expect(kartenFrei(s)).toBe(false);
    raste(s);
    expect(kartenFrei(s)).toBe(true);

    const gold = s.gold;
    d.sieger = 1;
    expect(duellEnde(s, d)).toBe(0);
    d.sieger = 0;
    expect(duellEnde(s, d)).toBe(KARTEN_GOLD);
    expect(s.gold).toBe(gold + KARTEN_GOLD);
  });
});
