import { describe, expect, it, vi } from "vitest";
import type { Spielstand } from "../../src/typen";
import { aktuelleKarte, neuesSpiel } from "../../src/engine/spiel";
import { bewege } from "../../src/engine/welt/bewegung";
import { flaecheBei, istBegehbar, istFrei, kante } from "../../src/engine/welt/karte";
import { markiereGesehen, sichtbareZellen, sichtfeld } from "../../src/engine/welt/sicht";
import { automapDaten } from "../../src/ui/karte/automap-daten";

// vi.mock wird vor die Imports gehoben; Fixtures daher im Factory per import()
vi.mock("../../src/welt/auftraege", async () => ({ AUFTRAEGE: [] }));
vi.mock("../../src/welt/index", async () => {
  const f = await import("./fixtures");
  return { KARTEN: f.KARTEN_TEST, START: f.START_TEST, TEMPEL: f.START_TEST, INTRO: [], ENDE: [], GERUECHTE: [] };
});

function spiel(x: number, y: number, blick: Spielstand["pos"]["blick"], karte = "testhafen"): Spielstand {
  const s = neuesSpiel(1, "normal", 7);
  s.pos = { karte, x, y, blick };
  s.gesehen = {};
  return s;
}

describe("Stadtflächen: Wasser, Baum, Wiese (V136)", () => {
  it("Wasser & Baum sperren, Kanten dorthin bleiben offen; Wiese ist Boden", () => {
    const k = aktuelleKarte(spiel(0, 0, "S"));
    expect([istBegehbar(k, 1, 1), istFrei(k, 1, 1), istBegehbar(k, 3, 1), istFrei(k, 3, 1)]).toEqual([false, true, false, true]);
    expect(kante(k, 0, 1, "O")).toBe("offen");
    expect(kante(k, 1, 1, "O")).toBe("offen");
    expect([flaecheBei(k, 0, 2), istBegehbar(k, 0, 2), istFrei(k, 0, 2)]).toEqual([",", true, false]);
  });

  it("ins Wasser bzw. in den Baum geht es nicht – mit eigenem Satz", () => {
    const s = spiel(1, 0, "S");
    expect(bewege(s, "vor").meldungen[0]?.text).toBe("Dort ist Wasser.");
    expect([s.pos.x, s.pos.y]).toEqual([1, 0]);
    const t = spiel(3, 0, "S");
    expect(bewege(t, "vor").meldungen[0]?.text).toBe("Dort steht ein Baum.");
  });

  it("Sichtfeld: Wasserzelle offen mit Wasserboden, Baum als Objekt, Kaimauer an den Seiten ohne Wasser", () => {
    const s = spiel(1, 0, "S");
    const sicht = sichtfeld(s, aktuelleKarte(s));
    const wasser = sicht.zellen[1]![2]!;
    expect([wasser.begehbar, wasser.frei, wasser.flaeche, wasser.vorne]).toEqual([false, true, "wasser", "offen"]);
    // Blick Süden: fern = (1,2) Boden, nah = (1,0) Boden, links = Osten (2,1) Wasser, rechts = Westen (0,1) Holzsteg
    // → Kaimauer nur fern & nah, unter dem Steg fließt das Wasser weiter
    expect(sicht.flaechen?.find((f) => f.t === 1 && f.s === 0)).toEqual({ t: 1, s: 0, flaeche: "wasser", ufer: 1 | 2 });
    // Holzsteg (0,1) von (0,0) nach Süden: Geländer nur links (Osten, Wasser), nicht zum Kartenrand
    const steg = spiel(0, 0, "S");
    expect(sichtfeld(steg, aktuelleKarte(steg)).flaechen?.find((f) => f.t === 1 && f.s === 0)).toEqual({ t: 1, s: 0, flaeche: "bruecke", ufer: 4 });
    const baum = spiel(3, 0, "S");
    expect(sichtfeld(baum, aktuelleKarte(baum)).zellen[1]![2]!.objekt).toBe("baum");
    const markt = spiel(0, 1, "N");
    expect(sichtfeld(markt, aktuelleKarte(markt)).zellen[1]![2]).toMatchObject({ objekt: "marktstand", objektLage: "vorne" });
  });

  it("über das Wasser hinweg sieht man – Karte zeigt es als Wasser", () => {
    const s = spiel(1, 0, "S");
    expect(sichtbareZellen(s, aktuelleKarte(s)).some((c) => c.x === 1 && c.y === 2)).toBe(true);
    markiereGesehen(s, aktuelleKarte(s));
    const z = automapDaten(s, aktuelleKarte(s)).zellen.find((c) => c.x === 1 && c.y === 1);
    expect(z?.gelaende).toBe("-");
  });
});

describe("Stockwerke (V137)", () => {
  it("Treppe ins Obergeschoss führt hinauf, von dort hinab", () => {
    const s = spiel(2, 2, "O");
    const f = bewege(s, "vor").folgen.find((x) => x.art === "treppe");
    expect(f?.art === "treppe" && f.frage).toBe("Eine Treppe nach oben. Hinaufsteigen?");
    expect(sichtfeld(spiel(2, 2, "O"), aktuelleKarte(s)).zellen[1]![2]!.objekt).toBe("treppe-auf");
    const oben = spiel(0, 0, "O", "testoben");
    const g = bewege(oben, "vor").folgen.find((x) => x.art === "treppe");
    expect(g?.art === "treppe" && g.frage).toBe("Eine Treppe nach unten. Hinabsteigen?");
  });
});
