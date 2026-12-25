import { describe, expect, it } from "vitest";
import { buchstaben, hilfeNach, merkeRaetselOffen, pruefeAntwort, raetselRng, raetselVariante, wortKacheln } from "../../src/engine/raetsel";
import { kaufeRaetselTipp, RAETSEL_TIPP_PREIS } from "../../src/engine/stadt";
import { neuesSpiel } from "../../src/engine/spiel";
import type { Raetsel, RaetselVariante } from "../../src/typen";

const zahl: RaetselVariante = { frage: ["Wie viele Beine hat eine Spinne?"], typ: "zahl", loesung: "8", hilfen: ["Mehr als sechs.", "Die Lösung ist 8."] };
const wort: RaetselVariante = {
  frage: ["Was leuchtet am Himmel?"],
  typ: "wort",
  loesung: "SONNE",
  optionen: ["K", "R", "Ä"],
  hilfen: ["Es ist warm.", "Es fängt mit S an.", "Die Lösung ist SONNE."],
};
const auswahl: RaetselVariante = { frage: ["Welche Farbe hat Gras?"], typ: "auswahl", loesung: "Grün", optionen: ["Rot", "Grün", "Blau"], hilfen: ["Wie ein Frosch.", "Die Lösung ist Grün."] };

describe("Rätsel prüfen", () => {
  it("Zahl: führende Nullen und Leerzeichen egal, leer ist falsch", () => {
    expect(pruefeAntwort(zahl, "8")).toBe(true);
    expect(pruefeAntwort(zahl, "008")).toBe(true);
    expect(pruefeAntwort(zahl, " 8 ")).toBe(true);
    expect(pruefeAntwort(zahl, "18")).toBe(false);
    expect(pruefeAntwort(zahl, "")).toBe(false);
  });

  it("Wort und Auswahl: Groß-/Kleinschreibung egal", () => {
    expect(pruefeAntwort(wort, "sonne")).toBe(true);
    expect(pruefeAntwort(wort, "SONNEN")).toBe(false);
    expect(pruefeAntwort(auswahl, "Grün")).toBe(true);
    expect(pruefeAntwort(auswahl, "grün")).toBe(true);
    expect(pruefeAntwort(auswahl, "Blau")).toBe(false);
  });

  it("Variante folgt der Schwierigkeit (V17)", () => {
    const r: Raetsel = { id: "t", varianten: { leicht: auswahl, normal: zahl, schwer: wort } };
    expect(raetselVariante(r, "leicht")).toBe(auswahl);
    expect(raetselVariante(r, "schwer")).toBe(wort);
  });
});

describe("Hilfen-Folge (V6)", () => {
  it("keine Hilfe vor dem ersten Fehlversuch, n-te nach dem n-ten, danach die letzte mit Lösung", () => {
    expect(hilfeNach(wort, 0)).toBeNull();
    expect(hilfeNach(wort, 1)).toBe("Es ist warm.");
    expect(hilfeNach(wort, 2)).toBe("Es fängt mit S an.");
    expect(hilfeNach(wort, 3)).toBe("Die Lösung ist SONNE.");
    expect(hilfeNach(wort, 7)).toBe("Die Lösung ist SONNE.");
  });
});

describe("Buchstaben-Kacheln", () => {
  it("enthalten alle Lösungsbuchstaben (mit Wiederholung) plus Ablenker", () => {
    for (let seed = 0; seed < 50; seed++) {
      const k = wortKacheln(wort, { rng: seed });
      const rest = [...k];
      for (const b of buchstaben(wort.loesung)) {
        const i = rest.indexOf(b);
        expect(i).toBeGreaterThanOrEqual(0);
        rest.splice(i, 1);
      }
      expect(rest.sort()).toEqual(["K", "R", "Ä"].sort());
    }
  });

  it("gleiches Spiel & Rätsel → gleiche Reihenfolge (V1)", () => {
    const spielRng = 12345;
    const a = wortKacheln(wort, raetselRng(spielRng, "sonne"));
    const b = wortKacheln(wort, raetselRng(spielRng, "sonne"));
    expect(a).toEqual(b);
  });
});

describe("Rätsel-Tipp im Gasthaus (V142)", () => {
  it("nur für offene Rätsel, einmal, kostet Gold", () => {
    const s = neuesSpiel(1, "leicht", 7);
    s.gold = RAETSEL_TIPP_PREIS + 1;
    expect(kaufeRaetselTipp(s, "keller-fass").ok).toBe(false);
    merkeRaetselOffen(s, "keller-fass");
    merkeRaetselOffen(s, "keller-fass");
    expect(s.raetselOffen).toEqual(["keller-fass"]);
    expect(kaufeRaetselTipp(s, "keller-fass").ok).toBe(true);
    expect(s.gold).toBe(1);
    expect(s.raetselTipps).toEqual(["keller-fass"]);
    s.gold = 100;
    expect(kaufeRaetselTipp(s, "keller-fass").ok).toBe(false);
    expect(s.gold).toBe(100);
  });

  it("zu wenig Gold → kein Tipp", () => {
    const s = neuesSpiel(1, "leicht", 7);
    s.gold = RAETSEL_TIPP_PREIS - 1;
    merkeRaetselOffen(s, "mine-tor");
    expect(kaufeRaetselTipp(s, "mine-tor").ok).toBe(false);
    expect(s.raetselTipps ?? []).toEqual([]);
  });
});
