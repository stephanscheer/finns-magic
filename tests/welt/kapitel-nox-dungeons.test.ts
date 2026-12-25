/**
 * Kapitel „Schatten von Nox“: Hexenturm (3 Stockwerke) & versunkener Tempel – Einstiege/Rückwege laut Vertrag,
 * Pflichtweg ohne Dieb & Zauber (V4/V5), Krake Kalle nach dem Schattenwächter, Wasserkristall, Beweis für Mos Auftrag.
 */
import { describe, expect, it } from "vitest";
import type { Ereignis, Karte, Pos, Spielstand } from "../../src/typen";
import { karte, neuesSpiel, setzeFlag } from "../../src/engine/spiel";
import { ereignisseBei, fuehrtHinab, kanteAktuell, kantenFlag, RICHTUNGEN, schritt } from "../../src/engine/welt/karte";
import { personDa, untersuche } from "../../src/engine/welt/ereignisse";
import { schlossLage, versuche } from "../../src/engine/welt/schloss";
import { auftrag } from "../../src/welt/auftraege";

const TURM = ["hexenturm", "hexenturm-2", "hexenturm-3"];
const TEMPEL = ["seetempel"];
const BOSS_TEMPEL = "seetempel-schattenwaechter";

type Treppe = Extract<Ereignis, { art: "treppe" | "teleport" }>;
function treppeBei(kid: string, x: number, y: number): Treppe | undefined {
  return ereignisseBei(karte(kid), x, y).find((e): e is Treppe => e.art === "treppe");
}
function spiel(pos: Pos, flags: string[] = []): Spielstand {
  const s = neuesSpiel(1, "normal", 4711);
  s.pos = { ...pos };
  s.flags.push(...flags);
  return s;
}
/**
 * Erreichbarkeit innerhalb einer Kartengruppe vom Einstieg aus, ohne Dieb & Zauber: Truhen geben ihre Gegenstände,
 * Kämpfe setzen ihr Flag, Hebel öffnen Tore, Geheimtüren gelten als findbar, verschlossene Türen nur mit Schlüssel.
 */
function erreichbar(karten: string[], start: Pos): Set<string> {
  const s = { flags: [] as string[] } as unknown as Spielstand;
  const dinge = new Set<string>();
  for (const kid of karten) {
    for (const [z, liste] of Object.entries(karte(kid).ereignisse)) {
      const [x, y] = z.split(",").map(Number) as [number, number];
      for (const e of liste) if (e.art === "geheim") setzeFlag(s, kantenFlag("geheim", kid, x, y, e.seite));
    }
  }
  let groesse = -1;
  let gesehen = new Set<string>();
  while (true) {
    gesehen = new Set([`${start.karte}:${start.x},${start.y}`]);
    const offen: [Karte, number, number][] = [[karte(start.karte), start.x, start.y]];
    while (offen.length) {
      const [k, x, y] = offen.pop()!;
      const besuche = (kk: Karte, nx: number, ny: number) => {
        const id = `${kk.def.id}:${nx},${ny}`;
        if (!gesehen.has(id)) (gesehen.add(id), offen.push([kk, nx, ny]));
      };
      for (const e of ereignisseBei(k, x, y)) {
        if (e.art === "truhe") for (const b of e.inhalt) if ("gegenstand" in b) dinge.add(b.gegenstand);
        if (e.art === "kampf") setzeFlag(s, e.flag);
        if (e.art === "hebel") for (const c of e.schaltet) setzeFlag(s, kantenFlag("tor", k.def.id, c.x, c.y, c.seite));
        if (e.art === "treppe" && karten.includes(e.ziel.karte)) besuche(karte(e.ziel.karte), e.ziel.x, e.ziel.y);
      }
      for (const r of RICHTUNGEN) {
        const n = schritt(x, y, r);
        const art = kanteAktuell(s, k, x, y, r);
        if (art === "verschlossen") {
          const tuer = [...ereignisseBei(k, x, y), ...ereignisseBei(k, n.x, n.y)].find((e) => e.art === "tuer");
          if (tuer?.art === "tuer" && tuer.schluessel && dinge.has(tuer.schluessel)) setzeFlag(s, kantenFlag("offen", k.def.id, x, y, r));
          continue;
        }
        if (art === "offen" || art === "tuer") besuche(k, n.x, n.y);
      }
    }
    const neu = gesehen.size + s.flags.length + dinge.size;
    if (neu === groesse) return gesehen;
    groesse = neu;
  }
}

describe("Einstiege & Rückwege laut Vertrag", () => {
  it("Hexenturm: Weltfeld 52,101 ↔ Treppe (3,7)", () => {
    expect(treppeBei("welt", 52, 101)?.ziel).toEqual({ karte: "hexenturm", x: 3, y: 7, blick: "N" });
    expect(treppeBei("hexenturm", 3, 7)?.ziel).toEqual({ karte: "welt", x: 52, y: 101, blick: "S" });
  });

  it("Tempel: Weltfeld 57,123 ↔ Treppe (7,0)", () => {
    expect(treppeBei("welt", 57, 123)?.ziel).toEqual({ karte: "seetempel", x: 7, y: 0, blick: "S" });
    expect(treppeBei("seetempel", 7, 0)?.ziel).toEqual({ karte: "welt", x: 57, y: 123, blick: "N" });
  });

  it("jede Treppe zwischen den Stockwerken hat am Ziel eine Treppe zurück; hinauf führt nach oben (V137)", () => {
    for (const kid of TURM) {
      for (const [z, liste] of Object.entries(karte(kid).ereignisse)) {
        for (const e of liste) {
          if (e.art !== "treppe" || e.ziel.karte === "welt") continue;
          const zurueck = treppeBei(e.ziel.karte, e.ziel.x, e.ziel.y);
          expect(zurueck && `${zurueck.ziel.karte}:${zurueck.ziel.x},${zurueck.ziel.y}`, `${kid} ${z}`).toBe(`${kid}:${z}`);
        }
      }
    }
    expect(fuehrtHinab(karte("hexenturm").def, karte("hexenturm-2").def)).toBe(false);
    expect(fuehrtHinab(karte("hexenturm-2").def, karte("hexenturm-3").def)).toBe(false);
  });
});

describe("Pflichtweg ohne Dieb & Zauber (V4/V5)", () => {
  it("Hexenturm: Schattenbesen, Schatz und alle Ereignis-Zellen erreichbar", () => {
    const r = erreichbar(TURM, { karte: "hexenturm", x: 3, y: 7, blick: "N" });
    for (const kid of TURM) for (const z of Object.keys(karte(kid).ereignisse)) expect(r.has(`${kid}:${z}`), `${kid} ${z}`).toBe(true);
  });

  it("Tempel: Schlüssel vor der Tür, Hebel öffnet das Gitter, Wächter, Kalle und Kristall-Truhe erreichbar", () => {
    const r = erreichbar(TEMPEL, { karte: "seetempel", x: 7, y: 0, blick: "S" });
    for (const z of Object.keys(karte("seetempel").ereignisse)) expect(r.has(`seetempel:${z}`), z).toBe(true);
  });

  it("Tempel ist teils dunkel, aber nicht überall", () => {
    const k = karte("seetempel");
    const dunkel = k.dunkel.filter((d, i) => d && k.begehbar[i]).length;
    expect(dunkel).toBeGreaterThan(0);
    expect(dunkel).toBeLessThan(k.begehbar.filter(Boolean).length / 2);
  });
});

describe("Krake Kalle & Wasserkristall", () => {
  const vorKalle: Pos = { karte: "seetempel", x: 7, y: 14, blick: "S" };

  it("vor dem Sieg über den Schattenwächter ist Kalle nicht da", () => {
    const s = spiel(vorKalle);
    expect(personDa(s)).toBe(false);
    expect(untersuche(s).folgen.some((f) => f.art === "geschichte")).toBe(false);
  });

  it("nach dem Sieg: Geschichte (erste Folie kalle-frei) einmal, danach nur noch der Dank", () => {
    const s = spiel(vorKalle, [BOSS_TEMPEL]);
    expect(personDa(s)).toBe(true);
    const erst = untersuche(s).folgen;
    const geschichte = erst.find((f) => f.art === "geschichte");
    expect(geschichte?.art === "geschichte" && geschichte.folien[0]?.bild).toBe("kalle-frei");
    expect(erst.some((f) => f.art === "text")).toBe(true);
    const danach = untersuche(s).folgen;
    expect(danach.map((f) => f.art)).toEqual(["text"]);
  });

  it("die Truhe in der Halle des Wächters gibt den Wasserkristall (ohne Schloss)", () => {
    const s = spiel({ karte: "seetempel", x: 8, y: 15, blick: "N" }, [BOSS_TEMPEL]);
    const f = untersuche(s).folgen.find((x) => x.art === "truhe");
    if (f?.art !== "truhe") throw new Error("keine Truhe");
    expect(schlossLage(s, f).optionen.map((o) => o.id)).toEqual(["oeffnen"]);
    expect(versuche(s, f, { id: "oeffnen", text: "Öffnen" }).offen).toBe(true);
    const fund = versuche(s, f, { id: "nehmen", text: "Nehmen" }).fund;
    expect(fund?.gegenstaende.map((g) => g.def)).toContain("wasserkristall");
  });
});

describe("Kater Mo: Hildes Turm", () => {
  const mo = auftrag("turm-mo");

  it("Beweis = Flag des festen Kampfs gegen den Schattenbesen ganz oben", () => {
    expect(mo.beweis).toBe("hexenturm-schattenbesen");
    const boss = Object.values(karte("hexenturm-3").ereignisse).flat().find((e) => e.art === "kampf" && e.flag === mo.beweis);
    expect(boss?.art === "kampf" && boss.gruppe.some((g) => g.monster === "schattenbesen")).toBe(true);
  });

  it("mit dem Beweis gibt Mo in der Hexenküche den Lohn und der Auftrag ist erledigt", () => {
    const s = spiel({ karte: "hexenturm", x: 0, y: 3, blick: "W" }, [mo.angenommen, mo.beweis!]);
    const gold = s.gold;
    untersuche(s);
    expect(s.gold - gold).toBe(450);
    expect(s.flags).toContain(mo.erledigt);
  });
});
