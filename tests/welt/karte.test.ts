import { describe, expect, it } from "vitest";
import type { KarteDef, Spielstand } from "../../src/typen";
import { istRandTor, kante, kanteAktuell, kantenFlag, parseKarte } from "../../src/engine/welt/karte";
import { TEST } from "./fixtures";

const mitRaster = (raster: string[], ereignisse: KarteDef["ereignisse"] = {}): KarteDef => ({ ...TEST, raster, ereignisse });
const stand = (flags: string[]) => ({ flags }) as unknown as Spielstand;

describe("Karten-Parser (V2)", () => {
  const k = parseKarte(TEST);

  it("liest Größe, Fels/Boden und Marken", () => {
    expect([k.breite, k.hoehe]).toEqual([4, 3]);
    expect(k.marken.a).toEqual({ x: 0, y: 0 });
    expect(k.marken.e).toEqual({ x: 3, y: 2 });
    expect(k.begehbar.every((b) => b)).toBe(true);
  });

  it("löst Marken und Koordinaten zu Ereignis-Zellen auf", () => {
    expect(k.ereignisse["0,0"]?.[0]?.art).toBe("text");
    expect(k.ereignisse["2,0"]?.[0]?.art).toBe("tuer");
    expect(k.ereignisse["3,2"]?.[0]?.art).toBe("treppe");
  });

  it("jede Kante ist von beiden Seiten gleich", () => {
    expect(kante(k, 2, 0, "S")).toBe("verschlossen");
    expect(kante(k, 2, 1, "N")).toBe("verschlossen");
    expect(kante(k, 2, 0, "O")).toBe("tuer");
    expect(kante(k, 3, 0, "W")).toBe("tuer");
    expect(kante(k, 1, 1, "S")).toBe("geheim");
    expect(kante(k, 1, 2, "N")).toBe("geheim");
    expect(kante(k, 0, 1, "O")).toBe("wand");
    expect(kante(k, 1, 1, "W")).toBe("wand");
    expect(kante(k, 0, 0, "O")).toBe("offen");
    expect(kante(k, 1, 0, "W")).toBe("offen");
  });

  it("Rand und Außerhalb sind Wand", () => {
    expect(kante(k, 0, 0, "N")).toBe("wand");
    expect(kante(k, 0, 0, "W")).toBe("wand");
    expect(kante(k, 3, 2, "S")).toBe("wand");
    expect(kante(k, 9, 9, "N")).toBe("wand");
  });

  it("offene Kante zu Fels gilt als Wand", () => {
    const f = parseKarte(mitRaster(["+-+-+", "|. #|", "+-+-+"]));
    expect(f.begehbar).toEqual([true, false]);
    expect(kante(f, 0, 0, "O")).toBe("wand");
  });

  it.each([
    ["ungleiche Zeilen", ["+-+-+", "|. .|", "+-+"]],
    ["gerade Zeilenzahl", ["+-+", "|.|"]],
    ["offener Rand", ["+-+-+", "|. . ", "+-+-+"]],
    ["Tür im Rand", ["+-+D+", "|. .|", "+-+-+"]],
    ["unbekanntes Zellzeichen", ["+-+-+", "|. ?|", "+-+-+"]],
    ["unbekanntes Kantenzeichen", ["+-+-+", "|.x.|", "+-+-+"]],
    ["doppelte Marke", ["+-+-+", "|a a|", "+-+-+"]],
  ])("wirft bei Formfehler: %s", (_name, raster) => {
    expect(() => parseKarte(mitRaster(raster))).toThrow();
  });

  it("V72: Stadttor „T“ im Rand ist erlaubt und bleibt zu, auch mit Tor-Flag", () => {
    const k = parseKarte(mitRaster(["+-+-+", "|. .T", "+-+-+"]));
    expect(kante(k, 1, 0, "O")).toBe("tor");
    expect(istRandTor(k, 1, 0, "O")).toBe(true);
    expect(kanteAktuell(stand([kantenFlag("tor", "test", 1, 0, "O")]), k, 1, 0, "O")).toBe("tor");
  });

  it("wirft bei Ereignis-Marke ohne Zelle", () => {
    expect(() => parseKarte(mitRaster(["+-+-+", "|. .|", "+-+-+"], { q: [{ art: "ende" }] }))).toThrow(/Marke/);
  });
});

describe("Kanten mit Spielzustand", () => {
  const k = parseKarte(TEST);

  it("kantenFlag ist für beide Seiten einer Kante gleich", () => {
    expect(kantenFlag("offen", "test", 2, 0, "S")).toBe(kantenFlag("offen", "test", 2, 1, "N"));
    expect(kantenFlag("tor", "test", 2, 0, "O")).toBe(kantenFlag("tor", "test", 3, 0, "W"));
    expect(kantenFlag("tor", "e1", 8, 10, "S")).toBe("tor:e1:8,11,N");
  });

  it("verschlossen → Tür nach offen-Flag, Geheimtür → Tür nach Fund, Tor → offen nach Tor-Flag", () => {
    expect(kanteAktuell(stand([]), k, 2, 1, "N")).toBe("verschlossen");
    expect(kanteAktuell(stand([kantenFlag("offen", "test", 2, 0, "S")]), k, 2, 1, "N")).toBe("tuer");
    expect(kanteAktuell(stand([]), k, 1, 2, "N")).toBe("geheim");
    expect(kanteAktuell(stand([kantenFlag("geheim", "test", 1, 1, "S")]), k, 1, 2, "N")).toBe("tuer");
    expect(kanteAktuell(stand([]), k, 3, 1, "S")).toBe("tor");
    expect(kanteAktuell(stand([kantenFlag("tor", "test", 3, 2, "N")]), k, 3, 1, "S")).toBe("offen");
  });
});
