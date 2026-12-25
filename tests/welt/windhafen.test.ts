import { describe, expect, it } from "vitest";
import type { Folge, Richtung, Spielstand } from "../../src/typen";
import { gruppeImTempel, karte, neuesSpiel, setzeFlag } from "../../src/engine/spiel";
import { bewege } from "../../src/engine/welt/bewegung";
import { beantworte, gebietsStufe, nimmTreppe, untersuche } from "../../src/engine/welt/ereignisse";
import { nimmAuf } from "../../src/engine/gegenstaende";
import { hoereGeruecht } from "../../src/engine/stadt";
import { monsterWerte } from "../../src/regeln/stufen";
import { MONSTER } from "../../src/daten/monster";
import { auftrag } from "../../src/welt/auftraege";
import { FAEHIGKEIT_GERUECHTE, HAFEN_GERUECHTE } from "../../src/welt";

/** T106/T107: Hellas Brief → Windhafen (Pass), Wiebke (Botengang V135, Kanal-Auftrag), Kanal mit Rattenkönig */

function spiel(kid: string, x: number, y: number, blick: Richtung): Spielstand {
  const s = neuesSpiel(1, "normal", 99);
  s.pos = { karte: kid, x, y, blick };
  return s;
}
const wo = (s: Spielstand) => `${s.pos.karte} ${s.pos.x},${s.pos.y} ${s.pos.blick}`;
function nimm(s: Spielstand, r: { folgen: Folge[] }) {
  const f = r.folgen.find((x) => x.art === "treppe");
  if (f?.art !== "treppe") throw new Error("keine Treppen-Frage");
  return nimmTreppe(s, f.zelle, f.index);
}
const BRIEF = auftrag("brief-hella");
const KANAL = auftrag("kanal-wiebke");

describe("Windhafen & Kanal (T106/T107)", () => {
  it("ohne Hellas Brief bleibt das Tor zu, mit Brief geht es hinein und durchs Osttor wieder hinaus", () => {
    const s = spiel("welt", 25, 88, "W");
    const zu = bewege(s, "vor");
    expect(wo(s)).toBe("welt 25,88 W");
    expect(zu.meldungen.map((m) => m.text).join(" ")).toMatch(/Pass/);
    nimmAuf(s, { def: "hafenbrief" });
    nimm(s, bewege(s, "vor"));
    expect(wo(s)).toBe("windhafen 23,12 W");
    bewege(s, "links");
    bewege(s, "links");
    bewege(s, "vor");
    expect(wo(s)).toBe("welt 24,88 O");
  });

  it("V135: Wiebke nimmt Hellas Brief an (Lohn hier, Brief bleibt Pass), danach erst ihr Kanal-Auftrag", () => {
    // V139: Wiebke sitzt im Hafenamt (7,8)
    const s = spiel("windhafen", 7, 8, "S");
    nimmAuf(s, { def: "hafenbrief" });
    setzeFlag(s, BRIEF.angenommen);
    const gold = s.gold;
    const brief = untersuche(s);
    expect(s.flags).toContain(BRIEF.erledigt);
    expect(s.gold).toBe(gold + 300);
    expect(brief.folgen.some((f) => f.art === "text" && f.text[0] === "Auftrag erledigt!")).toBe(true);
    expect(brief.folgen.some((f) => f.art === "frage")).toBe(false);
    expect(s.rucksack.some((g) => g.def === "hafenbrief")).toBe(true);

    const frage = untersuche(s).folgen.find((f) => f.art === "frage");
    if (frage?.art !== "frage") throw new Error("Wiebke fragt nach dem Kanal");
    beantworte(s, frage.zelle, frage.index, true);
    expect(s.flags).toContain(KANAL.angenommen);

    setzeFlag(s, KANAL.beweis!);
    const lohn = untersuche(s);
    expect(s.flags).toContain(KANAL.erledigt);
    expect(lohn.folgen.some((f) => f.art === "fund" && f.fund.gegenstaende.some((g) => g.def === "zwergenarmbrust"))).toBe(true);
  });

  it("Kanal-Treppe am Kai führt hinab und zurück; Rattenkönig-Kampf setzt den Beweis", () => {
    const s = spiel("windhafen", 10, 9, "N");
    nimm(s, bewege(s, "vor"));
    expect(wo(s)).toBe("kanal 1,0 O");
    const boss = Object.values(karte("kanal").def.ereignisse)
      .flat()
      .filter((e) => e.art === "kampf" && e.gruppe.some((g) => g.monster === "rattenkoenig"));
    expect(boss.map((e) => e.art === "kampf" && e.flag)).toEqual([KANAL.beweis]);
    bewege(s, "links");
    bewege(s, "links");
    nimm(s, bewege(s, "vor"));
    expect(wo(s)).toBe("windhafen 10,9 S");
  });

  it("V125: Westküste, Windhafen und Kanal sind Gebietsstufe 9 – Ungeziefer wächst mit", () => {
    expect(gebietsStufe(karte("welt"), { x: 24, y: 88 })).toBe(9);
    expect(gebietsStufe(karte("welt"), { x: 40, y: 85 })).toBe(9);
    expect(gebietsStufe(karte("kanal"))).toBe(9);
    const ratte = monsterWerte("kanalratte", 9);
    expect(ratte.lp).toBeGreaterThan(MONSTER.kanalratte!.lp * 2);
    expect(ratte.ep).toBeGreaterThan(MONSTER.kanalratte!.ep * 5);
  });

  it("K.O. im Kanal oder an der Westküste mit Brief → Tempel von Windhafen; ohne Brief → Sonnendorf", () => {
    const imKanal = spiel("kanal", 11, 6, "N");
    expect(gruppeImTempel(imKanal)[0]!.text).toBe("Ihr erwacht im Tempel von Windhafen.");
    expect(wo(imKanal)).toBe("windhafen 18,1 N");
    const draussen = spiel("welt", 33, 85, "S");
    gruppeImTempel(draussen);
    expect(wo(draussen)).toBe("stadt 2,2 N");
    const mitBrief = spiel("welt", 33, 85, "S");
    nimmAuf(mitBrief, { def: "hafenbrief" });
    gruppeImTempel(mitBrief);
    expect(wo(mitBrief)).toBe("windhafen 18,1 N");
  });

  it("Gasthaus in Windhafen erzählt Hafen-Gerüchte statt Sonnendorf-Neuigkeiten", () => {
    const s = spiel("windhafen", 14, 16, "S");
    setzeFlag(s, "kristall-heim");
    expect([...HAFEN_GERUECHTE, ...FAEHIGKEIT_GERUECHTE].map((g) => g.text)).toContain(hoereGeruecht(s));
  });
});
