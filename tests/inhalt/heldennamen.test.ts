import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RAETSEL } from "../../src/daten/raetsel";
import { STANDARD_NAMEN } from "../../src/regeln/helden";
import { ENDE, GERUECHTE, INTRO, KARTEN } from "../../src/welt";

/** V56: Inhaltstexte nennen Helden nur über Platzhalter {torvik} {lysa} {hagen} {mira}. */

const WURZEL = join(__dirname, "..", "..");
const PLATZHALTER = ["torvik", "lysa", "hagen", "mira"];
/** ein Standardname als ganzes Wort (nicht Teil eines Worts, nicht im Platzhalter) */
const NAME = new RegExp(`(?<![\\p{L}{])(${Object.values(STANDARD_NAMEN).join("|")})(?![\\p{L}}])`, "gu");

function dateien(pfad: string): string[] {
  if (statSync(pfad).isFile()) return [pfad];
  return readdirSync(pfad).flatMap((name) => dateien(join(pfad, name)));
}

/** Alle Strings einer verschachtelten Datenstruktur */
function strings(wert: unknown): string[] {
  if (typeof wert === "string") return [wert];
  if (Array.isArray(wert)) return wert.flatMap(strings);
  if (wert && typeof wert === "object") return Object.values(wert).flatMap(strings);
  return [];
}

describe("Heldennamen als Platzhalter (V56)", () => {
  it("src/welt und die Rätsel enthalten keine festen Heldennamen", () => {
    const quellen = [...dateien(join(WURZEL, "src", "welt")), join(WURZEL, "src", "daten", "raetsel.ts")];
    const treffer = quellen.flatMap((datei) =>
      [...readFileSync(datei, "utf8").matchAll(NAME)].map(
        (m) => `${datei.slice(WURZEL.length + 1)}: ${m[0]}`,
      ),
    );
    expect(treffer).toEqual([]);
  });

  it("jeder Platzhalter in den Texten ist einer der vier Helden", () => {
    const texte = strings([KARTEN, INTRO, ENDE, GERUECHTE, RAETSEL]);
    const platzhalter = texte.flatMap((t) => [...t.matchAll(/\{([^}]*)\}/g)].map((m) => m[1]));
    expect(platzhalter.length).toBeGreaterThan(0);
    expect(platzhalter.filter((p) => !PLATZHALTER.includes(p ?? ""))).toEqual([]);
  });
});
