import { describe, expect, it } from "vitest";
import { GEGENSTAENDE } from "../../src/daten/gegenstaende";
import type { Bedingung, Ereignis } from "../../src/typen";
import { KARTEN } from "../../src/welt";
import { AUFTRAEGE } from "../../src/welt/auftraege";

/** V60: Nebenaufträge – Gegenstände in Truhen, Geber-Gespräche mit allen Flags, kurze Texte. */

const woerter = (text: string): number => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const ereignisse = (karte: string): Ereignis[] => Object.values(KARTEN[karte]?.ereignisse ?? {}).flat();
const DUNGEON = ["e1", "e2", "e3"];
/** V101/V106: Karte, auf der der Geber steht (Stadt, Außenwelt, Burg) */
const GEBER_KARTE = (geber: string) =>
  Object.keys(KARTEN).find((k) => ereignisse(k).some((e) => e.art === "gespraech" && e.npc === geber)) ?? "";

describe("Nebenaufträge (V60)", () => {
  it("mindestens 4 Aufträge mit eindeutigen ids und Flags", () => {
    expect(AUFTRAEGE.length).toBeGreaterThanOrEqual(4);
    const ids = AUFTRAEGE.map((a) => a.id);
    const flags = AUFTRAEGE.flatMap((a) => [a.angenommen, a.erledigt]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(flags).size).toBe(flags.length);
  });

  it("Titel ≤ 4 Wörter, Ziel und Belohnung kurz (V22)", () => {
    for (const a of AUFTRAEGE) {
      expect(woerter(a.titel), a.id).toBeLessThanOrEqual(4);
      expect(woerter(a.ziel), a.id).toBeLessThanOrEqual(60);
      for (const satz of a.ziel.split(/[.!?]+/)) expect(woerter(satz), a.id).toBeLessThanOrEqual(16);
      expect(woerter(a.belohnung), a.id).toBeGreaterThan(0);
    }
  });

  it("jeder Auftrag hat genau eins: Gegenstand (quest-Ding in genau einer Truhe) oder Beweis-Flag eines festen Kampfs (V103)", () => {
    const alle = Object.keys(KARTEN).flatMap(ereignisse);
    for (const a of AUFTRAEGE) {
      expect([a.gegenstand, a.beweis, a.empfaenger].filter(Boolean).length, a.id).toBe(1);
      if (a.empfaenger) {
        // V135: Botengang mit Empfänger – genau ein Gespräch des Empfängers schließt ab
        const abgaben = alle.filter(
          (e) => e.art === "gespraech" && e.npc === a.empfaenger && e.effekte?.some((f) => "setze" in f && f.setze === a.erledigt),
        ).length;
        expect(abgaben, a.id).toBe(1);
        continue;
      }
      if (a.beweis) {
        // V103: Beweis = genau ein fester Kampf oder (Botengang, V106) genau ein Gespräch einer anderen Person
        const kaempfe = alle.filter((e) => e.art === "kampf" && e.flag === a.beweis).length;
        const boten = alle.filter(
          (e) => e.art === "gespraech" && e.npc !== a.geber && e.effekte?.some((f) => "setze" in f && f.setze === a.beweis),
        ).length;
        expect(kaempfe + boten, a.id).toBe(1);
        continue;
      }
      expect(GEGENSTAENDE[a.gegenstand ?? ""]?.art, a.id).toBe("quest");
      // V60: Stadt-Aufträge holen Dinge aus den Dungeons; sonst aus irgendeiner Karte (Außenwelt, Höhlen)
      const orte = GEBER_KARTE(a.geber) === "stadt" ? DUNGEON : Object.keys(KARTEN);
      const truhen = orte.flatMap(ereignisse).filter(
        (e) => e.art === "truhe" && e.inhalt.some((b) => "gegenstand" in b && b.gegenstand === a.gegenstand),
      );
      expect(truhen.length, a.id).toBe(1);
    }
  });

  it("jeder Geber kann Auftrag geben, erinnern, abnehmen und danken", () => {
    for (const a of AUFTRAEGE) {
      const gespraeche = (npc: string) => ereignisse(GEBER_KARTE(npc)).filter((e) => e.art === "gespraech" && e.npc === npc);
      const vom = gespraeche(a.geber);
      const setzt = (liste: Ereignis[], flag: string) =>
        liste.filter((e) => e.art === "gespraech" && e.effekte?.some((f) => "setze" in f && f.setze === flag));
      expect(setzt(vom, a.angenommen).length, a.id).toBeGreaterThan(0);
      // V135: Botengang – Abgabe & Lohn beim Empfänger
      const abgabe = setzt(a.empfaenger ? gespraeche(a.empfaenger) : vom, a.erledigt);
      expect(abgabe.length, a.id).toBe(1);
      const effekte = (abgabe[0]?.art === "gespraech" && abgabe[0].effekte) || [];
      if (a.gegenstand) expect(effekte.some((f) => "nimm" in f && f.nimm === a.gegenstand), a.id).toBe(true);
      // V135: Empfänger darf das mitgegebene Ding behalten (Brief = Pass) oder nehmen (Schattenstein)
      else if (!a.empfaenger) expect(effekte.some((f) => "nimm" in f), a.id).toBe(false);
      expect(effekte.some((f) => "gold" in f), a.id).toBe(true);
      expect(effekte.some((f) => "ep" in f), a.id).toBe(true);
      // Dank nach dem Auftrag (T106: auch mit Zusatz-Bedingung, z. B. erst nach dem Ende)
      const dank = (w: Bedingung | undefined): boolean =>
        JSON.stringify(w) === JSON.stringify({ flag: a.erledigt }) || (!!w && "alle" in w && w.alle.some(dank));
      expect(vom.some((e) => dank(e.wenn)), a.id).toBe(true);
      expect(vom.every((e) => e.wenn !== undefined), a.id).toBe(true);
    }
  });

  it("jede Dungeon-Ebene hat mindestens 2 Aufgaben ohne Kampf", () => {
    const questDinge = new Set(AUFTRAEGE.map((a) => a.gegenstand));
    for (const karte of DUNGEON) {
      const aufgaben = ereignisse(karte).filter(
        (e) =>
          e.art === "raetsel" ||
          e.art === "hebel" ||
          (e.art === "truhe" && e.inhalt.some((b) => "gegenstand" in b && questDinge.has(b.gegenstand))),
      );
      expect(aufgaben.length, karte).toBeGreaterThanOrEqual(2);
    }
  });
});
