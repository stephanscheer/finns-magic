import { describe, expect, it, vi } from "vitest";
import { neuesSpiel } from "../../src/engine/spiel";
import {
  exportiereSpiel,
  importiereSpiel,
  ladeEinstellungen,
  ladeSpiel,
  loescheSpiel,
  platzInfo,
  speichereEinstellungen,
  speichereSpiel,
  spielSchluessel,
  STANDARD_EINSTELLUNGEN,
  type Ablage,
} from "../../src/engine/speicher";
import { bewege } from "../../src/engine/welt/bewegung";

// vi.mock wird vor die Imports gehoben; Fixtures daher im Factory per import()
vi.mock("../../src/welt/auftraege", async () => ({ AUFTRAEGE: [(await import("./fixtures")).TEST_AUFTRAG] }));
vi.mock("../../src/welt/index", async () => {
  const f = await import("./fixtures");
  return { KARTEN: f.KARTEN_TEST, START: f.START_TEST, TEMPEL: f.START_TEST, INTRO: [], ENDE: [], GERUECHTE: [] };
});

function ablage(): Ablage & { daten: Map<string, string> } {
  const daten = new Map<string, string>();
  return {
    daten,
    getItem: (k) => daten.get(k) ?? null,
    setItem: (k, v) => void daten.set(k, v),
    removeItem: (k) => void daten.delete(k),
  };
}

describe("Spielstände (V11, V12, V30)", () => {
  it("Speichern & Laden ergibt gleiche Position und gleichen Zustand", () => {
    const a = ablage();
    const s = neuesSpiel(2, "schwer", 99);
    bewege(s, "rechts");
    bewege(s, "seitLinks");
    s.gold = 77;
    speichereSpiel(a, s);
    const l = ladeSpiel(a, 2);
    expect(l && "stand" in l && l.stand).toEqual(s);
  });

  it("V79: Sichern & Laden per Datei – auch in einen anderen Platz; kaputte Datei ändert nichts", () => {
    const a = ablage();
    const s = neuesSpiel(1, "normal", 5);
    s.gold = 321;
    speichereSpiel(a, s);
    const datei = exportiereSpiel(a, 1)!;
    const b = ablage();
    expect(importiereSpiel(b, 3, datei)).toBe(true);
    const l = ladeSpiel(b, 3);
    if (!l || !("stand" in l)) throw new Error("nicht geladen");
    expect(l.stand).toEqual({ ...s, platz: 3 });
    for (const kaputt of ["", "kein json", JSON.stringify({ v: 1 }), JSON.stringify({ ...s, v: 2 })]) {
      expect(importiereSpiel(b, 3, kaputt)).toBe(false);
    }
    expect(ladeSpiel(b, 3)).toEqual(l);
    expect(exportiereSpiel(b, 2)).toBeNull();
  });

  it("V41: alter Stand mit Held.inventar → alles im Rucksack, nichts verloren, nicht unlesbar", () => {
    const a = ablage();
    const s = neuesSpiel(1, "normal", 3);
    const alt = JSON.parse(JSON.stringify(s)) as Record<string, unknown> & { gruppe: Record<string, unknown>[] };
    delete alt.rucksack;
    alt.gruppe[0]!.inventar = [{ def: "heiltrank" }, { def: "schluessel-keller" }];
    alt.gruppe[1]!.inventar = [];
    alt.gruppe[3]!.inventar = [{ def: "dolch", material: "stahl" }];
    a.setItem(spielSchluessel(1), JSON.stringify(alt));
    const l = ladeSpiel(a, 1);
    if (!l || !("stand" in l)) throw new Error("nicht geladen");
    expect(l.stand.rucksack).toEqual([{ def: "heiltrank" }, { def: "schluessel-keller" }, { def: "dolch", material: "stahl" }]);
    expect(l.stand.gruppe.some((h) => "inventar" in h)).toBe(false);
    expect(l.stand.gruppe).toEqual(s.gruppe);
  });

  it("V114: alter Stand mit einer gemeinsamen Schmiede → Sortiment gehört Sonnendorf", () => {
    const a = ablage();
    const s = neuesSpiel(1, "normal", 3);
    const sortiment = { waren: [{ def: "dolch", material: "stahl" }], kaempfeBeiNachschub: 4 };
    a.setItem(spielSchluessel(1), JSON.stringify({ ...s, schmiede: sortiment }));
    const l = ladeSpiel(a, 1);
    if (!l || !("stand" in l)) throw new Error("nicht geladen");
    expect(l.stand.schmieden).toEqual({ stadt: sortiment });
    expect("schmiede" in l.stand).toBe(false);
  });

  it("V148: Auftrag vor den Fähigkeiten erledigt → Fähigkeit wird beim Laden nachgereicht", () => {
    const a = ablage();
    const s = neuesSpiel(1, "normal", 3);
    s.flags.push("auftrag-haken-erledigt");
    a.setItem(spielSchluessel(1), JSON.stringify(s));
    const l = ladeSpiel(a, 1);
    if (!l || !("stand" in l)) throw new Error("nicht geladen");
    expect(l.stand.flags).toContain("kann-schwimmen");
    expect(l.stand.flags).not.toContain("kann-klettern");
  });

  it("V68: Position in nicht (mehr) begehbarer Zelle → Startfeld der Karte bzw. Start", () => {
    const a = ablage();
    const s = neuesSpiel(1, "normal", 3);
    s.pos = { karte: "test", x: 9, y: 9, blick: "N" };
    speichereSpiel(a, s);
    const l = ladeSpiel(a, 1);
    expect(l && "stand" in l && l.stand.pos).toEqual({ karte: "test", x: 1, y: 0, blick: "O" });
    s.pos = { karte: "test2", x: 0, y: 7, blick: "N" };
    speichereSpiel(a, s);
    const d = ladeSpiel(a, 1);
    expect(d && "stand" in d && d.stand.pos).toEqual({ karte: "test2", x: 0, y: 0, blick: "S" });
    s.pos = { karte: "gibtsnicht", x: 0, y: 0, blick: "N" };
    speichereSpiel(a, s);
    const g = ladeSpiel(a, 1);
    expect(g && "stand" in g && g.stand.pos).toEqual({ karte: "test", x: 1, y: 0, blick: "O" });
  });

  it("leerer Platz → null", () => {
    expect(ladeSpiel(ablage(), 1)).toBeNull();
    expect(platzInfo(ablage(), 1)).toBeNull();
  });

  it.each([
    ["kaputtes JSON", "{nicht json"],
    ["falsche Version", JSON.stringify({ v: 2 })],
    ["kein Objekt", "42"],
  ])("unlesbar: %s → Hinweis statt Absturz", (_name, roh) => {
    const a = ablage();
    a.setItem(spielSchluessel(3), roh);
    expect(ladeSpiel(a, 3)).toEqual({ fehler: "unlesbar" });
    expect(platzInfo(a, 3)).toEqual({ fehler: "unlesbar" });
  });

  it("3 Plätze unabhängig; Löschen berührt andere nicht", () => {
    const a = ablage();
    for (const p of [1, 2, 3] as const) {
      const s = neuesSpiel(p, "normal", p);
      s.gold = p * 100;
      speichereSpiel(a, s);
    }
    loescheSpiel(a, 2);
    expect(ladeSpiel(a, 2)).toBeNull();
    const eins = ladeSpiel(a, 1);
    const drei = ladeSpiel(a, 3);
    expect(eins && "stand" in eins && eins.stand.gold).toBe(100);
    expect(drei && "stand" in drei && drei.stand.gold).toBe(300);
  });

  it("Platz-Info für den Startbildschirm", () => {
    const a = ablage();
    const s = neuesSpiel(1, "leicht", 5);
    s.statistik.spielzeitSek = 321;
    speichereSpiel(a, s);
    expect(platzInfo(a, 1)).toEqual({ stufe: 1, ort: "Testkeller", spielzeitSek: 321, beendet: false });
  });

  it("voller/gesperrter Speicher wirft nicht (V13)", () => {
    const a: Ablage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {},
    };
    expect(speichereSpiel(a, neuesSpiel(1, "normal", 1))).toBe(false);
    expect(() => speichereEinstellungen(a, STANDARD_EINSTELLUNGEN)).not.toThrow();
  });
});

describe("Einstellungen", () => {
  it("fehlend oder kaputt → Standard", () => {
    expect(ladeEinstellungen(ablage())).toEqual(STANDARD_EINSTELLUNGEN);
    const a = ablage();
    a.setItem("finns-magic.settings.v1", "{kaputt");
    expect(ladeEinstellungen(a)).toEqual(STANDARD_EINSTELLUNGEN);
  });

  it("gespeicherte Werte kommen zurück, ungültige Felder fallen auf Standard", () => {
    const a = ablage();
    speichereEinstellungen(a, { ...STANDARD_EINSTELLUNGEN, schriftGroesse: "riesig", ton: false, lautstaerke: 0.3 });
    expect(ladeEinstellungen(a)).toEqual({ ...STANDARD_EINSTELLUNGEN, schriftGroesse: "riesig", ton: false, lautstaerke: 0.3 });
    a.setItem("finns-magic.settings.v1", JSON.stringify({ effekte: "bunt", lautstaerke: 5, vorlesen: false }));
    expect(ladeEinstellungen(a)).toEqual({ ...STANDARD_EINSTELLUNGEN, vorlesen: false });
  });
});
