import { describe, expect, it } from "vitest";
import { bildeTeile, LANG_AB_WOERTERN, NETZ_TEIL_ZEICHEN, satzBeiZeichen, vorlesenAnbieten, zaehleWoerter, zerlegeSaetze } from "../../src/ui/vorlesen";

describe("Satz-Zerlegung (V36)", () => {
  it("trennt nach Punkt, Ausruf und Frage", () => {
    expect(zerlegeSaetze("Die Stadt ist dunkel. Wer hilft uns? Wir! Los geht es.")).toEqual([
      "Die Stadt ist dunkel.",
      "Wer hilft uns?",
      "Wir!",
      "Los geht es.",
    ]);
  });

  it("trennt nicht bei Abkürzungen und Ordnungszahlen", () => {
    expect(zerlegeSaetze("Nimm z. B. den Schlüssel. Er liegt in der 3. Ebene usw. Dann geh.")).toEqual([
      "Nimm z. B. den Schlüssel.",
      "Er liegt in der 3. Ebene usw. Dann geh.",
    ]);
    expect(zerlegeSaetze("Bring Gold, Tränke etc. mit dir. Dr. Kunz wartet.")).toEqual(["Bring Gold, Tränke etc. mit dir.", "Dr. Kunz wartet."]);
  });

  it("hält Anführungszeichen beim Satz", () => {
    expect(zerlegeSaetze("Morvan lachte. „Ihr kommt zu spät!“ Dann verschwand er.")).toEqual([
      "Morvan lachte.",
      "„Ihr kommt zu spät!“",
      "Dann verschwand er.",
    ]);
    // Ausruf in Anführung mitten im Satz → kein Satzende
    expect(zerlegeSaetze("„Halt!“ rief Lysa leise. Alle blieben stehen.")).toEqual(["„Halt!“ rief Lysa leise.", "Alle blieben stehen."]);
    expect(zerlegeSaetze("„Wohin?“, fragte Mira.")).toEqual(["„Wohin?“, fragte Mira."]);
  });

  it("Mehrfachzeichen und Auslassung bleiben beim Satz", () => {
    expect(zerlegeSaetze("Was war das?! Es war still … Dann ein Knall.")).toEqual(["Was war das?!", "Es war still …", "Dann ein Knall."]);
  });

  it("Rest ohne Satzzeichen ist ein Satz; nichts geht verloren, nichts doppelt", () => {
    const text = "Erster Satz. Zweiter Satz ohne Ende";
    const s = zerlegeSaetze(text);
    expect(s).toEqual(["Erster Satz.", "Zweiter Satz ohne Ende"]);
    expect(s.join(" ")).toBe(text);
    expect(zerlegeSaetze("   ")).toEqual([]);
  });
});

describe("≥ 40-Wörter-Regel (V35)", () => {
  const woerter = (n: number) => Array.from({ length: n }, (_, i) => `Wort${i}`).join(" ");

  it("zählt Wörter über alle Absätze, Satzzeichen allein zählen nicht", () => {
    expect(zaehleWoerter(["Hallo Welt!", "Wie geht – es dir?"])).toBe(6);
  });

  it("Knopf erst ab 40 Wörtern, nur mit Einstellung und deutscher Stimme", () => {
    const kurz = [woerter(20), woerter(LANG_AB_WOERTERN - 21)];
    const lang = [woerter(20), woerter(LANG_AB_WOERTERN - 20)];
    expect(vorlesenAnbieten(kurz, true, true)).toBe(false);
    expect(vorlesenAnbieten(lang, true, true)).toBe(true);
    expect(vorlesenAnbieten(lang, false, true)).toBe(false);
    expect(vorlesenAnbieten(lang, true, false)).toBe(false);
  });
});

describe("Äußerung je Folie & Satz-Markierung (V36, B4)", () => {
  // eine Folie: zwei Absätze mit Abkürzung & Anführung
  const saetze = ["Mira nimmt z. B. den Stab mit. „Wohin gehen wir?“, fragt sie.", "Torvik lacht. „Nach unten!“ Dann gehen alle los."].flatMap(zerlegeSaetze);

  it("lokale Stimme: genau 1 Äußerung für die Folie, alle Sätze lückenlos & ohne Doppel", () => {
    expect(saetze).toHaveLength(5);
    const teile = bildeTeile(saetze, 0, true);
    expect(teile).toHaveLength(1);
    expect(teile[0]!.text).toBe(saetze.join(" "));
    expect(bildeTeile([], 0, true)).toEqual([]);
  });

  it("charIndex → Satz: Anfang, Mitte und Ende jedes Satzes treffen den richtigen Satz", () => {
    const teil = bildeTeile(saetze, 0, true)[0]!;
    saetze.forEach((satz, k) => {
      const a = teil.anfaenge[k]!;
      expect(teil.text.slice(a, a + satz.length)).toBe(satz);
      for (const ci of [a, a + Math.floor(satz.length / 2), a + satz.length - 1]) {
        expect(satzBeiZeichen(teil.anfaenge, ci)).toBe(k);
      }
    });
  });

  it("Netz-Stimme: lange Folie → höchstens 2 Teile an Satzgrenzen, je ≤ 200 Zeichen", () => {
    const lang = Array.from({ length: 6 }, (_, i) => `Das ist der Satz Nummer ${i + 1} mit einigen Wörtern mehr darin.`);
    expect(lang.join(" ").length).toBeGreaterThan(NETZ_TEIL_ZEICHEN);
    const teile = bildeTeile(lang, 0, false);
    expect(teile).toHaveLength(2);
    expect(teile[0]!.von).toBe(0);
    expect(teile[0]!.bis).toBe(teile[1]!.von);
    expect(teile[1]!.bis).toBe(6);
    for (const t of teile) expect(t.text.length).toBeLessThanOrEqual(NETZ_TEIL_ZEICHEN);
    // kurze Folie bleibt auch bei Netz-Stimme eine Äußerung
    expect(bildeTeile(saetze.slice(0, 2), 0, false)).toHaveLength(1);
  });
});
