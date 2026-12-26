/**
 * Kapitel „Der Waldkristall“: Zwergentunnel & Uralter Baum (3 Ebenen) – Ein-/Ausgänge laut Vertrag, Treppen-Paare,
 * Pflichtweg ohne Dieb & Zauber (V4/V5), Geröll bis zur Brotdose, Bolli je Zustand, Oma Eiche & Waldkristall.
 */
import { describe, expect, it } from "vitest";
import type { Ereignis, Karte, Pos, Spielstand } from "../../src/typen";
import { karte, neuesSpiel, setzeFlag } from "../../src/engine/spiel";
import { ereignisseBei, fuehrtHinab, istBegehbar, kanteAktuell, kantenFlag, RICHTUNGEN, schritt } from "../../src/engine/welt/karte";
import { istTorRaetsel } from "../../src/engine/welt/bedingung";
import { sperrEreignis } from "../../src/engine/welt/aussen";
import { bewege } from "../../src/engine/welt/bewegung";
import { personDa, untersuche } from "../../src/engine/welt/ereignisse";
import { schlossLage, versuche } from "../../src/engine/welt/schloss";
import { auftrag } from "../../src/welt/auftraege";
import { TUNNEL_OST, TUNNEL_WEST } from "../../src/welt/karten/zwergentunnel";
import { BAUM_EINGANG } from "../../src/welt/karten/uralter-baum";

const TUNNEL = ["zwergentunnel"];
const BAUM = ["uralter-baum", "uralter-baum-2", "uralter-baum-3"];
const BROTDOSE = auftrag("brotdose-brom");
const STEINBEISSER = "tunnel-steinbeisser";
const BOSS_BAUM = "baum-schattenranke";
const BOLLI: Pos = { karte: "zwergentunnel", x: 7, y: 5, blick: "O" };
const GEROELL = "zwergentunnel:8,5";

type Treppe = Extract<Ereignis, { art: "treppe" | "teleport" }>;
function treppeBei(kid: string, x: number, y: number): Treppe | undefined {
  return ereignisseBei(karte(kid), x, y).find((e): e is Treppe => e.art === "treppe");
}
function spiel(pos: Pos, flags: string[] = []): Spielstand {
  const s = neuesSpiel(1, "normal", 4711);
  s.pos = { ...pos };
  s.flags.push(...flags);
  return s;
}
/** alle Truhen-Zellen der Karten, die `gegenstand` enthalten */
function truhenMit(karten: string[], gegenstand: string): string[] {
  const treffer: string[] = [];
  for (const kid of karten) {
    for (const [z, liste] of Object.entries(karte(kid).ereignisse)) {
      for (const e of liste) if (e.art === "truhe" && e.inhalt.some((b) => "gegenstand" in b && b.gegenstand === gegenstand)) treffer.push(`${kid}:${z}`);
    }
  }
  return treffer;
}
/**
 * Erreichbarkeit innerhalb einer Kartengruppe vom Einstieg aus, ohne Dieb & Zauber: Truhen geben ihre Gegenstände,
 * Kämpfe setzen ihr Flag, Hebel & Tor-Rätsel öffnen Tore, Geheimtüren gelten als findbar, verschlossene Türen nur mit
 * Schlüssel, Sperren (Geröll) je nach `flags`.
 */
function erreichbar(karten: string[], start: Pos, flags: string[] = []): Set<string> {
  const s = { flags: [...flags] } as unknown as Spielstand;
  const dinge = new Set<string>();
  for (const kid of karten) {
    for (const [z, liste] of Object.entries(karte(kid).ereignisse)) {
      const [x, y] = z.split(",").map(Number) as [number, number];
      for (const e of liste) if (e.art === "geheim") setzeFlag(s, kantenFlag("geheim", kid, x, y, e.seite));
    }
  }
  let groesse = -1;
  let gesehen = new Set<string>();
  while (true) {
    gesehen = new Set([`${start.karte}:${start.x},${start.y}`]);
    const offen: [Karte, number, number][] = [[karte(start.karte), start.x, start.y]];
    while (offen.length) {
      const [k, x, y] = offen.pop()!;
      const besuche = (kk: Karte, nx: number, ny: number) => {
        const id = `${kk.def.id}:${nx},${ny}`;
        if (gesehen.has(id) || sperrEreignis(s, kk, nx, ny)) return;
        gesehen.add(id);
        offen.push([kk, nx, ny]);
      };
      for (const e of ereignisseBei(k, x, y)) {
        if (e.art === "truhe") for (const b of e.inhalt) if ("gegenstand" in b) dinge.add(b.gegenstand);
        if (e.art === "kampf") setzeFlag(s, e.flag);
        if (e.art === "hebel") for (const c of e.schaltet) setzeFlag(s, kantenFlag("tor", k.def.id, c.x, c.y, c.seite));
        if (e.art === "raetsel" && istTorRaetsel(e)) setzeFlag(s, e.flag);
        if (e.art === "treppe" && karten.includes(e.ziel.karte)) besuche(karte(e.ziel.karte), e.ziel.x, e.ziel.y);
      }
      for (const r of RICHTUNGEN) {
        const n = schritt(x, y, r);
        const art = kanteAktuell(s, k, x, y, r);
        if (art === "verschlossen") {
          const tuer = [...ereignisseBei(k, x, y), ...ereignisseBei(k, n.x, n.y)].find((e) => e.art === "tuer");
          if (tuer?.art === "tuer" && tuer.schluessel && dinge.has(tuer.schluessel)) setzeFlag(s, kantenFlag("offen", k.def.id, x, y, r));
          continue;
        }
        if (art === "offen" || art === "tuer") besuche(k, n.x, n.y);
      }
    }
    const neu = gesehen.size + s.flags.length + dinge.size;
    if (neu === groesse) return gesehen;
    groesse = neu;
  }
}

describe("Einstiege & Rückwege laut Vertrag", () => {
  it("Zwergentunnel: Westtor 102,66 ↔ (0,5), Osttor 110,65 ↔ (15,5)", () => {
    expect(treppeBei("welt", 102, 66)?.ziel).toEqual(TUNNEL_WEST);
    expect(treppeBei("welt", 110, 65)?.ziel).toEqual(TUNNEL_OST);
    expect(treppeBei("zwergentunnel", TUNNEL_WEST.x, TUNNEL_WEST.y)?.ziel).toEqual({ karte: "welt", x: 102, y: 66, blick: "W" });
    expect(treppeBei("zwergentunnel", TUNNEL_OST.x, TUNNEL_OST.y)?.ziel).toEqual({ karte: "welt", x: 110, y: 65, blick: "O" });
  });

  it("Uralter Baum: Weltfeld 124,73 ↔ Wurzeln (4,9)", () => {
    expect(treppeBei("welt", 124, 73)?.ziel).toEqual(BAUM_EINGANG);
    expect(treppeBei("uralter-baum", BAUM_EINGANG.x, BAUM_EINGANG.y)?.ziel).toEqual({ karte: "welt", x: 124, y: 73, blick: "S" });
  });

  it("jede Treppe zwischen den Ebenen führt auf eine begehbare Treppe zurück; Wurzeln → Stamm → Krone hinauf (V137)", () => {
    let paare = 0;
    for (const kid of BAUM) {
      for (const [z, liste] of Object.entries(karte(kid).ereignisse)) {
        for (const e of liste) {
          if (e.art !== "treppe" || e.ziel.karte === "welt") continue;
          expect(istBegehbar(karte(e.ziel.karte), e.ziel.x, e.ziel.y), `${kid} ${z}`).toBe(true);
          const zurueck = treppeBei(e.ziel.karte, e.ziel.x, e.ziel.y);
          expect(zurueck && `${zurueck.ziel.karte}:${zurueck.ziel.x},${zurueck.ziel.y}`, `${kid} ${z}`).toBe(`${kid}:${z}`);
          paare++;
        }
      }
    }
    expect(paare).toBe(4);
    expect(BAUM.map((kid) => karte(kid).def.stockwerk)).toEqual([0, 1, 2]);
    expect(fuehrtHinab(karte("uralter-baum").def, karte("uralter-baum-2").def)).toBe(false);
    expect(fuehrtHinab(karte("uralter-baum-2").def, karte("uralter-baum-3").def)).toBe(false);
  });
});

describe("Besondere Gegenstände in genau einer Truhe", () => {
  it.each([
    ["waldkristall", "uralter-baum-3:4,0"],
    ["gluehglas", "uralter-baum:9,8"],
    ["wurzelschluessel", "uralter-baum:1,0"],
  ])("%s", (ding, zelle) => {
    expect(truhenMit([...TUNNEL, ...BAUM], ding)).toEqual([zelle]);
  });

  it("Glühglas & Wurzelschlüssel liegen ohne Schloss, die Wurzeltür braucht den Wurzelschlüssel", () => {
    for (const z of ["9,8", "1,0"]) {
      const truhe = ereignisseBei(karte("uralter-baum"), ...(z.split(",").map(Number) as [number, number])).find((e) => e.art === "truhe");
      expect(truhe?.art === "truhe" && truhe.schloss, z).toBeUndefined();
    }
    const tuer = ereignisseBei(karte("uralter-baum"), 4, 3).find((e) => e.art === "tuer");
    expect(tuer?.art === "tuer" && tuer.schluessel).toBe("wurzelschluessel");
  });
});

describe("Pflichtweg ohne Dieb & Zauber (V4/V5)", () => {
  it("Tunnel: ohne Abgabe endet der Weg bei Bolli – das Geröll sperrt den einzigen Gang nach Osten", () => {
    const r = erreichbar(TUNNEL, TUNNEL_WEST);
    expect(r.has("zwergentunnel:7,5")).toBe(true);
    expect(r.has(GEROELL)).toBe(false);
    expect(r.has(`zwergentunnel:${TUNNEL_OST.x},${TUNNEL_OST.y}`)).toBe(false);
  });

  it("Tunnel: nach der Abgabe sind Osttor und alle Ereignis-Zellen erreichbar", () => {
    const r = erreichbar(TUNNEL, TUNNEL_WEST, [BROTDOSE.erledigt]);
    for (const z of Object.keys(karte("zwergentunnel").ereignisse)) expect(r.has(`zwergentunnel:${z}`), z).toBe(true);
  });

  it("Baum: Wurzelschlüssel vor der Tür, Rindentor-Rätsel, Schattenranke, Oma Eiche und Kristall-Truhe erreichbar", () => {
    const r = erreichbar(BAUM, BAUM_EINGANG);
    for (const kid of BAUM) for (const z of Object.keys(karte(kid).ereignisse)) expect(r.has(`${kid}:${z}`), `${kid} ${z}`).toBe(true);
  });

  it("Baum: ohne Wurzelschlüssel bleibt der Stamm zu, ohne Rätsel das Herz mit der Treppe zur Krone", () => {
    const k = karte("uralter-baum");
    expect(kanteAktuell(spiel(BAUM_EINGANG), k, 4, 3, "N")).toBe("verschlossen");
    const stamm = karte("uralter-baum-2");
    const raetsel = ereignisseBei(stamm, 3, 2).find((e) => e.art === "raetsel");
    expect(raetsel?.art === "raetsel" && raetsel.raetsel).toBe("baum-blatt");
    expect(raetsel?.art === "raetsel" && raetsel.flag).toBe(kantenFlag("tor", "uralter-baum-2", 3, 2, "S"));
    expect(kanteAktuell(spiel(BAUM_EINGANG), stamm, 3, 2, "S")).toBe("tor");
  });

  it("Tunnel & Wurzeln sind teils dunkel, aber nicht überall", () => {
    for (const kid of ["zwergentunnel", "uralter-baum"]) {
      const k = karte(kid);
      const dunkel = k.dunkel.filter((d, i) => d && k.begehbar[i]).length;
      expect(dunkel, kid).toBeGreaterThan(0);
      expect(dunkel, kid).toBeLessThan(k.begehbar.filter(Boolean).length / 2);
    }
  });
});

describe("Zwerg Bolli & das Geröll", () => {
  /** Bollis Gespräche beim Ansprechen (ohne das Fenster „Auftrag erledigt!“) */
  const gespraeche = (s: Spielstand) => untersuche(s).folgen.filter((f) => f.art === "text" && f.text[0] === "Zwerg Bolli sagt:");

  it("vor dem Kampf gegen die Steinbeißer ist Bolli nicht ansprechbar", () => {
    const s = spiel(BOLLI, [BROTDOSE.angenommen]);
    expect(personDa(s)).toBe(false);
  });

  it("ohne Auftrag: genau ein Gespräch – Hunger und Vetter Brom", () => {
    const s = spiel(BOLLI, [STEINBEISSER]);
    expect(personDa(s)).toBe(true);
    const t = gespraeche(s);
    expect(t).toHaveLength(1);
    expect(t[0]?.art === "text" && t[0].text.join(" ")).toContain("Brom in Sonnendorf");
    expect(s.flags).not.toContain(BROTDOSE.erledigt);
  });

  it("mit Auftrag: genau ein Gespräch – Brotdose weg, 400 Gold, Auftrag erledigt; danach nur der Dank", () => {
    const s = spiel(BOLLI, [STEINBEISSER, BROTDOSE.angenommen]);
    s.rucksack.push({ def: "brotdose" });
    const gold = s.gold;
    const t = gespraeche(s);
    expect(t).toHaveLength(1);
    expect(t[0]?.art === "text" && t[0].text.join(" ")).toContain("Spitzhacke");
    expect(s.gold - gold).toBe(400);
    expect(s.flags).toContain(BROTDOSE.erledigt);
    expect(s.rucksack.some((g) => g.def === "brotdose")).toBe(false);
    const danach = gespraeche(s);
    expect(danach).toHaveLength(1);
    expect(danach[0]?.art === "text" && danach[0].text.join(" ")).toContain("Fenja");
  });

  it("das Geröll sperrt den Gang bis zur Abgabe", () => {
    const vorher = spiel(BOLLI, [STEINBEISSER, BROTDOSE.angenommen]);
    const r = bewege(vorher, "vor");
    expect(vorher.pos).toMatchObject({ x: 7, y: 5 });
    expect(r.meldungen.map((m) => m.text)).toContain("Ein Haufen Geröll versperrt den Gang.");
    const nachher = spiel(BOLLI, [STEINBEISSER, BROTDOSE.angenommen, BROTDOSE.erledigt]);
    bewege(nachher, "vor");
    expect(nachher.pos).toMatchObject({ x: 8, y: 5 });
  });
});

describe("Oma Eiche & Waldkristall", () => {
  const vorEiche: Pos = { karte: "uralter-baum-3", x: 3, y: 0, blick: "N" };

  it("vor dem Sieg über die Schattenranke ist Oma Eiche nicht da", () => {
    const s = spiel(vorEiche);
    expect(personDa(s)).toBe(false);
    expect(untersuche(s).folgen.some((f) => f.art === "geschichte")).toBe(false);
  });

  it("Boss: Schattenranke (genau eine) mit Flag baum-schattenranke", () => {
    const boss = ereignisseBei(karte("uralter-baum-3"), 4, 2).find((e) => e.art === "kampf");
    expect(boss?.art === "kampf" && boss.flag).toBe(BOSS_BAUM);
    expect(boss?.art === "kampf" && boss.gruppe.find((g) => g.monster === "schattenranke")?.anzahl).toBe(1);
  });

  it("nach dem Sieg: Geschichte (erste Folie eiche-frei) einmal, danach nur noch der Dank", () => {
    const s = spiel(vorEiche, [BOSS_BAUM]);
    expect(personDa(s)).toBe(true);
    const erst = untersuche(s).folgen;
    const geschichte = erst.find((f) => f.art === "geschichte");
    expect(geschichte?.art === "geschichte" && geschichte.folien[0]?.bild).toBe("eiche-frei");
    expect(s.flags).toContain("baum-eiche-frei");
    const danach = untersuche(s).folgen;
    expect(danach.map((f) => f.art)).toEqual(["text"]);
  });

  it("die Truhe neben Oma Eiche gibt den Waldkristall (ohne Schloss)", () => {
    const s = spiel({ karte: "uralter-baum-3", x: 4, y: 0, blick: "N" }, [BOSS_BAUM]);
    const f = untersuche(s).folgen.find((x) => x.art === "truhe");
    if (f?.art !== "truhe") throw new Error("keine Truhe");
    expect(schlossLage(s, f).optionen.map((o) => o.id)).toEqual(["oeffnen"]);
    expect(versuche(s, f, { id: "oeffnen", text: "Öffnen" }).offen).toBe(true);
    const fund = versuche(s, f, { id: "nehmen", text: "Nehmen" }).fund;
    expect(fund?.gegenstaende.map((g) => g.def)).toContain("waldkristall");
  });
});
