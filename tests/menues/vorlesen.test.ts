import { describe, expect, it } from "vitest";
import { LANG_AB_WOERTERN, vorlesenAnbieten, zaehleWoerter, zerlegeSaetze } from "../../src/ui/vorlesen";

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
