import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_DRAWIMAGE, Renderer, type MonsterImBild } from "../../src/ansicht/renderer";
import type { Kachelsatz, SichtWand, SichtZelle, Sichtfeld } from "../../src/typen";
import { FakeBild, fakeCanvas, type Aufruf } from "./fakes";

function sicht(zelle: Partial<SichtZelle>, satz: Kachelsatz = "stein", dunkel = false): Sichtfeld {
  const z: SichtZelle = { begehbar: true, vorne: "offen", links: "wand", rechts: "wand", ...zelle };
  return { satz, dunkel, zellen: Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => ({ ...z }))) };
}

/** Gang: gerade nach vorn, Wände links/rechts, nach 3 Feldern Wand */
function gang(): Sichtfeld {
  const s = sicht({});
  s.zellen[3]![2]!.vorne = "wand";
  return s;
}

const ALLE_MONSTER: MonsterImBild[] = ([1, 2, 3] as const).flatMap((entfernung) =>
  ([-1, 0, 1] as const).map((spalte) => ({ bild: "golem" as const, entfernung, spalte, toenung: "#c0a080" })),
);

function gezeichneteBilder(aufrufe: Aufruf[]): string[] {
  return aufrufe
    .filter((a) => a.name === "drawImage")
    .map((a) => (a.args[0] instanceof FakeBild ? a.args[0].src : "sprite"));
}

describe("Renderer", () => {
  beforeEach(() => {
    vi.stubGlobal("Image", FakeBild);
    vi.stubGlobal("document", { createElement: () => fakeCanvas().canvas });
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each<[string, SichtWand]>([
    ["Wände", "wand"],
    ["Türen", "tuer"],
    ["Gitter (verdecken nichts)", "tor"],
  ])("bleibt bei vollem Bild mit %s und 9 Monstern ≤ %i drawImage (V8)", async (_name, wand) => {
    const { canvas, aufrufe } = fakeCanvas();
    const r = new Renderer(canvas);
    await r.lade("stein");
    aufrufe.length = 0;
    r.zeichne(sicht({ vorne: wand, links: wand, rechts: wand }), ALLE_MONSTER);
    const bilder = gezeichneteBilder(aufrufe);
    expect(bilder.length).toBeLessThanOrEqual(MAX_DRAWIMAGE);
    expect(bilder.filter((b) => b === "sprite")).toHaveLength(9);
  });

  it("zeichnet Wände fern → nah und nur sichtbare (Verdecktes fällt weg)", async () => {
    const { canvas, aufrufe } = fakeCanvas();
    const r = new Renderer(canvas);
    await r.lade("stein");
    aufrufe.length = 0;
    r.zeichne(gang());
    const bilder = gezeichneteBilder(aufrufe);
    expect(bilder.slice(0, 2)).toEqual(["wand/stein/decke.webp", "wand/stein/boden.webp"]);
    const tiefen = bilder.slice(2).map((b) => Number(/\/(?:front|links|rechts)-(\d)-/.exec(b)?.[1]));
    expect(tiefen.length).toBeGreaterThan(0);
    expect([...tiefen].sort((a, b) => b - a)).toEqual(tiefen);
    expect(bilder).toContain("wand/stein/front-3-0-wand.webp");
    expect(bilder).toContain("wand/stein/links-0-0-wand.webp");
    // Wand direkt vorn verdeckt alles dahinter
    aufrufe.length = 0;
    const zu = gang();
    zu.zellen[0]![2]!.vorne = "tuer";
    r.zeichne(zu);
    const nah = gezeichneteBilder(aufrufe).slice(2);
    expect(nah).toEqual(["wand/stein/front-0-0-tuer.webp", "wand/stein/links-0-0-wand.webp", "wand/stein/rechts-0-0-wand.webp"]);
  });

  it("zeigt im Dunkeln nur Tiefe 0–1", async () => {
    const { canvas, aufrufe } = fakeCanvas();
    const r = new Renderer(canvas);
    await r.lade("kristall");
    aufrufe.length = 0;
    r.zeichne(sicht({ vorne: "offen" }, "kristall", true));
    const tiefen = gezeichneteBilder(aufrufe)
      .slice(2)
      .map((b) => Number(/-(\d)-/.exec(b)?.[1]));
    expect(tiefen.length).toBeGreaterThan(0);
    expect(Math.max(...tiefen)).toBeLessThanOrEqual(1);
  });

  it("zeichnet ohne Wandbilder Platzhalter-Polygone statt Bilder (V34)", () => {
    vi.stubGlobal("Image", undefined);
    const { canvas, aufrufe } = fakeCanvas();
    const r = new Renderer(canvas);
    r.zeichne(gang(), [{ bild: "ratte", entfernung: 1, spalte: 0 }]);
    expect(gezeichneteBilder(aufrufe)).toEqual(["sprite"]);
    expect(aufrufe.filter((a) => a.name === "fill").length).toBeGreaterThan(5);
  });

  it("verblasstes Monster (Deckkraft 0) wird nicht gezeichnet", () => {
    const { canvas, aufrufe } = fakeCanvas();
    const r = new Renderer(canvas);
    r.zeichne(gang(), [{ bild: "skelett", entfernung: 2, spalte: 1, deckkraft: 0 }]);
    expect(gezeichneteBilder(aufrufe).filter((b) => b === "sprite")).toEqual([]);
  });
});
