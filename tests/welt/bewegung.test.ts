import { describe, expect, it, vi } from "vitest";
import type { Beute, Folge, Spielstand } from "../../src/typen";
import { aktuelleKarte, neuesSpiel, setzeFlag } from "../../src/engine/spiel";
import { epFuerStufe } from "../../src/regeln/formeln";
import { bewege, schrittZurueck } from "../../src/engine/welt/bewegung";
import { beantworte, nimmTreppe, personDa, raste, tippeObjekt, untersuche } from "../../src/engine/welt/ereignisse";
import { kantenFlag } from "../../src/engine/welt/karte";
import { schlossLage, versuche } from "../../src/engine/welt/schloss";
import { sichtbareZellen, sichtfeld } from "../../src/engine/welt/sicht";

// vi.mock wird vor die Imports gehoben; Fixtures daher im Factory per import() (statisch ginge erst danach)
vi.mock("../../src/welt/auftraege", async () => ({ AUFTRAEGE: [(await import("./fixtures")).TEST_AUFTRAG] }));
vi.mock("../../src/welt/index", async () => {
  const f = await import("./fixtures");
  return { KARTEN: f.KARTEN_TEST, START: f.START_TEST, TEMPEL: f.START_TEST, INTRO: [], ENDE: [], GERUECHTE: [] };
});

function spiel(x: number, y: number, blick: Spielstand["pos"]["blick"], karte = "test"): Spielstand {
  const s = neuesSpiel(1, "normal", 1234);
  s.pos = { karte, x, y, blick };
  return s;
}
const wo = (s: Spielstand) => [s.pos.karte, s.pos.x, s.pos.y, s.pos.blick].join(" ");
/** V120: Treppen-Frage aus dem Schritt mit „ja“ beantworten */
function nimm(s: Spielstand, r: { folgen: Folge[] }) {
  const f = r.folgen.find((x) => x.art === "treppe");
  if (f?.art !== "treppe") throw new Error("keine Treppen-Frage");
  return nimmTreppe(s, f.zelle, f.index);
}

describe("Bewegung (V7)", () => {
  it("Drehen ändert nur den Blick", () => {
    const s = spiel(1, 0, "O");
    bewege(s, "links");
    expect(wo(s)).toBe("test 1 0 N");
    bewege(s, "rechts");
    bewege(s, "rechts");
    expect(wo(s)).toBe("test 1 0 S");
    expect(s.statistik.schritte).toBe(0);
  });

  it("vor, zurück und seitlich bewegen ohne Drehen", () => {
    const s = spiel(1, 0, "S");
    bewege(s, "seitRechts"); // nach Westen
    expect(wo(s)).toBe("test 0 0 S");
    bewege(s, "vor");
    expect(wo(s)).toBe("test 0 1 S");
    bewege(s, "zurueck");
    expect(wo(s)).toBe("test 0 0 S");
    bewege(s, "seitLinks"); // nach Osten
    expect(wo(s)).toBe("test 1 0 S");
    expect(s.statistik.schritte).toBe(4);
  });

  it("Wand blockiert mit Meldung und Stoß-Geräusch", () => {
    const s = spiel(1, 0, "S");
    const r = bewege(s, "vor");
    expect(wo(s)).toBe("test 1 0 S");
    expect(r.meldungen[0]).toMatchObject({ ton: "stoss" });
    bewege(s, "zurueck"); // Nordrand
    expect(wo(s)).toBe("test 1 0 S");
  });

  it("Tür öffnet beim Vorwärtsgehen, nicht rückwärts", () => {
    const s = spiel(2, 0, "O");
    const r = bewege(s, "vor");
    expect(wo(s)).toBe("test 3 0 O");
    expect(r.meldungen[0]?.ton).toBe("tuer");
    const z = spiel(2, 0, "W");
    bewege(z, "zurueck");
    expect(wo(z)).toBe("test 2 0 W");
  });

  it("V115: durch die Tür gegangen → sie steht offen, rückwärts geht es zurück", () => {
    const s = spiel(2, 0, "O");
    bewege(s, "vor");
    expect(wo(s)).toBe("test 3 0 O");
    bewege(s, "zurueck");
    expect(wo(s)).toBe("test 2 0 O");
  });

  it("verschlossene Tür → Folge tuerZu, nach offen-Flag passierbar", () => {
    const s = spiel(2, 0, "S");
    const r = bewege(s, "vor");
    expect(wo(s)).toBe("test 2 0 S");
    expect(r.folgen).toEqual([{ art: "tuerZu", zelle: "2,0", index: 0 }]);
    setzeFlag(s, kantenFlag("offen", "test", 2, 0, "S"));
    bewege(s, "vor");
    expect(wo(s)).toBe("test 2 1 S");
  });

  it("Hebel öffnet das Tor", () => {
    const s = spiel(3, 1, "S");
    bewege(s, "vor");
    expect(wo(s)).toBe("test 3 1 S");
    s.pos = { karte: "test", x: 0, y: 1, blick: "O" };
    const r = untersuche(s);
    expect(r.meldungen[0]?.ton).toBe("klick");
    expect(s.flags).toContain("hebel-c");
    s.pos = { karte: "test", x: 3, y: 1, blick: "S" };
    const treppe = bewege(s, "vor");
    expect(wo(s)).toBe("test 3 2 S");
    // hinter dem Tor liegt die Treppe → nach „Hinab“ auf der Zielkarte
    nimm(s, treppe);
    expect(wo(s)).toBe("test2 0 0 S");
  });

  it("Geheimtür: erst Wand, nach Untersuchen-Fund passierbar", () => {
    const s = spiel(1, 1, "S");
    bewege(s, "vor");
    expect(wo(s)).toBe("test 1 1 S");
    for (let i = 0; i < 100 && !s.flags.includes(kantenFlag("geheim", "test", 1, 1, "S")); i++) untersuche(s);
    bewege(s, "vor");
    expect(wo(s)).toBe("test 1 2 S");
  });

  it("V120: Treppe fragt erst; erst „Hinab“ bringt die Gruppe auf die Zielkarte, ✋ fragt erneut", () => {
    const s = spiel(2, 2, "O");
    const r = bewege(s, "vor");
    expect(wo(s)).toBe("test 3 2 O");
    expect(r.folgen).toEqual([{ art: "treppe", frage: "Eine Treppe nach unten. Hinabsteigen?", knopf: "Hinab", zelle: "3,2", index: 0 }]);
    // „Bleiben“: nichts passiert; Leertaste/✋ fragt noch einmal
    expect(untersuche(s).folgen).toEqual(r.folgen);
    expect(nimm(s, r).meldungen[0]?.text).toBe("Ihr steigt die Treppe hinab.");
    expect(wo(s)).toBe("test2 0 0 S");
  });
});

describe("Schritt zurück (Laden, Rätsel, Flucht)", () => {
  it("zurück auf die vorige Zelle, solange die Gruppe auf der Ereignis-Zelle steht", () => {
    const s = spiel(0, 1, "S");
    const von = { ...s.pos };
    bewege(s, "vor");
    const letzter = { von, nach: { ...s.pos } };
    expect(schrittZurueck(s, letzter)).toBe(true);
    expect(wo(s)).toBe("test 0 1 S");
  });

  it("im Kampf weitergegangen (V43) → stehen bleiben, kein Sprung", () => {
    const s = spiel(0, 1, "S");
    const von = { ...s.pos };
    bewege(s, "vor");
    const letzter = { von, nach: { ...s.pos } };
    s.pos = { ...s.pos, x: 1 }; // Gruppe ist im Kampf ein Feld weitergegangen
    expect(schrittZurueck(s, letzter)).toBe(false);
    expect(wo(s)).toBe("test 1 2 S");
  });

  it("andere Karte (Treppe/Heimweg) oder kein Schritt → stehen bleiben", () => {
    const s = spiel(2, 2, "O");
    const von = { ...s.pos };
    nimm(s, bewege(s, "vor")); // Treppe → test2
    expect(schrittZurueck(s, { von, nach: { ...von, x: 3 } })).toBe(false);
    expect(schrittZurueck(s, null)).toBe(false);
    expect(wo(s)).toBe("test2 0 0 S");
  });
});

describe("Ereignis-Auslösung", () => {
  it("einmal-Text nur beim ersten Betreten", () => {
    const s = spiel(1, 0, "W");
    expect(bewege(s, "vor").folgen).toEqual([{ art: "text", text: ["Nur einmal."] }]);
    bewege(s, "zurueck");
    expect(bewege(s, "vor").folgen).toEqual([]);
  });

  it("wenn-Bedingung: Ereignis nur mit Flag", () => {
    const s = spiel(3, 1, "N");
    expect(bewege(s, "vor").folgen).toEqual([]);
    bewege(s, "zurueck");
    setzeFlag(s, "darf");
    expect(bewege(s, "vor").folgen).toEqual([{ art: "text", text: ["Mit Flag."] }]);
  });

  it("Licht und zeitweise Boni zählen je Schritt herunter", () => {
    const s = spiel(0, 1, "S");
    s.licht = 2;
    s.gruppe[0]!.boni = [{ wert: "kraft", bonus: 2, schritte: 1 }];
    bewege(s, "vor");
    expect(s.licht).toBe(1);
    expect(s.gruppe[0]!.boni).toEqual([]);
  });

  it("Zufallsbegegnungen nur im Dungeon", () => {
    const s = spiel(0, 0, "O", "teststadt");
    for (let i = 0; i < 200; i++) {
      const r = bewege(s, i % 2 ? "zurueck" : "vor");
      expect(r.folgen).toEqual([]);
    }
    const d = spiel(0, 0, "S", "test2");
    let kaempfe = 0;
    for (let i = 0; i < 2000; i++) if (bewege(d, i % 2 ? "zurueck" : "vor").folgen.some((f) => f.art === "kampf")) kaempfe++;
    expect(kaempfe).toBeGreaterThan(0);
  });
});

describe("Seltenere Zufallsbegegnungen (V55)", () => {
  const kampf = (r: { folgen: { art: string }[] }) => r.folgen.some((f) => f.art === "kampf");

  it("während der Schonzeit (25 Schritte) keine Zufallsbegegnung", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const s = neuesSpiel(1, "schwer", seed);
      s.pos = { karte: "test2", x: 0, y: 0, blick: "S" };
      s.ruhe = 25;
      for (let i = 0; i < 25; i++) expect(kampf(bewege(s, i % 2 ? "zurueck" : "vor"))).toBe(false);
      expect(s.ruhe).toBe(0);
    }
  });

  it("Treppe/Teleport setzt die Schonzeit", () => {
    const s = spiel(2, 2, "O");
    nimm(s, bewege(s, "vor"));
    expect(s.pos.karte).toBe("test2");
    expect(s.ruhe).toBe(25);
  });

  it("auf schon betretenen Feldern halbe Rate (fester Seed)", () => {
    const zaehle = (vergessen: boolean) => {
      const s = neuesSpiel(1, "schwer", 4711);
      s.pos = { karte: "test2", x: 0, y: 0, blick: "S" };
      let n = 0;
      for (let i = 0; i < 20000; i++) {
        if (vergessen) s.besucht = {};
        if (kampf(bewege(s, i % 2 ? "zurueck" : "vor"))) n++;
      }
      return n;
    };
    const neu = zaehle(true);
    const besucht = zaehle(false);
    expect(neu).toBeGreaterThan(400); // 3 % von 20000 ≈ 600
    expect(besucht / neu).toBeGreaterThan(0.35);
    expect(besucht / neu).toBeLessThan(0.65);
  });
});

describe("Lesetexte nur beim ersten Betreten (V47)", () => {
  const texte = (r: { folgen: { art: string }[] }) => r.folgen.filter((f) => f.art === "text");

  it("Gespräch (V57, V77): Person versperrt nichts; Betreten nur Hinweis, ✋ zeigt Text + Effekt, später ohne Effekt", () => {
    const s = spiel(1, 0, "W", "testlesen");
    const gold = s.gold;
    const r = bewege(s, "vor");
    expect(r.folgen).toEqual([]);
    expect(r.meldungen.map((m) => m.text)).toContain("Ole ist hier. Tippe ✋.");
    expect(s.pos).toMatchObject({ x: 0, y: 0 });
    expect(s.gold).toBe(gold);
    expect(untersuche(s).folgen).toEqual([{ art: "text", text: ["Ole sagt:", "Hier geht es in den Keller."] }]);
    expect(s.gold).toBe(gold + 5);
    expect(untersuche(s).folgen).toEqual([{ art: "text", text: ["Ole sagt:", "Hier geht es in den Keller."] }]);
    expect(s.gold).toBe(gold + 5);
  });

  it("Person direkt davor: ✋ heißt Ansprechen und zeigt ihren Text", () => {
    const s = spiel(1, 0, "W", "testlesen");
    expect(personDa(s)).toBe(true);
    expect(untersuche(s).folgen).toContainEqual({ art: "text", text: ["Ole sagt:", "Hier geht es in den Keller."] });
    s.pos.blick = "O";
    expect(personDa(s)).toBe(false);
  });

  it("Text 1. Mal automatisch, Inschrift nur über ✋ (V57); 2. Betreten still; ✋ zeigt beide", () => {
    const s = spiel(2, 0, "O", "testlesen");
    const erst = bewege(s, "vor");
    expect(texte(erst)).toEqual([{ art: "text", text: ["Es riecht nach Staub."] }]);
    expect(erst.meldungen.map((m) => m.text)).toContain("Hier steht etwas geschrieben. Tippe ✋.");
    bewege(s, "zurueck");
    expect(texte(bewege(s, "vor"))).toEqual([]);
    s.pos.blick = "S";
    expect(texte(untersuche(s))).toEqual([
      { art: "text", text: ["Alte Schrift."] },
      { art: "text", text: ["Es riecht nach Staub."] },
    ]);
  });

  it("Brunnen über ✋: Text nur beim 1. Mal, danach kurze Bonus-Meldung", () => {
    const s = spiel(1, 0, "O", "testlesen");
    bewege(s, "vor");
    expect(texte(untersuche(s))).toHaveLength(1);
    s.gruppe[0]!.boni = [];
    const r = untersuche(s);
    expect(texte(r)).toEqual([]);
    expect(r.meldungen.map((m) => m.text)).toContain("Kraft +2 für eine Weile.");
    expect(s.gruppe[0]!.boni).toEqual([{ wert: "kraft", bonus: 2, schritte: 9 }]);
  });
});

describe("Truhe & Brunnen erst auf ✋ / Antippen (V48)", () => {
  it("Betreten der Truhen-Zelle öffnet nichts, nur Hinweis; ✋ öffnet die Truhe", () => {
    const s = spiel(0, 1, "N", "testsicht");
    const r = bewege(s, "vor");
    expect(r.folgen).toEqual([]);
    expect(r.meldungen.map((m) => m.text)).toContain("Eine Truhe. Tippe ✋.");
    expect(untersuche(s).folgen).toEqual([{ art: "truhe", zelle: "0,0", index: 0 }]);
  });

  it("Betreten des Brunnens gibt keinen Bonus; erst ✋", () => {
    const s = spiel(1, 0, "O", "testlesen");
    const r = bewege(s, "vor");
    expect(r.folgen).toEqual([]);
    expect(r.meldungen.map((m) => m.text)).toContain("Ein Brunnen. Tippe ✋.");
    expect(s.gruppe.every((h) => h.boni.length === 0)).toBe(true);
    untersuche(s);
    expect(s.gruppe[0]!.boni).toEqual([{ wert: "kraft", bonus: 2, schritte: 9 }]);
  });

  it("Antippen: eigene Zelle wie ✋, Objekt weiter weg → „Geht näher heran.“, Person davor → Gespräch", () => {
    const s = spiel(0, 0, "N", "testsicht");
    expect(tippeObjekt(s, 0, 0, "truhe").folgen).toEqual([{ art: "truhe", zelle: "0,0", index: 0 }]);
    const fern = spiel(0, 2, "N", "testsicht");
    expect(tippeObjekt(fern, 2, 0, "truhe")).toEqual({ meldungen: [{ text: "Geht näher heran." }], folgen: [] });
    const g = spiel(1, 0, "W", "testlesen");
    expect(tippeObjekt(g, 1, 0, "person").folgen).toEqual([{ art: "text", text: ["Ole sagt:", "Hier geht es in den Keller."] }]);
  });

  it("Person davor antippen zeigt ihr Gespräch, auch wenn auf der eigenen Zelle ein Brunnen steht", () => {
    const s = spiel(1, 0, "W", "testplatz"); // auf dem Brunnen, Ida direkt davor
    expect(tippeObjekt(s, 1, 0, "person")).toEqual({ meldungen: [], folgen: [{ art: "text", text: ["Ida sagt:", "Schön hier."] }] });
    expect(s.gruppe.every((h) => h.boni.length === 0)).toBe(true);
    // ✋ auf der eigenen Zelle: Brunnen hat Vorrang (V48) → Knopf heißt nicht „Ansprechen“
    expect(personDa(s)).toBe(false);
    expect(untersuche(s).folgen[0]).toMatchObject({ art: "text", text: ["Frisches Wasser.", "Kraft +1 für eine Weile."] });
  });
});

describe("Personen & Rätselsteine nur auf Antippen (V57)", () => {
  it("Hella: Hingehen löst weder Auftrag noch Gruß aus (V77: Zelle begehbar); ✋ erst Auftrag, dann Gruß", () => {
    const s = spiel(0, 0, "O", "testhella");
    const r = bewege(s, "vor");
    expect(r.folgen).toEqual([]);
    expect(r.meldungen.map((m) => m.text)).toContain("Hella ist hier. Tippe ✋.");
    expect(s.pos).toMatchObject({ x: 1, y: 0 });
    expect(s.flags).not.toContain("auftrag");
    expect(untersuche(s).folgen).toEqual([{ art: "geschichte", folien: [{ text: ["Bringt den Kristall zurück."] }] }]);
    expect(s.flags).toContain("auftrag");
    expect(untersuche(s).folgen).toEqual([{ art: "text", text: ["Hella sagt:", "Viel Glück!"] }]);
  });

  it("Person steht an ihrer Wand (V77): Lage relativ zum Blick, auf ihrer Zelle zur Wand gedreht von vorn", () => {
    const s = spiel(0, 0, "O", "testhella"); // Hella auf 1,0 zwischen Nord- und Südwand → steht an der Nordwand
    expect(sichtfeld(s, aktuelleKarte(s)).zellen[1]![2]).toMatchObject({ objekt: "person", objektLage: "links" });
    s.pos = { ...s.pos, x: 1, blick: "N" };
    expect(sichtfeld(s, aktuelleKarte(s)).zellen[0]![2]).toMatchObject({ objekt: "person", objektLage: "vorne" });
    s.pos.blick = "S";
    expect(sichtfeld(s, aktuelleKarte(s)).zellen[0]![2]).toMatchObject({ objekt: "person", objektLage: "hinten" });
  });

  it("Person auch vor dem Auftrag im Bild (Geschichte zählt), Antippen davor spricht sie an", () => {
    const s = spiel(0, 0, "O", "testhella");
    expect(personDa(s)).toBe(true);
    expect(tippeObjekt(s, 1, 0, "person").folgen[0]).toMatchObject({ art: "geschichte" });
  });

  it("Rätselstein: Betreten nur Hinweis, ✋ stellt das Rätsel", () => {
    const s = spiel(1, 0, "O", "testhella");
    s.flags.push("auftrag");
    const r = bewege(s, "vor");
    expect(r.folgen).toEqual([]);
    expect(r.meldungen.map((m) => m.text)).toContain("Hier ist ein Rätsel. Tippe es an.");
    expect(untersuche(s).folgen).toEqual([{ art: "raetsel", zelle: "2,0", index: 0 }]);
    s.flags.push("stein-geloest");
    expect(untersuche(s).folgen).toEqual([]);
  });

  it("Tor-Rätsel: beim Betreten wie bisher und erneut beim Versuch, durchs Tor zu gehen", () => {
    const s = spiel(0, 0, "O", "testtor");
    expect(bewege(s, "vor").folgen).toEqual([{ art: "raetsel", zelle: "1,0", index: 0 }]);
    expect(bewege(s, "vor").folgen).toEqual([{ art: "raetsel", zelle: "1,0", index: 0 }]);
    expect(wo(s)).toBe("testtor 1 0 O");
    s.flags.push("tor:testtor:2,0,W");
    bewege(s, "vor");
    expect(wo(s)).toBe("testtor 2 0 O");
  });
});

describe("Truhe: öffnen, dann Inhalt nehmen (V58)", () => {
  const truhe = { art: "truhe", zelle: "0,0", index: 0 } as const;
  it("zu → Öffnen (ohne Beute, Bild offen) → Nehmen (Fund) → leer", () => {
    const s = spiel(0, 0, "N", "testsicht");
    expect(schlossLage(s, truhe).optionen.map((o) => o.id)).toEqual(["oeffnen"]);
    const auf = versuche(s, truhe, { id: "oeffnen", text: "Öffnen" });
    expect(auf.offen).toBe(true);
    expect(auf.fund).toBeUndefined();
    expect(sichtfeld(s, aktuelleKarte(s)).zellen[0]![2]!.objekt).toBe("truhe-offen");
    expect(untersuche(s).folgen).toEqual([truhe]);
    expect(schlossLage(s, truhe).optionen.map((o) => o.id)).toEqual(["nehmen"]);
    const nimm = versuche(s, truhe, { id: "nehmen", text: "Nehmen" });
    expect(nimm.fund).toBeDefined();
    expect(sichtfeld(s, aktuelleKarte(s)).zellen[0]![2]!.objekt).toBe("truhe-leer");
    expect(untersuche(s).meldungen).toEqual([{ text: "Die Truhe ist leer." }]);
  });

  it("V122: Glückstruhe (nur Zufallsbeute/Gold) ist mal leer, Truhe mit festem Fund nie", () => {
    const leer = (inhalt: Beute[]) => {
      let n = 0;
      for (let seed = 1; seed <= 400; seed++) {
        const s = neuesSpiel(1, "normal", seed);
        s.pos = { karte: "testsicht", x: 0, y: 0, blick: "N" };
        const e = aktuelleKarte(s).ereignisse["0,0"]![0]!;
        if (e.art !== "truhe") throw new Error("keine Truhe");
        const vorher = e.inhalt;
        e.inhalt = inhalt;
        try {
          const auf = versuche(s, truhe, { id: "oeffnen", text: "Öffnen" });
          if (auf.meldungen.some((m) => m.text === "Die Truhe ist leer. Schade!")) {
            n++;
            expect(sichtfeld(s, aktuelleKarte(s)).zellen[0]![2]!.objekt).toBe("truhe-leer");
            expect(schlossLage(s, truhe).optionen).toEqual([]);
          }
        } finally {
          e.inhalt = vorher;
        }
      }
      return n / 400;
    };
    const anteil = leer([{ tabelle: "e1", anzahl: 1 }, { gold: [5, 10] }]);
    expect(anteil).toBeGreaterThan(0.12);
    expect(anteil).toBeLessThan(0.28);
    expect(leer([{ gegenstand: "heiltrank" }, { gold: [5, 10] }])).toBe(0);
  });

  /** Truhe der Testkarte vorübergehend mit Schloss/Falle */
  const mitTruhe = <T>(extra: { schloss?: number; falle?: { schaden: number; entdecken: number } }, f: (s: Spielstand) => T): T => {
    const s = spiel(0, 0, "N", "testsicht");
    const e = aktuelleKarte(s).ereignisse["0,0"]![0]!;
    if (e.art !== "truhe") throw new Error("keine Truhe");
    const vorher = { schloss: e.schloss, falle: e.falle };
    Object.assign(e, extra);
    try {
      return f(s);
    } finally {
      Object.assign(e, vorher);
    }
  };
  const lia = (s: Spielstand) => s.gruppe.findIndex((h) => h.klasse === "dieb");

  const option = (s: Spielstand, held: number) => schlossLage(s, truhe).optionen.find((o) => o.held === held);

  it("V145: je Held ein Knopf; Schloss zu schwer für alle auf Stufe 1 → gesperrt, später schafft die Diebin es", () => {
    mitTruhe({ schloss: 4 }, (s) => {
      const i = lia(s);
      expect(schlossLage(s, truhe).optionen.map((o) => o.held)).toEqual([0, 1, 2, 3]);
      expect(option(s, i)).toMatchObject({ id: "knacken", grund: "zu schwer" });
      expect(schlossLage(s, truhe).text.join(" ")).toContain("Kommt später wieder!");
      expect(versuche(s, truhe, option(s, i)!).offen).toBe(false);
      s.gruppe[i]!.stufe = 5;
      expect(option(s, i)?.grund).toBeUndefined();
    });
  });

  it("V145: leichtes Schloss knackt die Diebin auf Stufe 1, Aufbrechen nur mit genug Kraft", () => {
    mitTruhe({ schloss: 2 }, (s) => {
      expect(option(s, lia(s))).toMatchObject({ id: "knacken" });
      expect(option(s, lia(s))?.grund).toBeUndefined();
      const ida = s.gruppe.findIndex((h) => h.klasse === "zauberer");
      expect(option(s, ida)).toMatchObject({ id: "aufbrechen", grund: "zu schwer" });
    });
  });

  it("V145: wer an die Truhe geht, bekommt die Falle ab – die anderen nicht", () => {
    mitTruhe({ falle: { schaden: 3, entdecken: 9 } }, (s) => {
      const lp = s.gruppe.map((h) => h.lp);
      versuche(s, truhe, { id: "oeffnen", text: "Öffnen", held: 0 });
      expect(s.gruppe.map((h) => h.lp)).toEqual([lp[0]! - 3, ...lp.slice(1)]);
    });
  });

  it("alter Spielstand mit gesetztem Truhen-Flag → leer", () => {
    const s = spiel(0, 0, "N", "testsicht");
    s.flags.push("truhe-t");
    expect(sichtfeld(s, aktuelleKarte(s)).zellen[0]![2]!.objekt).toBe("truhe-leer");
    expect(untersuche(s).folgen).toEqual([]);
  });
});

describe("Nebenaufträge über Gespräche (V60)", () => {
  it("Annehmen ist eine Frage (V78): „Jetzt nicht“ ändert nichts, „Ja“ → „Neuer Auftrag“", () => {
    const s = spiel(0, 0, "O", "testmia");
    const frage = { art: "frage", text: ["Mia sagt:", "Findest du meinen Kristall?"], zelle: "1,0", index: 0 };
    expect(untersuche(s)).toEqual({ meldungen: [], folgen: [frage] });
    expect(beantworte(s, "1,0", 0, false).meldungen.map((m) => m.text)).toEqual(["Schade. Kommt wieder, wenn ihr Zeit habt."]);
    expect(s.flags).not.toContain("mia-an");
    expect(untersuche(s).folgen).toEqual([frage]);
    expect(beantworte(s, "1,0", 0, true).meldungen.map((m) => m.text)).toContain("Neuer Auftrag: Mias Kristall");
    expect(s.flags).toContain("mia-an");
  });

  it("Annehmen → „Neuer Auftrag“; Abgabe: nimm, Gold, EP, Fund & „Auftrag erledigt!“", () => {
    const s = spiel(0, 0, "O", "testmia");
    untersuche(s);
    const an = beantworte(s, "1,0", 0, true);
    expect(an.meldungen.map((m) => m.text)).toContain("Neuer Auftrag: Mias Kristall");
    expect(s.flags).toContain("mia-an");

    s.rucksack.push({ def: "sonnenkristall" });
    s.gruppe[3]!.zustaende = ["tot"];
    const gold = s.gold;
    const ep = s.gruppe.map((h) => h.ep);
    const ab = untersuche(s);
    expect(ab.folgen.map((f) => f.art)).toEqual(["text", "text", "fund"]);
    expect(ab.folgen[1]).toEqual({ art: "text", text: ["Auftrag erledigt!", "Mias Kristall.", "Belohnung: 50 Gold, Heiltrank."] });
    expect(s.rucksack.some((g) => g.def === "sonnenkristall")).toBe(false);
    expect(s.gold).toBe(gold + 50);
    expect(s.gruppe.map((h) => h.ep)).toEqual([ep[0]! + 30, ep[1]! + 30, ep[2]! + 30, ep[3]!]);
    expect(s.flags).toContain("mia-fertig");
    // danach: Mia hat nichts mehr zu sagen (beide Gespräche per wenn aus)
    expect(untersuche(s).folgen.filter((f) => f.art === "text")).toEqual([]);
  });

  it("EP aus einem Gespräch: Hinweis, wenn ein Held jetzt trainieren kann", () => {
    const s = spiel(0, 0, "O", "testmia");
    s.flags.push("mia-an");
    s.rucksack.push({ def: "sonnenkristall" });
    const h = s.gruppe[0]!;
    h.ep = epFuerStufe(h.stufe) - 10;
    expect(untersuche(s).meldungen.map((m) => m.text)).toContain(`${h.name} kann jetzt trainieren!`);
  });
});

describe("Dunkelheit (V63)", () => {
  it("ins Dunkle ohne Licht → „stockdunkel“, nichts antippbar; ✋ geht weiter", () => {
    const s = spiel(0, 0, "O", "testdaemmer");
    const r = bewege(s, "vor");
    expect(r.meldungen.map((m) => m.text)).toContain("Es ist stockdunkel. Zaubere Licht oder nimm eine Fackel.");
    expect(sichtfeld(s, aktuelleKarte(s)).dunkel).toBe(true);
    expect(sichtbareZellen(s, aktuelleKarte(s))).toEqual([]);
    expect(bewege(s, "vor").meldungen.map((m) => m.text)).not.toContain("Es ist stockdunkel. Zaubere Licht oder nimm eine Fackel.");
    expect(untersuche(s).meldungen.length).toBeGreaterThan(0);
  });

  it("Licht endet im Dunkeln → „Das Licht ist aus!“", () => {
    const s = spiel(0, 0, "O", "testdaemmer");
    s.licht = 2;
    expect(bewege(s, "vor").meldungen.map((m) => m.text)).not.toContain("Das Licht ist aus!");
    expect(sichtfeld(s, aktuelleKarte(s)).dunkel).toBe(false);
    expect(bewege(s, "vor").meldungen.map((m) => m.text)).toContain("Das Licht ist aus!");
    expect(sichtfeld(s, aktuelleKarte(s)).dunkel).toBe(true);
  });

  it("Gruppe sieht im Dunkeln keine neuen Felder", () => {
    const s = spiel(0, 0, "O", "testdaemmer");
    bewege(s, "vor");
    bewege(s, "vor");
    // nur das helle Startfeld (0,0) darf als gesehen gelten
    expect((s.gesehen.testdaemmer ?? "").slice(1)).not.toContain("1");
  });
});

describe("Rast (V50)", () => {
  it("heilt Lebende & weckt Bewusstlose, Tote bleiben tot ohne Heilung", () => {
    const s = spiel(0, 0, "O", "teststadt");
    const [torvik, lysa] = s.gruppe as [Spielstand["gruppe"][number], Spielstand["gruppe"][number]];
    torvik.lp = -30;
    torvik.zp = 0;
    torvik.zustaende = ["tot"];
    lysa.lp = -2;
    lysa.zustaende = ["bewusstlos"];
    const proviant = s.proviant;
    raste(s);
    expect(s.proviant).toBe(proviant - 1);
    expect(torvik).toMatchObject({ lp: -30, zp: 0, zustaende: ["tot"] });
    expect(lysa.zustaende).toEqual([]);
    expect(lysa.lp).toBeGreaterThan(0);
  });

  it("V54: Rast im Dungeon ruft nie Monster, heilt immer (solange Proviant da ist)", () => {
    const s = spiel(0, 0, "S", "test2");
    s.schwierigkeit = "schwer";
    s.proviant = 200;
    for (let i = 0; i < 200; i++) {
      s.gruppe[0]!.lp = 1;
      const r = raste(s);
      expect(r.folgen).toEqual([]);
      expect(s.gruppe[0]!.lp).toBeGreaterThan(1);
    }
    expect(s.proviant).toBe(0);
    expect(raste(s).meldungen[0]?.text).toContain("keinen Proviant");
  });

  it("Gift-Schritte ändern Tote nicht", () => {
    const s = spiel(0, 0, "O", "teststadt");
    const h = s.gruppe[0]!;
    h.lp = -25;
    h.zustaende = ["tot", "vergiftet"];
    bewege(s, "vor");
    expect(h.lp).toBe(-25);
  });
});

describe("Determinismus (V1)", () => {
  it("gleicher Seed + gleiche Eingaben = gleicher Zustand", () => {
    const lauf = () => {
      const s = spiel(0, 0, "S", "test2");
      const folgen = [];
      for (let i = 0; i < 100; i++) folgen.push(bewege(s, i % 2 ? "zurueck" : "vor").folgen);
      return { s: JSON.stringify(s), folgen: JSON.stringify(folgen) };
    };
    expect(lauf()).toEqual(lauf());
  });
});
