import { describe, expect, test } from "vitest";
import { ladeSilben } from "../src/ui/silben";

describe("Silben (V44)", () => {
  test.each([
    ["Abenteuer", ["A", "ben", "teu", "er"]],
    ["Eschenfurt", ["E", "schen", "furt"]],
    ["Laterne", ["La", "ter", "ne"]],
    ["Sonnenkristall", ["Son", "nen", "kris", "tall"]],
    ["Eule", ["Eu", "le"]],
    ["Ende", ["En", "de"]],
    ["ich", ["ich"]],
  ])("%s → %j", async (wort, erwartet) => {
    const silben = await ladeSilben();
    expect(silben(wort)).toEqual(erwartet);
  });
});
