import { describe, expect, it } from "vitest";
import { aktuelleKarte, neuesSpiel } from "../../src/engine/spiel";
import { ebenenAnfang, RAETSEL_EP, raetselFalsch, raetselGeloest, raetselHinfort } from "../../src/engine/welt/ereignisse";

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

  it("gelöst (V97): jeder Held bekommt Erfahrung nach Ebene, Rätselstein gibt dazu Beute", () => {
    const s = neuesSpiel(1, "normal", 3);
    s.pos = { karte: "e1", x: 3, y: 7, blick: "N" };
    const vorher = s.gruppe.map((h) => h.ep);
    const r = raetselGeloest(s, "3,7", 0);
    expect(s.gruppe.map((h) => h.ep)).toEqual(vorher.map((ep) => ep + RAETSEL_EP[1]));
    expect(r.meldungen[0]!.text).toBe(`Jeder bekommt ${RAETSEL_EP[1]} Erfahrung.`);
    expect(r.fund).not.toBeNull();
    expect(s.flags).toContain("e1-raetsel-stein");
  });

  it("V117: Rätsel in der Burg geben mehr Erfahrung als in Sonnendorf (Burg wie Ebene 2)", () => {
    const s = neuesSpiel(1, "normal", 3);
    s.pos = { karte: "burg", x: 15, y: 0, blick: "N" };
    const vorher = s.gruppe.map((h) => h.ep);
    raetselGeloest(s, "15,0", 0);
    expect(s.gruppe.map((h) => h.ep)).toEqual(vorher.map((ep) => ep + RAETSEL_EP[2]));
    const t = neuesSpiel(1, "normal", 3);
    t.pos = { karte: "stadt", x: 1, y: 11, blick: "N" };
    const davor = t.gruppe.map((h) => h.ep);
    raetselGeloest(t, "1,11", 0);
    expect(t.gruppe.map((h) => h.ep)).toEqual(davor.map((ep) => ep + RAETSEL_EP[0]));
  });

  it("jede Dungeon-Ebene hat einen Anfang (Treppe von oben)", () => {
    for (const kid of ["e1", "e2", "e3"]) expect(ebenenAnfang(kid).karte).toBe(kid);
  });
});
