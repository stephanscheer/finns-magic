import { describe, expect, it } from "vitest";
import { parseKarte } from "../../src/engine/welt/karte";
import { KARTEN } from "../../src/welt";

/** V68: Stadt verwinkelt; V66: jede Person hat ein eigenes Bild. */

const PERSONEN_BILDER = [
  "hella", "pia", "jost", "ole", "brom", "paul", "ilse", "greta", "bodo", "albrecht", "kai", "runa",
  // V101: Außenwelt (Sonnenwiesen)
  "fritz", "knorz", "lene", "stella", "hanne",
  // V106: Burg Sturmwacht & Teil 2 der Sonnenwiesen
  "aurelia", "aurelia-krone", "bertram", "kuno", "grimm", "mia", "emil",
  // V110: Burgpass
  "udo",
  // T106: Windhafen
  "wiebke", "hinnerk", "jan", "tilda", "merle", "klaas",
  // Sonnendorf-Erweiterung: Mühlenviertel, Wochenmarkt, Dorfteich, Dorfwiese
  "matthes", "rosa", "lorenz", "wilma",
  // V137: Burg Sturmwacht mit Palas, Türmen und Kerker
  "frieda", "hedwig", "pips", "anselm", "selma", "kaspar",
  // Kapitel „Schatten von Nox“: Hexenturm, Moorbach, Tempel, Krähenhügel
  "hilde", "mo", "rudi", "quaxi", "bruno", "olli", "kalle", "wim",
  // Kapitel „Der Waldkristall“: Zwergentunnel, Blattheim, Flüsterwald, Uralter Baum
  "bolli", "fenja", "ylva", "lio", "ella", "flitz", "hubert", "eiche",
];

describe("Stadt Eschenfurt (V68)", () => {
  it("kein gerader begehbarer Gang ist länger als 5 Felder", () => {
    const def = KARTEN["stadt"];
    if (!def) throw new Error("Karte stadt fehlt");
    const k = parseKarte(def);
    const frei = (x: number, y: number, seite: "O" | "S") => {
      const art = k.kanten[`${x},${y},${seite}`] ?? "wand";
      // Türen (Läden, Wohnhäuser V139) unterbrechen die Gasse
      return art === "offen";
    };
    let laengster = 0;
    for (let y = 0; y < k.hoehe; y++) {
      for (let x = 0; x < k.breite; x++) {
        if (!k.begehbar[y * k.breite + x]) continue;
        let n = 1;
        while (frei(x + n - 1, y, "O")) n++;
        laengster = Math.max(laengster, n);
        n = 1;
        while (frei(x, y + n - 1, "S")) n++;
        laengster = Math.max(laengster, n);
      }
    }
    expect(laengster).toBeLessThanOrEqual(5);
  });
});

describe("Personen-Bilder (V66)", () => {
  it("jedes Gespräch hat ein bekanntes Personenbild, jedes Bild wird benutzt", () => {
    const bilder = new Set<string>();
    for (const karte of Object.values(KARTEN)) {
      for (const [zelle, ereignisse] of Object.entries(karte.ereignisse)) {
        for (const e of ereignisse) {
          if (e.art !== "gespraech") continue;
          expect(PERSONEN_BILDER, `${karte.id} ${zelle} ${e.npc}`).toContain(e.bild);
          bilder.add(e.bild ?? "");
        }
      }
    }
    expect([...bilder].sort()).toEqual([...PERSONEN_BILDER].sort());
  });
});
