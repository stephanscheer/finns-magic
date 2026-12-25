import { describe, expect, it, vi } from "vitest";
import type { Spielstand } from "../../src/typen";
import { aktuelleKarte, neuesSpiel, setzeFlag } from "../../src/engine/spiel";
import { bewege } from "../../src/engine/welt/bewegung";
import { kantenFlag } from "../../src/engine/welt/karte";
import { markiereGesehen, setzeMarke } from "../../src/engine/welt/sicht";
import { automapDaten } from "../../src/ui/karte/automap-daten";
import { karteSvg } from "../../src/ui/karte/karte-svg";
import { geberOrt } from "../../src/engine/welt/auftraege";
import { TEST_AUFTRAG } from "./fixtures";

// vi.mock wird vor die Imports gehoben; Fixtures daher im Factory per import()
vi.mock("../../src/welt/auftraege", async () => ({ AUFTRAEGE: [(await import("./fixtures")).TEST_AUFTRAG] }));
vi.mock("../../src/welt/index", async () => {
  const f = await import("./fixtures");
  return { KARTEN: f.KARTEN_TEST, START: f.START_TEST, TEMPEL: f.START_TEST, INTRO: [], ENDE: [], GERUECHTE: [] };
});

/** Spiel an Position, Automap leer, dann einmal hinschauen */
function schaue(karte: string, x: number, y: number, blick: Spielstand["pos"]["blick"], licht = 0): Spielstand {
  const s = neuesSpiel(1, "normal", 1);
  s.pos = { karte, x, y, blick };
  s.licht = licht;
  s.gesehen = {};
  markiereGesehen(s, aktuelleKarte(s));
  return s;
}
const gesehen = (s: Spielstand) => automapDaten(s, aktuelleKarte(s)).zellen.map((z) => `${z.x},${z.y}`);

describe("Automap (V10)", () => {
  it("markiert alles mit freier Sichtlinie bis Tiefe 3, auch Seitengänge", () => {
    // Blick Ost die Südreihe entlang: ganze Reihe bis Tiefe 3 + offener Nachbar links (Norden)
    expect(gesehen(schaue("test", 0, 2, "O"))).toEqual(["0,1", "0,2", "1,2", "2,2", "3,2"]);
    // Blick Nord von (1,2): links in den Seitengang hinein bis (0,0)
    expect(gesehen(schaue("test", 1, 2, "N"))).toEqual(["0,0", "0,1", "0,2", "1,2", "2,2"]);
  });

  it("Wände, geschlossene Türen, Tore und Geheimtüren verdecken", () => {
    // Geheimtür nördlich von (1,2) verdeckt (1,1)
    expect(gesehen(schaue("test", 1, 2, "N"))).not.toContain("1,1");
    // Tür zwischen (2,0) und (3,0) verdeckt (3,0)
    expect(gesehen(schaue("test", 1, 0, "O"))).toEqual(["1,0", "2,0"]);
    // Tor zwischen (3,1) und (3,2) verdeckt (3,2)
    expect(gesehen(schaue("test", 3, 0, "S"))).toEqual(["3,0", "1,1", "2,1", "3,1"]);
  });

  it("V63: Dunkelheit ohne Licht – nichts wird gesehen; mit Licht bis Tiefe 3", () => {
    expect(gesehen(schaue("testdunkel", 0, 0, "O"))).toEqual([]);
    expect(gesehen(schaue("testdunkel", 0, 0, "O", 10))).toEqual(["0,0", "1,0", "2,0", "3,0"]);
  });

  it("V42: Minikarte zeigt dieselben gesehenen Zellen wie die Automap, Ausschnitt 7×7 um die Gruppe", () => {
    const s = schaue("test", 1, 2, "N");
    const k = aktuelleKarte(s);
    const zellen = (svg: string) => [...svg.matchAll(/class="map-boden[^"]*" x="(\d+)" y="(\d+)"/g)].map((m) => `${+m[1]! / 32},${+m[2]! / 32}`);
    const mini = karteSvg(s, k, 3);
    expect(zellen(mini)).toEqual(zellen(karteSvg(s, k)));
    expect(zellen(mini)).toEqual(gesehen(s));
    expect(mini).toContain(`viewBox="${(1 - 3) * 32} ${(2 - 3) * 32} ${7 * 32} ${7 * 32}"`);
  });

  it("V64/V82: Auftraggeber auf der Karte (auch ungesehen), Gegenstand dabei → gefunden, erledigt → bleibt ausgegraut", () => {
    const s = schaue("testmia", 0, 0, "W");
    const k = aktuelleKarte(s);
    expect(automapDaten(s, k).auftraggeber).toEqual([]);
    s.flags.push("mia-an");
    expect(automapDaten(s, k).auftraggeber).toEqual([{ x: 1, y: 0, geber: "Mia", gefunden: false, erledigt: false }]);
    expect(gesehen(s)).not.toContain("1,0");
    s.rucksack.push({ def: "sonnenkristall" });
    expect(automapDaten(s, k).auftraggeber[0]?.gefunden).toBe(true);
    expect(karteSvg(s, k, 3)).toContain('class="map-auftrag gefunden"');
    s.flags.push("mia-fertig");
    expect(automapDaten(s, k).auftraggeber).toEqual([{ x: 1, y: 0, geber: "Mia", gefunden: false, erledigt: true }]);
    expect(karteSvg(s, k, 3)).toContain('class="map-auftrag erledigt"');
  });

  it("V124: besuchte Felder kräftig, nur gesehene blass (Zellen, Wände, Minikarte)", () => {
    const s = schaue("test", 0, 2, "O");
    s.besucht = {};
    const k = aktuelleKarte(s);
    const besucht = () => automapDaten(s, k).zellen.filter((z) => z.besucht).map((z) => `${z.x},${z.y}`);
    expect(besucht()).toEqual([]);
    expect(karteSvg(s, k, 3)).toContain('class="map-boden blass"');
    bewege(s, "vor");
    bewege(s, "vor");
    expect(besucht()).toEqual(["1,2", "2,2"]);
    const kanten = automapDaten(s, k).kanten;
    // Südwand unter dem besuchten Feld (1,2) kräftig, Wände nur gesehener Felder blass
    expect(kanten.find((kt) => kt.x1 === 1 && kt.y1 === 3 && kt.x2 === 2)?.besucht).toBe(true);
    expect(kanten.some((kt) => !kt.besucht)).toBe(true);
    const mini = karteSvg(s, k, 3);
    expect(mini).toMatch(/class="map-boden" x="32" y="64"/);
    expect(mini).toMatch(/class="map-boden blass" x="0" y="64"/);
  });

  it("V64/V65: geberOrt findet die Zelle des Auftraggebers", () => {
    expect(geberOrt(TEST_AUFTRAG)).toEqual({ karte: "testmia", x: 1, y: 0 });
    expect(geberOrt({ ...TEST_AUFTRAG, geber: "Niemand" })).toBeUndefined();
  });

  it("V65: große Karte beschriftet Spalten A… und Zeilen 1…, Minikarte nicht", () => {
    const s = schaue("test", 0, 2, "O");
    const gross = karteSvg(s, aktuelleKarte(s));
    for (const t of [">A<", ">D<", ">1<", ">3<"]) expect(gross).toContain(t);
    expect(karteSvg(s, aktuelleKarte(s), 3)).not.toContain("map-koord");
  });

  it("Pfeil = Blick", () => {
    const s = schaue("test", 0, 2, "N");
    bewege(s, "links");
    expect(automapDaten(s, aktuelleKarte(s)).pfeil).toEqual({ x: 0, y: 2, blick: "W" });
  });

  it("Geheimtür erscheint erst nach dem Entdecken als Tür", () => {
    const s = schaue("test", 1, 2, "N");
    const art = () =>
      automapDaten(s, aktuelleKarte(s)).kanten.find((k) => k.x1 === 1 && k.y1 === 2 && k.x2 === 2 && k.y2 === 2)?.art;
    expect(art()).toBe("wand");
    setzeFlag(s, kantenFlag("geheim", "test", 1, 1, "S"));
    expect(art()).toBe("tuer");
  });
});

describe("Eigene Markierungen (V146)", () => {
  it("setzen, umsetzen, wegnehmen – erscheinen auf Karte und Minikarte", () => {
    const s = schaue("test", 0, 2, "O");
    setzeMarke(s, "test", 3, 2, "truhe");
    expect(automapDaten(s, aktuelleKarte(s)).marken).toEqual([{ x: 3, y: 2, marke: "truhe" }]);
    expect(karteSvg(s, aktuelleKarte(s), 3)).toContain("🧰");
    setzeMarke(s, "test", 3, 2, "stern");
    expect(automapDaten(s, aktuelleKarte(s)).marken).toEqual([{ x: 3, y: 2, marke: "stern" }]);
    setzeMarke(s, "test", 3, 2, null);
    expect(automapDaten(s, aktuelleKarte(s)).marken).toEqual([]);
    expect(s.markierungen).toEqual({});
  });
});
