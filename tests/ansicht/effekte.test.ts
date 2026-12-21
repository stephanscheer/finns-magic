import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { monsterRechteck } from "../../src/ansicht/renderer";
import { MONSTER } from "../../src/daten/monster";
import {
  BLUT_LEBEN_S,
  BLUT_MAX,
  Effekte,
  MAX_DAUER_ENDGEGNER_S,
  MAX_DAUER_S,
  MAX_PARTIKEL,
  TOD_EFFEKTE,
  ZAUBER_EFFEKTE,
} from "../../src/effekte/effekte";
import { GERAEUSCHE, ton } from "../../src/ton/ton";
import type { Geraeusch, Geschoss, TodArt, ZauberEffekt } from "../../src/typen";
import { fakeAnimation, fakeCanvas, type FakeAnimation } from "./fakes";

const TOD_ARTEN: TodArt[] = ["blut", "knochen", "stein", "schleim", "rauch", "kristall"];
const ZAUBER: ZauberEffekt[] = [
  "funken", "licht", "schlaf", "schild", "oeffnen", "eis", "blitz", "feuerball", "heimweg",
  "heilung", "segen", "entgiften", "aufwecken", "sonnenstrahl", "erwecken",
];
const GESCHOSSE: Geschoss[] = ["pfeil", "bolzen", "stein", "dolch", "axt"];
const ZIEL = monsterRechteck(1, 0);
const BLUTFARBEN = ["#7a0b0b", "#5e0808", "#8e1410"];

let anim: FakeAnimation;
let fx: Effekte;
let gespielt: Geraeusch[];

/** Effekt laufen lassen bis fertig; liefert Dauer in s */
async function dauerVon(start: () => Promise<void>): Promise<number> {
  let fertig = false;
  const t0 = anim.zeit();
  let t1 = 0;
  void start().then(() => {
    fertig = true;
  });
  for (let i = 0; i < 400 && !fertig; i++) {
    anim.laufe(1 / 60);
    await Promise.resolve();
    if (fertig) t1 = anim.zeit();
  }
  expect(fertig).toBe(true);
  return (t1 - t0) / 1000;
}

beforeEach(() => {
  anim = fakeAnimation();
  fx = new Effekte(fakeCanvas().canvas);
  gespielt = [];
  vi.spyOn(ton, "spiele").mockImplementation((g) => void gespielt.push(g));
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("Effekte (V37, V38)", () => {
  it.each(TOD_ARTEN)("Tod-Art %s: Partikel, Geräusch, Monster blendet aus, ≤ 1,5 s", async (art) => {
    expect(TOD_EFFEKTE[art]).toBeTypeOf("function");
    expect(GERAEUSCHE[`tod-${art}`].length).toBeGreaterThan(0);
    const deckkraft: number[] = [];
    const dauer = await dauerVon(() => {
      const p = fx.tod(ZIEL, art, (d) => deckkraft.push(d));
      expect(fx.partikelAnzahl).toBeGreaterThan(0);
      return p;
    });
    expect(gespielt).toEqual([`tod-${art}`]);
    expect(dauer).toBeLessThanOrEqual(MAX_DAUER_S + 0.02);
    expect(deckkraft.at(-1)).toBe(0);
  });

  it.each(ZAUBER)("Zauber %s: Umsetzung, Geräusch, ≤ 1,5 s – mit und ohne Ziel", async (z) => {
    expect(ZAUBER_EFFEKTE[z]).toBeDefined();
    expect(GERAEUSCHE[`zauber-${z}`].length).toBeGreaterThan(0);
    for (const ziel of [ZIEL, undefined]) {
      let sichtbar = false;
      const dauer = await dauerVon(() => {
        const p = fx.zauber(z, ziel);
        anim.laufe(0.5, () => (sichtbar ||= fx.laeuft));
        return p;
      });
      expect(sichtbar).toBe(true);
      expect(dauer).toBeLessThanOrEqual(MAX_DAUER_S + 0.02);
    }
    expect(gespielt).toEqual([`zauber-${z}`, `zauber-${z}`]);
  });

  it("jede Tod-Art aller Monster hat einen Effekt", () => {
    for (const m of Object.values(MONSTER)) expect(TOD_EFFEKTE, m.id).toHaveProperty([m.tod]);
  });

  it("Treffer, Krit, Schuss, Daneben, Held getroffen, Beute spielen ihr Geräusch und enden ≤ 1,5 s", async () => {
    const faelle: [() => Promise<void>, Geraeusch][] = [
      [() => fx.treffer(ZIEL, "stein", 7, false), "treffer"],
      [() => fx.treffer(ZIEL, "kristall", 15, true), "krit"],
      [() => fx.daneben(ZIEL), "daneben"],
      [() => fx.heldGetroffen(5), "hieb"],
      [() => fx.beute(), "muenzen"],
      ...GESCHOSSE.map((g): [() => Promise<void>, Geraeusch] => [() => fx.schuss(g, ZIEL), "schuss"]),
    ];
    for (const [start, geraeusch] of faelle) {
      gespielt = [];
      expect(await dauerVon(start)).toBeLessThanOrEqual(MAX_DAUER_S + 0.02);
      expect(gespielt).toEqual([geraeusch]);
    }
  });

  it("Endgegner-Finale dauert ≤ 3 s", async () => {
    const dauer = await dauerVon(() => fx.endgegner(ZIEL));
    expect(dauer).toBeGreaterThan(MAX_DAUER_S);
    expect(dauer).toBeLessThanOrEqual(MAX_DAUER_ENDGEGNER_S + 0.02);
    expect(gespielt).toEqual(["endgegner"]);
  });

  it("Blut: ≤ 40 Partikel je Effekt, ≤ 0,6 s sichtbar, nichts bleibt liegen", async () => {
    for (const start of [() => fx.treffer(ZIEL, "blut", 30, true), () => fx.tod(ZIEL, "blut")]) {
      let maxBlut = 0;
      let blutBis = 0;
      const p = start();
      const t0 = anim.zeit();
      anim.laufe(2, () => {
        const blut = fx.partikel.filter((t) => BLUTFARBEN.includes(t.farbe));
        maxBlut = Math.max(maxBlut, blut.length);
        if (blut.length) blutBis = anim.zeit();
      });
      await p;
      expect(maxBlut).toBeGreaterThan(0);
      expect(maxBlut).toBeLessThanOrEqual(BLUT_MAX);
      expect((blutBis - t0) / 1000).toBeLessThanOrEqual(BLUT_LEBEN_S + 0.02);
      expect(fx.partikelAnzahl).toBe(0);
    }
  });

  it(`hält ≤ ${MAX_PARTIKEL} Partikel, auch wenn viele Effekte gleichzeitig laufen`, () => {
    for (const art of TOD_ARTEN) void fx.tod(ZIEL, art);
    for (const z of ZAUBER) void fx.zauber(z, ZIEL);
    void fx.beute();
    void fx.endgegner(ZIEL);
    let max = fx.partikelAnzahl;
    anim.laufe(3, () => (max = Math.max(max, fx.partikelAnzahl)));
    expect(max).toBeGreaterThan(100);
    expect(max).toBeLessThanOrEqual(MAX_PARTIKEL);
  });

  it("Kampftempo 0,25 lässt Effekte viermal so schnell enden", async () => {
    const normal = await dauerVon(() => fx.tod(ZIEL, "stein"));
    fx.tempo = 0.25;
    const blitz = await dauerVon(() => fx.tod(ZIEL, "stein"));
    expect(blitz).toBeLessThan(normal / 3);
  });

  it("reduziert erzeugt deutlich weniger Partikel", () => {
    void fx.tod(ZIEL, "stein");
    const voll = fx.partikelAnzahl;
    fx.ueberspringen();
    fx.modus = "reduziert";
    void fx.tod(ZIEL, "stein");
    expect(fx.partikelAnzahl).toBeLessThan(voll * 0.5);
  });

  it("Antippen überspringt: alle Effekte sofort fertig, Monster ausgeblendet, Bild leer", async () => {
    let deckkraft = 1;
    const laufend = [fx.endgegner(ZIEL), fx.tod(ZIEL, "rauch", (d) => (deckkraft = d)), fx.zauber("feuerball", ZIEL)];
    anim.laufe(0.1);
    fx.ueberspringen();
    await Promise.all(laufend);
    expect(deckkraft).toBe(0);
    expect(fx.laeuft).toBe(false);
    expect(fx.partikelAnzahl).toBe(0);
  });
});
