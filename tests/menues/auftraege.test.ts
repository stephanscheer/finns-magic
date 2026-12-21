import { describe, expect, it } from "vitest";
import type { Auftrag, Spielstand } from "../../src/typen";
import { auftragsStatus } from "../../src/ui/auftraege/status";

const auftrag: Auftrag = {
  id: "ring",
  geber: "Wirtin Hella",
  titel: "Der verlorene Ring",
  ziel: "Hellas Ring liegt in den Alten Kellern.",
  angenommen: "auftrag-ring",
  erledigt: "auftrag-ring-fertig",
  gegenstand: "hellas-ring",
  belohnung: "100 Gold",
};

function stand(flags: string[], rucksack: string[] = [], angelegt?: string): Spielstand {
  return {
    flags,
    rucksack: rucksack.map((def) => ({ def })),
    gruppe: [{ ausruestung: angelegt ? { ring: { def: angelegt } } : {} }],
  } as unknown as Spielstand;
}

describe("Auftrags-Status (V60)", () => {
  it("nicht angenommen → neu, auch wenn der Gegenstand schon dabei ist", () => {
    expect(auftragsStatus(stand([]), auftrag)).toBe("neu");
    expect(auftragsStatus(stand([], ["hellas-ring"]), auftrag)).toBe("neu");
  });

  it("angenommen ohne Gegenstand → offen; mit Gegenstand im Rucksack oder angelegt → gefunden", () => {
    expect(auftragsStatus(stand(["auftrag-ring"], ["heiltrank"]), auftrag)).toBe("offen");
    expect(auftragsStatus(stand(["auftrag-ring"], ["hellas-ring"]), auftrag)).toBe("gefunden");
    expect(auftragsStatus(stand(["auftrag-ring"], [], "hellas-ring"), auftrag)).toBe("gefunden");
  });

  it("abgegeben → erledigt (auch wenn der Gegenstand noch da wäre)", () => {
    expect(auftragsStatus(stand(["auftrag-ring", "auftrag-ring-fertig"]), auftrag)).toBe("erledigt");
    expect(auftragsStatus(stand(["auftrag-ring", "auftrag-ring-fertig"], ["hellas-ring"]), auftrag)).toBe("erledigt");
  });

  it("Auftrag ohne Gegenstand bleibt offen bis zur Abgabe", () => {
    const ohne: Auftrag = { ...auftrag, gegenstand: undefined };
    expect(auftragsStatus(stand(["auftrag-ring"]), ohne)).toBe("offen");
  });
});
