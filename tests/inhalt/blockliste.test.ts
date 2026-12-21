import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { describe, expect, it } from "vitest";

/** V21: keine Might-and-Magic-Eigennamen in Quellen, öffentlichen Textdateien, Eltern-Seite und Bild-Prompts. */

const WURZEL = join(__dirname, "..", "..");
const TEXT_ENDUNGEN: Record<string, true> = {
  ".ts": true, ".js": true, ".css": true, ".html": true, ".json": true,
  ".txt": true, ".svg": true, ".md": true, ".webmanifest": true, ".xml": true,
};

function blockliste(): string[] {
  return readFileSync(join(WURZEL, "tests", "blockliste.txt"), "utf8")
    .split("\n")
    .map((z) => z.trim())
    .filter((z) => z && !z.startsWith("#"));
}

function textDateien(pfad: string): string[] {
  if (!existsSync(pfad)) return [];
  if (statSync(pfad).isFile()) return [pfad];
  return readdirSync(pfad).flatMap((name) => {
    const voll = join(pfad, name);
    if (statSync(voll).isDirectory()) return textDateien(voll);
    return TEXT_ENDUNGEN[extname(name).toLowerCase()] ? [voll] : [];
  });
}

/** Ganzes Wort, ohne Groß/Klein; Leerraum im Eintrag passt auf beliebigen Leerraum. */
function wortMuster(eintrag: string): RegExp {
  const kern = eintrag
    .split(/\s+/)
    .map((teil) => teil.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${kern}(?![\\p{L}\\p{N}])`, "iu");
}

describe("Blockliste (V21)", () => {
  const eintraege = blockliste();

  it("hat mindestens 30 Einträge", () => {
    expect(eintraege.length).toBeGreaterThanOrEqual(30);
  });

  it("erkennt Einträge nur als ganzes Wort", () => {
    expect(wortMuster("Asp").test("Ein asp im Gang")).toBe(true);
    expect(wortMuster("Asp").test("Wespe und Aspirin")).toBe(false);
    expect(wortMuster("Might and Magic").test("might  AND magic")).toBe(true);
  });

  it("kommt in src/, public/, eltern.html und docs/bilder.json nicht vor", () => {
    const dateien = [
      ...textDateien(join(WURZEL, "src")),
      ...textDateien(join(WURZEL, "public")),
      ...textDateien(join(WURZEL, "eltern.html")),
      ...textDateien(join(WURZEL, "docs", "bilder.json")),
    ];
    expect(dateien.length).toBeGreaterThan(0);
    const muster = eintraege.map((e) => [e, wortMuster(e)] as const);
    const treffer: string[] = [];
    for (const datei of dateien) {
      const inhalt = readFileSync(datei, "utf8");
      for (const [eintrag, re] of muster) {
        if (re.test(inhalt)) treffer.push(`${datei.slice(WURZEL.length + 1)}: ${eintrag}`);
      }
    }
    expect(treffer).toEqual([]);
  });
});
