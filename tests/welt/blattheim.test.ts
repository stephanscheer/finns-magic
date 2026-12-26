import { describe, expect, it } from "vitest";
import type { Ereignis, Gebaeude, Richtung, Spielstand } from "../../src/typen";
import { karte, neuesSpiel, setzeFlag } from "../../src/engine/spiel";
import { bewege, type Schrittergebnis } from "../../src/engine/welt/bewegung";
import { erfuellt } from "../../src/engine/welt/bedingung";
import { beantworte, untersuche } from "../../src/engine/welt/ereignisse";
import { kante, RICHTUNGEN, schritt } from "../../src/engine/welt/karte";
import { nimmAuf } from "../../src/engine/gegenstaende";
import { auftrag } from "../../src/welt/auftraege";
import { BLATTHEIM_TOR, TEMPEL_BLATTHEIM } from "../../src/welt/karten/blattheim";

/** Kapitel „Der Waldkristall“: Blattheim – Elfendorf mit Südtor, fünf Läden, Ylva, Flitz & Lio */

function spiel(x: number, y: number, blick: Richtung): Spielstand {
  const s = neuesSpiel(1, "normal", 99);
  s.pos = { karte: "blattheim", x, y, blick };
  return s;
}
const FLOETE = auftrag("floete-ylva");
const WALDKRISTALL = auftrag("waldkristall-ylva");
const NUESSE = auftrag("nuesse-flitz");
const GLUEHWUERMCHEN = auftrag("gluehwuermchen-lio");
const YLVA = "10,1";

/** Zellen, die vom Tor aus zu Fuß erreichbar sind (offene Kanten und Türen) */
function erreichbar(): Set<string> {
  const k = karte("blattheim");
  const start = `${BLATTHEIM_TOR.x},${BLATTHEIM_TOR.y}`;
  const gesehen = new Set([start]);
  const offen = [{ x: BLATTHEIM_TOR.x, y: BLATTHEIM_TOR.y }];
  while (offen.length) {
    const p = offen.pop()!;
    for (const r of RICHTUNGEN) {
      const n = schritt(p.x, p.y, r);
      const art = kante(k, p.x, p.y, r);
      if ((art !== "offen" && art !== "tuer") || !k.begehbar[n.y * k.breite + n.x] || gesehen.has(`${n.x},${n.y}`)) continue;
      gesehen.add(`${n.x},${n.y}`);
      offen.push(n);
    }
  }
  return gesehen;
}

/** Vor jeder Ladentür: Zelle davor, Blick zur Tür */
const LAEDEN: [Gebaeude, number, number, Richtung][] = [
  ["tempel", 3, 2, "N"],
  ["gilde", 18, 2, "N"],
  ["training", 1, 11, "W"],
  ["gasthaus", 7, 13, "S"],
  ["schmiede", 17, 13, "S"],
];

/** Ylvas Gespräche & Geschichten, die im Zustand `s` passen (Geschichten nur, solange ihr Flag fehlt) */
function passend(s: Spielstand): Ereignis[] {
  const liste = karte("blattheim").ereignisse[YLVA] ?? [];
  return liste.filter(
    (e) => erfuellt(s, e.wenn) && (e.art === "gespraech" || (e.art === "geschichte" && !(e.flag && s.flags.includes(e.flag)))),
  );
}
/** Was die Person beim Antippen zeigt: Text, Frage oder Geschichte (ohne Fenster „Auftrag erledigt!“ und Funde) */
const gezeigt = (r: Schrittergebnis) =>
  r.folgen.filter((f) => (f.art === "text" && f.text[0] !== "Auftrag erledigt!") || f.art === "frage" || f.art === "geschichte");
const fundDinge = (r: Schrittergebnis) => r.folgen.flatMap((f) => (f.art === "fund" ? f.fund.gegenstaende.map((g) => g.def) : []));

describe("Blattheim", () => {
  it("das Südtor führt hinaus auf das Blattheim-Feld der Außenwelt, die Ankunft blickt ins Dorf", () => {
    const k = karte("blattheim");
    expect(BLATTHEIM_TOR).toEqual({ karte: "blattheim", x: 11, y: 17, blick: "N" });
    expect(kante(k, BLATTHEIM_TOR.x, BLATTHEIM_TOR.y, "S")).toBe("tor");
    expect(kante(k, BLATTHEIM_TOR.x, BLATTHEIM_TOR.y, "N")).toBe("offen");
    const s = spiel(BLATTHEIM_TOR.x, BLATTHEIM_TOR.y, "S");
    bewege(s, "vor");
    expect(s.pos).toEqual({ karte: "welt", x: 119, y: 56, blick: "S" });
  });

  it("alle fünf Läden sind vom Tor aus erreichbar und haben eine eigene Tür", () => {
    const weg = erreichbar();
    const k = karte("blattheim");
    for (const [gebaeude, x, y, blick] of LAEDEN) {
      expect(weg.has(`${x},${y}`), gebaeude).toBe(true);
      expect(kante(k, x, y, blick), gebaeude).toBe("tuer");
      const s = spiel(x, y, blick);
      const r = bewege(s, "vor");
      expect(r.folgen.some((f) => f.art === "laden" && f.gebaeude === gebaeude), gebaeude).toBe(true);
    }
  });

  it("V68: kein gerader begehbarer Gang ist länger als 5 Felder", () => {
    const k = karte("blattheim");
    const frei = (x: number, y: number) => k.begehbar[y * k.breite + x];
    let laengster = 0;
    for (let y = 0; y < k.hoehe; y++) {
      for (let x = 0; x < k.breite; x++) {
        if (!frei(x, y)) continue;
        for (const r of ["O", "S"] as const) {
          let n = 1;
          let p = { x, y };
          while (kante(k, p.x, p.y, r) === "offen" && frei(schritt(p.x, p.y, r).x, schritt(p.x, p.y, r).y)) {
            p = schritt(p.x, p.y, r);
            n++;
          }
          laengster = Math.max(laengster, n);
        }
      }
    }
    expect(laengster).toBeLessThanOrEqual(5);
  });

  it("TEMPEL_BLATTHEIM liegt begehbar vor der Tempeltür und blickt zu ihr", () => {
    const k = karte("blattheim");
    expect(TEMPEL_BLATTHEIM.karte).toBe("blattheim");
    expect(k.begehbar[TEMPEL_BLATTHEIM.y * k.breite + TEMPEL_BLATTHEIM.x]).toBe(true);
    expect(kante(k, TEMPEL_BLATTHEIM.x, TEMPEL_BLATTHEIM.y, TEMPEL_BLATTHEIM.blick)).toBe("tuer");
    const tuer = schritt(TEMPEL_BLATTHEIM.x, TEMPEL_BLATTHEIM.y, TEMPEL_BLATTHEIM.blick);
    expect(k.ereignisse[`${tuer.x},${tuer.y}`]).toContainEqual({ art: "laden", gebaeude: "tempel" });
  });

  it("Elfenhalle, Baumhaus, Lio, Kisten und Rätselstein sind vom Tor aus erreichbar", () => {
    const weg = erreichbar();
    const k = karte("blattheim");
    for (const zelle of [YLVA, "21,10", "15,11", "0,1", "0,17", "21,1"]) expect(weg.has(zelle), zelle).toBe(true);
    const arten = (zelle: string) => (k.ereignisse[zelle] ?? []).map((e) => e.art);
    expect(arten(YLVA)).toContain("haus");
    expect(arten("21,10")).toContain("haus");
    expect(arten("0,1")).toContain("truhe");
    expect(arten("0,17")).toContain("truhe");
    expect(k.ereignisse["21,1"]).toContainEqual(expect.objectContaining({ art: "raetsel", raetsel: "stein-baum", flag: "blattheim-raetsel-baum" }));
  });

  it("Ylva: in jedem Zustand der Kette passt genau ein Gespräch oder eine Geschichte", () => {
    const s = spiel(10, 1, "S");
    const eins = () => {
      const p = passend(s);
      expect(p.length, JSON.stringify(s.flags)).toBe(1);
      return p[0]!;
    };
    expect(eins()).toMatchObject({ art: "geschichte", flag: "elfen-baum" });
    setzeFlag(s, "elfen-baum");
    expect(eins()).toMatchObject({ art: "gespraech", frage: true, effekte: [{ setze: FLOETE.angenommen }] });
    setzeFlag(s, FLOETE.angenommen);
    expect(eins()).toMatchObject({ art: "gespraech", text: ["Elster Ella wohnt am Fluss im Flüsterwald.", "Elstern lieben alles, was glitzert."] });
    nimmAuf(s, { def: "silberfloete" });
    expect(eins()).toMatchObject({ art: "gespraech", effekte: expect.arrayContaining([{ nimm: "silberfloete" }, { setze: FLOETE.erledigt }]) });
    setzeFlag(s, FLOETE.erledigt);
    expect(eins()).toMatchObject({ art: "gespraech", frage: true, effekte: [{ setze: WALDKRISTALL.angenommen }] });
    setzeFlag(s, WALDKRISTALL.angenommen);
    expect(eins()).toMatchObject({ art: "gespraech", text: expect.arrayContaining(["Der Uralte Baum steht im dichten Wald südlich von hier."]) });
    nimmAuf(s, { def: "waldkristall" });
    expect(eins()).toMatchObject({ art: "gespraech", effekte: expect.arrayContaining([{ nimm: "waldkristall" }, { setze: WALDKRISTALL.erledigt }]) });
    setzeFlag(s, WALDKRISTALL.erledigt);
    expect(eins()).toMatchObject({ art: "geschichte", flag: "nox-waldkristall" });
    setzeFlag(s, "nox-waldkristall");
    expect(eins()).toMatchObject({ art: "gespraech", text: ["Der Waldkristall leuchtet über ganz Blattheim.", "Bald holen wir die letzten zwei zurück!"] });
  });

  it("Ylva: je Antippen genau eins – Geschichte, Flöte, Baumlied, Waldkristall, Geschichte, Dank", () => {
    const s = spiel(10, 1, "S");
    const tippe = () => {
      const r = untersuche(s);
      expect(gezeigt(r).length, JSON.stringify(s.flags)).toBe(1);
      return r;
    };
    expect(gezeigt(tippe())[0]?.art).toBe("geschichte");
    expect(s.flags).toContain("elfen-baum");

    const frage = gezeigt(tippe())[0];
    if (frage?.art !== "frage") throw new Error("Ylva fragt nach der Flöte");
    beantworte(s, frage.zelle, frage.index, true);
    expect(s.flags).toContain(FLOETE.angenommen);
    expect(gezeigt(tippe())[0]?.art).toBe("text");

    // Abgabe: Flöte weg, als Lohn zurück; danach erst beim nächsten Antippen der Waldkristall
    nimmAuf(s, { def: "silberfloete" });
    const gold = s.gold;
    const abgabe = tippe();
    expect(s.flags).toContain(FLOETE.erledigt);
    expect(s.gold).toBe(gold + 300);
    expect(s.rucksack.some((g) => g.def === "silberfloete")).toBe(false);
    expect(fundDinge(abgabe)).toEqual(["silberfloete"]);

    const frage2 = gezeigt(tippe())[0];
    if (frage2?.art !== "frage") throw new Error("Ylva fragt nach dem Waldkristall");
    beantworte(s, frage2.zelle, frage2.index, true);
    expect(s.flags).toContain(WALDKRISTALL.angenommen);

    nimmAuf(s, { def: "waldkristall" });
    const gold2 = s.gold;
    const lohn = tippe();
    expect(s.flags).toContain(WALDKRISTALL.erledigt);
    expect(s.gold).toBe(gold2 + 900);
    expect(fundDinge(lohn)).toContain("elfenbogen");
    expect(s.flags).not.toContain("nox-waldkristall");

    expect(gezeigt(tippe())[0]?.art).toBe("geschichte");
    expect(s.flags).toContain("nox-waldkristall");
    expect(gezeigt(tippe())[0]?.art).toBe("text");
    expect(gezeigt(tippe())[0]?.art).toBe("text");
  });

  it("Eichhörnchen Flitz im Baumhaus vergibt die Nüsse und belohnt mit zwei Heiltränken", () => {
    const s = spiel(21, 10, "O");
    const frage = untersuche(s).folgen.find((f) => f.art === "frage");
    if (frage?.art !== "frage") throw new Error("Flitz fragt nach Hilfe");
    beantworte(s, frage.zelle, frage.index, true);
    expect(s.flags).toContain(NUESSE.angenommen);

    nimmAuf(s, { def: "nussbeutel" });
    const gold = s.gold;
    const lohn = untersuche(s);
    expect(s.flags).toContain(NUESSE.erledigt);
    expect(s.gold).toBe(gold + 350);
    expect(s.rucksack.some((g) => g.def === "nussbeutel")).toBe(false);
    expect(fundDinge(lohn).filter((d) => d === "grosser-heiltrank").length).toBe(2);
  });

  it("Elfenjunge Lio steht am Stamm und tauscht das Glühwürmchenglas gegen ein Amulett", () => {
    const k = karte("blattheim");
    expect(kante(k, 15, 11, "W")).toBe("wand");
    const s = spiel(15, 11, "W");
    const frage = untersuche(s).folgen.find((f) => f.art === "frage");
    if (frage?.art !== "frage") throw new Error("Lio fragt nach Hilfe");
    beantworte(s, frage.zelle, frage.index, true);
    expect(s.flags).toContain(GLUEHWUERMCHEN.angenommen);

    nimmAuf(s, { def: "gluehglas" });
    const gold = s.gold;
    const lohn = untersuche(s);
    expect(s.flags).toContain(GLUEHWUERMCHEN.erledigt);
    expect(s.gold).toBe(gold + 350);
    expect(fundDinge(lohn)).toContain("kristallamulett");
  });
});
