import { describe, expect, it } from "vitest";
import type { Folge, Richtung, Spielstand } from "../../src/typen";
import { gruppeImTempel, neuesSpiel, setzeFlag } from "../../src/engine/spiel";
import { bewege } from "../../src/engine/welt/bewegung";
import { beantworte, nimmTreppe, untersuche } from "../../src/engine/welt/ereignisse";
import { hatGegenstand, nimmAuf } from "../../src/engine/gegenstaende";
import { hoereGeruecht } from "../../src/engine/stadt";
import { auftrag } from "../../src/welt/auftraege";
import { MOOR_GERUECHTE, TEMPEL_MOORBACH } from "../../src/welt";

/** Kapitel „Schatten von Nox“: Wiebke → Schattenstein → Hilde (Nox, Brief) → Mondlilie → Blubbertrank → Wasserkristall */

function spiel(kid: string, x: number, y: number, blick: Richtung): Spielstand {
  const s = neuesSpiel(1, "normal", 99);
  s.pos = { karte: kid, x, y, blick };
  return s;
}
const wo = (s: Spielstand) => `${s.pos.karte} ${s.pos.x},${s.pos.y} ${s.pos.blick}`;
const texte = (r: { meldungen: { text: string }[] }) => r.meldungen.map((m) => m.text).join(" ");
function treppe(s: Spielstand, r: { folgen: Folge[] }) {
  const f = r.folgen.find((x) => x.art === "treppe");
  if (f?.art !== "treppe") throw new Error("keine Treppen-Frage");
  return nimmTreppe(s, f.zelle, f.index);
}
function ja(s: Spielstand, r: { folgen: Folge[] }) {
  const f = r.folgen.find((x) => x.art === "frage");
  if (f?.art !== "frage") throw new Error("keine Frage");
  return beantworte(s, f.zelle, f.index, true);
}
/** `gib` legt Dinge in ein Fund-Fenster (der Rucksack nimmt sie beim Schließen) */
const gibt = (r: { folgen: Folge[] }, def: string) => r.folgen.some((f) => f.art === "fund" && f.fund.gegenstaende.some((g) => g.def === def));
const KANAL = auftrag("kanal-wiebke");
const SCHATTEN = auftrag("schatten-wiebke");
const MONDLILIE = auftrag("mondlilie-hilde");
const KRISTALL = auftrag("kristall-hilde");

describe("Kapitel „Schatten von Nox“", () => {
  it("nach dem Kanal gibt Wiebke den Schattenstein – nicht schon beim Abgeben des Kanals", () => {
    const s = spiel("windhafen", 7, 8, "S");
    setzeFlag(s, "auftrag-brief-erledigt");
    setzeFlag(s, KANAL.angenommen);
    setzeFlag(s, KANAL.beweis!);
    const abgabe = untersuche(s);
    expect(s.flags).toContain(KANAL.erledigt);
    expect(abgabe.folgen.some((f) => f.art === "frage")).toBe(false);
    expect(gibt(ja(s, untersuche(s)), "schattenstein")).toBe(true);
    expect(s.flags).toContain(SCHATTEN.angenommen);
    // danach nur noch die Erinnerung, kein Kanal-Dank daneben
    const nochmal = untersuche(s).folgen.filter((f) => f.art === "text");
    expect(nochmal).toHaveLength(1);
  });

  it("Hilde nimmt den Stein, erzählt von Nox und gibt Hildes Brief; dann Mondlilie → Blubbertrank → Wasserkristall", () => {
    const s = spiel("welt", 51, 102, "N");
    // vorher: nur ihr Gruß
    expect(untersuche(s).folgen.map((f) => (f.art === "text" ? f.text.join(" ") : f.art)).join(" ")).toMatch(/gute Hexe/);
    setzeFlag(s, SCHATTEN.angenommen);
    nimmAuf(s, { def: "schattenstein" });
    const stein = untersuche(s);
    expect(s.flags).toContain(SCHATTEN.erledigt);
    expect(hatGegenstand(s, "schattenstein")).toBe(false);
    expect(gibt(stein, "hexenbrief")).toBe(true);
    const nox = stein.folgen.find((f) => f.art === "geschichte");
    expect(nox?.art === "geschichte" && nox.folien.map((x) => x.text.join(" ")).join(" ")).toMatch(/Nox/);
    expect(stein.folgen.some((f) => f.art === "frage")).toBe(false);

    ja(s, untersuche(s));
    expect(s.flags).toContain(MONDLILIE.angenommen);
    nimmAuf(s, { def: "mondlilie" });
    const lilie = untersuche(s);
    expect(s.flags).toContain(MONDLILIE.erledigt);
    expect(gibt(lilie, "blubbertrank")).toBe(true);
    expect(lilie.folgen.some((f) => f.art === "frage")).toBe(false);

    ja(s, untersuche(s));
    expect(s.flags).toContain(KRISTALL.angenommen);
    nimmAuf(s, { def: "wasserkristall" });
    const gold = s.gold;
    const heim = untersuche(s);
    expect(s.flags).toContain(KRISTALL.erledigt);
    expect(s.gold).toBe(gold + 800);
    expect(heim.folgen.some((f) => f.art === "geschichte")).toBe(true);
    expect(untersuche(s).folgen.every((f) => f.art === "text")).toBe(true);
  });

  it("Moorbach nur mit Hildes Brief, der Tempel nur mit Blubbertrank", () => {
    const s = spiel("welt", 40, 111, "S");
    bewege(s, "vor");
    expect(wo(s)).toBe("welt 40,111 S");
    nimmAuf(s, { def: "hexenbrief" });
    treppe(s, bewege(s, "vor"));
    expect(wo(s)).toBe("moorbach 8,0 S");

    const t = spiel("welt", 57, 122, "S");
    setzeFlag(t, "kann-schwimmen");
    const zu = bewege(t, "vor");
    expect(wo(t)).toBe("welt 57,122 S");
    expect(texte(zu)).toMatch(/Blubbertrank/);
    nimmAuf(t, { def: "blubbertrank" });
    treppe(t, bewege(t, "vor"));
    expect(wo(t)).toBe("seetempel 7,0 S");
  });

  it("K.O. im Süden mit Hildes Brief → Tempel von Moorbach; Gasthaus Moorbach hat eigene Gerüchte", () => {
    const s = spiel("welt", 35, 104, "N");
    nimmAuf(s, { def: "hexenbrief" });
    for (const h of s.gruppe) h.zustaende.push("bewusstlos");
    gruppeImTempel(s);
    expect(s.pos).toEqual(TEMPEL_MOORBACH);
    s.pos = { karte: "moorbach", x: 8, y: 0, blick: "S" };
    expect([...MOOR_GERUECHTE.map((g) => g.text)].some((t) => hoereGeruecht(s) === t || /Fritz|Lene|Emil/.test(hoereGeruecht(s)))).toBe(true);
  });
});
