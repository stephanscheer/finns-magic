import { describe, expect, it } from "vitest";
import { arenaEnde, arenaKampf, arenaZustand } from "../../src/engine/arena";
import { schnellkampf, starteKampf, weiter } from "../../src/engine/kampf";
import { schadeHeld } from "../../src/engine/kampf/monsterzug";
import { karte, neuesSpiel } from "../../src/engine/spiel";
import { freieLaenge } from "../../src/engine/kampf/sichtlinie";
import { ereignisseBei } from "../../src/engine/welt/karte";
import { personBei } from "../../src/engine/welt/bedingung";
import { untersuche } from "../../src/engine/welt/ereignisse";
import { ARENA_KAEMPFE, ARENA_START } from "../../src/welt/arena";

/** V83: Arena in der Stadt – Übungskämpfe als Leiter, niemand stirbt, Preis nur beim 1. Sieg. */

const stand = () => neuesSpiel(1, "normal", 42);

describe("Arena (V83)", () => {
  it("Leiter: nur der 1. Kampf ist offen; ein Sieg öffnet den nächsten, gewonnene bleiben wählbar", () => {
    const s = stand();
    expect(ARENA_KAEMPFE.map((_, nr) => arenaZustand(s, nr))).toEqual(["offen", ...ARENA_KAEMPFE.slice(1).map(() => "zu")]);
    expect(() => arenaKampf(s, 1)).toThrow();
    arenaEnde(s, 0, "sieg");
    expect(arenaZustand(s, 0)).toBe("gewonnen");
    expect(arenaZustand(s, 1)).toBe("offen");
    expect(arenaZustand(s, 2)).toBe("zu");
    expect(arenaKampf(s, 0).arena).toBe(0);
  });

  it("Preis nur beim 1. Sieg; Übung danach bringt keinen Preis, Niederlage & Flucht nie", () => {
    const s = stand();
    expect(arenaEnde(s, 0, "niederlage")).toBeNull();
    expect(arenaEnde(s, 0, "flucht")).toBeNull();
    const preis = arenaEnde(s, 0, "sieg");
    expect(preis?.gold).toBe(30);
    expect(arenaEnde(s, 0, "sieg")).toBeNull();
    arenaEnde(s, 1, "sieg");
    const ring = arenaEnde(s, 2, "sieg");
    expect(ring?.gegenstaende.map((g) => g.def)).toEqual(["silberring"]);
  });

  it("niemand stirbt: tödlicher Treffer im Arena-Kampf macht nur bewusstlos, danach stehen alle mit 1 LP auf", () => {
    const s = stand();
    const k = starteKampf(s, arenaKampf(s, 0));
    schadeHeld(s, 0, 999, []);
    expect(s.gruppe[0]!.zustaende).toEqual(["bewusstlos"]);
    // außerhalb der Arena wäre derselbe Treffer tödlich
    const t = stand();
    starteKampf(t, { gruppe: [{ monster: "schleim", anzahl: 1 }], ebene: 1, rng: 1 });
    schadeHeld(t, 0, 999, []);
    expect(t.gruppe[0]!.zustaende).toEqual(["tot"]);

    for (const h of s.gruppe) schadeHeld(s, s.gruppe.indexOf(h), 999, []);
    weiter(k, s);
    expect(k.ergebnis).toBe("niederlage");
    const gold = s.gold;
    arenaEnde(s, 0, "niederlage");
    expect(s.gruppe.every((h) => h.zustaende.length === 0 && h.lp === 1)).toBe(true);
    // kein Tempel, kein Goldverlust: die Gruppe bleibt in der Arena
    expect(s.pos).toEqual(ARENA_START);
    expect(s.gold).toBe(gold);
  });

  it("aussichtsloser Arena-Kampf: verloren, aber niemand ist tot", () => {
    const s = stand();
    const k = starteKampf(s, { ...arenaKampf(s, 0), gruppe: [{ monster: "kristallgolem", anzahl: 6 }] });
    weiter(k, s);
    while (!k.ergebnis) schnellkampf(k, s);
    expect(k.ergebnis).toBe("niederlage");
    expect(s.gruppe.some((h) => h.zustaende.includes("tot"))).toBe(false);
  });

  it("Platz: Kampf ein Feld vor Runa, Blick in den Hof mit 3 freien Feldern; Runa spricht die Auswahl an", () => {
    const s = stand();
    s.pos = { ...ARENA_START };
    expect(freieLaenge(s)).toBeGreaterThanOrEqual(3);
    const k = karte("stadt");
    const runa = { x: ARENA_START.x + 1, y: ARENA_START.y };
    expect(ereignisseBei(k, runa.x, runa.y).some((e) => e.art === "gespraech" && e.arena)).toBe(true);
    expect(personBei(s, k, runa.x, runa.y)).toBe("Kampfmeisterin Runa");
    // von davor aus angesprochen (Blick nach Osten) → Arena-Auswahl mit ihrem Gruß
    s.pos = { ...ARENA_START, blick: "O" };
    const r = untersuche(s);
    const arena = r.folgen.find((f) => f.art === "arena");
    expect(arena?.art === "arena" && arena.text[0]).toBe("Kampfmeisterin Runa sagt:");
  });
});
