import { describe, expect, it, vi } from "vitest";
import type { Richtung, Spielstand } from "../../src/typen";
import { aktuelleKarte, neuesSpiel, setzeFlag } from "../../src/engine/spiel";
import { sichtfeld } from "../../src/engine/welt/sicht";

// vi.mock wird vor die Imports gehoben; Fixtures daher im Factory per import()
vi.mock("../../src/welt/index", async () => {
  const f = await import("./fixtures");
  return { KARTEN: f.KARTEN_TEST, START: f.START_TEST, TEMPEL: f.START_TEST, INTRO: [], ENDE: [], GERUECHTE: [] };
});

function spiel(karte: string, x: number, y: number, blick: Richtung): Spielstand {
  const s = neuesSpiel(1, "normal", 1);
  s.pos = { karte, x, y, blick };
  return s;
}
/** Sichtzelle bei Tiefe t, Spalte v (−2..+2) */
const zelle = (s: Spielstand, t: number, v: number) => sichtfeld(s, aktuelleKarte(s)).zellen[t]![v + 2]!;

describe("Objekte im Sichtfeld (V46)", () => {
  it("Truhe zu → offen (Inhalt drin) → leer (V58)", () => {
    const s = spiel("testsicht", 1, 2, "N");
    expect(zelle(s, 2, -1).objekt).toBe("truhe");
    setzeFlag(s, "truhe-t-offen");
    expect(zelle(s, 2, -1).objekt).toBe("truhe-offen");
    setzeFlag(s, "truhe-t");
    expect(zelle(s, 2, -1).objekt).toBe("truhe-leer");
  });

  it("Person nur, solange mit ihr etwas zu reden ist; Rätselstein als Sockel bis gelöst (V57)", () => {
    const s = spiel("testhella", 0, 0, "O");
    expect(zelle(s, 1, 0).objekt).toBe("person");
    expect(zelle(s, 2, 0).objekt).toBe("sockel");
    setzeFlag(s, "stein-geloest");
    expect(zelle(s, 2, 0).objekt).toBeUndefined();
  });

  it("V66: Person trägt die Bild-id aus ihrem Gespräch", () => {
    const z = zelle(spiel("testmia", 0, 0, "O"), 1, 0);
    expect(z.objekt).toBe("person");
    expect(z.person).toBe("mia");
    expect(zelle(spiel("testhella", 0, 0, "O"), 1, 0).person).toBeUndefined();
  });

  it("Treppe ab (tiefere Ebene) und auf (höhere Ebene)", () => {
    expect(zelle(spiel("test", 2, 2, "O"), 1, 0).objekt).toBe("treppe-ab");
    expect(zelle(spiel("testsicht", 2, 0, "S"), 2, 0).objekt).toBe("treppe-auf");
  });

  it("höchstens ein Objekt je Zelle nach Priorität (Brunnen vor Treppe)", () => {
    expect(zelle(spiel("testsicht", 1, 2, "N"), 1, 0).objekt).toBe("brunnen");
  });

  it("wenn-Bedingung nicht erfüllt → kein Objekt", () => {
    const s = spiel("testsicht", 0, 0, "S");
    expect(zelle(s, 2, 0).objekt).toBeUndefined();
    setzeFlag(s, "da");
    expect(zelle(s, 2, 0).objekt).toBe("person");
  });

  it("leere Zelle hat kein Objekt und keine Deko", () => {
    const z = zelle(spiel("testsicht", 1, 2, "N"), 0, 0);
    expect(z.objekt).toBeUndefined();
    expect(z.deko).toBeUndefined();
  });
});

describe("Wand-Deko relativ zum Blick (V46)", () => {
  // Zelle h: Hebel an der Nordwand, Inschrift an der Ostwand
  it.each([
    ["N", { vorne: "hebel", rechts: "inschrift" }],
    ["O", { links: "hebel", vorne: "inschrift" }],
    ["S", { links: "inschrift" }],
    ["W", { rechts: "hebel" }],
  ] as const)("Blick %s", (blick, deko) => {
    expect(zelle(spiel("testsicht", 2, 0, blick), 0, 0).deko).toEqual(deko);
  });

  it("umgelegter Hebel → hebel-unten; Deko auch an Zellen in der Ferne", () => {
    const s = spiel("testsicht", 2, 2, "N");
    expect(zelle(s, 2, 0).deko).toEqual({ vorne: "hebel", rechts: "inschrift" });
    setzeFlag(s, "hebel-h");
    expect(zelle(s, 2, 0).deko).toEqual({ vorne: "hebel-unten", rechts: "inschrift" });
  });
});
