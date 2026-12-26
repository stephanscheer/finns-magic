import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEKO_FORMEN, OBJEKT_FORMEN } from "../../src/ansicht/objekte";
import {
  BREITE,
  HOEHE,
  leereBildspeicher,
  MAX_DRAWIMAGE,
  monsterRechteck,
  objektRechteck,
  Renderer,
  SLOTS,
  type MonsterImBild,
} from "../../src/ansicht/renderer";
import { MAX_GELAENDE } from "../../src/ansicht/gelaende";
import type { FernZelle, Kachelsatz, SichtObjekt, SichtWand, SichtZelle, Sichtfeld, WandDeko } from "../../src/typen";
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

const OBJEKTE: SichtObjekt[] = ["truhe", "truhe-offen", "truhe-leer", "treppe-ab", "treppe-auf", "brunnen", "person", "sockel", "teleport", "hoehle", "baum", "boot", "marktstand", "busch", "leuchtturm", "hexenturm", "tempelruine", "uralter-baum", "zwergentor"];
const DEKO: WandDeko[] = ["hebel", "hebel-unten", "inschrift"];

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
    leereBildspeicher();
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

  it(`bleibt mit Objekten in jeder Zelle, Gittern überall und 9 Monstern ≤ ${MAX_DRAWIMAGE} drawImage (V8)`, async () => {
    const { canvas, aufrufe } = fakeCanvas();
    const r = new Renderer(canvas);
    await r.lade("stein");
    const s = sicht({ vorne: "tor", links: "tor", rechts: "tor", deko: { vorne: "hebel", links: "inschrift", rechts: "hebel" } });
    s.zellen.forEach((reihe) => reihe.forEach((z, i) => (z.objekt = OBJEKTE[i % OBJEKTE.length])));
    r.zeichne(s, ALLE_MONSTER);
    await Promise.resolve();
    aufrufe.length = 0;
    r.zeichne(s, ALLE_MONSTER);
    expect(gezeichneteBilder(aufrufe).length).toBeLessThanOrEqual(MAX_DRAWIMAGE);
  });

  it(`V101: draußen mit Wald & Bergen bis zum Horizont ≤ ${MAX_DRAWIMAGE} + ${MAX_GELAENDE} drawImage`, async () => {
    const { canvas, aufrufe } = fakeCanvas();
    const r = new Renderer(canvas);
    const fern: FernZelle[] = [];
    for (let t = 0; t <= 8; t++) for (let s = -8; s <= 8; s++) fern.push({ t, s, gelaende: (t + s) % 3 ? '"' : "^", zufall: ((t * 17 + s * 31) % 100) / 100 });
    const s = sicht({ vorne: "offen", links: "offen", rechts: "offen", gelaende: '"', zufall: 0.5 }, "stadt");
    s.draussen = true;
    s.fern = fern;
    r.zeichne(s, ALLE_MONSTER);
    await Promise.resolve();
    aufrufe.length = 0;
    r.zeichne(s, ALLE_MONSTER);
    expect(gezeichneteBilder(aufrufe).length).toBeLessThanOrEqual(MAX_DRAWIMAGE + MAX_GELAENDE);
  });

  it("jedes Objekt und jede Wand-Deko hat eine gezeichnete Form (V46)", () => {
    vi.stubGlobal("Image", undefined);
    expect(Object.keys(OBJEKT_FORMEN).sort()).toEqual([...OBJEKTE].sort());
    expect(Object.keys(DEKO_FORMEN).sort()).toEqual([...DEKO].sort());
    const { canvas, aufrufe } = fakeCanvas();
    const r = new Renderer(canvas);
    const zaehle = (s: Sichtfeld) => {
      aufrufe.length = 0;
      r.zeichne(s);
      return aufrufe.filter((a) => a.name === "drawImage" || a.name === "fill" || a.name === "stroke").length;
    };
    const leer = zaehle(gang());
    for (const objekt of OBJEKTE) {
      for (const tiefe of SLOTS.objekte.formen[objekt].tiefe0 ? [0, 1, 3] : [1, 3]) {
        const s = gang();
        s.zellen[tiefe]![2]!.objekt = objekt;
        expect(zaehle(s), `${objekt} in Tiefe ${tiefe}`).toBeGreaterThan(leer);
      }
    }
    for (const deko of DEKO) {
      const s = gang();
      s.zellen[1]![2]!.deko = { links: deko };
      expect(zaehle(s), deko).toBeGreaterThan(leer);
    }
  });

  it("Objekte hinter einer Wand und im Dunkeln hinter Tiefe 1 werden nicht gezeichnet", () => {
    vi.stubGlobal("Image", undefined);
    const { canvas, aufrufe } = fakeCanvas();
    const r = new Renderer(canvas);
    const sprites = (s: Sichtfeld) => {
      aufrufe.length = 0;
      r.zeichne(s);
      return gezeichneteBilder(aufrufe).filter((b) => b === "sprite").length;
    };
    const s = gang();
    s.zellen[2]![2]!.objekt = "truhe";
    expect(sprites(s)).toBe(1);
    s.zellen[1]![2]!.vorne = "wand";
    expect(sprites(s)).toBe(0);
    const dunkel = sicht({}, "stein", true);
    dunkel.zellen[2]![2]!.objekt = "brunnen";
    expect(sprites(dunkel)).toBe(0);
  });

  it("objektRechteck liegt im Bild; kleine Objekte in der eigenen Zelle groß unten in der Mitte (V48)", () => {
    const inTiefe0 = ["truhe", "truhe-offen", "truhe-leer", "treppe-ab", "teleport", undefined] as const;
    for (const objekt of [...OBJEKTE, undefined]) {
      for (let t = 1; t <= 3; t++) {
        const r = objektRechteck(t, 0, objekt);
        expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= BREITE && r.y + r.h <= HOEHE, `${objekt} ${t}`).toBe(true);
        expect(r.w * r.h).toBeGreaterThan(0);
      }
    }
    for (const objekt of inTiefe0) {
      const nah = objektRechteck(0, 0, objekt);
      const fern = objektRechteck(1, 0, objekt);
      expect(nah.w * nah.h, String(objekt)).toBeGreaterThan(fern.w * fern.h);
      expect(Math.abs(nah.x + nah.w / 2 - BREITE / 2)).toBeLessThan(2);
      expect(nah.w).toBeGreaterThan(200);
    }
  });

  it("Truhe in der eigenen Zelle ganz im Bild, Unterkante auf dem Boden knapp über dem Rand (V58)", () => {
    for (const objekt of ["truhe", "truhe-offen", "truhe-leer"] as const) {
      const r = objektRechteck(0, 0, objekt);
      const boden = SLOTS.kamera.mitteY + (SLOTS.kamera.brennweite * SLOTS.kamera.halbeHoehe) / SLOTS.objekte.tiefe0Z;
      expect(r.y + r.h).toBeCloseTo(boden, 3);
      expect(r.y + r.h).toBeLessThan(HOEHE);
      expect(r.y).toBeGreaterThan(HOEHE / 2);
    }
  });

  it("Person & Brunnen: nie in der eigenen Zelle, sonst Füße an der Vorderkante ihrer Zelle, ≈ 0,8 Wandhöhe (V57, V66)", () => {
    vi.stubGlobal("Image", undefined);
    for (const objekt of ["person", "brunnen", "sockel", "treppe-auf"] as const) {
      expect(objektRechteck(0, 0, objekt).w * objektRechteck(0, 0, objekt).h, objekt).toBe(0);
    }
    const { canvas, aufrufe } = fakeCanvas();
    const r = new Renderer(canvas);
    const s = gang();
    s.zellen[0]![2]!.objekt = "person";
    r.zeichne(s);
    expect(gezeichneteBilder(aufrufe).filter((b) => b === "sprite")).toEqual([]);
    for (const objekt of ["person", "brunnen"] as const) {
      for (const t of [1, 2, 3]) {
        const p = objektRechteck(t, 0, objekt);
        // Vorderkante der Zelle t liegt bei z = z0 + t − 1, die Figur steht knapp dahinter
        const z = SLOTS.kamera.z0 + t - 1 + SLOTS.objekte.vorderkante;
        const boden = SLOTS.kamera.mitteY + (SLOTS.kamera.brennweite * SLOTS.kamera.halbeHoehe) / z;
        const wand = (2 * SLOTS.kamera.brennweite * SLOTS.kamera.halbeHoehe) / z;
        expect(p.y + p.h, `${objekt} ${t}`).toBeCloseTo(boden, 3);
        expect(p.h / wand).toBeCloseTo(0.8, 2);
        // steht vor der Zellmitte: tiefer im Bild als ein Objekt in der Zellmitte
        const mitte = objektRechteck(t, 0, "sockel");
        expect(p.y + p.h).toBeGreaterThan(mitte.y + mitte.h);
      }
    }
  });

  it("Personenbild je NPC (person-<id>), sonst Rückfall auf person.webp (V66); solange es lädt, kein fremdes Bild (V81)", async () => {
    const quellen = (aufrufe: Aufruf[]) =>
      aufrufe.filter((a) => a.name === "drawImage" && a.args[0] instanceof FakeBild).map((a) => (a.args[0] as FakeBild).src);
    const zeichnePerson = async (id: string) => {
      const { canvas } = fakeCanvas();
      const leinwaende: Aufruf[][] = [];
      vi.stubGlobal("document", {
        createElement: () => {
          const f = fakeCanvas();
          leinwaende.push(f.aufrufe);
          return f.canvas;
        },
      });
      leereBildspeicher();
      const r = new Renderer(canvas);
      const s = gang();
      s.zellen[1]![2]!.objekt = "person";
      s.zellen[1]![2]!.person = id;
      r.zeichne(s);
      // erstes Bild: eigenes Bild lädt noch → weder Ersatzbild noch gezeichnete Ersatzfigur
      expect(leinwaende.flat()).toEqual([]);
      for (let runde = 0; runde < 2; runde++) {
        for (let i = 0; i < 4; i++) await Promise.resolve();
        r.zeichne(s);
      }
      return leinwaende.flatMap(quellen);
    };
    expect(await zeichnePerson("hella")).toEqual(expect.arrayContaining(["objekte/person-hella.webp"]));
    expect(await zeichnePerson("hella")).not.toContain("objekte/person.webp");
    class FehltPerson extends FakeBild {
      override set src(v: string) {
        if (v.includes("person-")) queueMicrotask(() => this.onerror?.());
        else super.src = v;
      }
      override get src(): string {
        return super.src;
      }
    }
    vi.stubGlobal("Image", FehltPerson);
    const rueckfall = await zeichnePerson("niemand");
    expect(rueckfall).toContain("objekte/person.webp");
    expect(rueckfall.some((q) => q.includes("person-niemand"))).toBe(false);
  });

  it("Monster stehen auf dem Boden ihrer Entfernung und bleiben in der Bodenbreite (V59)", async () => {
    const { canvas } = fakeCanvas();
    const r = new Renderer(canvas);
    const k = SLOTS.kamera;
    const reihen: MonsterImBild["bild"][][] = [["spinne"], ["spinne", "spinne"], ["golem", "spinne", "ratte"], ["spinne", "spinne", "spinne"]];
    for (const raum of [false, true]) {
      const s = raum ? sicht({ links: "offen", rechts: "offen" }) : gang();
      for (const bilder of reihen) {
        for (const e of [1, 2, 3] as const) {
          const spalten = (bilder.length === 1 ? [0] : bilder.length === 2 ? [-1, 1] : [-1, 0, 1]) as (-1 | 0 | 1)[];
          r.zeichne(s, spalten.map((spalte, i) => ({ bild: bilder[i]!, entfernung: e, spalte })));
          await Promise.resolve();
          const z = k.z0 + e - 0.5;
          const px = k.brennweite / z;
          const boden = k.mitteY + px * k.halbeHoehe;
          const halb = 0.5 + (raum ? SLOTS.monster.raumExtra : 0);
          const rechtecke = spalten.map((sp) => monsterRechteck(e, sp));
          for (const m of rechtecke) {
            expect(m.y + m.h, `${bilder} e${e}`).toBeCloseTo(boden, 3);
            expect(m.x).toBeGreaterThanOrEqual(k.mitteX - halb * px - 0.01);
            expect(m.x + m.w).toBeLessThanOrEqual(k.mitteX + halb * px + 0.01);
          }
          // von links nach rechts in Spalten-Reihenfolge, höchstens leicht überlappend
          for (let i = 1; i < rechtecke.length; i++) {
            const a = rechtecke[i - 1]!;
            const b = rechtecke[i]!;
            expect(b.x).toBeGreaterThan(a.x);
            expect(a.x + a.w - b.x).toBeLessThanOrEqual(Math.min(a.w, b.w) * 0.5);
          }
        }
      }
    }
  });

  it("Monster werden mit der Entfernung kleiner", () => {
    const { canvas } = fakeCanvas();
    const r = new Renderer(canvas);
    const h = ([1, 2, 3] as const).map((e) => {
      r.zeichne(gang(), [{ bild: "kobold", entfernung: e, spalte: 0 }]);
      return monsterRechteck(e, 0).h;
    });
    expect(h[1]!).toBeLessThan(h[0]!);
    expect(h[2]!).toBeLessThan(h[1]!);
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

  it("V123: im Kampf steht nichts vor den Monstern – Truhe davor entfällt, dahinter bleibt sie", async () => {
    const { canvas, aufrufe } = fakeCanvas();
    const r = new Renderer(canvas);
    await r.lade("stein");
    const mitTruhe = (tiefe: number) => {
      const s = gang();
      s.zellen[tiefe]![2]!.objekt = "truhe";
      return s;
    };
    const sprites = async (s: Sichtfeld, monster: MonsterImBild[]) => {
      r.zeichne(s, monster);
      await new Promise((fertig) => setTimeout(fertig, 0));
      aufrufe.length = 0;
      r.zeichne(s, monster);
      return gezeichneteBilder(aufrufe).filter((b) => b === "sprite" || b.startsWith("objekte/")).length;
    };
    const spinne: MonsterImBild[] = [{ bild: "spinne", entfernung: 2, spalte: 0 }];
    // ohne Kampf ist die Truhe zu sehen
    expect(await sprites(mitTruhe(1), [])).toBe(1);
    // Truhe vor der Spinne (und in ihrer Zelle) → nur die Spinne
    expect(await sprites(mitTruhe(1), spinne)).toBe(1);
    expect(await sprites(mitTruhe(2), spinne)).toBe(1);
    // Truhe hinter der Spinne → beide
    expect(await sprites(mitTruhe(3), spinne)).toBe(2);
  });

  it("im Dunkeln ohne Licht: keine Wände, Objekte, Deko – nur schwacher Boden-Schimmer; Monster bleiben sichtbar (V63)", async () => {
    const { canvas, aufrufe } = fakeCanvas();
    const r = new Renderer(canvas);
    await r.lade("stein");
    const s = sicht({ vorne: "wand", links: "wand", rechts: "wand", deko: { links: "hebel" } }, "stein", true);
    s.zellen[1]![2]!.objekt = "truhe";
    aufrufe.length = 0;
    r.zeichne(s, [{ bild: "spinne", entfernung: 2, spalte: 0 }]);
    const bilder = gezeichneteBilder(aufrufe);
    expect(bilder.filter((b) => b !== "sprite")).toEqual(["wand/stein/boden.webp"]);
    expect(bilder.filter((b) => b === "sprite")).toHaveLength(1);
    expect(aufrufe.filter((a) => a.name === "fill" || a.name === "stroke")).toEqual([]);
  });

  it("Wand-Objekte (V77): auf der eigenen Zelle in jeder Blickrichtung groß im Bild, zur Seite ihrer Wand versetzt; Seitenwand → seitlich", () => {
    const mitte = (r: { x: number; w: number }) => r.x + r.w / 2;
    const eigen = (lage: "vorne" | "hinten" | "links" | "rechts") => objektRechteck(0, 0, "person", "hella", lage);
    for (const lage of ["vorne", "hinten", "links", "rechts"] as const) expect(eigen(lage).h).toBeGreaterThan(HOEHE * 0.6);
    expect(mitte(eigen("links"))).toBeLessThan(mitte(eigen("vorne")));
    expect(mitte(eigen("rechts"))).toBeGreaterThan(mitte(eigen("vorne")));
    // Nachbarzelle neben der Gruppe: nicht durch die eigene Seitenwand hindurch
    expect(objektRechteck(0, 1, "person", "hella", "links").h).toBe(0);
    // Brunnen & Sockel genauso, auch frei in der Zellmitte; ohne Lage (andere Objekte) wie bisher nicht
    expect(objektRechteck(0, 0, "brunnen", undefined, "hinten").h).toBeGreaterThan(HOEHE * 0.6);
    expect(objektRechteck(0, 0, "sockel", undefined, "links").h).toBeGreaterThan(HOEHE * 0.5);
    expect(mitte(objektRechteck(0, 0, "sockel", undefined, "mitte"))).toBeCloseTo(BREITE / 2, 0);
    expect(objektRechteck(0, 0, "sockel").h).toBe(0);
    const vorne = objektRechteck(1, 0, "person", "hella", "vorne");
    expect(mitte(objektRechteck(1, 0, "person", "hella", "links"))).toBeLessThan(mitte(vorne));
    expect(mitte(objektRechteck(1, 0, "person", "hella", "rechts"))).toBeGreaterThan(mitte(vorne));
    // an der Vorderkante der nächsten Zelle (hinten) näher und größer als an ihrer Rückwand (vorne)
    expect(objektRechteck(1, 0, "person", "hella", "hinten").h).toBeGreaterThan(vorne.h);
  });

  it("neuer Renderer (neuer Bildschirm) zeichnet sofort mit geladenen Wandbildern, ohne Platzhalter (V76)", async () => {
    await new Renderer(fakeCanvas().canvas).lade("stein");
    const { canvas, aufrufe } = fakeCanvas();
    new Renderer(canvas).zeichne(gang());
    const bilder = gezeichneteBilder(aufrufe);
    expect(bilder.slice(0, 2)).toEqual(["wand/stein/decke.webp", "wand/stein/boden.webp"]);
    expect(bilder).toContain("wand/stein/front-3-0-wand.webp");
    expect(aufrufe.filter((a) => a.name === "fill")).toEqual([]);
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
