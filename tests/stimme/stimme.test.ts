import { afterEach, describe, expect, test, vi } from "vitest";
import { fnv1a, stimmeFuer, vergissStimmenIndex, vorleseId } from "../../src/ui/stimme";
import { zerlegeSaetze } from "../../src/ui/vorlesen";
import { ENDE, INTRO } from "../../src/welt";
import { vorlesetexte } from "../../scripts/vorlesetexte";

const STANDARD: Record<string, string> = { torvik: "Torvik", lysa: "Lysa", hagen: "Hagen", mira: "Mira" };
const mitNamen = (a: string, namen = STANDARD) => a.replace(/\{(torvik|lysa|hagen|mira)\}/g, (_, id: string) => namen[id]!);

describe("Hash (V70)", () => {
  test("FNV-1a 32 Bit Referenzwerte, UTF-8", () => {
    expect(fnv1a("")).toBe("811c9dc5");
    expect(fnv1a("a")).toBe("e40c292c");
    expect(fnv1a("foobar")).toBe("bf9cf968");
    // Umlaut = 2 UTF-8-Bytes (c3 a4), nicht 1 UTF-16-Einheit
    expect(fnv1a("ä")).toBe("199de0e2");
  });

  test("Absätze mit \\n verbunden = Sätze mit Leerzeichen verbunden = Export", () => {
    const absaetze = INTRO[3]!.text.map((a) => mitNamen(a));
    const saetze = absaetze.flatMap((a) => zerlegeSaetze(a));
    expect(vorleseId(absaetze.join("\n"))).toBe(vorleseId(saetze.join(" ")));
    expect(vorlesetexte().texte.find((t) => t.id === "intro-4")?.hash).toBe(vorleseId(absaetze.join("\n")));
  });

  test("eigene Heldennamen → anderer Hash (Rückfall Browser-Stimme)", () => {
    const absaetze = INTRO[3]!.text;
    const eigen = { ...STANDARD, torvik: "Finn" };
    expect(vorleseId(absaetze.map((a) => mitNamen(a, eigen)).join(" "))).not.toBe(
      vorleseId(absaetze.map((a) => mitNamen(a)).join(" ")),
    );
  });
});

describe("Export", () => {
  test("Intro & Ende vollständig, ohne Platzhalter, Hash passt zum Text, eindeutig", () => {
    const { texte } = vorlesetexte();
    const ids = texte.map((t) => t.id);
    for (let i = 1; i <= INTRO.length; i++) expect(ids).toContain(`intro-${i}`);
    for (let i = 1; i <= ENDE.length; i++) expect(ids).toContain(`ende-${i}`);
    for (const t of texte) {
      expect(t.text).not.toMatch(/[{}]/);
      expect(t.hash).toBe(vorleseId(t.text));
    }
    expect(new Set(texte.map((t) => t.hash)).size).toBe(texte.length);
  });
});

describe("stimmeFuer", () => {
  afterEach(() => {
    vergissStimmenIndex();
    vi.unstubAllGlobals();
  });

  test("Treffer → relative URL, sonst null; index.json nur einmal geladen", async () => {
    const text = "Es war einmal das Land Dämmerau.";
    const holen = vi.fn(async () => new Response(JSON.stringify([vorleseId(text)])));
    vi.stubGlobal("fetch", holen);
    expect(await stimmeFuer(text)).toBe(`stimme/${vorleseId(text)}.opus`);
    expect(await stimmeFuer("Ein ganz anderer Text.")).toBeNull();
    expect(holen).toHaveBeenCalledTimes(1);
    expect(holen).toHaveBeenCalledWith("stimme/index.json");
  });

  test("index.json fehlt → null", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nicht da", { status: 404 })));
    expect(await stimmeFuer("Text")).toBeNull();
  });

  test("Netz weg → null, beim nächsten Mal neuer Versuch", async () => {
    const holen = vi
      .fn<() => Promise<Response>>()
      .mockRejectedValueOnce(new TypeError("offline"))
      .mockResolvedValueOnce(new Response(JSON.stringify([vorleseId("Text")])));
    vi.stubGlobal("fetch", holen);
    expect(await stimmeFuer("Text")).toBeNull();
    expect(await stimmeFuer("Text")).toBe(`stimme/${vorleseId("Text")}.opus`);
  });
});
