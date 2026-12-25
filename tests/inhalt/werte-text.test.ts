import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WERT_NAME, WERTE_REIHE } from "../../src/engine/gegenstaende";
import { KERN_NAME, KERN_REIHE, KERN_TEXT, WERT_TEXT } from "../../src/regeln/werte-text";

/** Werte-Erklärungen: Held-Bogen und Eltern-Anleitung sagen wörtlich dasselbe; Sätze kurz (V22). */

const ELTERN = readFileSync(join(__dirname, "..", "..", "eltern.html"), "utf8");
const ALLE = [
  ...KERN_REIHE.map((k) => ({ name: KERN_NAME[k], text: KERN_TEXT[k] })),
  ...WERTE_REIHE.map((w) => ({ name: WERT_NAME[w], text: WERT_TEXT[w] })),
];

describe("Werte-Erklärungen", () => {
  it("eltern.html erklärt jeden Wert mit demselben Text wie der Held-Bogen", () => {
    for (const { name, text } of ALLE) expect(ELTERN, name).toContain(`<dt>${name}</dt><dd>${text}</dd>`);
  });

  it("jeder Satz hat höchstens 16 Wörter", () => {
    for (const { name, text } of ALLE) {
      for (const satz of text.split(/[.!?]+/)) expect(satz.split(/\s+/).filter(Boolean).length, `${name}: ${satz}`).toBeLessThanOrEqual(16);
    }
  });
});
