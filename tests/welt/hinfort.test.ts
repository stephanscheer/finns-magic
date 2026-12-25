import { describe, expect, it } from "vitest";
import { aktuelleKarte, karte, neuesSpiel } from "../../src/engine/spiel";
import { ebenenAnfang, raetselFalsch, raetselGeloest, raetselHinfort } from "../../src/engine/welt/ereignisse";
import { raetselEp } from "../../src/regeln/stufen";

describe("HINFORT beim Rätselstein (V91)", () => {
  it("falsche Antwort am Wochentag-Stein im Keller → zurück an den Anfang, Rätsel bleibt offen", () => {
    const s = neuesSpiel(1, "normal", 3);
    s.pos = { karte: "e1", x: 3, y: 7, blick: "N" };
    expect(raetselHinfort(aktuelleKarte(s), aktuelleKarte(s).ereignisse["3,7"]![0]!)).toBe(true);
    const f = raetselFalsch(s, "3,7", 0);
    expect(f).toEqual([{ art: "text", text: ["HINFORT!", "Ein Wirbel trägt euch zurück an den Anfang."] }]);
    expect(s.pos).toEqual({ karte: "e1", x: 1, y: 1, blick: "O" });
    expect(s.flags).not.toContain("e1-raetsel-stein");
    expect(s.ruhe).toBeGreaterThan(0);
  });

  it("Tor-Rätsel am Pflichtweg schicken nicht weg", () => {
    const s = neuesSpiel(1, "normal", 3);
    const k = (s.pos = { karte: "e2", x: 14, y: 2, blick: "N" }, aktuelleKarte(s));
    const zelle = Object.keys(k.ereignisse).find((z) => k.ereignisse[z]!.some((e) => e.art === "raetsel" && e.raetsel === "mine-tor"))!;
    const i = k.ereignisse[zelle]!.findIndex((e) => e.art === "raetsel");
    expect(raetselFalsch(s, zelle, i)).toEqual([]);
    expect(s.pos).toMatchObject({ karte: "e2", x: 14, y: 2 });
  });

  it("gelöst (V97, V128): jeder Held bekommt Erfahrung nach Gebietsstufe, Rätselstein gibt dazu Beute", () => {
    const s = neuesSpiel(1, "normal", 3);
    s.pos = { karte: "e1", x: 3, y: 7, blick: "N" };
    const vorher = s.gruppe.map((h) => h.ep);
    const r = raetselGeloest(s, "3,7", 0);
    // Alte Keller: Gebietsstufe 1 → 40 % von 30 EP
    expect(s.gruppe.map((h) => h.ep)).toEqual(vorher.map((ep) => ep + 12));
    expect(r.meldungen[0]!.text).toBe(`Jeder bekommt 12 Erfahrung.`);
    expect(r.fund).not.toBeNull();
    expect(s.flags).toContain("e1-raetsel-stein");
  });

  it("V128: Rätsel-Erfahrung wächst mit der Gebietsstufe – Burg (8) viel mehr als Sonnendorf (1), draußen nach Sektor", () => {
    const ep = (pos: { karte: string; x: number; y: number }) => {
      const s = neuesSpiel(1, "normal", 3);
      s.pos = { ...pos, blick: "N" };
      const vorher = s.gruppe[0]!.ep;
      const zelle = `${pos.x},${pos.y}`;
      const k = karte(pos.karte);
      raetselGeloest(s, zelle, k.ereignisse[zelle]!.findIndex((e) => e.art === "raetsel"));
      return s.gruppe[0]!.ep - vorher;
    };
    expect(ep({ karte: "stadt", x: 1, y: 11 })).toBe(raetselEp(1));
    expect(ep({ karte: "burg-palas", x: 14, y: 5 })).toBe(raetselEp(8));
    expect(raetselEp(8)).toBe(120);
    expect(raetselEp(1)).toBe(12);
  });

  it("jede Dungeon-Ebene hat einen Anfang (Treppe von oben)", () => {
    for (const kid of ["e1", "e2", "e3"]) expect(ebenenAnfang(kid).karte).toBe(kid);
  });
});
