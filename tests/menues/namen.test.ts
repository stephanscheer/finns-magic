import { describe, expect, it } from "vitest";
import { bereinigeNamenEingabe, pruefeHeldName } from "../../src/ui/start/namen";

describe("Heldennamen prüfen (V56)", () => {
  it("gültige Namen: getrimmt, Umlaute, ß, Leerzeichen & Bindestrich", () => {
    expect(pruefeHeldName("  Finn ")).toBe("Finn");
    expect(pruefeHeldName("Jörg-Ünal")).toBe("Jörg-Ünal");
    expect(pruefeHeldName("Groß  Papa")).toBe("Groß Papa");
    expect(pruefeHeldName("A")).toBe("A");
    expect(pruefeHeldName("Abcdefghijkl")).toBe("Abcdefghijkl");
  });

  it("leer, zu lang oder ungültig → \"\" (Standardname)", () => {
    expect(pruefeHeldName("")).toBe("");
    expect(pruefeHeldName("   ")).toBe("");
    expect(pruefeHeldName("Abcdefghijklm")).toBe("");
    expect(pruefeHeldName("Finn2")).toBe("");
    expect(pruefeHeldName("{lysa}")).toBe("");
    expect(pruefeHeldName("- -")).toBe("");
  });

  it("Eingabe beim Tippen: ungültige Zeichen fliegen raus, höchstens 12 Zeichen", () => {
    expect(bereinigeNamenEingabe("Fi1nn!")).toBe("Finn");
    expect(bereinigeNamenEingabe("Abcdefghijklmnop")).toBe("Abcdefghijkl");
  });
});
