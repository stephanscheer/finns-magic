import { describe, expect, it } from "vitest";
import type { Gebaeude, Richtung, Spielstand } from "../../src/typen";
import { karte, neuesSpiel, setzeFlag } from "../../src/engine/spiel";
import { bewege } from "../../src/engine/welt/bewegung";
import { beantworte, untersuche } from "../../src/engine/welt/ereignisse";
import { kante, RICHTUNGEN, schritt } from "../../src/engine/welt/karte";
import { nimmAuf } from "../../src/engine/gegenstaende";
import { auftrag } from "../../src/welt/auftraege";
import { TEMPEL_MOORBACH } from "../../src/welt/karten/moorbach";

/** Kapitel „Die Schatten von Nox“: Moorbach – Pfahldorf mit Tor, fünf Läden, Bruno & Olli */

function spiel(x: number, y: number, blick: Richtung): Spielstand {
  const s = neuesSpiel(1, "normal", 99);
  s.pos = { karte: "moorbach", x, y, blick };
  return s;
}
const wo = (s: Spielstand) => `${s.pos.karte} ${s.pos.x},${s.pos.y} ${s.pos.blick}`;
const DAMM = auftrag("damm-bruno");
const MUSCHEL = auftrag("muschel-olli");
const KRISTALL = auftrag("kristall-hilde");

/** Zellen, die vom Tor aus zu Fuß erreichbar sind (offene Kanten und Türen) */
function erreichbar(): Set<string> {
  const k = karte("moorbach");
  const gesehen = new Set(["8,0"]);
  const offen = [{ x: 8, y: 0 }];
  while (offen.length) {
    const p = offen.pop()!;
    for (const r of RICHTUNGEN) {
      const n = schritt(p.x, p.y, r);
      const art = kante(k, p.x, p.y, r);
      if ((art !== "offen" && art !== "tuer") || !k.begehbar[n.y * k.breite + n.x] || gesehen.has(`${n.x},${n.y}`)) continue;
      gesehen.add(`${n.x},${n.y}`);
      offen.push(n);
    }
  }
  return gesehen;
}

/** Vor jeder Ladentür: Zelle davor, Blick zur Tür */
const LAEDEN: [Gebaeude, number, number, Richtung][] = [
  ["tempel", 9, 13, "S"],
  ["gasthaus", 10, 6, "O"],
  ["schmiede", 11, 13, "O"],
  ["gilde", 16, 3, "O"],
  ["training", 1, 3, "N"],
];

describe("Moorbach", () => {
  it("das Nordtor führt hinaus auf das Moorbach-Feld der Außenwelt", () => {
    const s = spiel(8, 0, "N");
    bewege(s, "vor");
    expect(wo(s)).toBe("welt 40,112 N");
  });

  it("alle fünf Läden sind vom Tor aus erreichbar und haben eine eigene Tür", () => {
    const weg = erreichbar();
    const k = karte("moorbach");
    for (const [gebaeude, x, y, blick] of LAEDEN) {
      expect(weg.has(`${x},${y}`), gebaeude).toBe(true);
      expect(kante(k, x, y, blick), gebaeude).toBe("tuer");
      const s = spiel(x, y, blick);
      const r = bewege(s, "vor");
      expect(r.folgen.some((f) => f.art === "laden" && f.gebaeude === gebaeude), gebaeude).toBe(true);
    }
  });

  it("V68: kein gerader begehbarer Gang ist länger als 5 Felder", () => {
    const k = karte("moorbach");
    const frei = (x: number, y: number) => k.begehbar[y * k.breite + x];
    let laengster = 0;
    for (let y = 0; y < k.hoehe; y++) {
      for (let x = 0; x < k.breite; x++) {
        if (!frei(x, y)) continue;
        for (const r of ["O", "S"] as const) {
          let n = 1;
          let p = { x, y };
          while (kante(k, p.x, p.y, r) === "offen" && frei(schritt(p.x, p.y, r).x, schritt(p.x, p.y, r).y)) {
            p = schritt(p.x, p.y, r);
            n++;
          }
          laengster = Math.max(laengster, n);
        }
      }
    }
    expect(laengster).toBeLessThanOrEqual(5);
  });

  it("TEMPEL_MOORBACH liegt vor der Tempeltür und blickt zu ihr", () => {
    const k = karte("moorbach");
    expect(TEMPEL_MOORBACH.karte).toBe("moorbach");
    expect(kante(k, TEMPEL_MOORBACH.x, TEMPEL_MOORBACH.y, TEMPEL_MOORBACH.blick)).toBe("tuer");
    const tuer = schritt(TEMPEL_MOORBACH.x, TEMPEL_MOORBACH.y, TEMPEL_MOORBACH.blick);
    expect(k.ereignisse[`${tuer.x},${tuer.y}`]).toContainEqual({ art: "laden", gebaeude: "tempel" });
  });

  it("Biber Bruno vergibt „Kröten am Damm“ und belohnt nach dem Sieg am Damm", () => {
    const s = spiel(16, 8, "O");
    const frage = untersuche(s).folgen.find((f) => f.art === "frage");
    if (frage?.art !== "frage") throw new Error("Bruno fragt nach Hilfe");
    beantworte(s, frage.zelle, frage.index, true);
    expect(s.flags).toContain(DAMM.angenommen);
    expect(untersuche(s).folgen.some((f) => f.art === "frage")).toBe(false);

    setzeFlag(s, DAMM.beweis!);
    const gold = s.gold;
    const lohn = untersuche(s);
    expect(s.flags).toContain(DAMM.erledigt);
    expect(s.gold).toBe(gold + 400);
    const fund = lohn.folgen.find((f) => f.art === "fund");
    expect(fund?.art === "fund" && fund.fund.gegenstaende.filter((g) => g.def === "grosser-heiltrank").length).toBe(2);
  });

  it("Otter Olli vergibt die Glitzermuschel und nimmt sie zurück", () => {
    const s = spiel(19, 11, "O");
    const frage = untersuche(s).folgen.find((f) => f.art === "frage");
    if (frage?.art !== "frage") throw new Error("Olli fragt nach Hilfe");
    beantworte(s, frage.zelle, frage.index, true);
    expect(s.flags).toContain(MUSCHEL.angenommen);

    nimmAuf(s, { def: "glitzermuschel" });
    const gold = s.gold;
    untersuche(s);
    expect(s.flags).toContain(MUSCHEL.erledigt);
    expect(s.gold).toBe(gold + 300);
    expect(s.rucksack.some((g) => g.def === "glitzermuschel")).toBe(false);
  });

  it("Königin Quaxi schenkt nach dem Wasserkristall genau einmal etwas", () => {
    const s = spiel(2, 7, "S");
    expect(untersuche(s).folgen.some((f) => f.art === "fund")).toBe(false);
    setzeFlag(s, KRISTALL.erledigt);
    const dank = untersuche(s);
    expect(dank.folgen.some((f) => f.art === "fund")).toBe(true);
    expect(untersuche(s).folgen.some((f) => f.art === "fund")).toBe(false);
  });
});
